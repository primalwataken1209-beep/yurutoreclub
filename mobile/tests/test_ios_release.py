import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest import mock

here = Path(__file__).parents[1]
spec = importlib.util.spec_from_file_location('release', here / 'scripts/ios_release_check.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
spec2 = importlib.util.spec_from_file_location('signing', here / 'scripts/ios_signing_check.py')
signing = importlib.util.module_from_spec(spec2)
spec2.loader.exec_module(signing)

SHA = 'a' * 40
NAME = 'ApprovedName'   # synthetic; the real name is an owner decision and is not in the repository
KEY = 'sb_publishable_SyntheticApproved_0001'   # synthetic, not a real key
KEY_SHA = hashlib.sha256(KEY.encode()).hexdigest()


def env(**kw):
    e = dict(YT_PRODUCTION_APPROVAL=release.APPROVAL, YT_REVIEWED_SHA=SHA, GITHUB_SHA=SHA, GITHUB_REF=release.RELEASE_BRANCH,
             YT_APPROVED_DISPLAY_NAME=NAME, YT_IOS_EMAIL_ONLY='true')
    e.update(kw)
    return {k: v for k, v in e.items() if v is not None}


def write_assets(p, *, target='production', url=release.PRODUCTION, email_only=True, providers='[]', connect=None, extra=None,
                 bundle=None, key=KEY):
    p = Path(p)
    (p / 'build-info.json').write_text(json.dumps(dict(target=target, appId=release.APP, supabaseUrl=url,
                                                       **({'iosEmailOnly': True} if email_only else {}))), encoding='utf-8')
    cfg = {'target': target, 'supabaseUrl': url, 'redirectUrl': release.APP + '://auth/callback', 'oauthProviders': json.loads(providers)}
    if email_only:
        cfg['iosEmailOnly'] = True
    (p / 'native-config.js').write_text('window.YT_NATIVE_CONFIG=Object.freeze(' + json.dumps(cfg, separators=(',', ':')) + ');',
                                        encoding='utf-8')
    csp = "default-src 'self'; connect-src " + (connect or url) + "; object-src 'none'"
    (p / 'index.html').write_text('<meta http-equiv="Content-Security-Policy" content="' + csp + '"/>', encoding='utf-8')
    if bundle is None:
        bundle = ("const SUPABASE_URL = '" + url + "';\nconst SUPABASE_ANON_KEY = '" + key + "';\n"
                  "const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);\n")
    (p / 'app.bundle.js').write_text(bundle + (extra or ''), encoding='utf-8')


class ReleaseConfigTests(unittest.TestCase):
    def test_repository_config_refuses_until_the_name_and_key_are_approved(self):
        # The repository config is either unapproved (both null: every check refuses) or fully approved by the owner's
        # approval commit (both valid: load_config accepts it). A half-filled config makes load_config raise, failing this test.
        repo = json.loads(release.CONFIG.read_text(encoding='utf-8'))
        # The brand name is only a candidate: it would pass the name rules, but the guard stays closed while displayName is null.
        self.assertEqual(release.approved_display_name(repo['displayNameCandidate']), 'ゆるいっぽ倶楽部')
        if repo['displayName'] is None and repo['publishableKeySha256'] is None:
            with self.assertRaises(ValueError):
                release.load_config()
            with mock.patch.dict(os.environ, env(), clear=True), self.assertRaises(ValueError):
                release.main()
        else:
            cfg = release.load_config()
            self.assertEqual((cfg['displayName'], cfg['publishableKeySha256']), (repo['displayName'], repo['publishableKeySha256']))

    def test_unapproved_config_fixture_refuses_everywhere(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / 'c.json'
            f.write_text(json.dumps(dict(appId=release.APP, supabaseRef=release.PRODUCTION_REF, displayName=None,
                                         displayNameCandidate='ゆるいっぽ倶楽部', publishableKeySha256=None)), encoding='utf-8')
            with self.assertRaises(ValueError):
                release.load_config(f)
            with mock.patch.object(release, 'CONFIG', f), mock.patch.dict(os.environ, env(), clear=True), \
                 self.assertRaises(ValueError):
                release.main()

    def test_display_name_rules(self):
        self.assertEqual(release.approved_display_name(NAME), NAME)
        for bad in [None, '', ' x', 'x ', 'a' * 31, 'ゆるいっぽ倶楽部 STG', 'App stg', 'App Staging', 'a<b', 'a"b', 'a\nb', 7]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                release.approved_display_name(bad)

    def test_config_must_keep_app_id_and_project(self):
        good = dict(appId=release.APP, supabaseRef=release.PRODUCTION_REF, displayName=NAME, publishableKeySha256=KEY_SHA)
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / 'c.json'
            for cfg in [good]:
                f.write_text(json.dumps(cfg), encoding='utf-8')
                self.assertEqual(release.load_config(f)['displayName'], NAME)
            for cfg in [dict(good, appId='other.app'), dict(good, supabaseRef=release.STAGING_REF), dict(good, displayName=None),
                        dict(good, publishableKeySha256=None), dict(good, publishableKeySha256=KEY),
                        dict(good, publishableKeySha256=KEY_SHA.upper()), dict(good, publishableKeySha256=KEY_SHA[:63])]:
                f.write_text(json.dumps(cfg), encoding='utf-8')
                with self.subTest(cfg=cfg), self.assertRaises(ValueError):
                    release.load_config(f)


class RequestTests(unittest.TestCase):
    config = dict(displayName=NAME)

    def test_valid_request(self):
        r = release.production_request(env(), self.config)
        self.assertEqual((r['sha'], r['display_name'], r['email_only']), (SHA, NAME, True))
        self.assertFalse(release.production_request(env(YT_IOS_EMAIL_ONLY='false'), self.config)['email_only'])

    def test_refused_without_every_approval_element(self):
        for kw in [dict(YT_PRODUCTION_APPROVAL=None), dict(YT_PRODUCTION_APPROVAL='UPLOAD_STAGING_ONLY'),
                   dict(YT_PRODUCTION_APPROVAL='release_production_only'), dict(YT_REVIEWED_SHA=None),
                   dict(YT_REVIEWED_SHA='b' * 40), dict(YT_REVIEWED_SHA='A' * 40, GITHUB_SHA='A' * 40), dict(GITHUB_SHA=None),
                   dict(GITHUB_REF='refs/heads/claude/store-release-prep'), dict(GITHUB_REF='refs/heads/main'), dict(GITHUB_REF=None),
                   dict(YT_APPROVED_DISPLAY_NAME=None), dict(YT_APPROVED_DISPLAY_NAME='Other'),
                   dict(YT_IOS_EMAIL_ONLY='yes'), dict(YT_IOS_EMAIL_ONLY='')]:
            with self.subTest(kw=kw), self.assertRaises(ValueError):
                release.production_request(env(**kw), self.config)


class AssetTests(unittest.TestCase):
    def check(self, request_email_only=True, key_sha=KEY_SHA, **kw):
        with tempfile.TemporaryDirectory() as d:
            write_assets(d, **kw)
            release.check_production_assets(d, request_email_only, key_sha)

    def test_connection_is_the_one_definition_with_the_approved_key(self):
        P, S = release.PRODUCTION, 'https://' + release.STAGING_REF + '.supabase.co'
        other = 'https://abcdefghijklmnopqrst.supabase.co'
        cases = {
            'wrong publishable key': dict(key='sb_publishable_SomeOtherKey_000'),
            'test-only key': dict(key='sb_publishable_TESTONLY_not_a_real_key'),
            'compile-only key': dict(key='sb_publishable_CI_COMPILE_ONLY_000'),
            'secret key as anon key': dict(key='sb_secret_abcdefghijklmnop'),
            'legacy JWT as anon key': dict(key='eyJhbGciOiJIUzI1NiJ9.e30.x'),
            'right URL only in a comment, definition elsewhere':
                dict(bundle="// " + P + "\nconst SUPABASE_URL = '" + other + "';\nconst SUPABASE_ANON_KEY = '" + KEY + "';\n"),
            'right URL in a string, definition elsewhere':
                dict(bundle="const note = '" + P + "';\nconst SUPABASE_URL = '" + other + "';\nconst SUPABASE_ANON_KEY = '" + KEY + "';\n"),
            'two URL definitions': dict(extra="const SUPABASE_URL = '" + P + "';\n"),
            'two key definitions': dict(extra="const SUPABASE_ANON_KEY = '" + KEY + "';\n"),
            'URL reassigned later': dict(extra="SUPABASE_URL = '" + other + "';\n"),
            'key reassigned later': dict(extra="window.SUPABASE_ANON_KEY = 'sb_publishable_SomeOtherKey_000';\n"),
            'no URL definition': dict(bundle="const SUPABASE_ANON_KEY = '" + KEY + "';\n"),
            'no key definition': dict(bundle="const SUPABASE_URL = '" + P + "';\n"),
            'another project named in the bundle': dict(extra="fetch('" + other + "/rest/v1/x');\n"),
            'staging project named in the bundle': dict(extra="fetch('" + S + "/rest/v1/x');\n"),
        }
        for label, kw in cases.items():
            with self.subTest(case=label), self.assertRaises(ValueError):
                self.check(**kw)
        for bad_sha in [None, '', KEY, hashlib.sha256(b'other').hexdigest()]:
            with self.subTest(sha=bad_sha), self.assertRaises(ValueError):
                self.check(key_sha=bad_sha)
        # The definition points at a non-Supabase host while the production URL appears only in a comment (no other project named).
        with self.assertRaises(ValueError):
            self.check(bundle="// " + P + "\nconst SUPABASE_URL = 'https://evil.example';\nconst SUPABASE_ANON_KEY = '" + KEY + "';\n")

    def test_a_wrongly_approved_test_or_secret_key_is_still_refused(self):
        # Even if a test-only or secret key were approved by mistake (its hash in the config), the bundle is refused.
        for bad in ['sb_publishable_TESTONLY_not_a_real_key', 'sb_publishable_CI_COMPILE_ONLY_0000', 'sb_secret_abcdefghijklmnop',
                    'eyJhbGciOiJIUzI1NiJ9.e30.legacyjwt']:
            with self.subTest(key=bad[:18]), self.assertRaises(ValueError):
                self.check(key=bad, key_sha=hashlib.sha256(bad.encode()).hexdigest())

    def test_refusal_messages_never_carry_the_key(self):
        for kw in [dict(key='sb_publishable_SomeOtherKey_000'), dict(key='sb_publishable_TESTONLY_x_000')]:
            with tempfile.TemporaryDirectory() as d:
                write_assets(d, **kw)
                try:
                    release.check_production_assets(d, True, KEY_SHA)
                    self.fail('not refused')
                except ValueError as e:
                    self.assertNotIn('sb_publishable_', str(e))
                    self.assertNotIn(KEY_SHA, str(e))

    def test_production_assets_pass(self):
        self.check()
        self.check(request_email_only=False, email_only=False, providers='["google"]')

    def test_wrong_environment_url_or_mode_is_refused(self):
        cases = [dict(target='staging'), dict(url='https://' + release.STAGING_REF + '.supabase.co'),
                 dict(connect='https://' + release.STAGING_REF + '.supabase.co'),
                 dict(connect=release.PRODUCTION + ' https://evil.example'), dict(extra='/* knftduojdalnawvkbelt */'),
                 dict(extra='sb_secret_abcdefghijkl'), dict(providers='["google"]'), dict(email_only=False, providers='["google"]')]
        for kw in cases:
            with self.subTest(kw=kw), self.assertRaises(ValueError):
                self.check(**kw)     # the request is email-only in every case
        with self.assertRaises(ValueError):
            self.check(request_email_only=False)   # normal request, email-only assets

    def test_staging_route_still_refuses_production_assets(self):
        with tempfile.TemporaryDirectory() as d:
            write_assets(d)
            key = 'sb_publishable_testkey123456'
            with self.assertRaises(ValueError):
                signing.check_assets(Path(d), key, True)


class DisplayNameTests(unittest.TestCase):
    plist = (here / 'ios/App/App/Info.plist').read_text(encoding='utf-8')

    def test_patch_only_the_display_name(self):
        out = release.patch_display_name(self.plist, NAME)
        self.assertIn('<string>' + NAME + '</string>', out)
        self.assertNotIn('STG', out)
        self.assertEqual(out.replace(NAME, release.STAGING_DISPLAY_NAME), self.plist, 'nothing else changes')
        self.assertIn('<key>ITSAppUsesNonExemptEncryption</key>', out)

    def test_patch_refuses_unexpected_input(self):
        for text, name in [(self.plist, 'App STG'), (self.plist.replace('ゆるいっぽ倶楽部 STG', 'Other'), NAME),
                           (self.plist + '<key>CFBundleDisplayName</key><string>ゆるいっぽ倶楽部 STG</string>', NAME),
                           (self.plist.replace('<key>CFBundleDisplayName</key>', '<key>X</key>'), NAME)]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                release.patch_display_name(text, name)

    def test_exported_info(self):
        good = dict(CFBundleIdentifier=release.APP, CFBundleVersion='4', CFBundleDisplayName=NAME, ITSAppUsesNonExemptEncryption=False)
        release.check_exported_info(good, NAME, '4')
        for kw in [dict(CFBundleDisplayName='ゆるいっぽ倶楽部 STG'), dict(CFBundleDisplayName='Other'), dict(CFBundleVersion='3'),
                   dict(CFBundleIdentifier='other.app'), dict(ITSAppUsesNonExemptEncryption=None)]:
            with self.subTest(kw=kw), self.assertRaises(ValueError):
                release.check_exported_info(dict(good, **kw), NAME, '4')


class MainTests(unittest.TestCase):
    def test_main_never_signs_even_when_every_check_passes(self):
        with tempfile.TemporaryDirectory() as d:
            cfg = Path(d) / 'c.json'
            cfg.write_text(json.dumps(dict(appId=release.APP, supabaseRef=release.PRODUCTION_REF, displayName=NAME,
                                           publishableKeySha256=KEY_SHA)), encoding='utf-8')
            pub = Path(d) / 'ios/App/App/public'
            pub.mkdir(parents=True)
            write_assets(pub)
            cwd = os.getcwd()
            try:
                os.chdir(d)
                with mock.patch.object(release, 'CONFIG', cfg):
                    with self.assertRaises(SystemExit) as stop:
                        release.main(env())
                    self.assertIn('not enabled', str(stop.exception))
                    with self.assertRaises(ValueError):
                        release.main(env(YT_PRODUCTION_APPROVAL=None))
            finally:
                os.chdir(cwd)


if __name__ == '__main__':
    unittest.main()
