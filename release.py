from pathlib import Path
import tempfile,sys,subprocess,zipfile,hashlib,shutil,json
root=Path(__file__).resolve().parent
def run(*cmd): subprocess.run([sys.executable,'-X','utf8',*cmd],cwd=root,check=True)
scope=tempfile.TemporaryDirectory(prefix='voice-lens-release-')
dist=Path(scope.name)/'VoiceLens'
run('build.py','.')
run('package.py',str(dist))
if not (root/'VoiceLens').exists():shutil.copytree(dist,root/'VoiceLens')
out=root/'VoiceLens-Windows.zip'
with zipfile.ZipFile(out,'w') as z:
 for f in sorted(dist.rglob('*'),key=lambda item:item.relative_to(dist).parts):
  if f.is_dir() and f.name!='input':continue
  info=zipfile.ZipInfo(f.relative_to(dist.parent).as_posix()+('/' if f.is_dir() else ''),(2026,12,15,0,0,0))
  info.create_system=0
  z.writestr(info,b'' if f.is_dir() else f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
print(out.name,hashlib.sha256(out.read_bytes()).hexdigest())

scope.cleanup()
