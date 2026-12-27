"""Manual room QA signing validation. No upload; private outputs are removed."""
import base64
import datetime as dt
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

APP = 'club.yurutore.roomqa'
SECRET_NAMES = ('IOS_DISTRIBUTION_P12_BASE64', 'IOS_DISTRIBUTION_P12_PASSWORD',
                'IOS_ROOMQA_PROFILE_BASE64')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_profile(p, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    teams = p.get('TeamIdentifier', [])
    require(len(teams) == 1 and re.fullmatch(r'[A-Z0-9]{10}', teams[0]), 'Invalid team')
    team = teams[0]
    require(team=='9S43D53PCM','Wrong team')
    e = p.get('Entitlements', {})
    require(e.get('application-identifier') == team + '.' + APP, 'Wrong app identifier')
    require(e.get('com.apple.developer.team-identifier') == team, 'Wrong team entitlement')
    require('iOS' in p.get('Platform', []), 'Not an iOS profile')
    require(re.fullmatch(r'[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', p.get('UUID', '')) is not None, 'Invalid UUID')
    expiry = p.get('ExpirationDate')
    require(isinstance(expiry, dt.datetime), 'Invalid expiry')
    require(expiry.replace(tzinfo=dt.timezone.utc) > now, 'Expired profile')
    require(e.get('get-task-allow') is False, 'Debug profile refused')
    require(e.get('beta-reports-active') is True, 'Not an App Store profile')
    require('ProvisionedDevices' not in p and 'ProvisionsAllDevices' not in p,
            'Ad hoc/development/enterprise profile refused')
    certs = p.get('DeveloperCertificates', [])
    require(certs and all(isinstance(c, bytes) and c for c in certs), 'Missing certificates')
    return team


EXPECTED = {'account-deletion/index.html': '5b22e94a31316d66edd5e5b10783d7fc0278dead91d204164e415d9d253b533b', 'app.bundle.js': '71ff9d2b6e464ec0434068188ff41188caab9f13d9a3bad4946348f1c94b7fa4', 'assets/onboarding/panjiro_onboarding_room.png': '1f701c35f10d7df4dd06cc9bd2e7414ed4f6cfc6df5d89dae60afc1954c433c8', 'assets/onboarding/panjiro_onboarding_room.webp': 'bda51dd83d87daab6e07486702f9a8e626e65cbf8704d115ebc6b1b793c8074e', 'assets/onboarding/panjiro_onboarding_talk.png': 'bec6be3eea333f03e169b71845b61ada646b29b626644bba5ececb841f42443d', 'assets/onboarding/panjiro_onboarding_talk.webp': '06c449c3177ae3dd764671c429c68fe10700bb9515065c7eac7865343a9126dc', 'assets/onboarding/panjiro_onboarding_welcome.png': '752933d6844066a70a8ba92c2194d9d746eae46a8758e71a95a1cc6d463c2d0d', 'assets/onboarding/panjiro_onboarding_welcome.webp': '3cea13328f323d67a259104166d8681881749daedee90f08cecece29d51c19e0', 'assets/panda-room/v30/manifest.json': 'f1ec3046805f1d041b9fbbdd5d0ada1d510c7fd09ef5ee7cc96b30cc312bfa5b', 'assets/panda-room/v30/panda30_happy.webp': 'ea283eb4d48046e91433ab43c5d5c3c2e3592dcc6165e45863f28cab21901bad', 'assets/panda-room/v30/panda30_normal.webp': 'e02e1d9a6958c4f32b95932f3fe2a22d90d4dfc1392f66add2cf822eb4a38c9a', 'assets/panda-room/v30/panda30_ramen.webp': '108ef101719fa4dc5e5a4e85b53387a8c1bc5f4a2e85c51989f2ac0e3efbd4e9', 'assets/panda-room/v30/panda30_sleepy.webp': '3974479b12587895d36b9d728945e12f47554cc0c02ca4e354797ab226b147e7', 'assets/panda-room/v30/room30_base.webp': '43da273b20373f50ca01bb804114dc2300d95bec3ab147978381b95cc74e31d3', 'assets/panda-room/v30/room30_rug.webp': '7c66423df6945df1893217882e7f42e118c7bb6cc8ad2decf022ac8e03a5b646', 'assets/panda-room/v30/room30_table.webp': 'e5bd457097343e2a95e7634e8878f6725df6e377039d41ecf641c2e09a126527', 'assets/panda-room/v30/room30_window_deepnight.webp': '243cdb8716ff3282c450506b3a750ac723f31106e4d54049fb417d8ddf7fd6d4', 'assets/panda-room/v30/room30_window_evening.webp': 'f7165edab435d1b5073e9a6ead7db98eb16c526bda3d8aebc64dd8e8c564f8d6', 'assets/panda-room/v30/room30_window_night.webp': '4b8e7003f0613b6a8dfb2ecd15f08c2d66ee8203938983fbf901e6673a898a03', 'assets/panda-room/v30/room30_zabuton.webp': '0a0c2a28d33a5d928dd8cb7db39fd100a33b9f8fa0a81db3230b5cd32d316104', 'assets/panda-room/v38/pj38_happy.webp': '57bcb7bea2d73fd7eb7c5eda14cac31085a229892ab71036002bdab287ed5dbe', 'assets/panda-room/v38/pj38_normal.webp': 'cf49c190c91a8ad63dfe27363b095e6f22153cb2eb156996b0bed529e858ae00', 'assets/panda-room/v38/pj38_ramen.webp': 'b59397f7587bdac30c40975ac66fb521f6485ffd90fca51d7b7a6c96b9c18180', 'assets/panda-room/v38/pj38_sleepy.webp': '55cae4bcfa5b70933b7cd388fa50525de6d0cdb47f72e5767c711817e179642d', 'assets/panda-room/v41/r41_buddy_crab.webp': 'fdb228814f356fe617652efc3f1a36e3c129bc93d3ede7f59d3683184da12ef8', 'assets/panda-room/v41/r41_buddy_croc.webp': 'a411cfa859f085b1f04c741ac3b37a86f39c55ffde4c3b77a1dd3ede13bf19a1', 'assets/panda-room/v41/r41_buddy_panda.webp': 'a2ebb0483acf6b8eaf505507cf410b7da69947d1cbcbc084bd4645966b6aa7e1', 'assets/panda-room/v41/r41_charm.webp': 'b5d73f3d1f5e4b6f70160194791cc242ff5b6e28b847d0fbe1d675a7dc7f3a97', 'assets/panda-room/v41/r41_clock.webp': '76f067eaa0ce9d9ed3c8e2d2dbace311d5a51ea8ec61bd08b9c60ae0280fbf92', 'assets/panda-room/v41/r41_cushion.webp': 'cc31e8d6fcbdf878f09d73463f753129bc5f576ca58eb03242798712c2a24f69', 'assets/panda-room/v41/r41_desklight.webp': 'a70d66ee7dca3e1212c8490f3140d61d3a7e684f8817a740cf220c76bd9170f9', 'assets/panda-room/v41/r41_floorlamp.webp': '181f36f28e3fd300412231afe3987040b9082011ce55b7730876c34b4c5979b9', 'assets/panda-room/v41/r41_garland.webp': 'cc5d535f6f71974df7945b9427b4e4daaf7ed1c26a7f57a57b8df3d75e216725', 'assets/panda-room/v41/r41_gymcorner.webp': '9ad24fc32d24aeb06cd455f8df0b0def1e850e2a8cc35dcea51167ddfe4120ff', 'assets/panda-room/v41/r41_lampglow.webp': 'ba7a694e51f040934bbd52fb793f9a2b46c5efa9ce135af6f6cf966f9c6026fa', 'assets/panda-room/v41/r41_moonlamp.webp': 'f51ea0416e3939fe8e1828c5b6b2fc67967df4ecab82a7db74e1e31381dfd809', 'assets/panda-room/v41/r41_mug.webp': '0b396f9a319984c2e59af8f3354a4be59a64a3b1ab42bd48b84bdbe3a84821f0', 'assets/panda-room/v41/r41_neon.webp': '68cf7bafd137223bcd7be8488e3ac92d0f3df2b88993364b6a2fef27f799d364', 'assets/panda-room/v41/r41_photoframe.webp': '9c160b3356ecdd3e46cf4baa22b56ecd6faedb616600ecb05a7766af65cdc332', 'assets/panda-room/v41/r41_plant_a.webp': 'e61ca98fdfc9e99ce41894e038fbd1fbd924c236150a4e99cb1040b7a6fa8f71', 'assets/panda-room/v41/r41_plant_b.webp': 'b2e3fc6adcca6146317e7b9b3e0891b17322b104fed50abe4462e2eca2641a72', 'assets/panda-room/v41/r41_poster.webp': '10e55fa0d549dcc1846ee65fe9b437c37df4ec9894b85afdbbdb83c322337ed6', 'assets/panda-room/v41/r41_ramen_corner.webp': 'a72ec5d96ddfcb5ae074684df68cda5c33ad8bd2934583f70b35efd14a339b0b', 'assets/panda-room/v41/r41_rug_b.webp': '5de421edaaa07c52d1cd875ea30a56e9aed44c835369a1677541ecd1c528e776', 'assets/panda-room/v41/r41_rug_c.webp': 'f15d06111d4b255389551a6ea111edc211e706756223a320ec9f5844b6603b5b', 'assets/panda-room/v41/r41_shelf_a.webp': '212e873a566711dcd26ad7ce954481cd931a23d2f26b333afaacb936d24bc06f', 'assets/panda-room/v41/r41_shelf_b.webp': '2c913009b50fe2d655be0e6994355384423147e8f26001fa994c7b5464c0d815', 'assets/panda-room/v41/r41_shelf_c.webp': '60f7f6a5c8112c8be1832b54af4a9890b9998e454a3067632c5048111e6cd7dc', 'assets/panda-room/v41/r41_slippers.webp': 'dc8b5607ed27a82c0c68924ef19de606fca88cacfcfe49e1f41ab44c5b9b9190', 'assets/panda-room/v41/r41_sofa_a.webp': 'f147fbc1feaa3babbb085a64978f534b141369e1a811c63a1b8c0e0d48bfdef3', 'assets/panda-room/v41/r41_sofa_b.webp': 'ab0c6dcb666a3aebec24be3641fd6bc6fe51a6bca3c149103549e831f772520a', 'assets/panda-room/v41/r41_sofa_c.webp': 'd7b8fb0f0ea83ffe0c5acc8fd614539ab1298bfc603ebdd277bd36baed7c3d52', 'assets/panda-room/v41/r41_storage_a.webp': 'f670ace7b367feec523c269f3e3380109751c5c50483e15dd7e0e7d4721d0e1f', 'assets/panda-room/v41/r41_storage_b.webp': '663fbd1d7b340bbeea207eac2d8eff51c0086fdaf0a95ca4bd00740182be5724', 'assets/panda-room/v41/r41_storage_c.webp': '113bbd6138bf789e08e150ee671bf47574c51d4bc69243ba82dd14fc0cb2b605', 'assets/panda-room/v41/r41_tissue.webp': '184002c77fed9f1bb105fe79f062d9bc29e058337eaa610f6f99f4fc1e355ed9', 'assets/panda-room/v41/r41_wallshelf.webp': 'feb3169b1b9223f4c368b8dbc72c13cd2c8f40619c00d1e51f17d7eb4dca3fd2', 'assets/panda-room/v42/panda42_beer.webp': '2eea813fb84e001ecb422a97916d996e701d87a6e6356eab708ef3508476c0b3', 'assets/panda-room/v42/panda42_eat.webp': 'e98162cf2324b92fa9546e5936de017ad76ede9398ea5b65272239ed1fd4dc3a', 'assets/panda-room/v42/panda42_normal.webp': '19c759b6debbe61471004aae9282c7165493b167597e1cca0753c944ce8a8573', 'assets/panda-room/v42/panda42_pizza.webp': '8f621ddb170a9e2faee45eb48e03a25a14a593608afed5a1b3ddbb8c8733122c', 'assets/panda-room/v42/panda42_relax_floor.webp': '082bb9f66c46f6f8b7209ce71feb436295e1022af80319574d487ffa0888b08b', 'assets/panda-room/v42/panda42_sofa.webp': '71c36a68325b5ad8c958741180de52c79098665ec8518c003e3cb2c94d9c3088', 'assets/panda-room/v42/panda42_window.webp': '012704ea2d07d84896936b189e0ec5304d26ae002a84fc3527c73cf885a7a2e7', 'assets/panda-room/v42/panda42_workout.webp': '23257a0b9645b66b689a06e12b027f81e63f97d81369ce4718c2fd02d2542f10', 'assets/panda-room/v47/01_panjiro_room_normal.webp': '96f1b77ad5bfbc257e392be19935422eb65270496889f63bb852ce6058c0e639', 'assets/panda-room/v47/02_panjiro_room_side.webp': 'adbe2dffba2887df76f98ddffeaec9ae322e4bdc7b10b5cc11ebde12583df864', 'assets/panda-room/v47/03_panjiro_room_back.webp': '02024835cfcf13df69dbc08f94eaba3a65de9b5e7065f2f134227199412a6e60', 'assets/panda-room/v47/04_panjiro_room_sit.webp': 'd55a7adf94e929374a05ef49076ab50ca626403bc701aeb9aa6fd964ea00c52d', 'assets/panda-room/v47/05_panjiro_room_mug.webp': 'bae76cc22459e4d169e5a5406b05d7c77adf75b06d02cdc0d2f63310c5b65eca', 'assets/panda-room/v47/06_panjiro_room_phone.webp': '2029c5463f444e5458238effd7e5e4e5093a99f08068606575c34a0edd47c08a', 'assets/panda-room/v47/07_panjiro_room_goron.webp': '065fbf795fc22c02897492c2f5c13c3cd534173fec6e03dceff12121940543f6', 'assets/panda-room/v47/08_panjiro_room_drowsy.webp': '5bd0557d99577b999874206529ec59cac98beadf53c7e290ebf6eb19408b29de', 'assets/panda-room/v47/09_panjiro_room_sleep.webp': '5c63c5cc9ae5d8a3218de84717577447d74be0a4ea73cc1c87a842d2603cf454', 'assets/panda-room/v47/10_panjiro_room_stretch.webp': 'dd1585d990d7dfde14897c6dc356c79e30aab38fe4f714165dbbed81441fee61', 'assets/panda-room/v47/11_panjiro_room_window.webp': 'f8b4148ed90034176f90477b8fcbb61878145c0a0e59e7a580c810a363554411', 'assets/panda-room/v47/12_panjiro_training.webp': 'f4bc242765e234aa7e7b793f2fa696c0aa4b58cdbc3fed4d743cc171c0d8c034', 'assets/panda-room/v47/13_panjiro_room_question.webp': 'ce2ff5412943c96439654ad8ec5198af9e44cfe7411715e23b002acdc9c305cc', 'assets/panda-room/v47/14_panjiro_room_cheer.webp': 'd121fcdfb216183bd119ca846d7d3401394c067acf560281e6ebca7f8b4b47d7', 'assets/panda-room/v47/15_panjiro_room_ramen.webp': 'bedde571ead9f8eb6552d4066bb33dee844321a2a35d66ab23873deaf85ecef8', 'assets/panda-room/v47/duo.png': 'c8ebe22fd72410c64f323f05e9c2e7c7e0a6d53425908b21e08b1e506538fe2f', 'assets/panda-room/v47/reading.png': '595a3e5f24ee65e55fe52e79398e73554aba3552c5c8f5a15da8bcb0bf66d708', 'assets/panda-room/v47/rest.png': '5e5ebe42e5ceb7666705496874c0a0cf1e2d35c25c2112b56555fff1452b17e1', 'assets/panda-room/v51/pj51_guts.webp': '5c5983c905a1c91f08184720ad23dc9611d1a3fa757cf1f4d400a4f8deccfb13', 'assets/panda-room/v51/pj51_happy.webp': '47a5d23f3d0d6896c965fd9fe1f7c86afa37aa32a9c0d8da48a4b3f2825cd95a', 'assets/panda-room/v51/pj51_normal.webp': 'fcb413078d7d29e31e56407647adbc7831d831fe87586ddc19d985594f5d8aa5', 'assets/panda-room/v51/pj51_ramen.webp': 'af99c1429195a821d1a9cb967cde00bc5d11be527078ec9d4e6fd7f0e072fa56', 'assets/panda-room/v51/pj51_sleepy.webp': '767a3f70a8d46b4084ec741dc4499465192cbd3a765af4879b8fc73de4dda654', 'assets/panda-room/v51/pj51_stretch.webp': '19a10fcef4ecb04f09394fc9e6683522d89b4c197da64512cf27a212a1a0a0b2', 'assets/welcome/welcome_panjiro_v2.png': 'c7aafff898be94fa4452515d5e624fedd085d779fbbb4013b33b44c472eebfbf', 'assets/welcome/welcome_panjiro_v2.webp': 'df2b02e01f905f437e4733d9d5ebd5cb7acd70099e46f110a54e06bd3574ae28', 'build-info.json': '62240345eaa0d5bcb1844050ee5127c75c03997a9b2b8edd858aa899895fd1f6', 'community-guidelines/index.html': '1b2ed2b884c7e17587fa2b0c79394f37d66d0d7da9c4f6d876aaed06be1d4f97', 'contact/index.html': '13bee34191ae17992094378939c149ef2d8328a8b836d7d44fb1e3fd34466f44', 'images/friends.png': 'c32f8856e2b7530e6649731c05aa28a3f2e03751a6afd4cdc2aacaa13f119ac5', 'images/group-a.png': '3528bf9e97bd221a43c6a2f1f2e4ddff378d9f237b9a0727ca747e75d843b406', 'images/group-b.png': '16e6db664fb579bc2e29875e0e2f887f7f8150b1ee216a07ded7c425cfacc63c', 'images/panda_header.jpg': 'b3b7cbd765f3359c9661cbb702345c8a0c66f6221c21d780c72104d301f44d4e', 'images/panda_header_textfree.jpg': 'ea2945c4cc2380517f1499bdc15cb887b4850785065e376073b38ab4255ed545', 'images/panda_room_v3_world.png': 'ec1ba8387d89b867bf44b8a987b451e3a38445bf6ff4d542f5813aa0f7613ee0', 'images/toast.png': 'df60795ba231bdde7d6af1216e1e99000ddce9ea6fe808730cc426093c1601a9', 'images/welcome_panda_food.png': '5e4a78cba6baae285fc48d5c0dfb1c40323d1d5be58b43334e59103210ade656', 'images/welcome_panda_food_clean.png': 'd5917394d866f38d4260d87870bfc170adde105f74a95ac8b9d493e1ad09ff0f', 'index.html': '329f6f9a9db73c6803a779395679e503d2638744d8047bbf384ef2d5c7d34e3c', 'legal/legal.css': '0496a98b36f7e62584bb55006f555cf78248a5567e57257846adf6618befdb30', 'legal/legal.js': '25f199da6078147f8135cd1e36f7b022a7835cad98aea2ff10f68b588513a4ea', 'native-bridge.js': '99a7667ee57a9f7d7e40b3ea985efb6606b1f324524c28a8f3f0d5e85a36a3e1', 'native-config.js': '271f8337693ebd14ac378a2d385b36fa8e0350f993a9a148e1c0c4561bc19b3e', 'native-storage.js': 'e43d2756c90c43aae406eadad9ad8abc93b6f28df5ad4613e929d5796542ccba', 'panda_header.jpg': 'fbcf8cf0316431940921324fefcc6dbc8e0301360b06d61dbf308dfb0583c550', 'panda_room_v3_world.png': 'ec1ba8387d89b867bf44b8a987b451e3a38445bf6ff4d542f5813aa0f7613ee0', 'privacy/index.html': '92587e71a91ccd84738dedf60cc6f0661764f72c9c51f7d2388067ca51e55653', 'room-sprites.js': 'd371e81325b390a6d4da143c1bc6f13f27ecc23845566b51a4d4c5d4c42d9f51', 'room_bg_v29_base.png': '5cbf3704783dd679223bf653bd3ed159885eb9a06dd4f774184753b9f55ed093', 'style.css': '849ff8f716c48c78b96dbcbcfaf2b2447c0da9ef9260a2620ad37ab537a8e64a', 'terms/index.html': '6d07d9134bcc53b405cc8fe440cce48f1bbb696620e1348357b2b4a9bd6abcf0', 'vendor/capacitor-app.js': 'e86ea6cda4792b7cc4e535a4a7166ed1ec7666f71001226b596c309a2fd31970', 'vendor/capacitor-browser.js': '14c2ff7127af8e478400d2339834778f23e100852f943b89ae38e6531eb2955e', 'vendor/capacitor-secure-storage.js': '3cf9dbd2091b07469f9cd417df5e40f8bc38b4f267129790bdad16fb17c6325a', 'vendor/capacitor.js': '3333389c8cccd266c26399aaf7fc2a695c110684dd6340aea47935416be86a0c', 'vendor/react-dom.production.min.js': '35f4f974f4b2bcd44da73963347f8952e341f83909e4498227d4e26b98f66f0d', 'vendor/react.production.min.js': 'd949f1c3687aedadcedac85261865f29b17cd273997e7f6b2bfc53b2f9d4c4dd', 'vendor/supabase.js': 'ee3be8de192b97cb1d73d1e95d6b82bb1f6b658c0f97c4ef757fc331996ed3d3', 'welcome_panda_food.png': '5e4a78cba6baae285fc48d5c0dfb1c40323d1d5be58b43334e59103210ade656', 'welcome_panda_food_clean.png': 'd5917394d866f38d4260d87870bfc170adde105f74a95ac8b9d493e1ad09ff0f'}
def check_assets(public):
    actual={}
    for path in public.rglob('*'):
        require(not path.is_symlink(),'Unexpected link')
        if path.is_file():
            actual[path.relative_to(public).as_posix()]=hashlib.sha256(path.read_bytes()).hexdigest()
    require(len(actual)==125 and actual==EXPECTED,'Content mismatch')

def check_target(info,ent):
    require(info.get('CFBundleIdentifier')==APP and info.get('CFBundleVersion')=='3'
            and info.get('CFBundleShortVersionString')=='1.0.1'
            and info.get('CFBundleDisplayName')=='ゆるいっぽ倶楽部 ROOM QA 3','Wrong target')
    require(info.get('ITSAppUsesNonExemptEncryption') is False,'Encryption declaration changed')
    require(info.get('CFBundleURLTypes')==[{'CFBundleURLName':'auth-callback','CFBundleURLSchemes':[APP]}],'Unexpected scheme')
    require(not any(ent.get(k) for k in ['com.apple.security.application-groups','com.apple.developer.associated-domains','get-task-allow']),'Unexpected access')
    require(all(v=='9S43D53PCM.'+APP for v in ent.get('keychain-access-groups',[])),'Keychain sharing')

def patch_project(text, team, uuid, build):
    require(re.fullmatch(r'[1-9][0-9]{0,8}', build) is not None, 'Invalid build number')
    # Change only App target Release settings in the disposable checkout, not SPM targets.
    pattern = r'(504EC3181FED79650016851F /\* Release \*/ = \{.*?buildSettings = \{)(.*?)(\n\t\t\t\};)'
    matches = list(re.finditer(pattern, text, re.S))
    require(len(matches) == 1, 'App Release target changed; review required')
    m = matches[0]
    settings = m[2]
    require('CODE_SIGN_STYLE = Automatic;' in settings, 'Unexpected signing settings')
    require('CURRENT_PROJECT_VERSION = 3;' in settings, 'Unexpected base build number')
    settings = settings.replace('CODE_SIGN_STYLE = Automatic;',
        'CODE_SIGN_STYLE = Manual;\n'
        f'\t\t\t\tDEVELOPMENT_TEAM = {team};\n'
        '\t\t\t\tCODE_SIGN_IDENTITY = "Apple Distribution";\n'
        f'\t\t\t\tPROVISIONING_PROFILE_SPECIFIER = "{uuid}";')
    settings = settings.replace('CURRENT_PROJECT_VERSION = 3;', f'CURRENT_PROJECT_VERSION = {build};')
    return text[:m.start(2)] + settings + text[m.end(2):]


def run(args, env, **kwargs):
    # Never print child output or argv: keychain commands carry sensitive arguments.
    result = subprocess.run([str(a) for a in args], env=env, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, **kwargs)
    if result.returncode:
        raise RuntimeError('Tool failed: ' + Path(str(args[0])).name + '; private output suppressed')
    return result.stdout


def main(verified_ipa_callback=None):
    require(sys.platform == 'darwin' and os.environ.get('GITHUB_ACTIONS') == 'true',
            'GitHub-hosted macOS runner required')
    require(os.environ.get('GITHUB_REF') == 'refs/heads/qa/room-update-1226', 'Wrong branch')
    build = os.environ['IOS_BUILD_NUMBER']
    require(re.fullmatch(r'[1-9][0-9]{0,8}', build) is not None, 'Invalid build number')

    require(build=='3' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1','Only first build attempt')
    check_assets(Path('www-ios'))
    check_assets(Path('ios/App/App/public'))
    secret_values = {name: os.environ.pop(name) for name in SECRET_NAMES}
    require(all(secret_values.values()), 'Signing secrets missing')
    child_env = dict(os.environ)
    child_env.pop('YT_STAGING_PUBLISHABLE_KEY', None)
    mobile = Path.cwd()
    root = Path(tempfile.mkdtemp(prefix='yt-sign-', dir=os.environ['RUNNER_TEMP']))
    os.chmod(root, 0o700)
    keychain = root / 'signing.keychain-db'
    installed = None
    old_chains = None
    try:
        print('Validating provisioning profile.', flush=True)
        p12 = root / 'distribution.p12'
        profile = root / 'profile.mobileprovision'
        p12.write_bytes(base64.b64decode(secret_values[SECRET_NAMES[0]].strip(), validate=True))
        profile.write_bytes(base64.b64decode(secret_values[SECRET_NAMES[2]].strip(), validate=True))

        require(hashlib.sha256(profile.read_bytes()).hexdigest()==os.environ['ROOM_PROFILE_SHA256'],'Unexpected room QA profile')
        p = plistlib.loads(run(['security', 'cms', '-D', '-i', profile], child_env))
        team = validate_profile(p)

        require(team=='9S43D53PCM','Unexpected team')
        uuid = p['UUID']
        password = secret_values[SECRET_NAMES[1]].strip()
        secret_values.clear()
        kc_password = secrets.token_urlsafe(32)
        run(['security', 'create-keychain', '-p', kc_password, keychain], child_env)
        run(['security', 'set-keychain-settings', '-lut', '3600', keychain], child_env)
        run(['security', 'unlock-keychain', '-p', kc_password, keychain], child_env)
        run(['security', 'import', p12, '-P', password, '-k', keychain,
             '-T', '/usr/bin/codesign', '-T', '/usr/bin/security'], child_env)
        password = None
        p12.unlink()
        run(['security', 'set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:',
             '-s', '-k', kc_password, keychain], child_env)
        identities = run(['security', 'find-identity', '-v', '-p', 'codesigning', keychain], child_env).decode()
        valid = [hashlib.sha1(c).hexdigest().upper() for c in p['DeveloperCertificates']]
        require(any(fp in identities for fp in valid), 'Profile certificate/private key not valid')
        profile_dir = Path.home() / 'Library/MobileDevice/Provisioning Profiles'
        profile_dir.mkdir(parents=True, exist_ok=True)
        destination = profile_dir / (uuid + '.mobileprovision')
        require(not destination.exists(), 'Profile already installed; refusing overwrite')
        installed = destination
        shutil.copyfile(profile, installed)
        project = mobile / 'ios/App/App.xcodeproj/project.pbxproj'
        project.write_text(patch_project(project.read_text(), team, uuid, build))
        options = dict(method='app-store-connect', destination='export', teamID=team,
                       signingStyle='manual', signingCertificate='Apple Distribution',
                       manageAppVersionAndBuildNumber=False,
                       provisioningProfiles={APP: uuid})
        export_options = root / 'ExportOptions.plist'
        export_options.write_bytes(plistlib.dumps(options))
        # Include only this job's keychain plus Apple's existing login/system chains for export.
        old_chains = re.findall(r'"([^"]+)"', run(['security', 'list-keychains', '-d', 'user'], child_env).decode())
        run(['security', 'list-keychains', '-d', 'user', '-s', keychain, *old_chains], child_env)
        archive = root / 'App.xcarchive'
        print('Archiving signed room QA app; logs remain private.', flush=True)
        run(['xcodebuild', '-project', mobile / 'ios/App/App.xcodeproj', '-scheme', 'App',
             '-configuration', 'Release', '-destination', 'generic/platform=iOS',
             '-derivedDataPath', root / 'dd', '-archivePath', archive,
             'OTHER_CODE_SIGN_FLAGS=--keychain ' + str(keychain), 'archive'], child_env)
        print('Exporting App Store-format IPA without uploading.', flush=True)
        run(['xcodebuild', '-exportArchive', '-archivePath', archive,
             '-exportPath', root / 'export', '-exportOptionsPlist', export_options], child_env)
        ipas = list((root / 'export').glob('*.ipa'))
        require(len(ipas) == 1, 'Expected exactly one IPA')
        unpack = root / 'unpacked'
        with zipfile.ZipFile(ipas[0]) as z:
            for name in z.namelist():
                require(not name.startswith('/') and '..' not in Path(name).parts, 'Unsafe IPA path')
            z.extractall(unpack)
        apps = list((unpack / 'Payload').glob('*.app'))
        require(len(apps) == 1, 'Expected exactly one app')
        app = apps[0]
        print('Verifying exported code signature.', flush=True)
        run(['codesign', '--verify', '--deep', '--strict', app], child_env)
        print('Inspecting signed entitlements.', flush=True)
        ent = plistlib.loads(run(['codesign', '-d', '--entitlements', ':-', app], child_env))
        require(ent.get('application-identifier') == team + '.' + APP
                and ent.get('com.apple.developer.team-identifier') == team
                and ent.get('get-task-allow', False) is False, 'Wrong signed entitlements')
        embedded = plistlib.loads(run(['security', 'cms', '-D', '-i', app / 'embedded.mobileprovision'], child_env))
        require(validate_profile(embedded) == team and embedded['UUID'] == uuid, 'Wrong embedded profile')
        prefix = root / 'leaf'
        print('Extracting signing certificate for comparison.', flush=True)
        # Optional long-option values must use =; otherwise prefix is a code path.
        run(['codesign', '-d', '--extract-certificates=' + str(prefix), app], child_env)
        require(Path(str(prefix) + '0').read_bytes() in p['DeveloperCertificates'], 'Wrong signing certificate')
        info = plistlib.loads((app / 'Info.plist').read_bytes())
        require(info.get('CFBundleIdentifier') == APP and info.get('CFBundleVersion') == build,
                'Wrong exported app ID/build')

        check_target(info,ent)
        from room_ios2_package import inspect_ipa
        inspect_ipa(ipas[0],ent)
        require(not (app/'PlugIns').exists(),'Unexpected extensions')
        check_assets(app/'public')
        require(json.loads((app/'capacitor.config.json').read_text())==json.loads(Path('ios/App/App/capacitor.config.json').read_text()),'Configuration mismatch')
        privacy = plistlib.loads((app / 'PrivacyInfo.xcprivacy').read_bytes())
        require(privacy.get('NSPrivacyTracking') is False, 'Unexpected privacy tracking')
        require(any(x.get('NSPrivacyAccessedAPIType') == 'NSPrivacyAccessedAPICategoryFileTimestamp'
                    and 'C617.1' in x.get('NSPrivacyAccessedAPITypeReasons', [])
                    for x in privacy.get('NSPrivacyAccessedAPITypes', [])), 'Missing timestamp privacy reason')
        digest = hashlib.sha256(ipas[0].read_bytes()).hexdigest()
        summary = ('iOS room QA signing/export verification passed.\n\n'
                   f'Commit: {os.environ["GITHUB_SHA"]}\n\nBuild: {build}\n\nIPA SHA256: {digest}\n\n'
                   + ('No upload or distribution.\n' if verified_ipa_callback is None
                      else 'Upload outcome is reported separately below.\n')
                   + 'IPA and signing files removed when this job finishes.\n')
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write(summary)
        print('Signature, profile, ID, room QA assets and privacy checks passed.')
        if verified_ipa_callback is not None:
            verified_ipa_callback(ipas[0], digest)
    finally:
        if old_chains is not None:
            subprocess.run(['security', 'list-keychains', '-d', 'user', '-s', *old_chains],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if keychain.exists():
            result = subprocess.run(['security', 'delete-keychain', str(keychain)],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if result.returncode:
                print('Keychain cleanup failed; hosted runner teardown required.', file=sys.stderr)
        if installed and installed.exists():
            installed.unlink()
        shutil.rmtree(root)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # No traceback/locals or private tool output in public job logs.
        print('Signing check failed: ' + (str(error) if isinstance(error, (ValueError, RuntimeError))
              else type(error).__name__), file=sys.stderr)
        sys.exit(1)
