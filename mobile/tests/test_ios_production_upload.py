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
CONFIG = {'appId': release.APP, 'supabaseRef': release.PRODUCTION_REF, 'displayName': 'ゆるトレ倶楽部', 'publishableKeySha256': KEY_SHA}


def good_env(**over):
    env = dict(YT_PRODUCTION_APPROVAL=release.APPROVAL, YT_REVIEWED_SHA=SHA, GITHUB_SHA=SHA, GITHUB_REF=release.RELEASE_BRANCH,
               YT_APPROVED_DISPLAY_NAME='ゆるトレ倶楽部', YT_IOS_EMAIL_ONLY='true', GITHUB_ACTIONS='true',
               YT_MANUAL_RELEASE_CONFIRMED='true', IOS_BUILD_NUMBER='4', ASC_KEY_ID='ABCDEFGHIJ',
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
                     "inputs.approval == 'RELEASE_PRODUCTION_ONLY'", 'inputs.manual_release_confirmed'):
            self.assertIn(part, guard)
        self.assertEqual(re.findall(r'\n    environment: (\S+)\n', text), ['ios-production'])
        self.assertIn('\npermissions:\n  contents: read\n', text)
        self.assertEqual(len(re.findall(r'(?m)^  [a-z-]+:\n    if:', text)), 1, 'exactly one guarded job')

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
                         ('IOS_BUILD_NUMBER', '3'), ('IOS_BUILD_NUMBER', '0'), ('IOS_BUILD_NUMBER', '04'), ('IOS_BUILD_NUMBER', ''),
                         ('ASC_KEY_ID', 'short'), ('ASC_ISSUER_ID', 'x')]:
            with self.subTest(key=key, value=bad), self.assertRaises(ValueError):
                prod.validate_request(good_env(**{key: bad}), CONFIG)

    def test_unapproved_config_is_refused_before_anything(self):
        for over in ({'displayName': None}, {'publishableKeySha256': None}, {'displayName': 'ゆるトレ倶楽部 STG'}):
            with self.subTest(over=over), tempfile.TemporaryDirectory() as d:
                p = Path(d) / 'c.json'
                p.write_text(json.dumps({**CONFIG, **over}), encoding='utf-8')
                with self.assertRaises(ValueError):
                    release.load_config(p)

    def test_repository_config_still_refuses(self):
        with self.assertRaises(ValueError):
            release.load_config()

    def test_main_refuses_without_explicit_upload_and_before_reading_secrets(self):
        env = good_env(IOS_DISTRIBUTION_P12_BASE64='x', ASC_PRIVATE_KEY_P8='y')
        for argv in ([], ['--dry-run'], ['--upload', '--x']):
            with self.subTest(argv=argv), self.assertRaises(ValueError):
                prod.main(argv=argv, env=env)
        self.assertIn('IOS_DISTRIBUTION_P12_BASE64', env)
        self.assertIn('ASC_PRIVATE_KEY_P8', env)
        with patch.object(prod.sys, 'platform', 'darwin'), self.assertRaises(ValueError):
            prod.main(argv=['--upload'], env=env)   # repository config is not approved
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


if __name__ == '__main__':
    unittest.main()
