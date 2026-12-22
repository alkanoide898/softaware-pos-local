@echo off
setlocal
title Sushi POS Local - Desarrollo
cd /d "%~dp0"

echo =====================================================
echo   Sushi POS Local - Modo desarrollo (recarga en vivo)
echo =====================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js no esta instalado o no esta en el PATH.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  if exist "backend\.env.example" (
    copy /y "backend\.env.example" "backend\.env" >nul
    echo [AVISO] Se creo backend\.env desde el ejemplo. Revisa JWT_SECRET.
  )
)

if not exist "backend\node_modules" (
  echo Instalando dependencias del backend...
  call npm.cmd --prefix "%~dp0backend" install
  if errorlevel 1 goto :error
)

if not exist "frontend\node_modules" (
  echo Instalando dependencias del frontend...
  call npm.cmd --prefix "%~dp0frontend" install
  if errorlevel 1 goto :error
)

echo Iniciando backend (puerto 3001) y Vite (puerto 5173)...
start "Sushi POS - Backend (dev)" /D "%~dp0backend" cmd /k npm.cmd run dev
start "Sushi POS - Frontend (dev)" /D "%~dp0frontend" cmd /k npm.cmd run dev
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
exit /b 0

:error
echo.
echo [ERROR] No se pudo preparar el entorno de desarrollo. Revisa los mensajes anteriores.
pause
exit /b 1
