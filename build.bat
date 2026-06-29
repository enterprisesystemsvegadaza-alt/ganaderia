@echo off
setlocal
cd /d "%~dp0"
set "OUT_DIR=Programa Ejecutable"
set "TMP_DIR=Programa Ejecutable_temp_%RANDOM%_%RANDOM%"
echo =======================================
echo Building FincaControl Electron executable...
echo =======================================

echo Closing any running Electron or build processes...
 taskkill /F /IM "FincaControl.exe" /T >nul 2>&1
 taskkill /F /IM "electron.exe" /T >nul 2>&1
 taskkill /F /IM "app-builder.exe" /T >nul 2>&1

echo Removing old output if present...
if exist "%OUT_DIR%" (
  powershell -NoProfile -Command "Remove-Item -LiteralPath '%OUT_DIR%' -Recurse -Force -ErrorAction SilentlyContinue"
)

echo Running Vite production build...
call npm run build
if errorlevel 1 (
  echo.
  echo Vite build failed.
  exit /b 1
)

echo Building Electron portable executable into "%TMP_DIR%"...
call npx electron-builder build --win portable --config.directories.output="%TMP_DIR%"
if errorlevel 1 (
  echo.
  echo Electron build failed.
  exit /b 1
)

echo Preparing final package in "%OUT_DIR%"...
if exist "%OUT_DIR%" (
  powershell -NoProfile -Command "Remove-Item -LiteralPath '%OUT_DIR%' -Recurse -Force -ErrorAction SilentlyContinue"
)
mkdir "%OUT_DIR%" >nul 2>&1

xcopy "%TMP_DIR%\*" "%OUT_DIR%\" /E /I /Y >nul
if errorlevel 1 (
  echo.
  echo Failed to copy the portable build files into "%OUT_DIR%".
  echo The build finished but the executable package was not copied correctly.
  exit /b 1
)

dir /b "%OUT_DIR%\*.exe" >nul 2>&1
if errorlevel 1 (
  echo.
  echo No executable file was found inside "%OUT_DIR%".
  exit /b 1
)

echo.
echo Removing Windows block status from generated executables...
call powershell -NoProfile -Command "Get-ChildItem -Path '%OUT_DIR%' -Filter *.exe -Recurse | ForEach-Object { Unblock-File -Path $_.FullName }"

echo.
echo Build completed successfully.
echo Output folder: "%~dp0%OUT_DIR%"
echo Portable executable ready in: "%~dp0%OUT_DIR%"
exit /b 0
