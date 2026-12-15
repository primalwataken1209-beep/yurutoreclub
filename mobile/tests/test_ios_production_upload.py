"""Static and offline checks for the production upload candidate. No runner, no secrets, no network, no signing."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parents[1] / 'scripts'))
import ios_production_upload as prod
import ios_release_check as release

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / '.github' / 'workflows' / 'ios-production-upload.yml'
STAGING_WORKFLOW = ROOT / '.github' / 'workflows' / 'ios-testflight-upload.yml'
SHA = 'a' * 40
KEY_SHA = 'b' * 64
CONFIG = {'appId': release.APP, 'supabaseRef': release.PRODUCTION_REF, 'displayName': 'ゆるいっぽ倶楽部', 'publishableKeySha256': KEY_SHA}


def good_env(**over):
    env = dict(YT_PRODUCTION_APPROVAL=release.APPROVAL, YT_REVIEWED_SHA=SHA, GITHUB_SHA=SHA, GITHUB_REF=release.RELEASE_BRANCH,
               YT_APPROVED_DISPLAY_NAME='ゆるいっぽ倶楽部', YT_IOS_EMAIL_ONLY='true', GITHUB_ACTIONS='true',
               YT_MANUAL_RELEASE_CONFIRMED='true', YT_DISTRIBUTION_REVIEWED='true', IOS_BUILD_NUMBER='4', ASC_KEY_ID='ABCDEFGHIJ',
               ASC_ISSUER_ID='00000000-0000-0000-0000-000000000001')
    env.update(over)
    return env


def workflow_text():
    return re.sub(r'(?m)^\s*#.*$', '', WORKFLOW.read_text(encoding='utf-8').replace('\r\n', '\n'))


class WorkflowStaticTests(unittest.TestCase):
    def test_manual_trigger_only(self):
        text = workflow_text()
        on = text.split('\non:\n', 1)[1].split('\npermissions:', 1)[0]
        self.assertIn('workflow_dispatch:', on)
        for trigger in ('push:', 'pull_request', 'schedule:', 'workflow_run', 'repository_dispatch', 'release:'):
            self.assertNotIn(trigger, on)

    def test_job_guard_branch_sha_approval_manual_release_and_environment(self):
        text = workflow_text()
        guard = re.search(r'\n    if: (.+)\n', text).group(1)
        for part in ("github.ref == 'refs/heads/claude/ios-production-release'", 'inputs.reviewed_sha == github.sha',
                     "inputs.approval == 'RELEASE_PRODUCTION_ONLY'", 'inputs.manual_release_confirmed',
                     'inputs.distribution_reviewed'):
            self.assertIn(part, guard)
        # Option B: the existing ios-signing environment (owner as required reviewer, existing signing assets) is reused.
        self.assertEqual(re.findall(r'\n    environment: (\S+)\n', text), ['ios-signing'])
        self.assertIn('\npermissions:\n  contents: read\n', text)
        self.assertEqual(len(re.findall(r'(?m)^  [a-z-]+:\n    if:', text)), 1, 'exactly one guarded job')

    def test_shared_environment_is_kept_apart_from_the_staging_route(self):
        # Both routes use ios-signing, so each job must be locked to its own branch and approval word, and they must not
        # run at the same time (same concurrency group). The staging route's guard is unchanged.
        prod_text, staging = workflow_text(), STAGING_WORKFLOW.read_text(encoding='utf-8')
        self.assertIn('environment: ios-signing', staging)
        self.assertIn("github.ref == 'refs/heads/claude/store-release-prep'", staging)
        self.assertIn("inputs.approval == 'UPLOAD_STAGING_ONLY'", staging)
        self.assertNotIn('claude/store-release-prep', prod_text)
        self.assertNotIn('UPLOAD_STAGING_ONLY', prod_text)
        self.assertNotIn('claude/ios-production-release', staging)
        for t in (prod_text, staging):
            self.assertIn('\nconcurrency:\n  group: ios-signing\n  cancel-in-progress: false\n', t.replace('\r\n', '\n'))

    def test_release_branch_and_word_match_the_python_checks(self):
        text = workflow_text()
        self.assertIn(release.RELEASE_BRANCH, text)
        self.assertIn(release.APPROVAL, text)

    def test_pinned_actions_no_credentials_kept_no_artifacts(self):
        text = workflow_text()
        uses = re.findall(r'uses: (\S+)', text)
        self.assertTrue(uses)
        for u in uses:
            self.assertRegex(u, r'@[0-9a-f]{40}$', u)
        self.assertIn('persist-credentials: false', text)
        for word in ('upload-artifact', 'continue-on-error', 'pull_request_target', 'GITHUB_TOKEN', 'secrets.GITHUB'):
            self.assertNotIn(word, text)

    def test_secrets_only_in_the_final_step_after_the_checks(self):
        text = workflow_text()
        steps = text.split('\n      - ')
        with_secrets = [i for i, s in enumerate(steps) if 'secrets.' in s]
        self.assertEqual(with_secrets, [len(steps) - 1])
        self.assertIn('python3 scripts/ios_production_upload.py --upload', steps[-1])
        names = set(re.findall(r'secrets\.([A-Z0-9_]+)', text))
        self.assertEqual(names, set(prod.SIGNING_SECRETS) | set(prod.UPLOAD_SECRETS))

    def test_production_target_only_and_no_key_input(self):
        text = workflow_text()
        self.assertIn('--target=production', text)
        self.assertNotIn('--target=staging', text)
        self.assertNotIn('publishable_key', text)
        self.assertNotIn('YT_STAGING_PUBLISHABLE_KEY', text)
        self.assertIn('(( BUILD_NUMBER >= 4 ))', text)

    def test_no_review_submission_release_or_testers(self):
        text = workflow_text().lower()
        for word in ('submit', 'reviewsubmission', 'appstoreversionsubmission', 'betagroup', 'testers', 'phased'):
            self.assertNotIn(word, text)

    def test_staging_route_unchanged(self):
        s = STAGING_WORKFLOW.read_text(encoding='utf-8')
        self.assertIn("github.ref == 'refs/heads/claude/store-release-prep'", s)
        self.assertIn('scripts/ios_testflight_upload.py --upload', s)
        self.assertNotIn('ios_production_upload', s)


class RequestTests(unittest.TestCase):
    def test_good_request(self):
        r = prod.validate_request(good_env(), CONFIG)
        self.assertEqual((r['sha'], r['build'], r['email_only']), (SHA, '4', True))

    def test_each_condition_refuses(self):
        for key, bad in [('YT_PRODUCTION_APPROVAL', 'UPLOAD_STAGING_ONLY'), ('YT_REVIEWED_SHA', 'c' * 40),
                         ('GITHUB_REF', 'refs/heads/claude/store-release-prep'), ('YT_APPROVED_DISPLAY_NAME', 'other'),
                         ('YT_IOS_EMAIL_ONLY', 'yes'), ('GITHUB_ACTIONS', ''), ('YT_MANUAL_RELEASE_CONFIRMED', 'false'),
                         ('YT_DISTRIBUTION_REVIEWED', 'false'), ('YT_DISTRIBUTION_REVIEWED', ''),
                         ('IOS_BUILD_NUMBER', '3'), ('IOS_BUILD_NUMBER', '0'), ('IOS_BUILD_NUMBER', '04'), ('IOS_BUILD_NUMBER', ''),
                         ('ASC_KEY_ID', 'short'), ('ASC_ISSUER_ID', 'x')]:
            with self.subTest(key=key, value=bad), self.assertRaises(ValueError):
                prod.validate_request(good_env(**{key: bad}), CONFIG)

    def test_unapproved_config_is_refused_before_anything(self):
        for over in ({'displayName': None}, {'publishableKeySha256': None}, {'displayName': 'ゆるいっぽ倶楽部 STG'}):
            with self.subTest(over=over), tempfile.TemporaryDirectory() as d:
                p = Path(d) / 'c.json'
                p.write_text(json.dumps({**CONFIG, **over}), encoding='utf-8')
                with self.assertRaises(ValueError):
                    release.load_config(p)

    def test_repository_config_is_unapproved_or_fully_approved(self):
        repo = json.loads(release.CONFIG.read_text(encoding='utf-8'))
        if repo['displayName'] is None and repo['publishableKeySha256'] is None:
            with self.assertRaises(ValueError):
                release.load_config()
        else:
            self.assertEqual(release.load_config()['displayName'], repo['displayName'])

    def test_main_refuses_without_explicit_upload_and_before_reading_secrets(self):
        env = good_env(IOS_DISTRIBUTION_P12_BASE64='x', ASC_PRIVATE_KEY_P8='y')
        for argv in ([], ['--dry-run'], ['--upload', '--x']):
            with self.subTest(argv=argv), self.assertRaises(ValueError):
                prod.main(argv=argv, env=env)
        self.assertIn('IOS_DISTRIBUTION_P12_BASE64', env)
        self.assertIn('ASC_PRIVATE_KEY_P8', env)
        with tempfile.TemporaryDirectory() as d:
            unapproved = Path(d) / 'c.json'
            unapproved.write_text(json.dumps({**CONFIG, 'displayName': None, 'publishableKeySha256': None}), encoding='utf-8')
            with patch.object(prod.sys, 'platform', 'darwin'), patch.object(release, 'CONFIG', unapproved), \
                 self.assertRaises(ValueError):
                prod.main(argv=['--upload'], env=env)   # an unapproved config refuses before any secret is read
        self.assertIn('IOS_DISTRIBUTION_P12_BASE64', env, 'secrets are not read when a check fails')


class ServerSyncTests(unittest.TestCase):
    def write(self, d, info, config):
        (Path(d) / 'build-info.json').write_text(json.dumps(info), encoding='utf-8')
        (Path(d) / 'native-config.js').write_text('window.YT_NATIVE_CONFIG=Object.freeze(' + json.dumps(config, separators=(',', ':')) + ');',
                                                  encoding='utf-8')

    def test_production_build_must_not_send_server_copies(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(d, {'target': 'production', 'serverSync': False}, {'target': 'production', 'serverSync': False})
            prod.check_server_sync(d)
        for info, config in [({'target': 'production'}, {'serverSync': False}), ({'serverSync': False}, {'target': 'production'}),
                             ({'serverSync': 'false'}, {'serverSync': False}), ({}, {})]:
            with self.subTest(info=info, config=config), tempfile.TemporaryDirectory() as d:
                self.write(d, info, config)
                with self.assertRaises(ValueError):
                    prod.check_server_sync(d)


class UploadTests(unittest.TestCase):
    def test_changed_ipa_never_invokes_apple(self):
        with tempfile.TemporaryDirectory() as d, patch.object(prod.subprocess, 'run') as run:
            ipa = Path(d) / 'test.ipa'
            ipa.write_bytes(b'changed')
            with self.assertRaises(ValueError):
                prod.upload_verified(ipa, 'wrong', 'ABCDEFGHIJ', 'issuer', 'key', d, Path(d) / 'summary')
            run.assert_not_called()

    def test_validate_then_upload_with_system_environment_only(self):
        with tempfile.TemporaryDirectory() as d:
            ipa = Path(d) / 'test.ipa'
            ipa.write_bytes(b'synthetic')
            key = '-----BEGIN PRIVATE KEY-----\nsynthetic\n-----END PRIVATE KEY-----'
            calls = []
            class R:
                returncode = 0
            def fake(args, env, **kw):
                calls.append((args[-1], sorted(env)))
                return R()
            with patch.dict(os.environ, {'IOS_DISTRIBUTION_P12_PASSWORD': 'x', 'PATH': os.environ.get('PATH', '')}), \
                 patch.object(prod.subprocess, 'run', side_effect=fake):
                prod.upload_verified(ipa, hashlib.sha256(b'synthetic').hexdigest(), 'ABCDEFGHIJ', 'issuer', key, d, Path(d) / 'summary')
            self.assertEqual([c[0] for c in calls], ['--validate-app', '--upload-app'])
            for _, names in calls:
                self.assertNotIn('IOS_DISTRIBUTION_P12_PASSWORD', names)
                self.assertTrue(set(names) <= {'PATH', 'HOME', 'TMPDIR', 'DEVELOPER_DIR', 'API_PRIVATE_KEYS_DIR'})
            self.assertIn('No build selection, review submission, release', (Path(d) / 'summary').read_text())


class VersionTests(unittest.TestCase):
    def test_localized_names_from_repository(self):
        with tempfile.TemporaryDirectory() as d:
            names = {'en': 'YuruIppo Club', 'ja': CONFIG['displayName']}
            for lang in names:
                rel = Path(lang + '.lproj') / 'InfoPlist.strings'
                dst = Path(d) / rel
                dst.parent.mkdir()
                dst.write_bytes((ROOT / 'mobile/ios/App/App' / rel).read_bytes())
            prod.localize_names(Path(d), names['ja'])
            for lang, expected in names.items():
                value = (Path(d) / (lang + '.lproj') / 'InfoPlist.strings').read_text(encoding='utf-8')
                self.assertEqual(value.strip(), f'"CFBundleDisplayName" = "{expected}";')

    def test_reject_unexpected_localization(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d) / 'ja.lproj'
            folder.mkdir()
            (folder / 'InfoPlist.strings').write_text('unexpected', encoding='utf-8')
            with self.assertRaises(ValueError):
                prod.localize_names(Path(d), CONFIG['displayName'])


    def test_repository_project_is_version_1_0_1(self):
        prod.check_marketing_version((ROOT / 'mobile/ios/App/App.xcodeproj/project.pbxproj').read_text(encoding='utf-8'))

    def test_other_or_mixed_versions_refuse(self):
        for text in ('MARKETING_VERSION = 1.0;', 'MARKETING_VERSION = 1.1;', 'MARKETING_VERSION = 1.0;\nMARKETING_VERSION = 1.0.1;', 'no version'):
            with self.subTest(text=text), self.assertRaises(ValueError):
                prod.check_marketing_version(text)
        prod.check_exported_version({'CFBundleShortVersionString': '1.0.1'})
        for v in ('1.0', '1.0.0', '1.1', None):
            with self.subTest(v=v), self.assertRaises(ValueError):
                prod.check_exported_version({'CFBundleShortVersionString': v})


class AppleFailureTests(unittest.TestCase):
    def run_upload(self, codes):
        calls = []
        class R:
            def __init__(self, c): self.returncode = c
        it = iter(codes)
        def fake(args, env, **kw):
            calls.append(args[-1])
            return R(next(it))
        with tempfile.TemporaryDirectory() as d:
            ipa = Path(d) / 'test.ipa'
            ipa.write_bytes(b'synthetic')
            key = '-----BEGIN PRIVATE KEY-----\nsynthetic\n-----END PRIVATE KEY-----'
            with patch.object(prod.subprocess, 'run', side_effect=fake), self.assertRaises(ValueError):
                prod.upload_verified(ipa, hashlib.sha256(b'synthetic').hexdigest(), 'ABCDEFGHIJ', 'issuer', key, d, Path(d) / 'summary')
            leftover = list(Path(d).glob('yt-prod-upload-*'))
            summary = (Path(d) / 'summary')
            return calls, leftover, summary.exists()

    def test_validate_failure_never_uploads_and_removes_the_api_key(self):
        calls, leftover, summary = self.run_upload([1])
        self.assertEqual(calls, ['--validate-app'])
        self.assertEqual(leftover, [], 'temporary API key directory removed')
        self.assertFalse(summary, 'no success summary')

    def test_upload_failure_is_not_retried(self):
        calls, leftover, summary = self.run_upload([0, 1])
        self.assertEqual(calls, ['--validate-app', '--upload-app'])
        self.assertEqual(leftover, [])
        self.assertFalse(summary)


STAGING_MANIFEST = ROOT / 'mobile' / release.PRIVACY_IN_PROJECT
PRODUCTION_MANIFEST = release.PRODUCTION_PRIVACY


def load_plist(path):
    import plistlib
    return plistlib.loads(Path(path).read_bytes())


class PrivacyManifestTests(unittest.TestCase):
    def test_repository_manifests_match_their_reviewed_lists(self):
        release.check_privacy_manifest(load_plist(STAGING_MANIFEST), release.STAGING_PRIVACY_TYPES)
        release.check_privacy_manifest(load_plist(PRODUCTION_MANIFEST), release.PRODUCTION_PRIVACY_TYPES)
        self.assertEqual(len(release.PRODUCTION_PRIVACY_TYPES), 9)
        self.assertEqual(len(release.STAGING_PRIVACY_TYPES), 12)

    def test_production_is_a_subset_of_staging_with_app_functionality_only(self):
        self.assertTrue(set(release.PRODUCTION_PRIVACY_TYPES) <= set(release.STAGING_PRIVACY_TYPES))
        removed = {t.replace('NSPrivacyCollectedDataType', '') for t in set(release.STAGING_PRIVACY_TYPES) - set(release.PRODUCTION_PRIVACY_TYPES)}
        self.assertEqual(removed, {'Health', 'GameplayContent', 'EmailsOrTextMessages'})
        for purposes in release.PRODUCTION_PRIVACY_TYPES.values():
            self.assertEqual(purposes, ['NSPrivacyCollectedDataTypePurposeAppFunctionality'])
        self.assertEqual(load_plist(PRODUCTION_MANIFEST)['NSPrivacyAccessedAPITypes'], load_plist(STAGING_MANIFEST)['NSPrivacyAccessedAPITypes'])

    def test_staging_manifest_is_never_accepted_as_production_and_bad_variants_refuse(self):
        with self.assertRaises(ValueError):
            release.check_privacy_manifest(load_plist(STAGING_MANIFEST), release.PRODUCTION_PRIVACY_TYPES)
        good = load_plist(PRODUCTION_MANIFEST)
        def variant(change):
            import copy
            m = copy.deepcopy(good)
            change(m)
            return m
        entry = lambda t, purposes=('NSPrivacyCollectedDataTypePurposeAppFunctionality',), linked=True, tracking=False: {
            'NSPrivacyCollectedDataType': 'NSPrivacyCollectedDataType' + t, 'NSPrivacyCollectedDataTypeLinked': linked,
            'NSPrivacyCollectedDataTypeTracking': tracking, 'NSPrivacyCollectedDataTypePurposes': list(purposes)}
        bads = {
            'tracking': lambda m: m.update(NSPrivacyTracking=True),
            'tracking domain': lambda m: m.update(NSPrivacyTrackingDomains=['example.com']),
            'api reason': lambda m: m.update(NSPrivacyAccessedAPITypes=[]),
            'extra Health': lambda m: m['NSPrivacyCollectedDataTypes'].append(entry('Health')),
            'missing Fitness': lambda m: m.update(NSPrivacyCollectedDataTypes=[e for e in m['NSPrivacyCollectedDataTypes'] if not e['NSPrivacyCollectedDataType'].endswith('Fitness')]),
            'duplicate Name': lambda m: m['NSPrivacyCollectedDataTypes'].append(entry('Name')),
            'analytics purpose': lambda m: m['NSPrivacyCollectedDataTypes'][0]['NSPrivacyCollectedDataTypePurposes'].append('NSPrivacyCollectedDataTypePurposeAnalytics'),
            'not linked': lambda m: m['NSPrivacyCollectedDataTypes'][0].update(NSPrivacyCollectedDataTypeLinked=False),
            'used for tracking': lambda m: m['NSPrivacyCollectedDataTypes'][0].update(NSPrivacyCollectedDataTypeTracking=True),
        }
        release.check_privacy_manifest(good, release.PRODUCTION_PRIVACY_TYPES)
        for name, change in bads.items():
            with self.subTest(name=name), self.assertRaises(ValueError):
                release.check_privacy_manifest(variant(change), release.PRODUCTION_PRIVACY_TYPES)

    def test_exported_app_is_checked_against_the_production_list(self):
        import inspect
        src = inspect.getsource(prod.sign_export_verify)
        self.assertIn("release.check_privacy_manifest(plistlib.loads((app / 'PrivacyInfo.xcprivacy').read_bytes()), release.PRODUCTION_PRIVACY_TYPES)", src)
        self.assertNotIn('STAGING_PRIVACY_TYPES', src)
        main_src = inspect.getsource(prod.main)
        self.assertLess(main_src.index('release.select_production_privacy(mobile)'), main_src.index('env.pop('),
                        'the manifest is selected before any secret is read')

    def test_select_replaces_only_the_reviewed_staging_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            target = Path(d) / release.PRIVACY_IN_PROJECT
            target.parent.mkdir(parents=True)
            target.write_bytes(STAGING_MANIFEST.read_bytes())
            digest = release.select_production_privacy(d)
            self.assertEqual(target.read_bytes(), PRODUCTION_MANIFEST.read_bytes())
            self.assertEqual(digest, hashlib.sha256(PRODUCTION_MANIFEST.read_bytes()).hexdigest())
            with self.assertRaises(ValueError):   # already replaced / not the reviewed staging manifest
                release.select_production_privacy(d)
            self.assertEqual(target.read_bytes(), PRODUCTION_MANIFEST.read_bytes())

    def test_select_refuses_a_changed_production_manifest_and_leaves_the_project_file(self):
        with tempfile.TemporaryDirectory() as d:
            target = Path(d) / release.PRIVACY_IN_PROJECT
            target.parent.mkdir(parents=True)
            target.write_bytes(STAGING_MANIFEST.read_bytes())
            bad = Path(d) / 'bad.xcprivacy'
            bad.write_bytes(STAGING_MANIFEST.read_bytes())   # 12 types where the production list is expected
            with patch.object(release, 'PRODUCTION_PRIVACY', bad), self.assertRaises(ValueError):
                release.select_production_privacy(d)
            self.assertEqual(target.read_bytes(), STAGING_MANIFEST.read_bytes())


class CleanupTests(unittest.TestCase):
    def fixture(self, d):
        mobile = Path(d) / 'mobile'
        (mobile / 'ios/App/App').mkdir(parents=True)
        (mobile / release.PRIVACY_IN_PROJECT).write_bytes(STAGING_MANIFEST.read_bytes())
        (mobile / 'ios/App/App.xcodeproj').mkdir(parents=True)
        (mobile / 'ios/App/App.xcodeproj/project.pbxproj').write_text('MARKETING_VERSION = 1.0.1;\n', encoding='utf-8')
        (mobile / 'ios/App/App/Info.plist').write_text('<key>CFBundleDisplayName</key>\n<string>ゆるいっぽ倶楽部 STG</string>\n', encoding='utf-8')
        for lang, title in prod.display_names(CONFIG['displayName']).items():
            folder = mobile / 'ios/App/App' / (lang + '.lproj')
            folder.mkdir(exist_ok=True)
            (folder / 'InfoPlist.strings').write_text(f'"CFBundleDisplayName" = "{title} STG";\n', encoding='utf-8')
        runner = Path(d) / 'runner'
        runner.mkdir()
        env = good_env(RUNNER_TEMP=str(runner), GITHUB_STEP_SUMMARY=str(Path(d) / 'summary'),
                       IOS_DISTRIBUTION_P12_BASE64='p12', IOS_DISTRIBUTION_P12_PASSWORD='pw', IOS_APPSTORE_PROFILE_BASE64='prof',
                       ASC_PRIVATE_KEY_P8='p8')
        return mobile, runner, env

    def test_exception_after_secrets_cleans_up_and_never_uploads(self):
        with tempfile.TemporaryDirectory() as d:
            mobile, runner, env = self.fixture(d)
            seen = {}
            def failing(mobile_, request, config, secret_values, child_env, root, state):
                seen['child_env'] = set(child_env)
                seen['root'] = root
                (root / 'App.xcarchive').mkdir()
                raise RuntimeError('Tool failed: xcodebuild; private output suppressed')
            cwd = os.getcwd()
            try:
                os.chdir(mobile)
                with patch.object(prod.sys, 'platform', 'darwin'), \
                     patch.object(prod.release, 'load_config', return_value=CONFIG), \
                     patch.object(prod.release, 'check_production_assets'), patch.object(prod, 'check_server_sync'), \
                     patch.object(prod, 'sign_export_verify', side_effect=failing), \
                     patch.object(prod, 'upload_verified') as up, patch.object(prod.subprocess, 'run') as run:
                    with self.assertRaises(RuntimeError):
                        prod.main(argv=['--upload'], env=env)
            finally:
                os.chdir(cwd)
            up.assert_not_called()
            self.assertFalse(seen['root'].exists(), 'temporary signing directory removed after the failure')
            self.assertEqual(list(runner.iterdir()), [])
            for name in prod.SIGNING_SECRETS + prod.UPLOAD_SECRETS:
                self.assertNotIn(name, env, name + ' left in the environment')
                self.assertNotIn(name, seen['child_env'], name + ' passed to tools')
            self.assertIn('ゆるいっぽ倶楽部', (mobile / 'ios/App/App/Info.plist').read_text(encoding='utf-8'))
            self.assertNotIn('STG', (mobile / 'ios/App/App/Info.plist').read_text(encoding='utf-8'))
            self.assertEqual((mobile / release.PRIVACY_IN_PROJECT).read_bytes(), PRODUCTION_MANIFEST.read_bytes(),
                             'the production manifest is in place before signing')

    def test_cleanup_removes_installed_profile_and_restores_keychains(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d) / 'root'
            root.mkdir()
            (root / 'IPA.ipa').write_bytes(b'x')
            installed = Path(d) / 'profile.mobileprovision'
            installed.write_bytes(b'p')
            keychain = root / 'signing.keychain-db'
            keychain.write_bytes(b'k')
            calls = []
            class R:
                returncode = 0
            with patch.object(prod.subprocess, 'run', side_effect=lambda args, **kw: calls.append(args) or R()):
                prod.cleanup({'keychain': keychain, 'installed': installed, 'old_chains': ['login.keychain-db']}, root)
            self.assertFalse(installed.exists())
            self.assertFalse(root.exists())
            self.assertEqual(calls[0][:4], ['security', 'list-keychains', '-d', 'user'])
            self.assertEqual(calls[1][:2], ['security', 'delete-keychain'])


if __name__ == '__main__':
    unittest.main()
