@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "ARCH=x64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
set "VER=v26.15.0"
set "PIN=879421a4c4fc4c77a55c8e12ac1e1dadb3c4d4a52292d89d86a853468ba97f53"
if "%ARCH%"=="arm64" set "PIN=bc314197252db356d936f0e3d9c5e6f7fe3440769d1e34360994dae99cbdf32b"
set "PKG=node-%VER%-win-%ARCH%"
set "BASE=%LOCALAPPDATA%\FURU\VoiceLens"
set "RUNTIME=%BASE%\%PKG%\node.exe"
if exist "%RUNTIME%" goto ready
set "RUNTIME="
for /f "delims=" %%p in ('where.exe node.exe 2^>nul') do if not defined RUNTIME set "RUNTIME=%%p"
if not defined RUNTIME goto need
"%RUNTIME%" -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 goto need
if /i not "%~1"=="--update" goto ready
"%RUNTIME%" -e "process.exit(process.versions.node.split('.').reduce((n,x)=>n*10000+Number(x),0)>=2600150000?0:1)"
if not errorlevel 1 goto ready
:need
if /i "%~1"=="--check" exit /b 1
echo Voice Lens can install a private Node.js %VER% runtime from nodejs.org.
echo This does not change the system installation or PATH.
choice /C YN /N /M "Install this verified runtime? [Y/N] "
if errorlevel 2 goto declined
if not errorlevel 1 exit /b 1
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$d=Join-Path $env:BASE ([guid]::NewGuid().ToString('N'));$null=New-Item -ItemType Directory -Path $d -Force;$z=Join-Path $d 'runtime.zip';Invoke-WebRequest ('https://nodejs.org/dist/'+$env:VER+'/'+$env:PKG+'.zip') -OutFile $z -UseBasicParsing;if([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([IO.File]::ReadAllBytes($z))).Replace('-','') -ne $env:PIN){throw 'Node archive checksum mismatch'};Add-Type -AssemblyName System.IO.Compression.FileSystem;$zip=[IO.Compression.ZipFile]::OpenRead($z);try{foreach($n in @('node.exe','LICENSE')){[IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry($env:PKG+'/'+$n),(Join-Path $d $n))}}finally{$zip.Dispose()};Remove-Item -LiteralPath $z;Move-Item -LiteralPath $d -Destination (Join-Path $env:BASE $env:PKG)"
if errorlevel 1 exit /b 1
set "RUNTIME=%BASE%\%PKG%\node.exe"
goto ready
:declined
if /i not "%~1"=="--update" exit /b 1
if not defined RUNTIME exit /b 1
:ready
"%RUNTIME%" -e "console.log('Node.js '+process.version);process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 exit /b 1
endlocal & set "VOICE_NODE=%RUNTIME%" & exit /b 0