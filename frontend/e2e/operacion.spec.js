import { test, expect } from '@playwright/test';
import { goToNav, loginAs, logout } from './helpers.js';

/**
 * Flujo crítico del local: apertura de caja, pedido en efectivo, preparación en
 * cocina, entrega, movimiento de caja, cierre cuadrado e historial del administrador.
 * Se ejecuta en un único test secuencial para mantener el estado de la base temporal.
 */
test.describe('Flujo operativo completo', () => {
  test('caja, pedido en efectivo, cocina, entrega, movimiento y cierre cuadrado', async ({ page }) => {
    // ---------- 1. Cajero abre la caja ----------
    await loginAs(page, 'cajero', 'cajero123', '/pedidos');
    await goToNav(page, 'Caja');
    await expect(page).toHaveURL(/\/caja$/);
    await expect(page.getByRole('heading', { name: 'No hay un turno abierto' })).toBeVisible();

    await page.getByLabel('Monto inicial (CLP)').fill('50000');
    await page.getByRole('button', { name: 'Abrir caja' }).click();
    await expect(page.getByRole('status')).toContainText('Turno de caja abierto.');
    await expect(page.getByText('Monto inicial', { exact: true }).locator('..')).toContainText('$50.000');

    // ---------- 2. Cajero crea un pedido en efectivo ya pagado ----------
    await goToNav(page, 'Caja / POS');
    await expect(page).toHaveURL(/\/pedidos$/);
    await page.getByRole('button', { name: /Agregar Acevichado Roll \(10 cortes\)/ }).click();
    await page
      .getByRole('button', { name: 'Agregar una unidad de Acevichado Roll (10 cortes)' })
      .click();

    await page.locator('#pos-nombre').fill('Cliente Prueba E2E');
    await page.locator('#pos-telefono').fill('+56912345678');
    await page.locator('#pos-notas').fill('Sin cebollín');
    await page.getByLabel('El cliente ya pagó').check();
    await page.locator('#pos-paga-con').fill('20000');
    await expect(page.getByText('Vuelto a entregar')).toBeVisible();
    await expect(page.getByText('$6.020', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Confirmar pedido/ }).click();

    const pedidoDialog = page.getByRole('dialog', { name: 'Pedido registrado' });
    await expect(pedidoDialog).toBeVisible();
    await expect(pedidoDialog).toContainText('$13.980');
    await expect(pedidoDialog).toContainText('Efectivo');
    await expect(pedidoDialog).toContainText('Pagado');
    await expect(pedidoDialog).toContainText('Cliente Prueba E2E');
    const numeroOrden = (await pedidoDialog.locator('.text-7xl').innerText()).trim();
    expect(numeroOrden).toMatch(/^#\d+$/);

    await pedidoDialog.getByRole('button', { name: 'Nuevo pedido' }).click();
    await expect(pedidoDialog).toBeHidden();
    await expect(page.getByText('Toca un producto para agregarlo al pedido.')).toBeVisible();

    await logout(page);

    // ---------- 3. Cocina prepara y marca listo el pedido ----------
    await loginAs(page, 'cocina', 'cocina123', '/cocina');

    const pendientes = page.getByRole('region', { name: 'Pendientes' });
    const enPreparacion = page.getByRole('region', { name: 'En preparación' });
    const listos = page.getByRole('region', { name: 'Listos' });

    await expect(pendientes).toContainText(numeroOrden);
    await expect(pendientes).toContainText('Cliente Prueba E2E');
    await expect(pendientes).toContainText('Acevichado Roll (10 cortes)');
    await expect(pendientes).toContainText('Sin cebollín');

    await pendientes.getByRole('button', { name: 'Iniciar preparación' }).click();
    await expect(enPreparacion).toContainText(numeroOrden);

    await enPreparacion.getByRole('button', { name: 'Marcar listo' }).click();
    await expect(listos).toContainText(numeroOrden);

    await logout(page);

    // ---------- 4. Cajero entrega el pedido ----------
    await loginAs(page, 'cajero', 'cajero123', '/pedidos');
    await page.getByRole('tab', { name: 'Pedidos de hoy' }).click();
    await expect(page.getByText(/Pedidos de hoy \(\d+\)/)).toBeVisible();

    const pedidoCard = page.getByRole('listitem').filter({ hasText: 'Cliente Prueba E2E' });
    await expect(pedidoCard).toContainText(numeroOrden);
    await expect(pedidoCard).toContainText('Listo');
    await expect(pedidoCard).toContainText('$13.980');

    await pedidoCard.getByRole('button', { name: 'Marcar entregado' }).click();
    await expect(page.getByRole('status')).toContainText(`Pedido ${numeroOrden} entregado.`);
    await expect(pedidoCard).toContainText('Entregado');
    await expect(pedidoCard.getByRole('button', { name: 'Marcar entregado' })).toHaveCount(0);

    // ---------- 5. Caja refleja la venta, registra egreso y cierra cuadrada ----------
    await goToNav(page, 'Caja');
    await expect(page).toHaveURL(/\/caja$/);
    await expect(page.getByText('Ventas en efectivo', { exact: true }).locator('..')).toContainText(
      '$13.980'
    );

    await page.getByRole('button', { name: 'Registrar movimiento' }).click();
    const movimientoDialog = page.getByRole('dialog', { name: 'Registrar movimiento de caja' });
    await expect(movimientoDialog).toBeVisible();
    await movimientoDialog.getByRole('button', { name: 'Egreso', exact: true }).click();
    await page.locator('#mc-monto').fill('1000');
    await page.locator('#mc-motivo').fill('Compra de hielo');
    await movimientoDialog.getByRole('button', { name: 'Registrar', exact: true }).click();

    await expect(page.getByRole('status')).toContainText('Movimiento registrado.');
    await expect(page.getByText('Egresos', { exact: true }).locator('..')).toContainText('$1.000');
    await expect(page.getByText('$62.980', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Cerrar caja', exact: true }).click();
    const cierreDialog = page.getByRole('dialog', { name: 'Cerrar caja' });
    await expect(cierreDialog).toBeVisible();
    await page.locator('#cc-contado').fill('62980');
    await expect(cierreDialog).toContainText('Caja cuadrada');
    await page.locator('#cc-obs').fill('Cierre turno E2E');
    await cierreDialog.getByRole('button', { name: 'Cerrar caja', exact: true }).click();

    await expect(page.getByRole('status')).toContainText('Caja cerrada y cuadrada.');
    await expect(page.getByRole('heading', { name: 'No hay un turno abierto' })).toBeVisible();

    await logout(page);

    // ---------- 6. Admin verifica el turno en el historial ----------
    await loginAs(page, 'admin', 'admin123', '/pedidos');
    await goToNav(page, 'Caja');
    await expect(page.getByRole('heading', { name: 'Historial de turnos cerrados' })).toBeVisible();

    const historial = page.locator('table');
    await expect(historial).toContainText('Cierre turno E2E');
    await expect(historial).toContainText('$62.980');
    await expect(historial).toContainText('$13.980');

    await logout(page);
  });
});
