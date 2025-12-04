@echo off
REM Complete fresh install - removes node_modules and reinstalls all dependencies
REM Use this when dependency issues occur or after package.json changes

echo.
echo ================================================
echo  Fresh Dependency Install
echo ================================================
echo.
echo WARNING: This will delete node_modules and reinstall everything
echo This may take 5-10 minutes depending on your internet speed
echo.

set /p confirm="Continue? (Y/N): "
if /i not "%confirm%"=="Y" (
    echo.
    echo Cancelled. No changes made.
    pause
    exit /b
)

echo.
echo [1/4] Removing node_modules...
if exist node_modules (
    rmdir /s /q node_modules
    echo      ✓ node_modules removed
) else (
    echo      ℹ node_modules not found
)

echo.
echo [2/4] Removing package-lock.json...
if exist package-lock.json (
    del package-lock.json
    echo      ✓ package-lock.json removed
) else (
    echo      ℹ package-lock.json not found
)

echo.
echo [3/4] Installing dependencies...
echo      This may take several minutes...
npm install

echo.
echo [4/4] Clearing Metro cache...
if exist .expo (
    rmdir /s /q .expo
    echo      ✓ Metro cache cleared
)

echo.
echo ================================================
echo  ✓ Fresh install complete!
echo ================================================
echo.
echo Next step: npm start
echo.
pause

