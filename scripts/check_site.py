"""Static site checks. Also used by the deploy host; never executes site code."""
import html.parser, pathlib, re, sys, urllib.parse, json
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'site').resolve()
allowed={'.html','.css','.js','.json','.xml','.txt','.svg','.png','.jpg','.jpeg','.webp','.ico','.mp4','.webm','.woff','.woff2','.ttf','.otf','.pdf'}
errors=[]
files=list(root.rglob('*'))
for p in files:
    if p.is_symlink():errors.append(f'Symlink not allowed: {p}')
    if p.is_file() and (p.suffix.lower() not in allowed or any(x.startswith('.') for x in p.relative_to(root).parts)):errors.append(f'Non-public file: {p}')
    if p.is_file() and p.stat().st_size>95*1024*1024:errors.append(f'File exceeds 95 MiB: {p}')
index=root/'index.html'
if not index.is_file() or index.stat().st_size<1000:errors.append('Missing/empty index.html')
def check_link(value, source):
    if not value or value.startswith(('#','data:','mailto:','tel:','javascript:')):return
    url=urllib.parse.urlsplit(value)
    if url.scheme or url.netloc:return
    path=urllib.parse.unquote(url.path)
    if not path or path.startswith('/api/'):return
    dest=((root/path.lstrip('/')) if path.startswith('/') else source.parent/path).resolve()
    if not dest.is_relative_to(root):errors.append(f'Outside site: {value} in {source.name}');return
    if not any(x.exists() for x in (dest,dest.with_suffix('.html'),dest/'index.html')):errors.append(f'Missing asset/link: {value} in {source.relative_to(root)}')
class Parser(html.parser.HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k in ('src','href','poster') and v:check_link(v,self.source)
for p in files:
    if p.suffix=='.html':
        parser=Parser();parser.source=p;parser.feed(p.read_text())
    if p.suffix in ('.html','.css'):
        for match in re.finditer(r'url\(\s*[\'\"]?([^\s\)\'\"]+)',p.read_text()):check_link(match[1],p)
    if p.suffix=='.json':
        try:json.loads(p.read_text())
        except Exception:errors.append(f'Invalid JSON: {p}')
if errors:raise SystemExit('\n'.join(sorted(set(errors))))
print(f'Static checks passed ({sum(p.is_file() for p in files)} files)')
