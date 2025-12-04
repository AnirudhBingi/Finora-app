@echo off
REM Clear Metro bundler cache and restart development server
REM Use this when you encounter Metro bundler issues or need a fresh start

echo.
echo ================================================
echo  Metro Cache Cleaner
echo ================================================
echo.

echo [1/2] Clearing Expo cache...
if exist .expo (
    rmdir /s /q .expo
    echo      ✓ .expo folder removed
) else (
    echo      ℹ .expo folder not found
)

echo.
echo [2/2] Starting Metro with clear cache...
echo      This will open the Expo dev tools in your browser
echo.

npx expo start --clear

echo.
echo ✓ Metro cache cleared and dev server started!
echo.
pause

