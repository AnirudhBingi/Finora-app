@echo off
REM Start Metro with increased heap size (8GB)
REM This ensures the heap size is properly set on Windows

echo.
echo ================================================
echo  Starting Metro with 8GB Heap Size
echo ================================================
echo.

REM Set NODE_OPTIONS environment variable for this session
set NODE_OPTIONS=--max-old-space-size=8192

REM Verify it's set
echo NODE_OPTIONS=%NODE_OPTIONS%
echo.

REM Start Metro
node --max-old-space-size=8192 node_modules/@expo/cli/build/bin/cli start %*

