/**
 * Pruebas de integración del módulo Auth: permisos, gestión de personal,
 * invalidación de sesiones (logout / contraseña / estado) y validaciones estrictas.
 * Usan una base SQLite temporal (nunca tocan data/sushi_pos.db).
 * Ejecutar con:  npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sushi-pos-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');

const app = require('../src/app');
const { initDatabase, closeDatabase } = require('../src/config/database');
const { seedDatabase } = require('../src/config/seed');
const { JWT_SECRET } = require('../src/config/env');
const jwt = require('jsonwebtoken');

let server;
let base;
const tokens = {};
const ids = {};

async function api(method, url, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch (_e) {
    json = null;
  }
  return { status: res.status, body: json };
}

async function loginRaw(username, password) {
  return api('POST', '/auth/login', { body: { username, password } });
}

async function login(username, password) {
  const res = await loginRaw(username, password);
  assert.equal(res.status, 200, `login ${username}: ${JSON.stringify(res.body)}`);
  return res.body.data.token;
}

async function listUsers() {
  const res = await api('GET', '/auth/usuarios', { token: tokens.admin });
  assert.equal(res.status, 200);
  return res.body.data.usuarios;
}

async function createStaff(overrides = {}) {
  const res = await api('POST', '/auth/usuarios', {
    token: tokens.admin,
    body: {
      nombre: 'Usuario Prueba',
      username: `prueba.${Date.now()}.${Math.floor(Math.random() * 100000)}`,
      password: 'clave123',
      rol: 'cajero',
      ...overrides,
    },
  });
  return res;
}

before(async () => {
  initDatabase();
  await seedDatabase();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  tokens.admin = await login('admin', 'admin123');
  tokens.cajero = await login('cajero', 'cajero123');
  tokens.cocina = await login('cocina', 'cocina123');

  for (const u of await listUsers()) ids[u.username] = u.id;
});

after(() => {
  server.close();
  closeDatabase();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

// ---------- Permisos ----------

test('gestión de usuarios: sin token 401; cajero y cocina 403 en todas las rutas admin', async () => {
  const rutas = [
    ['GET', '/auth/usuarios', undefined],
    ['POST', '/auth/usuarios', { nombre: 'Intruso', username: 'intruso', password: 'clave123', rol: 'admin' }],
    ['PATCH', `/auth/usuarios/${ids.cajero}/estado`, { activo: false }],
    ['PUT', `/auth/usuarios/${ids.cajero}`, { nombre: 'Intruso', rol: 'admin' }],
    ['PATCH', `/auth/usuarios/${ids.cajero}/password`, { password: 'hackeada123' }],
  ];

  for (const [method, url, body] of rutas) {
    assert.equal((await api(method, url, { body })).status, 401, `sin token ${method} ${url}`);
    for (const rol of ['cajero', 'cocina']) {
      const res = await api(method, url, { token: tokens[rol], body });
      assert.equal(res.status, 403, `${rol} ${method} ${url}`);
      assert.equal(res.body.code, 'FORBIDDEN_ROLE', `${rol} ${method} ${url}`);
    }
  }

  // Nada fue alterado por los intentos prohibidos
  const users = await listUsers();
  assert.equal(users.length, 3);
  const cajero = users.find((u) => u.username === 'cajero');
  assert.equal(cajero.activo, true);
  assert.equal(cajero.rol, 'cajero');
  assert.ok(users.every((u) => !('password_hash' in u)), 'nunca debe exponerse password_hash');

  // /me y logout exigen sesión; cualquier rol activo puede consultar su perfil
  assert.equal((await api('GET', '/auth/me')).status, 401);
  for (const rol of ['admin', 'cajero', 'cocina']) {
    const me = await api('GET', '/auth/me', { token: tokens[rol] });
    assert.equal(me.status, 200, rol);
    assert.ok(me.body.data.usuario && !('password_hash' in me.body.data.usuario));
  }
});

// ---------- Estado de usuarios ----------

test('PATCH estado exige booleano estricto, revoca sesiones y respeta la baja lógica', async () => {
  const url = `/auth/usuarios/${ids.cajero}/estado`;
  const invalidos = [{}, { activo: 'false' }, { activo: 'true' }, { activo: 0 }, { activo: 1 }, { activo: null }, { activo: [] }];
  for (const body of invalidos) {
    const res = await api('PATCH', url, { token: tokens.admin, body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.code, 'INVALID_BOOLEAN', JSON.stringify(body));
  }
  // Sigue activo y su token sigue sirviendo
  assert.equal((await api('GET', '/auth/me', { token: tokens.cajero })).status, 200);

  const off = await api('PATCH', url, { token: tokens.admin, body: { activo: false } });
  assert.equal(off.status, 200);
  assert.equal(off.body.data.usuario.activo, false);
  assert.match(off.body.message, /desactivado/i);

  // No puede iniciar sesión ni usar el token previo mientras está inactivo
  const loginDisabled = await loginRaw('cajero', 'cajero123');
  assert.equal(loginDisabled.status, 403);
  assert.equal(loginDisabled.body.code, 'USER_DISABLED');
  const meDisabled = await api('GET', '/auth/me', { token: tokens.cajero });
  assert.equal(meDisabled.status, 403);
  assert.equal(meDisabled.body.code, 'USER_DISABLED');

  const on = await api('PATCH', url, { token: tokens.admin, body: { activo: true } });
  assert.equal(on.status, 200);
  assert.equal(on.body.data.usuario.activo, true);

  // Al reactivar, el token anterior NO revive: hace falta un login nuevo
  const oldToken = await api('GET', '/auth/me', { token: tokens.cajero });
  assert.equal(oldToken.status, 401);
  assert.equal(oldToken.body.code, 'SESSION_REVOKED');
  tokens.cajero = await login('cajero', 'cajero123');
  assert.equal((await api('GET', '/auth/me', { token: tokens.cajero })).status, 200);

  // IDs inválidos / inexistentes
  assert.equal((await api('PATCH', '/auth/usuarios/abc/estado', { token: tokens.admin, body: { activo: true } })).status, 400);
  assert.equal((await api('PATCH', '/auth/usuarios/99999/estado', { token: tokens.admin, body: { activo: true } })).status, 404);
});

// ---------- Edición de perfiles ----------

test('protecciones de la cuenta propia y validaciones al editar usuarios', async () => {
  // No puede autodesactivarse
  const selfOff = await api('PATCH', `/auth/usuarios/${ids.admin}/estado`, {
    token: tokens.admin,
    body: { activo: false },
  });
  assert.equal(selfOff.status, 400);
  assert.equal(selfOff.body.code, 'CANNOT_DISABLE_SELF');

  // No puede cambiar su propio rol
  const selfRole = await api('PUT', `/auth/usuarios/${ids.admin}`, {
    token: tokens.admin,
    body: { rol: 'cajero' },
  });
  assert.equal(selfRole.status, 400);
  assert.equal(selfRole.body.code, 'CANNOT_CHANGE_OWN_ROLE');

  // Sí puede editar su nombre y conserva el rol
  const selfName = await api('PUT', `/auth/usuarios/${ids.admin}`, {
    token: tokens.admin,
    body: { nombre: 'Administrador Principal' },
  });
  assert.equal(selfName.status, 200);
  assert.equal(selfName.body.data.usuario.nombre, 'Administrador Principal');
  assert.equal(selfName.body.data.usuario.rol, 'admin');

  // Restaurar nombre original para el resto de la suite
  const restore = await api('PUT', `/auth/usuarios/${ids.admin}`, {
    token: tokens.admin,
    body: { nombre: 'Administrador General' },
  });
  assert.equal(restore.status, 200);

  // Validaciones
  assert.equal((await api('PUT', '/auth/usuarios/99999', { token: tokens.admin, body: { nombre: 'Nadie' } })).status, 404);
  const rolInvalido = await api('PUT', `/auth/usuarios/${ids.cajero}`, {
    token: tokens.admin,
    body: { rol: 'superadmin' },
  });
  assert.equal(rolInvalido.status, 400);
  assert.equal(rolInvalido.body.code, 'INVALID_ROLE');
  const nombreCorto = await api('PUT', `/auth/usuarios/${ids.cajero}`, {
    token: tokens.admin,
    body: { nombre: 'A' },
  });
  assert.equal(nombreCorto.status, 400);
  assert.equal(nombreCorto.body.code, 'INVALID_NAME');
});

test('crear usuario valida datos, normaliza username y nunca devuelve el hash', async () => {
  const ok = await createStaff({
    nombre: '  Camila Soto  ',
    username: '  Camila.Caja  ',
    password: 'clave123',
    rol: 'cajero',
  });
  assert.equal(ok.status, 201);
  const user = ok.body.data.usuario;
  assert.equal(user.nombre, 'Camila Soto');
  assert.equal(user.username, 'camila.caja');
  assert.equal(user.rol, 'cajero');
  assert.equal(user.activo, true);
  assert.ok(!('password_hash' in user));

  const dup = await createStaff({ username: 'CAMILA.CAJA' });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.code, 'USERNAME_TAKEN');

  const casos = [
    [{ nombre: 'X' }, 'INVALID_NAME'],
    [{ username: 'ab' }, 'INVALID_USERNAME'],
    [{ username: 'con espacio' }, 'INVALID_USERNAME'],
    [{ password: '12345' }, 'WEAK_PASSWORD'],
    [{ password: 'x'.repeat(73) }, 'WEAK_PASSWORD'],
    [{ rol: 'superadmin' }, 'INVALID_ROLE'],
  ];
  for (const [override, code] of casos) {
    const res = await createStaff(overridesSafe(override));
    assert.equal(res.status, 400, JSON.stringify(override));
    assert.equal(res.body.code, code, JSON.stringify(override));
  }
  assert.equal((await createStaff({ nombre: '' })).status, 400);
});

// Evita colisiones de username en los casos de validación anteriores
let casoSeq = 0;
function overridesSafe(override) {
  casoSeq += 1;
  return { username: `caso.${casoSeq}`, ...override };
}

test('editar nombre/rol de otro usuario: el rol se aplica en tiempo real en su sesión', async () => {
  const created = await createStaff({
    nombre: 'Operador Rol',
    username: 'operador.rol',
    password: 'clave123',
    rol: 'cajero',
  });
  assert.equal(created.status, 201);
  const id = created.body.data.usuario.id;
  const userToken = await login('operador.rol', 'clave123');

  // Como cajero no puede listar usuarios
  assert.equal((await api('GET', '/auth/usuarios', { token: userToken })).status, 403);

  // Admin lo asciende a admin
  const up = await api('PUT', `/auth/usuarios/${id}`, {
    token: tokens.admin,
    body: { nombre: 'Operador Admin', rol: 'admin' },
  });
  assert.equal(up.status, 200);
  assert.equal(up.body.data.usuario.rol, 'admin');
  assert.equal(up.body.data.usuario.nombre, 'Operador Admin');

  // El mismo token (sin volver a iniciar sesión) ya tiene permisos de admin
  const list = await api('GET', '/auth/usuarios', { token: userToken });
  assert.equal(list.status, 200);
  assert.equal((await api('GET', '/auth/me', { token: userToken })).body.data.usuario.rol, 'admin');

  // Y al revertir el rol, pierde el acceso de inmediato
  const down = await api('PUT', `/auth/usuarios/${id}`, {
    token: tokens.admin,
    body: { rol: 'cajero' },
  });
  assert.equal(down.status, 200);
  const forbidden = await api('GET', '/auth/usuarios', { token: userToken });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.code, 'FORBIDDEN_ROLE');
});

// ---------- Contraseñas y sesiones ----------

test('restablecer contraseña revoca las sesiones del usuario y permite entrar con la nueva', async () => {
  const created = await createStaff({ username: 'reset.user', password: 'inicial123' });
  assert.equal(created.status, 201);
  const id = created.body.data.usuario.id;

  const sesion1 = await login('reset.user', 'inicial123');
  const sesion2 = await login('reset.user', 'inicial123');

  const reset = await api('PATCH', `/auth/usuarios/${id}/password`, {
    token: tokens.admin,
    body: { password: 'nueva456' },
  });
  assert.equal(reset.status, 200);
  assert.ok(!('password_hash' in reset.body.data.usuario));

  for (const t of [sesion1, sesion2]) {
    const res = await api('GET', '/auth/me', { token: t });
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'SESSION_REVOKED');
  }

  const oldPassword = await loginRaw('reset.user', 'inicial123');
  assert.equal(oldPassword.status, 401);
  assert.equal(oldPassword.body.code, 'INVALID_CREDENTIALS');

  assert.equal((await loginRaw('reset.user', 'nueva456')).status, 200);

  // Validaciones del endpoint
  for (const body of [{}, { password: '' }, { password: '123' }, { password: 'x'.repeat(73) }]) {
    const res = await api('PATCH', `/auth/usuarios/${id}/password`, { token: tokens.admin, body });
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  assert.equal(
    (await api('PATCH', '/auth/usuarios/99999/password', { token: tokens.admin, body: { password: 'nueva456' } })).status,
    404
  );
});

test('cambiar contraseña propia: valida actual, entrega nueva sesión y revoca la anterior', async () => {
  const created = await createStaff({ username: 'cambio.pass', password: 'actual123' });
  assert.equal(created.status, 201);
  const tokenViejo = await login('cambio.pass', 'actual123');

  const url = '/auth/cambiar-password';
  const malos = [
    [{ password_nueva: 'otra1234' }, 400, 'MISSING_REQUIRED_FIELDS'],
    [{ password_actual: 'actual123' }, 400, 'MISSING_REQUIRED_FIELDS'],
    [{ password_actual: 'incorrecta', password_nueva: 'otra1234' }, 400, 'INVALID_CURRENT_PASSWORD'],
    [{ password_actual: 'actual123', password_nueva: '123' }, 400, 'WEAK_PASSWORD'],
    [{ password_actual: 'actual123', password_nueva: 'actual123' }, 400, 'SAME_PASSWORD'],
  ];
  for (const [body, status, code] of malos) {
    const res = await api('POST', url, { token: tokenViejo, body });
    assert.equal(res.status, status, JSON.stringify(body));
    assert.equal(res.body.code, code, JSON.stringify(body));
  }
  // La contraseña original sigue vigente tras los intentos fallidos
  assert.equal((await api('GET', '/auth/me', { token: tokenViejo })).status, 200);

  const ok = await api('POST', url, {
    token: tokenViejo,
    body: { password_actual: 'actual123', password_nueva: 'definitiva789' },
  });
  assert.equal(ok.status, 200);
  const nuevoToken = ok.body.data.token;
  assert.ok(nuevoToken && nuevoToken !== tokenViejo);
  assert.equal(ok.body.data.usuario.username, 'cambio.pass');
  assert.ok(!('password_hash' in ok.body.data.usuario));

  const viejo = await api('GET', '/auth/me', { token: tokenViejo });
  assert.equal(viejo.status, 401);
  assert.equal(viejo.body.code, 'SESSION_REVOKED');
  assert.equal((await api('GET', '/auth/me', { token: nuevoToken })).status, 200);

  assert.equal((await loginRaw('cambio.pass', 'actual123')).status, 401);
  assert.equal((await loginRaw('cambio.pass', 'definitiva789')).status, 200);
});

test('logout revoca el token en el servidor e invalida todas las sesiones del usuario', async () => {
  const created = await createStaff({ username: 'logout.user', password: 'clave123' });
  assert.equal(created.status, 201);

  const tokenA = await login('logout.user', 'clave123');
  const tokenB = await login('logout.user', 'clave123');

  const out = await api('POST', '/auth/logout', { token: tokenA });
  assert.equal(out.status, 200);

  for (const t of [tokenA, tokenB]) {
    const res = await api('GET', '/auth/me', { token: t });
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'SESSION_REVOKED');
  }

  // Puede iniciar sesión de nuevo y el logout exige token válido
  const tokenC = await login('logout.user', 'clave123');
  assert.equal((await api('GET', '/auth/me', { token: tokenC })).status, 200);
  assert.equal((await api('POST', '/auth/logout')).status, 401);
  assert.equal((await api('POST', '/auth/logout', { token: tokenB })).status, 401);
});

test('tokens manipulados, firma inválida o sin versión de sesión son rechazados', async () => {
  const sinVersion = jwt.sign({ sub: ids.cajero, rol: 'admin' }, JWT_SECRET, { expiresIn: '1h' });
  const resSinVer = await api('GET', '/auth/me', { token: sinVersion });
  assert.equal(resSinVer.status, 401);
  assert.equal(resSinVer.body.code, 'SESSION_REVOKED');

  const versionFalsa = jwt.sign({ sub: ids.cajero, ver: 999 }, JWT_SECRET, { expiresIn: '1h' });
  assert.equal((await api('GET', '/auth/me', { token: versionFalsa })).body.code, 'SESSION_REVOKED');

  const malaFirma = jwt.sign({ sub: ids.cajero, ver: 0 }, 'secreto_incorrecto_para_pruebas', {
    expiresIn: '1h',
  });
  const resFirma = await api('GET', '/auth/me', { token: malaFirma });
  assert.equal(resFirma.status, 401);
  assert.equal(resFirma.body.code, 'INVALID_TOKEN');

  const basura = await api('GET', '/auth/me', { token: 'esto.no.es-un-jwt' });
  assert.equal(basura.status, 401);
  assert.equal(basura.body.code, 'INVALID_TOKEN');
});

test('protección contra fuerza bruta: bloquea tras 8 intentos fallidos', async () => {
  for (let i = 0; i < 8; i += 1) {
    const res = await loginRaw('objetivo.bloqueo', 'incorrecta');
    assert.equal(res.status, 401);
  }
  const bloqueado = await loginRaw('objetivo.bloqueo', 'incorrecta');
  assert.equal(bloqueado.status, 429);
  assert.equal(bloqueado.body.code, 'TOO_MANY_LOGIN_ATTEMPTS');
});
