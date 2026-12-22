import { expect } from '@playwright/test';

/** Inicia sesión desde la pantalla de login (sin validar la ruta de destino). */
export async function login(page, username, password) {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar Sesión' }).click();
}

/** Inicia sesión y verifica que el rol aterrice en su pantalla principal. */
export async function loginAs(page, username, password, expectedPath) {
  await login(page, username, password);
  await expect(page).toHaveURL(new RegExp(`${expectedPath.replace('/', '\\/')}$`));
}

/** Cierra la sesión desde la barra superior y vuelve al login. */
export async function logout(page) {
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Iniciar Sesión' })).toBeVisible();
}

/** Navega usando un enlace de la barra superior. */
export async function goToNav(page, label) {
  await page.getByRole('navigation').getByRole('link', { name: label, exact: true }).click();
}
