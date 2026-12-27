from pathlib import Path
import plistlib,datetime as dt
import ios_signing_check as a,ios_testflight_upload as u
def reject(fn,*args):
 try: fn(*args)
 except ValueError: return
 raise AssertionError('unexpected pass')
root=Path('step2/ios/App')
info=plistlib.loads((root/'App/Info.plist').read_bytes())
info.update(CFBundleIdentifier='club.yurutore.roomqa',CFBundleVersion='3',CFBundleShortVersionString='1.0.1')
a.check_target(info,{})
for k,v in [('CFBundleVersion','1'),('CFBundleIdentifier','club.yuruippo.transferlab'),('CFBundleShortVersionString','1.0'),('CFBundleURLTypes',[]),('ITSAppUsesNonExemptEncryption',True)]:
 reject(a.check_target,{**info,k:v},{})
for k in ['keychain-access-groups','com.apple.security.application-groups','get-task-allow','com.apple.developer.associated-domains']:
 reject(a.check_target,info,{k:['other']})
a.check_assets(Path('step2/www-ios'))
reject(a.check_target,{**info,'CFBundleVersion':'2'}, {})
team='9S43D53PCM'
p=dict(TeamIdentifier=[team],Platform=['iOS'],DeveloperCertificates=[b'test'],UUID='00000000-0000-0000-0000-000000000000',ExpirationDate=dt.datetime(2030,1,1),Entitlements={'application-identifier':team+'.'+a.APP,'com.apple.developer.team-identifier':team,'get-task-allow':False,'beta-reports-active':True})
a.validate_profile(p)
for k,v in [('TeamIdentifier',['AAAAAAAAAA']),('ExpirationDate',dt.datetime(2000,1,1)),('ProvisionedDevices',[]),('Entitlements',{})]: reject(a.validate_profile,{**p,k:v})
proj=(root/'App.xcodeproj/project.pbxproj').read_text()
assert a.patch_project(proj,team,p['UUID'],'3').count('CODE_SIGN_STYLE = Manual;')==1
reject(a.patch_project,proj.replace('CURRENT_PROJECT_VERSION = 3;', 'CURRENT_PROJECT_VERSION = 4;'),team,p['UUID'],'3')
reject(u.validate_request,{})
print('PASS 16 refusals and positive controls')
