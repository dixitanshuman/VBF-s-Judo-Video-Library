@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Upload judo clips
cd /d "%~dp0"
set "VENV=%LOCALAPPDATA%\vbf-judo-clips\venv"
set "VPY=%VENV%\Scripts\python.exe"
if exist "%VPY%" goto have_venv
python -m venv "%VENV%"
if errorlevel 1 goto bad
:have_venv
echo Checking the upload tools...
"%VPY%" -m pip install --quiet --disable-pip-version-check imageio-ffmpeg requests
if errorlevel 1 goto bad
"%VPY%" upload_clips.py %*
echo.
pause
exit /b 0
:bad
echo ERROR: the upload tools could not be set up. See the message above.
pause
exit /b 1
