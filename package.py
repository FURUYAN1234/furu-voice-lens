from pathlib import Path
import hashlib,sys,shutil,json,re
p=Path(__file__).parent
o=Path(sys.argv[1])
o.mkdir(parents=True,exist_ok=True)
def copy(name):
 (o/name).parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(p/name,o/name)
for n in ['LICENSE','samples.txt','Setup-MCP.cmd', 'mcp/service.mjs', 'mcp/package.json', 'mcp/package-lock.json', 'skills/furu-voice-lens/SKILL.md', 'skills/furu-voice-lens/agents/openai.yaml']:copy(n)
(o/'input').mkdir(exist_ok=True)
for name in ['server.mjs','launch.mjs','package.json','FURU-Voice-Lens.html']:copy(name)
def cmd(name,src):
 (o/name).write_bytes((src.strip().replace('\r','').replace('\n','\r\n')+'\r\n').encode('ascii'))
cmd('NodeSetup.cmd',(p/'NodeSetup.cmd').read_text())
common=r"""@echo off
setlocal EnableExtensions DisableDelayedExpansion
if /i "%~1"=="--check" (
  call "%~dp0NodeSetup.cmd" --check
) else (
  call "%~dp0NodeSetup.cmd"
)
if errorlevel 1 goto failed
"""
end=r"""
if errorlevel 1 goto failed
exit /b 0
:failed
echo Voice Lens failed. See the message above.
if "%~1"=="" pause
exit /b 1"""
cmd('Start.cmd',common+r"""
if /i "%~1"=="--check" (
  "%VOICE_NODE%" "%~dp0launch.mjs" --check
) else if /i "%~1"=="--no-open" (
  "%VOICE_NODE%" "%~dp0launch.mjs" --no-open
) else (
  "%VOICE_NODE%" "%~dp0launch.mjs"
)
"""+end)
for name in ['start_app.bat','Start-Voice-Lens.cmd']:
 cmd(name,r"""@echo off
call "%~dp0Start.cmd" "%~1"
exit /b %errorlevel%""")
cmd('Setup.cmd',common+r"""
"%VOICE_NODE%" "%~dp0launch.mjs" --check
if not errorlevel 1 echo Ready. Run start_app.bat
if "%~1"=="" pause
"""+end)
cmd('Update.cmd',common.replace('NodeSetup.cmd"\n','NodeSetup.cmd" --update\n')+r"""
if /i "%~1"=="--check" (
  "%VOICE_NODE%" "%~dp0launch.mjs" --inspect
) else (
  "%VOICE_NODE%" "%~dp0launch.mjs" --update
)
if errorlevel 1 goto failed
if "%~1"=="" pause
"""+end)
for f in ['VoiceLens-Guide.pdf', 'VoiceLens-API.pdf', 'furu-voice-lens-skill.zip', 'control.mjs']:copy(f)
for f in ['manual.html','launch.mjs','app.html','logic.js','server.mjs','skills/furu-voice-lens/SKILL.md','mcp/service.mjs']:
 if re.search(r'(?i)検証アプリ|ローカルAPI検証|API検証パネル|local[ _-]*api[ _-]*check|start-api-check|[\\/]home[\\/]furu|[\\/]users[\\/]furu', (p/f).read_text('utf8')):
  raise RuntimeError('Private development reference in '+f)
files=re.search(r'const names=(\[.*?\])',(p/'launch.mjs').read_text('utf8'))[1]
m={'name':'FURU Voice Lens','version':'1.0.0','files':{n:hashlib.sha256((o/n).read_bytes()).hexdigest() for n in json.loads(files.replace("'",'"'))}}
(o/'manifest.json').write_bytes(json.dumps(m,ensure_ascii=False,indent=2).encode('utf8'))
print('Voice Lens',len(m['files']),m['files']['FURU-Voice-Lens.html'])
if {x.relative_to(o).as_posix() for x in o.rglob('*') if x.is_file()}!=set(m['files'])|{'manifest.json'}:raise RuntimeError('Unexpected files in package')
