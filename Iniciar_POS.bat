@echo off
setlocal
title Sushi POS Local - Inicio
cd /d "%~dp0"

echo =====================================================
echo   Sushi POS Local - Modo produccion (un solo puerto)
echo =====================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js no esta instalado o no esta en el PATH.
  echo         Instala Node.js 18 o superior y vuelve a intentarlo.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  if exist "backend\.env.example" (
    copy /y "backend\.env.example" "backend\.env" >nul
    echo [AVISO] Se creo backend\.env desde el ejemplo.
    echo         Revisa JWT_SECRET antes de operar en produccion.
  ) else (
    echo [ERROR] Falta backend\.env y backend\.env.example.
    pause
    exit /b 1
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

echo Compilando interfaz web...
call npm.cmd --prefix "%~dp0frontend" run build
if errorlevel 1 goto :error

echo Iniciando servidor POS en http://localhost:3001 ...
start "Sushi POS - Servidor" /D "%~dp0backend" cmd /k npm.cmd start
timeout /t 3 /nobreak >nul
start "" "http://localhost:3001"

echo.
echo POS iniciado. Desde tablets en la misma red Wi-Fi/LAN abre:
echo   http://IP-DE-ESTA-PC:3001
echo La ventana "Sushi POS - Servidor" debe permanecer abierta.
exit /b 0

:error
echo.
echo [ERROR] No se pudo preparar o iniciar el POS. Revisa los mensajes anteriores.
pause
exit /b 1
