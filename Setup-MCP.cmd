@echo off
setlocal EnableExtensions DisableDelayedExpansion
call "%~dp0NodeSetup.cmd" --check
if errorlevel 1 exit /b 1
for %%F in ("%VOICE_NODE%") do set "NODE_DIR=%%~dpF"
set "PATH=%NODE_DIR%;%PATH%"
pushd "%~dp0mcp" || exit /b 1
call npm.cmd ci --ignore-scripts --no-fund
if errorlevel 1 (popd & exit /b 1)
popd
if not exist "%~dp0input" mkdir "%~dp0input"
echo Ready. Use mcp\service.mjs with node for MCP.
exit /b 0
