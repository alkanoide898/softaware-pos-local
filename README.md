# Puka y Garu Sushi · POS Local

Punto de venta (POS) local y offline-first para **Puka y Garu Sushi**: pedidos, cocina, catálogo, extras, insumos, caja, reportes y respaldos. Backend Node.js + Express + SQLite (better-sqlite3) y frontend React + Vite + Tailwind CSS, con identidad visual propia (paleta rojo cereza/crema, tipografías incluidas localmente y logotipo/mascotas originales).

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

## Documentación de la API (OpenAPI)

La especificación de la API está en [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI 3.0.3) y cubre los 51 endpoints bajo `/api`: salud, autenticación y usuarios, catálogo, pedidos, insumos, caja, reportes y respaldos, con esquemas de solicitud/respuesta, roles y códigos de error.

- **URL base**: `http://localhost:3001/api` en la misma PC; desde la LAN usa `http://IP-DE-LA-PC:3001/api`.
- **Autenticación**: obtén un token con `POST /api/auth/login` y envíalo como `Authorization: Bearer <token>`.
- **Verla o probarla**:
  - VS Code: extensión **OpenAPI (Swagger) Editor** o **Redocly** (funciona sin internet una vez instalada).
  - Línea de comandos (requiere descargar el visor la primera vez): `npx @redocly/cli preview-docs docs/openapi.yaml` y abre `http://localhost:8080`.
  - También puedes importar `docs/openapi.yaml` en Postman o Insomnia.
- La especificación se validó con `npx @redocly/cli lint docs/openapi.yaml --skip-rule operation-4xx-response` (se omite solo la regla estilística que exige una respuesta `4XX` en `/health`, endpoint que por diseño solo devuelve `200`).

## Datos, respaldos y pruebas

- Base SQLite: `backend/data/sushi_pos.db` (modo WAL, claves foráneas activas).
- Respaldos: módulo **Respaldos** (solo admin) o carpeta `backend/backups`.
- Pruebas de integración del backend: en `backend/` ejecutar `npm.cmd test` (61 pruebas).
- Pruebas E2E con Playwright: en `frontend/`, instalar Chromium una vez con `npx.cmd playwright install chromium` y ejecutar `npm.cmd run test:e2e` (6 pruebas: login y permisos por rol, y flujo crítico pedido → cocina → entrega → caja). Compila el frontend y levanta un backend aislado con SQLite y respaldos temporales, sin tocar los datos reales. Para ver el navegador mientras corre: `npm.cmd run test:e2e:headed`.
- Build del frontend: en `frontend/` ejecutar `npm.cmd run build`.
- Auditoría de dependencias: `npm.cmd audit` en `backend/` y `frontend/` (actualmente 0 vulnerabilidades).

## Control de versiones e integración continua

- Repositorio Git en la rama `main`: https://github.com/alkanoide898/softaware-pos-local. Están excluidos por `.gitignore`: secretos (`backend/.env`, `frontend/.env`), bases SQLite (`.db`, `-wal`, `-shm`), respaldos, `node_modules`, `dist`, archivos temporales/reportes de Playwright y archivos de editores.
- Cada `push` a `main` o pull request ejecuta GitHub Actions (`.github/workflows/ci.yml`):
  - **Backend (pruebas)**: `npm ci` + `npm audit --audit-level=high` + `npm test` (61 pruebas de integración).
  - **Frontend (build)**: `npm ci` + `npm audit --audit-level=high` + `npm run build`.
  - **E2E (Playwright)**: instala backend y frontend, descarga Chromium y ejecuta `npm run test:e2e` (6 pruebas E2E); si falla, publica el reporte como artefacto.
  - **OpenAPI (lint)**: valida `docs/openapi.yaml` con Redocly.
- La rama `main` está protegida: exige que `Backend (pruebas)` y `Frontend (build)` pasen antes de fusionar. Por eso los cambios se hacen en una rama aparte y se integran con Pull Request (opcionalmente puedes exigir también `E2E (Playwright)` y `OpenAPI (lint)` en la protección de la rama):
  ```powershell
  git checkout -b feat/mi-cambio
  # realizar y probar los cambios...
  git add .
  git commit -m "feat: describe el cambio"
  git push -u origin feat/mi-cambio
  ```
  1. Abre el Pull Request en GitHub hacia `main`.
  2. Espera a que ambos checks queden en verde.
  3. Haz **Merge** del Pull Request.
- Los archivos `.env` no se versionan; en otra máquina se crean copiando `backend/.env.example` y `frontend/.env.example`.
