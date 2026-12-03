"""Upgrade Ninja only inside this project's ignored Android SDK.

Reanimated on Windows requires Ninja >=1.12 for long paths:
https://docs.swmansion.com/react-native-reanimated/docs/guides/building-on-windows/
"""
import hashlib
from pathlib import Path
import shutil
import urllib.request
import zipfile

root = Path(__file__).resolve().parent.parent
tools = root / '.tools'
target = tools / 'android-sdk' / 'cmake' / '3.22.1' / 'bin' / 'ninja.exe'
if not target.exists():
    raise SystemExit('Install Android SDK CMake 3.22.1 into .tools/android-sdk first.')
archive = tools / 'ninja-1.13.2-win.zip'
if not archive.exists():
    urllib.request.urlretrieve('https://github.com/ninja-build/ninja/releases/download/v1.13.2/ninja-win.zip', archive)
checksum = '07fc8261b42b20e71d1720b39068c2e14ffcee6396b76fb7a795fb460b78dc65'
if hashlib.sha256(archive.read_bytes()).hexdigest() != checksum:
    raise RuntimeError('Ninja checksum mismatch; refusing to install.')
if not target.with_suffix('.original.exe').exists():
    shutil.copy2(target, target.with_suffix('.original.exe'))
with zipfile.ZipFile(archive) as source:
    target.write_bytes(source.read('ninja.exe'))
print('Installed Ninja 1.13.2 into the workspace SDK.')
