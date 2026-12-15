#!/usr/bin/env python3
"""Manual production (App Store) signing, export and upload. Inactive until explicitly invoked.

Runs only from .github/workflows/ios-production-upload.yml on refs/heads/claude/ios-production-release, for the reviewed SHA,
with the owner's approval word, an approved display name, a confirmed manual App Store release and the ios-signing
environment's own approval (the existing signing assets are reused, not copied). It reuses the staging route's helpers (ios_signing_check: profile check, project patch, quiet
runner) and the production checks (ios_release_check); the staging scripts and workflows are not changed.
It never submits for review, never releases, never invites testers and never uploads artifacts.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import zipfile

import ios_release_check as release
import ios_signing_check as signing

APP = release.APP
# Version 1.0 builds 1-3 were used by the staging Beta under the same bundle ID; App Store Connect must still be checked.
MIN_BUILD = 4
MARKETING_VERSION = '1.0.1'
SIGNING_SECRETS = signing.SECRET_NAMES
UPLOAD_SECRETS = ('ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_PRIVATE_KEY_P8')


def validate_request(env, config):
    """Everything that does not need a secret, checked before any secret is read."""
    request = release.production_request(env, config)   # approval word, reviewed SHA == checked-out SHA, branch, name, mode
    signing.require(env.get('GITHUB_ACTIONS') == 'true', 'Actions runner required')
    signing.require(env.get('YT_MANUAL_RELEASE_CONFIRMED') == 'true',
                    'Confirm that App Store Connect is set to manual release before upload')
    signing.require(env.get('YT_DISTRIBUTION_REVIEWED') == 'true',
                    'Review TestFlight automatic distribution in App Store Connect before upload')
    build =env.get('IOS_BUILD_NUMBER', '')
    signing.require(re.fullmatch(r'[1-9][0-9]{0,8}', build) is not None and int(build) >= MIN_BUILD,
                    'Build number must be an unused number of at least %d' % MIN_BUILD)
    signing.require(re.fullmatch(r'[A-Z0-9]{10}', env.get('ASC_KEY_ID', '')) is not None, 'Invalid API key ID')
    signing.require(re.fullmatch(r'[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}',
                                 env.get('ASC_ISSUER_ID', '')) is not None, 'Team API issuer ID required')
    return dict(request, build=build)


def display_names(name):
    signing.require(name == 'ゆるいっぽ倶楽部', 'Review localized names before renaming')
    return {'ja': name, 'en': 'YuruIppo Club'}


def localize_names(folder, name):
    for lang, title in display_names(name).items():
        path = folder / (lang + '.lproj') / 'InfoPlist.strings'
        expected = f'"CFBundleDisplayName" = "{title} STG";'
        signing.require(path.read_text(encoding='utf-8').strip() == expected, 'Unexpected localized staging name')
        path.write_text(f'"CFBundleDisplayName" = "{title}";\n', encoding='utf-8')


def check_marketing_version(project_text):
    """The project carries exactly one marketing version value, 1.0.1 (Debug and Release may both state it)."""
    values = set(re.findall(r'MARKETING_VERSION = ([^;]+);', project_text))
    signing.require(values == {MARKETING_VERSION}, 'Marketing version must be ' + MARKETING_VERSION)


def check_exported_version(info):
    signing.require(info.get('CFBundleShortVersionString') == MARKETING_VERSION,
                    'Exported marketing version must be ' + MARKETING_VERSION)


def check_server_sync(public):
    """The production build must not send the state copy or usage events (no such tables in production)."""
    public = Path(public)
    info = json.loads((public / 'build-info.json').read_text(encoding='utf-8'))
    signing.require(info.get('serverSync') is False, 'Production build still sends server copies')
    signing.require('"serverSync":false' in (public / 'native-config.js').read_text(encoding='utf-8'),
                    'Production native config still sends server copies')


def upload_verified(ipa, expected_digest, key_id, issuer, private_key, runner_temp, summary):
    signing.require(hashlib.sha256(ipa.read_bytes()).hexdigest() == expected_digest, 'IPA changed after verification')
    signing.require(private_key.startswith('-----BEGIN PRIVATE KEY-----')
                    and private_key.rstrip().endswith('-----END PRIVATE KEY-----'), 'Expected PKCS8 API private key')
    # Only system environment; no signing or API secret variables enter altool.
    env = {k: os.environ[k] for k in ('PATH', 'HOME', 'TMPDIR', 'DEVELOPER_DIR') if k in os.environ}
    with tempfile.TemporaryDirectory(prefix='yt-prod-upload-', dir=runner_temp) as directory:
        os.chmod(directory, 0o700)
        key_path = Path(directory) / ('AuthKey_' + key_id + '.p8')
        key_path.write_text(private_key)
        os.chmod(key_path, 0o600)
        env['API_PRIVATE_KEYS_DIR'] = directory
        common = ['xcrun', 'altool', '--type', 'ios', '--file', str(ipa),
                  '--apiKey', key_id, '--apiIssuer', issuer, '--output-format', 'json']
        for operation in ('--validate-app', '--upload-app'):
            print('Apple binary validation.' if operation == '--validate-app'
                  else 'Uploading verified production IPA to Apple.', flush=True)
            result = subprocess.run(common + [operation], env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                    timeout=1200)
            # Do not publish Apple's raw responses, account metadata or credentials.
            signing.require(result.returncode == 0, 'Apple validation/upload failed; inspect Connect before retrying')
    with open(summary, 'a') as f:
        f.write('\nApple upload command succeeded. Processing NOT confirmed.\n'
                'No build selection, review submission, release or tester invitation was made by this script.\n')


def sign_export_verify(mobile, request, config, secret_values, child_env, root, state):
    """Same signing/export steps as the staging route, with production checks on the exported app.
    `state` is filled as resources are created, so that cleanup() can undo them even if a step fails."""
    build, name, email_only = request['build'], request['display_name'], request['email_only']
    key_sha = config['publishableKeySha256']
    keychain = state['keychain']
    print('Validating provisioning profile.', flush=True)
    p12 = root / 'distribution.p12'
    profile = root / 'profile.mobileprovision'
    p12.write_bytes(base64.b64decode(secret_values[SIGNING_SECRETS[0]].strip(), validate=True))
    profile.write_bytes(base64.b64decode(secret_values[SIGNING_SECRETS[2]].strip(), validate=True))
    p = plistlib.loads(signing.run(['security', 'cms', '-D', '-i', profile], child_env))
    team = signing.validate_profile(p)
    uuid = p['UUID']
    password = secret_values[SIGNING_SECRETS[1]].strip()
    secret_values.clear()
    kc_password = secrets.token_urlsafe(32)
    signing.run(['security', 'create-keychain', '-p', kc_password, keychain], child_env)
    signing.run(['security', 'set-keychain-settings', '-lut', '3600', keychain], child_env)
    signing.run(['security', 'unlock-keychain', '-p', kc_password, keychain], child_env)
    signing.run(['security', 'import', p12, '-P', password, '-k', keychain,
                 '-T', '/usr/bin/codesign', '-T', '/usr/bin/security'], child_env)
    password = None
    p12.unlink()
    signing.run(['security', 'set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:',
                 '-s', '-k', kc_password, keychain], child_env)
    identities = signing.run(['security', 'find-identity', '-v', '-p', 'codesigning', keychain], child_env).decode()
    valid = [hashlib.sha1(c).hexdigest().upper() for c in p['DeveloperCertificates']]
    signing.require(any(fp in identities for fp in valid), 'Profile certificate/private key not valid')
    profile_dir = Path.home() / 'Library/MobileDevice/Provisioning Profiles'
    profile_dir.mkdir(parents=True, exist_ok=True)
    destination = profile_dir / (uuid + '.mobileprovision')
    signing.require(not destination.exists(), 'Profile already installed; refusing overwrite')
    state['installed'] = destination
    shutil.copyfile(profile, destination)
    project = mobile / 'ios/App/App.xcodeproj/project.pbxproj'
    project.write_text(signing.patch_project(project.read_text(), team, uuid, build))
    options = dict(method='app-store-connect', destination='export', teamID=team, signingStyle='manual',
                   signingCertificate='Apple Distribution', manageAppVersionAndBuildNumber=False,
                   provisioningProfiles={APP: uuid})
    export_options = root / 'ExportOptions.plist'
    export_options.write_bytes(plistlib.dumps(options))
    state['old_chains'] = re.findall(r'"([^"]+)"', signing.run(['security', 'list-keychains', '-d', 'user'], child_env).decode())
    signing.run(['security', 'list-keychains', '-d', 'user', '-s', keychain, *state['old_chains']], child_env)
    archive = root / 'App.xcarchive'
    print('Archiving signed production app; logs remain private.', flush=True)
    signing.run(['xcodebuild', '-project', mobile / 'ios/App/App.xcodeproj', '-scheme', 'App', '-configuration', 'Release',
                 '-destination', 'generic/platform=iOS', '-derivedDataPath', root / 'dd', '-archivePath', archive,
                 'OTHER_CODE_SIGN_FLAGS=--keychain ' + str(keychain), 'archive'], child_env)
    print('Exporting App Store-format IPA.', flush=True)
    signing.run(['xcodebuild', '-exportArchive', '-archivePath', archive, '-exportPath', root / 'export',
                 '-exportOptionsPlist', export_options], child_env)
    ipas = list((root / 'export').glob('*.ipa'))
    signing.require(len(ipas) == 1, 'Expected exactly one IPA')
    unpack = root / 'unpacked'
    with zipfile.ZipFile(ipas[0]) as z:
        for entry in z.namelist():
            signing.require(not entry.startswith('/') and '..' not in Path(entry).parts, 'Unsafe IPA path')
        z.extractall(unpack)
    apps = list((unpack / 'Payload').glob('*.app'))
    signing.require(len(apps) == 1, 'Expected exactly one app')
    app = apps[0]
    print('Verifying exported code signature.', flush=True)
    signing.run(['codesign', '--verify', '--deep', '--strict', app], child_env)
    ent = plistlib.loads(signing.run(['codesign', '-d', '--entitlements', ':-', app], child_env))
    signing.require(ent.get('application-identifier') == team + '.' + APP
                    and ent.get('com.apple.developer.team-identifier') == team
                    and ent.get('get-task-allow', False) is False, 'Wrong signed entitlements')
    embedded = plistlib.loads(signing.run(['security', 'cms', '-D', '-i', app / 'embedded.mobileprovision'], child_env))
    signing.require(signing.validate_profile(embedded) == team and embedded['UUID'] == uuid, 'Wrong embedded profile')
    prefix = root / 'leaf'
    signing.run(['codesign', '-d', '--extract-certificates=' + str(prefix), app], child_env)
    signing.require(Path(str(prefix) + '0').read_bytes() in p['DeveloperCertificates'], 'Wrong signing certificate')
    exported = plistlib.loads((app / 'Info.plist').read_bytes())
    release.check_exported_info(exported, name, build)
    check_exported_version(exported)
    for lang, title in display_names(name).items():
        strings = app / (lang + '.lproj') / 'InfoPlist.strings'
        localized = plistlib.loads(signing.run(['/usr/bin/plutil', '-convert', 'xml1', '-o', '-', str(strings)], child_env))
        signing.require(localized.get('CFBundleDisplayName') == title, 'Wrong localized name')
    # The exported app must carry the production manifest (9 types), never the staging one (12 types).
    release.check_privacy_manifest(plistlib.loads((app / 'PrivacyInfo.xcprivacy').read_bytes()), release.PRODUCTION_PRIVACY_TYPES)
    release.check_production_assets(app / 'public', email_only, key_sha)
    check_server_sync(app / 'public')
    return ipas[0]


def cleanup(state, root):
    if state.get('old_chains') is not None:
        subprocess.run(['security', 'list-keychains', '-d', 'user', '-s', *state['old_chains']],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    keychain = state.get('keychain')
    if keychain is not None and keychain.exists():
        result = subprocess.run(['security', 'delete-keychain', str(keychain)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if result.returncode:
            print('Keychain cleanup failed; hosted runner teardown required.', file=sys.stderr)
    installed = state.get('installed')
    if installed is not None and installed.exists():
        installed.unlink()
    shutil.rmtree(root, ignore_errors=True)


def main(argv=None, env=None):
    argv = sys.argv[1:] if argv is None else argv
    env = os.environ if env is None else env
    signing.require(argv == ['--upload'], 'Explicit --upload required')
    signing.require(sys.platform == 'darwin', 'macOS required')
    config = release.load_config()          # refuses while the display name or key hash is not approved
    request = validate_request(env, config)
    mobile = Path.cwd()
    public = mobile / 'ios/App/App/public'
    release.check_production_assets(public, request['email_only'], config['publishableKeySha256'])
    check_server_sync(public)
    check_marketing_version((mobile / 'ios/App/App.xcodeproj/project.pbxproj').read_text(encoding='utf-8'))
    plist = mobile / 'ios/App/App/Info.plist'
    plist.write_text(release.patch_display_name(plist.read_text(encoding='utf-8'), request['display_name']), encoding='utf-8')
    localize_names(plist.parent, request['display_name'])
    release.select_production_privacy(mobile)   # the production manifest replaces the staging one in this disposable checkout
    # Secrets are read only now, after every check that does not need them.
    upload_values = {name: env.pop(name, '') for name in UPLOAD_SECRETS}
    secret_values = {name: env.pop(name, '') for name in SIGNING_SECRETS}
    signing.require(all(secret_values.values()) and all(upload_values.values()), 'Signing or upload secrets missing')
    child_env = dict(env)
    root = Path(tempfile.mkdtemp(prefix='yt-prod-sign-', dir=env['RUNNER_TEMP']))
    os.chmod(root, 0o700)
    state = {'keychain': root / 'signing.keychain-db', 'installed': None, 'old_chains': None}
    try:
        ipa = sign_export_verify(mobile, request, config, secret_values, child_env, root, state)
        digest = hashlib.sha256(ipa.read_bytes()).hexdigest()
        with open(env['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write('iOS production signing/export verification passed.\n\n'
                    f'Commit: {request["sha"]}\n\nBuild: {request["build"]}\n\nIPA SHA256: {digest}\n\n'
                    'IPA and signing files removed when this job finishes.\n')
        upload_verified(ipa, digest, upload_values['ASC_KEY_ID'], upload_values['ASC_ISSUER_ID'],
                        upload_values['ASC_PRIVATE_KEY_P8'], env['RUNNER_TEMP'], env['GITHUB_STEP_SUMMARY'])
    finally:
        upload_values.clear()
        cleanup(state, root)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # No traceback/locals or private tool output in public job logs.
        print('Production upload stopped: ' + (str(error) if isinstance(error, (ValueError, RuntimeError))
              else type(error).__name__), file=sys.stderr)
        sys.exit(1)
