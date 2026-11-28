#!/usr/bin/env python3
"""Production (App Store) checks for the iOS app, kept apart from the staging signing/upload route.

This candidate contains checks only: it never signs, exports or uploads, and it never reads signing secrets.
Every production entry point refuses unless an explicit approval, the reviewed SHA, the dedicated release branch
and an owner-approved display name are all given. The staging route (ios_signing_check.py, ios_testflight_upload.py,
ios-testflight-upload.yml) is not changed and still accepts staging assets only.
"""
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
STAGING_DISPLAY_NAME = 'ゆるトレ倶楽部 STG'
APPROVAL = 'RELEASE_PRODUCTION_ONLY'
RELEASE_BRANCH = 'refs/heads/claude/ios-production-release'
CONFIG = Path(__file__).resolve().parents[1] / 'release' / 'ios-production.json'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def approved_display_name(name):
    require(isinstance(name, str) and name == name.strip() and 1 <= len(name) <= 30,
            'Production display name is not approved (release/ios-production.json)')
    require('STG' not in name.upper() and 'STAGING' not in name.upper(), 'Production display name carries a staging label')
    require(not re.search(r'[\x00-\x1f\x7f<>&"]', name), 'Production display name has unsafe characters')
    return name


def load_config(path=None):
    config = json.loads(Path(path or CONFIG).read_text(encoding='utf-8'))
    require(config.get('appId') == APP and config.get('supabaseRef') == PRODUCTION_REF, 'Release config changed')
    approved_display_name(config.get('displayName'))
    return config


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


def check_production_assets(public, email_only):
    public = Path(public)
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
    require(PRODUCTION in (public / 'app.bundle.js').read_text(encoding='utf-8'), 'Production URL missing from the bundle')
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


def check_exported_info(info, name, build):
    require(info.get('CFBundleIdentifier') == APP and info.get('CFBundleVersion') == build, 'Wrong exported app ID/build')
    require(info.get('CFBundleDisplayName') == name and 'STG' not in info.get('CFBundleDisplayName', ''),
            'Exported display name is not the approved production name')
    require(info.get('ITSAppUsesNonExemptEncryption') is False, 'Encryption declaration missing')


def main(env=None):
    env = os.environ if env is None else env
    config = load_config()
    request = production_request(env, config)
    check_production_assets(Path.cwd() / 'ios/App/App/public', request['email_only'])
    # Signing, export and upload for production are a separate, approved step and are not part of this candidate.
    raise SystemExit('Production checks passed; signing/upload is not enabled in this candidate')


if __name__ == '__main__':
    try:
        main()
    except ValueError as e:
        print('Refused: ' + str(e), file=sys.stderr)
        raise SystemExit(2)
