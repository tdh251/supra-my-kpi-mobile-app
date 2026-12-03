"""Download official Android command-line tools into the ignored workspace only."""
import hashlib
import os
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

root = Path(__file__).resolve().parent.parent
sdk = root / '.tools' / 'android-sdk'
sdk.mkdir(parents=True, exist_ok=True)
if (sdk / 'cmdline-tools' / 'latest' / 'bin' / 'sdkmanager.bat').exists():
    print('Android tools already installed:', sdk)
    raise SystemExit(0)
url = 'https://dl.google.com/android/repository/repository2-3.xml'
data = ET.fromstring(urllib.request.urlopen(url, timeout=60).read())
packages = [p for p in data if p.tag.endswith('remotePackage') and p.attrib.get('path', '').startswith('cmdline-tools;') and not p.attrib['path'].endswith('latest')]
def revision(p):
    r = p.find('revision')
    return tuple(int(r.findtext(x, '0')) for x in ['major', 'minor', 'micro'])
for p in sorted(packages, key=revision, reverse=True):
    if p.find('channelRef') is not None and p.find('channelRef').attrib.get('ref') != 'channel-0':
        continue
    archive = next((a for a in p.find('archives') if a.findtext('host-os') == 'windows'), None)
    if archive is None:
        continue
    complete = archive.find('complete')
    filename = complete.findtext('url')
    expected = complete.find('checksum')
    dest = root / '.tools' / filename
    print('Downloading official Google tools:', filename, flush=True)
    urllib.request.urlretrieve('https://dl.google.com/android/repository/' + filename, dest)
    algorithm = expected.attrib.get('type', 'sha1').replace('-', '')
    if hashlib.new(algorithm, dest.read_bytes()).hexdigest() != expected.text.strip():
        raise RuntimeError('Checksum mismatch; refusing to extract')
    unpack = root / '.tools' / 'android-unpack'
    with zipfile.ZipFile(dest) as z:
        z.extractall(unpack)
    target = sdk / 'cmdline-tools' / 'latest'
    target.parent.mkdir(exist_ok=True)
    os.rename(unpack / 'cmdline-tools', target)
    print('Installed:', sdk, flush=True)
    break
else:
    raise RuntimeError('No stable Windows Android tools found')
