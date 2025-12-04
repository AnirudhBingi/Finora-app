@echo off
REM Build Firebase Functions for deployment
REM Use this before deploying functions to Firebase

echo.
echo ================================================
echo  Firebase Functions Builder
echo ================================================
echo.

echo [1/3] Navigating to functions directory...
cd functions

if errorlevel 1 (
    echo.
    echo ✗ Error: functions directory not found
    echo   Make sure you're running this from the project root
    pause
    exit /b 1
)

echo      ✓ In functions directory

echo.
echo [2/3] Installing dependencies...
call npm install

if errorlevel 1 (
    echo.
    echo ✗ Error: npm install failed
    cd ..
    pause
    exit /b 1
)

echo      ✓ Dependencies installed

echo.
echo [3/3] Building TypeScript...
call npm run build

if errorlevel 1 (
    echo.
    echo ✗ Error: TypeScript build failed
    echo   Check functions/src for TypeScript errors
    cd ..
    pause
    exit /b 1
)

echo      ✓ Functions built successfully

cd ..

echo.
echo ================================================
echo  ✓ Functions ready for deployment!
echo ================================================
echo.
echo Next step: firebase deploy --only functions
echo.
pause

