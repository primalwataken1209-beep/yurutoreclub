#!/usr/bin/env python3
"""Production (App Store) checks for the iOS app, kept apart from the staging signing/upload route.

This candidate contains checks only: it never signs, exports or uploads, and it never reads signing secrets.
Every production entry point refuses unless an explicit approval, the reviewed SHA, the dedicated release branch
and an owner-approved display name are all given. The staging route (ios_signing_check.py, ios_testflight_upload.py,
ios-testflight-upload.yml) is not changed and still accepts staging assets only.
"""
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import sys

APP = 'club.yurutore.app'
PRODUCTION_REF = 'eszheiabjwehcbrteqza'
PRODUCTION = 'https://' + PRODUCTION_REF + '.supabase.co'
STAGING_REF = 'knftduojdalnawvkbelt'
STAGING_DISPLAY_NAME = 'ゆるいっぽ倶楽部 STG'
APPROVAL = 'RELEASE_PRODUCTION_ONLY'
RELEASE_BRANCH = 'refs/heads/claude/ios-production-release'
CONFIG = Path(__file__).resolve().parents[1] / 'release' / 'ios-production.json'
PRODUCTION_PRIVACY = Path(__file__).resolve().parents[1] / 'release' / 'PrivacyInfo.production.xcprivacy'
PRIVACY_IN_PROJECT = 'ios/App/App/PrivacyInfo.xcprivacy'
_P = 'NSPrivacyCollectedDataType'
_AF = 'NSPrivacyCollectedDataTypePurposeAppFunctionality'
# Production build (no state copy, no usage events): 9 types, all App Functionality (production-release-package 11-9).
PRODUCTION_PRIVACY_TYPES = {_P + t: [_AF] for t in (
    'Name', 'EmailAddress', 'UserID', 'PhotosorVideos', 'OtherUserContent', 'Fitness', 'Contacts', 'CoarseLocation',
    'ProductInteraction')}
# Staging build (sends the state copy and usage events): the reviewed 12-type manifest kept in the project.
STAGING_PRIVACY_TYPES = {
    _P + 'Name': [_AF], _P + 'EmailAddress': [_AF], _P + 'UserID': [_AF, 'NSPrivacyCollectedDataTypePurposeAnalytics'],
    _P + 'PhotosorVideos': [_AF], _P + 'OtherUserContent': [_AF],
    _P + 'Fitness': [_AF, 'NSPrivacyCollectedDataTypePurposeProductPersonalization'],
    _P + 'Health': [_AF, 'NSPrivacyCollectedDataTypePurposeProductPersonalization'],
    _P + 'EmailsOrTextMessages': [_AF], _P + 'GameplayContent': [_AF],
    _P + 'ProductInteraction': ['NSPrivacyCollectedDataTypePurposeAnalytics'], _P + 'Contacts': [_AF], _P + 'CoarseLocation': [_AF]}
ACCESSED_APIS = [{'NSPrivacyAccessedAPIType': 'NSPrivacyAccessedAPICategoryFileTimestamp', 'NSPrivacyAccessedAPITypeReasons': ['C617.1']}]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def approved_display_name(name):
    require(isinstance(name, str) and name == name.strip() and 1 <= len(name) <= 30,
            'Production display name is not approved (release/ios-production.json)')
    require('STG' not in name.upper() and 'STAGING' not in name.upper(), 'Production display name carries a staging label')
    require(not re.search(r'[\x00-\x1f\x7f<>&"]', name), 'Production display name has unsafe characters')
    return name


def approved_key_hash(value):
    # The approved production publishable key is held as its SHA-256 only (the value itself is never logged or compared in clear).
    require(isinstance(value, str) and re.fullmatch(r'[0-9a-f]{64}', value) is not None,
            'Production publishable key is not approved (release/ios-production.json)')
    return value


def load_config(path=None):
    config = json.loads(Path(path or CONFIG).read_text(encoding='utf-8'))
    require(config.get('appId') == APP and config.get('supabaseRef') == PRODUCTION_REF, 'Release config changed')
    approved_display_name(config.get('displayName'))
    approved_key_hash(config.get('publishableKeySha256'))
    return config


def bundle_connection(bundle_text):
    """The one SUPABASE_URL and the one SUPABASE_ANON_KEY definition in the compiled bundle (a URL elsewhere proves nothing)."""
    urls = re.findall(r"""\bconst\s+SUPABASE_URL\s*=\s*['"]([^'"]*)['"]""", bundle_text)
    keys = re.findall(r"""\bconst\s+SUPABASE_ANON_KEY\s*=\s*['"]([^'"]*)['"]""", bundle_text)
    require(len(urls) == 1 and len(keys) == 1, 'SUPABASE_URL and SUPABASE_ANON_KEY must each be defined exactly once')
    require(not re.search(r'\b(SUPABASE_URL|SUPABASE_ANON_KEY)\s*=(?!=)', re.sub(r"""\bconst\s+SUPABASE_(URL|ANON_KEY)\s*=""", '', bundle_text)),
            'SUPABASE_URL or SUPABASE_ANON_KEY is reassigned')
    return urls[0], keys[0]


def check_bundle_connection(bundle_text, key_sha256):
    url, key = bundle_connection(bundle_text)
    require(url == PRODUCTION, 'The bundle connects to another project')
    require(re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]{10,200}', key) is not None, 'The bundle key is not a publishable key')
    require('TESTONLY' not in key.upper() and 'CI_COMPILE_ONLY' not in key, 'The bundle carries a test-only key')
    require(hashlib.sha256(key.encode('utf-8')).hexdigest() == key_sha256, 'The bundle key is not the approved production key')
    hosts = set(re.findall(r'https://([a-z0-9]{20})\.supabase\.co', bundle_text))
    require(hosts == {PRODUCTION_REF}, 'The bundle names another Supabase project')


def production_request(env, config):
    """All of: exact approval word, reviewed SHA == checked-out SHA, release branch, display name == config, login mode."""
    require(env.get('YT_PRODUCTION_APPROVAL') == APPROVAL, 'Production run needs YT_PRODUCTION_APPROVAL=' + APPROVAL)
    sha = env.get('YT_REVIEWED_SHA', '')
    require(re.fullmatch(r'[0-9a-f]{40}', sha) is not None and sha == env.get('GITHUB_SHA'), 'Reviewed SHA differs')
    require(env.get('GITHUB_REF') == RELEASE_BRANCH, 'Wrong branch for a production run')
    require(env.get('YT_APPROVED_DISPLAY_NAME') == config['displayName'], 'Display name differs from the approved one')
    mode = env.get('YT_IOS_EMAIL_ONLY', 'false')
    require(mode in ('true', 'false'), 'YT_IOS_EMAIL_ONLY must be true or false')
    return {'sha': sha, 'display_name': config['displayName'], 'email_only': mode == 'true'}


def check_production_assets(public, email_only, key_sha256):
    public = Path(public)
    approved_key_hash(key_sha256)
    info = json.loads((public / 'build-info.json').read_text(encoding='utf-8'))
    require(info.get('target') == 'production' and info.get('appId') == APP and info.get('supabaseUrl') == PRODUCTION,
            'Not a production build')
    require((info.get('iosEmailOnly') is True) == email_only, 'Login mode differs from the request')
    config = (public / 'native-config.js').read_text(encoding='utf-8')
    require('"target":"production"' in config and '"supabaseUrl":"' + PRODUCTION + '"' in config, 'Wrong native config')
    require('"redirectUrl":"' + APP + '://auth/callback"' in config, 'Wrong callback')
    if email_only:
        require('"oauthProviders":[]' in config and '"iosEmailOnly":true' in config, 'OAuth still enabled')
    else:
        require('iosEmailOnly' not in config, 'Unexpected email-only config')
    page = (public / 'index.html').read_text(encoding='utf-8')
    csp = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', page)
    require(csp is not None, 'CSP missing')
    connect = [d for d in csp.group(1).split(';') if d.strip().startswith('connect-src')]
    require(len(connect) == 1 and connect[0].split()[1:] == [PRODUCTION], 'CSP connect-src must be the production project only')
    check_bundle_connection((public / 'app.bundle.js').read_text(encoding='utf-8'), key_sha256)
    for f in public.rglob('*'):
        if f.is_file() and f.suffix.lower() in ('.js', '.html', '.json', '.css'):
            text = f.read_text(encoding='utf-8')
            require(STAGING_REF not in text, 'Staging reference in ' + f.name)
            require(not re.search(r'sb_secret_[A-Za-z0-9_-]{8,}', text), 'Secret key in assets')


def patch_display_name(info_plist_text, name):
    """For a disposable checkout only: replace the staging display name with the approved one (exactly one key)."""
    approved_display_name(name)
    pattern = r'(<key>CFBundleDisplayName</key>\s*<string>)([^<]*)(</string>)'
    found = re.findall(pattern, info_plist_text)
    require(len(found) == 1, 'CFBundleDisplayName must appear exactly once')
    require(found[0][1].strip() == STAGING_DISPLAY_NAME, 'Unexpected current display name; review required')
    return re.sub(pattern, lambda m: m.group(1) + name + m.group(3), info_plist_text)


def check_privacy_manifest(manifest, expected):
    """A parsed PrivacyInfo: no tracking, the reviewed required-reason APIs, and exactly the expected types, each once,
    linked, not used for tracking, with exactly the expected purposes."""
    require(isinstance(manifest, dict), 'Privacy manifest is not a dictionary')
    require(manifest.get('NSPrivacyTracking') is False and manifest.get('NSPrivacyTrackingDomains') == [], 'Privacy manifest declares tracking')
    require(manifest.get('NSPrivacyAccessedAPITypes') == ACCESSED_APIS, 'Privacy manifest required-reason APIs changed')
    entries = manifest.get('NSPrivacyCollectedDataTypes')
    require(isinstance(entries, list) and all(isinstance(e, dict) for e in entries), 'Privacy manifest has no collected data types')
    types = [e.get('NSPrivacyCollectedDataType') for e in entries]
    require(sorted(map(str, types)) == sorted(expected) and len(set(types)) == len(types),
            'Privacy manifest data types differ from the reviewed list')
    for e in entries:
        require(e.get('NSPrivacyCollectedDataTypeLinked') is True and e.get('NSPrivacyCollectedDataTypeTracking') is False,
                'Privacy manifest linkage/tracking differs: ' + e['NSPrivacyCollectedDataType'])
        require(e.get('NSPrivacyCollectedDataTypePurposes') == expected[e['NSPrivacyCollectedDataType']],
                'Privacy manifest purposes differ: ' + e['NSPrivacyCollectedDataType'])


def select_production_privacy(mobile):
    """For a disposable checkout only: replace the reviewed staging manifest with the reviewed production manifest."""
    target = Path(mobile) / PRIVACY_IN_PROJECT
    check_privacy_manifest(plistlib.loads(target.read_bytes()), STAGING_PRIVACY_TYPES)   # the file being replaced is the reviewed one
    data = PRODUCTION_PRIVACY.read_bytes()
    check_privacy_manifest(plistlib.loads(data), PRODUCTION_PRIVACY_TYPES)
    target.write_bytes(data)
    return hashlib.sha256(data).hexdigest()


def check_exported_info(info, name, build):
    require(info.get('CFBundleIdentifier') == APP and info.get('CFBundleVersion') == build, 'Wrong exported app ID/build')
    require(info.get('CFBundleDisplayName') == name and 'STG' not in info.get('CFBundleDisplayName', ''),
            'Exported display name is not the approved production name')
    require(info.get('ITSAppUsesNonExemptEncryption') is False, 'Encryption declaration missing')


def main(env=None):
    env = os.environ if env is None else env
    config = load_config()
    request = production_request(env, config)
    check_production_assets(Path.cwd() / 'ios/App/App/public', request['email_only'], config['publishableKeySha256'])
    # Signing, export and upload for production are a separate, approved step and are not part of this candidate.
    raise SystemExit('Production checks passed; signing/upload is not enabled in this candidate')


if __name__ == '__main__':
    try:
        main()
    except ValueError as e:
        print('Refused: ' + str(e), file=sys.stderr)
        raise SystemExit(2)
