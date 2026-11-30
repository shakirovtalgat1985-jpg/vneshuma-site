"""One-time import of the existing PUBLIC site, pinned by SHA-256."""
import concurrent.futures, hashlib, json, pathlib, urllib.parse, urllib.request
manifest=json.loads(pathlib.Path('deploy/bootstrap-manifest.json').read_text())
assert manifest['origin']=='https://vneshuma.ru'
root=pathlib.Path('site');root.mkdir(exist_ok=True)
def get(item):
    name=pathlib.PurePosixPath(item['path'])
    assert not name.is_absolute() and '..' not in name.parts
    data=urllib.request.urlopen(manifest['origin']+'/'+urllib.parse.quote(str(name)),timeout=90).read()
    assert len(data)==item['bytes'] and hashlib.sha256(data).hexdigest()==item['sha256'],name
    dest=root/name;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(get,manifest['files']))
print(f"Imported {len(manifest['files'])} verified public files")
