# Sushi POS Local

Punto de venta (POS) local y offline-first para local de sushi: pedidos, cocina, catálogo, extras, insumos, caja, reportes y respaldos. Backend Node.js + Express + SQLite (better-sqlite3) y frontend React + Vite + Tailwind CSS.

## Inicio rápido (uso en el local)

Requisitos: Windows y Node.js 18 o superior. No requiere internet una vez instaladas las dependencias.

1. Haz doble clic en **`Iniciar_POS.bat`**.
2. El lanzador compila la interfaz y levanta un único servidor en `http://localhost:3001` (sirve la API `/api` y la interfaz web).
3. Se abre el navegador automáticamente. La ventana **"Sushi POS - Servidor"** debe permanecer abierta.

Para desarrollo con recarga en vivo usa **`Iniciar_POS_Dev.bat`**: backend en el puerto `3001` y Vite en `http://localhost:5173` con proxy de `/api`.

## Acceso desde tablets en la red local (LAN)

El servidor escucha en `0.0.0.0:3001` y la interfaz usa `/api` en la misma origen, por lo que funciona desde cualquier dispositivo de la red local:

1. Obtén la IP de la PC de caja (por ejemplo `192.168.1.50` con `ipconfig`).
2. En la tablet abre `http://192.168.1.50:3001`.
3. Si Windows lo solicita, permite el acceso a Node.js en el Firewall para redes privadas.

## Usuarios iniciales

En una base de datos nueva se crean automáticamente:

| Usuario  | Contraseña   | Rol     | Acceso |
|----------|--------------|---------|--------|
| `admin`  | `admin123`   | admin   | Todo (catálogo, insumos, caja, usuarios, reportes, respaldos) |
| `cajero` | `cajero123`  | cajero  | POS/pedidos y caja |
| `cocina` | `cocina123`  | cocina  | Pantalla de comandas |

**Importante:** cambia estas contraseñas en el primer uso. Cada usuario puede cambiar la suya desde **"Mi contraseña"** en la barra superior; un administrador también puede restablecer contraseñas y editar roles/estados en **Usuarios**.

## Configuración

- `backend/.env` (creado desde `backend/.env.example`): puerto, `JWT_SECRET` (mínimo 16 caracteres; usa una cadena aleatoria larga en producción), expiración de sesión, orígenes CORS, rutas de SQLite y respaldos, y `ALLOW_LAN_ORIGINS`.
- `frontend/.env` (creado desde `frontend/.env.example`): `VITE_API_URL=/api` por defecto (misma origen). Solo cámbialo si la API vive en otro host/puerto.
- La interfaz compilada debe regenerarse tras cambiar `frontend/.env` (`npm.cmd run build` en `frontend/`); `Iniciar_POS.bat` lo hace automáticamente.

## Seguridad y permisos

- Autenticación JWT con revocación de sesiones por usuario: desactivar/reactivar cuentas, restablecer contraseñas o cerrar sesión invalida los tokens anteriores.
- Permisos por rol aplicados en el backend en todas las rutas (el frontend solo oculta opciones).
- Límite de intentos de login fallidos por cuenta/IP.
- Validación estricta de datos, consultas SQL parametrizadas, contraseñas con hash bcrypt y cabeceras de seguridad (Helmet).

## Datos, respaldos y pruebas

- Base SQLite: `backend/data/sushi_pos.db` (modo WAL, claves foráneas activas).
- Respaldos: módulo **Respaldos** (solo admin) o carpeta `backend/backups`.
- Pruebas de integración del backend: en `backend/` ejecutar `npm.cmd test` (61 pruebas).
- Build del frontend: en `frontend/` ejecutar `npm.cmd run build`.

## Control de versiones e integración continua

- Repositorio Git local en la rama `main`. Están excluidos por `.gitignore`: secretos (`backend/.env`, `frontend/.env`), bases SQLite (`.db`, `-wal`, `-shm`), respaldos, `node_modules`, `dist` y archivos de editores.
- Cada `push` a `main` o pull request ejecuta GitHub Actions (`.github/workflows/ci.yml`):
  - **Backend**: `npm ci` + `npm test` (61 pruebas de integración).
  - **Frontend**: `npm ci` + `npm run build`.
- Para publicar en GitHub:
  1. Crea un repositorio **vacío** en GitHub (sin README ni `.gitignore`).
  2. En la raíz del proyecto ejecuta:
     ```powershell
     git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
     git push -u origin main
     ```
  3. Verifica en la pestaña **Actions** que el workflow `CI` quede en verde.
- Recomendado en GitHub: proteger `main` exigiendo que el check `CI` pase antes de fusionar cambios.
- Los archivos `.env` no se versionan; en otra máquina se crean copiando `backend/.env.example` y `frontend/.env.example`.
