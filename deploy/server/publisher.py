#!/usr/bin/python3
"""Root-owned publisher. Reads only a fixed GitHub repo; never runs repo scripts."""
import datetime,fcntl,json,os,pathlib,re,shutil,subprocess,sys,tarfile,tempfile,urllib.request
BASE=pathlib.Path('/var/www/vneshuma-managed');STATE=pathlib.Path('/var/lib/vneshuma-deploy')
REPO='https://github.com/shakirovtalgat1985-jpg/vneshuma-site.git';MIRROR=STATE/'repository.git'
def run(args,**kw):return subprocess.check_output(args,text=True,timeout=180,stderr=subprocess.STDOUT,**kw).strip()
def switch(dest):
    tmp=BASE/'current.next';tmp.unlink(missing_ok=True);tmp.symlink_to(dest);os.replace(tmp,BASE/'current')
def stamp():return datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
def health(sha):
    req=urllib.request.Request('https://vneshuma.ru/deployment.json?release='+sha,headers={'Cache-Control':'no-cache'})
    assert json.load(urllib.request.urlopen(req,timeout=20))['revision']==sha
    assert urllib.request.urlopen('https://vneshuma.ru/?release='+sha,timeout=20).status==200
with open(STATE/'lock','w') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    current=(BASE/'current').resolve()
    if '--backup' in sys.argv:
        name=STATE/'backups'/('site-'+stamp()+'.tar.gz')
        with tarfile.open(name,'w:gz') as tf:tf.add(current,arcname='site')
        for old in sorted((STATE/'backups').glob('site-*.tar.gz'))[:-7]:old.unlink()
        print('Daily backup:',name.name);sys.exit(0)
    if not MIRROR.exists():run(['git','init','--bare',str(MIRROR)])
    run(['git','-C',str(MIRROR),'fetch','--depth=1',REPO,'+refs/heads/production:refs/heads/production'])
    sha=run(['git','-C',str(MIRROR),'rev-parse','refs/heads/production'])
    assert re.fullmatch('[0-9a-f]{40}',sha)
    status=json.loads((current/'deployment.json').read_text())
    if status.get('revision')==sha:print('Already current:',sha);sys.exit(0)
    candidate=BASE/'releases'/sha
    if candidate.exists():shutil.rmtree(candidate)
    candidate.mkdir()
    archive=STATE/'candidate.tar'
    try:
        run(['git','-C',str(MIRROR),'archive','--format=tar','--output='+str(archive),sha,'site'])
        with tarfile.open(archive) as tf:
            for m in tf.getmembers():
                path=pathlib.PurePosixPath(m.name)
                if path.parts==('site',):continue
                assert path.parts[0]=='site' and '..' not in path.parts and not path.is_absolute()
                assert m.isfile() or m.isdir(), 'No links or special files'
                dest=candidate.joinpath(*path.parts[1:])
                if m.isdir():dest.mkdir(exist_ok=True,parents=True)
                else:
                    assert m.size<95*1024*1024
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    with tf.extractfile(m) as src,open(dest,'wb') as out:shutil.copyfileobj(src,out)
                    dest.chmod(0o644)
        run(['/usr/bin/python3','/usr/local/lib/vneshuma-deploy/check_site.py',str(candidate)])
        (candidate/'deployment.json').write_text(json.dumps({'revision':sha,'previous':status.get('revision'),'publishedAt':stamp()},indent=2)+'\n')
        switch(candidate)
        try:health(sha)
        except Exception:
            switch(current)
            raise RuntimeError('Health check failed; restored previous release')
        with open(STATE/'history.jsonl','a') as f:f.write(json.dumps({'revision':sha,'previous':status.get('revision'),'at':stamp()})+'\n')
        for old in sorted((BASE/'releases').iterdir(),key=lambda p:p.stat().st_mtime,reverse=True)[10:]:
            if old not in (candidate,current) and old.name!='bootstrap':shutil.rmtree(old)
        print('Published:',sha,'previous:',status.get('revision'))
    except Exception:
        if (BASE/'current').resolve()!=candidate:shutil.rmtree(candidate,ignore_errors=True)
        raise
    finally:archive.unlink(missing_ok=True)
