"""Package an existing Mossvale Town web build with the Android SDK and release signer."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

here = Path(__file__).resolve().parent
dist = here.parent / 'dist'
sdk = Path(os.environ.get('ANDROID_HOME', Path.home() / 'Library/Android/sdk'))
tools = sdk / 'build-tools' / os.environ.get('ANDROID_BUILD_TOOLS', '36.0.0')
jar = sdk / 'platforms' / os.environ.get('ANDROID_PLATFORM', 'android-37.0') / 'android.jar'
keys = Path(os.environ.get('MOSSVALE_SIGNING_DIR', Path.home() / '.config/mossvale-android'))
java = Path(os.environ['JAVA_HOME']) / 'bin'
version = json.loads((here.parent / 'package.json').read_text())['version']
major, minor, patch = map(int, version.split('.'))
version_code = major * 1000000 + minor * 1000 + patch
output = here.parent.parent / 'output' / f'Mossvale-{version}.apk'


def run(*args):
    subprocess.run(args, check=True)


def build(tmp):
    cert = (here / 'certificate.sha256').read_text().strip()
    keystore, password = keys / 'release.p12', keys / 'release.pass'
    if not keystore.is_file() or not password.is_file():
        raise SystemExit('Restore the original Mossvale Android signing files in MOSSVALE_SIGNING_DIR.')
    run(java / 'keytool', '-exportcert', '-alias', 'mossvale', '-keystore', keystore,
        '-storepass:file', password, '-file', tmp / 'signer.der')
    if hashlib.sha256((tmp / 'signer.der').read_bytes()).hexdigest() != cert:
        raise SystemExit('Unexpected signing certificate.')

    assets = tmp / 'assets'
    assets.mkdir()
    page = (dist / 'town.html').read_text()
    if 'v' + version.removesuffix('.0') + '</span>' not in page:
        raise SystemExit('Run npm run build for the current version first.')
    # The web menu advertises the installer. The installed app has no need for it.
    page, count = re.subn(r'\s*<a id="title-android"[^>]*>.*?</a>', '', page, flags=re.S)
    if count != 1:
        raise SystemExit('Check the Android download link in the title menu.')
    (assets / 'town.html').write_text(page)
    for name in ('town.js', 'town-horizon.js', 'town-theme.m4a', 'town-icon.png'):
        shutil.copyfile(dist / name, assets / name)

    res = tmp / 'res'
    shutil.copytree(here / 'res', res)
    (res / 'drawable-nodpi').mkdir()
    shutil.copyfile(assets / 'town-icon.png', res / 'drawable-nodpi/town_icon.png')
    run(tools / 'aapt2', 'compile', '--dir', res, '-o', tmp / 'res.zip')
    raw = tmp / 'raw.apk'
    run(tools / 'aapt2', 'link', '-I', jar, '--manifest', here / 'AndroidManifest.xml',
        '--min-sdk-version', '26', '--target-sdk-version', '36', '--version-code', str(version_code),
        '--version-name', version, '-A', assets, '-o', raw, tmp / 'res.zip')
    classes = tmp / 'classes'
    classes.mkdir()
    run(java / 'javac', '--release', '11', '-encoding', 'UTF-8', '-classpath', jar,
        '-d', classes, here / 'src/TownActivity.java')
    run(tools / 'd8', '--release', '--min-api', '26', '--lib', jar, '--output', tmp,
        *sorted(classes.rglob('*.class')))
    with ZipFile(raw, 'a') as apk:
        apk.write(tmp / 'classes.dex', 'classes.dex', ZIP_DEFLATED)
    aligned = tmp / 'aligned.apk'
    signed = tmp / 'signed.apk'
    run(tools / 'zipalign', '-f', '4', raw, aligned)
    run(tools / 'apksigner', 'sign', '--ks', keystore, '--ks-key-alias', 'mossvale',
        '--ks-pass', 'file:' + str(password), '--v2-signing-enabled', 'true',
        '--v3-signing-enabled', 'true', '--v4-signing-enabled', 'false', '--out', signed, aligned)
    run(tools / 'apksigner', 'verify', '--verbose', '--print-certs', signed)
    run(tools / 'zipalign', '-c', '4', signed)
    output.parent.mkdir(exist_ok=True)
    shutil.copyfile(signed, output)
    print(output.name, output.stat().st_size, 'bytes', hashlib.sha256(output.read_bytes()).hexdigest())


if __name__ == '__main__':
    with TemporaryDirectory(prefix='mossvale-apk-') as folder:
        build(Path(folder))
