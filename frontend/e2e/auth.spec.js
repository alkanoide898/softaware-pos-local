import { test, expect } from '@playwright/test';
import { loginAs, logout } from './helpers.js';

test.describe('Autenticación y permisos por rol', () => {
  test('una ruta protegida sin sesión redirige al login', async ({ page }) => {
    await page.goto('/caja');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Puka y Garu Sushi' })).toBeVisible();
  });

  test('credenciales inválidas muestran un error claro y no inician sesión', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill('cajero');
    await page.getByLabel('Contraseña', { exact: true }).fill('password-incorrecta');
    await page.getByRole('button', { name: 'Iniciar Sesión' }).click();

    await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('cajero accede solo a POS, Caja y Cocina y puede cerrar sesión', async ({ page }) => {
    await loginAs(page, 'cajero', 'cajero123', '/pedidos');

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'Caja / POS', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Caja', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Cocina', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Catálogo', exact: true })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Insumos', exact: true })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Reportes', exact: true })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Personal', exact: true })).toHaveCount(0);
    await expect(page.getByText('Cajero / POS', { exact: true })).toBeVisible();

    await logout(page);
  });

  test('cocina entra directo a comandas y no puede abrir Caja', async ({ page }) => {
    await loginAs(page, 'cocina', 'cocina123', '/cocina');
    await expect(page.getByRole('heading', { name: 'Cocina', exact: true })).toBeVisible();

    await page.goto('/caja');
    await expect(page.getByRole('heading', { name: 'Acceso restringido por rol' })).toBeVisible();
    await page.getByRole('link', { name: 'Ir a mi pantalla principal' }).click();
    await expect(page).toHaveURL(/\/cocina$/);

    await logout(page);
  });

  test('admin ve todas las secciones en la barra superior', async ({ page }) => {
    await loginAs(page, 'admin', 'admin123', '/pedidos');

    const nav = page.getByRole('navigation');
    for (const label of ['Caja / POS', 'Caja', 'Cocina', 'Catálogo', 'Insumos', 'Reportes', 'Personal']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }

    await logout(page);
  });
});
