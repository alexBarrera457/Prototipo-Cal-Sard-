import { test, expect, type Page } from '@playwright/test';

const WIDTHS = [820, 1024, 1440];

async function openAsAdmin(page: Page, path: string): Promise<void> {
  await page.goto('/cuenta');
  await page.click('.demo-chip:has-text("Admin")');
  await expect(page.locator('.badge-admin')).toBeVisible();
  await page.goto(path);
}

for (const width of WIDTHS) {
  test.describe(`Maquetación a ${width} px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('el selector de cantidad de la ficha se ve entero', async ({ page }) => {
      await page.goto('/tienda-online/producto/cafe-100-robusta');
      const quantity = page.locator('.quantity');
      await expect(quantity).toBeVisible();

      for (const button of await quantity.locator('button').all()) {
        expect((await button.boundingBox())!.width).toBeGreaterThanOrEqual(44);
      }
      expect(await quantity.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    });

    test('el título del acceso no se corta', async ({ page }) => {
      await page.goto('/cuenta');
      const title = page.locator('.account-copy h1');
      await expect(title).toBeVisible();
      expect(await title.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    });

    test('las celdas de cada pedido están alineadas en su fila', async ({ page }) => {
      await openAsAdmin(page, '/admin/pedidos');
      const row = page.locator('.main-orders-table tbody tr').first();
      await expect(row).toBeVisible();
      const heights = await row
        .locator('td')
        .evaluateAll((cells) => cells.map((c) => Math.round(c.getBoundingClientRect().height)));
      expect(new Set(heights).size).toBe(1);
    });

    for (const [path, table] of [
      ['/admin/clientes', '.customers-table-wrap'],
      ['/admin/cupones', '.coupons-table-wrap'],
    ]) {
      test(`la tabla de ${path} permite llegar a sus acciones`, async ({ page }) => {
        await openAsAdmin(page, path);
        const wrap = page.locator(table);
        await expect(wrap.locator('tbody tr').first()).toBeVisible();
        const { hidden, overflow } = await wrap.evaluate((el) => ({
          hidden: el.scrollWidth - el.clientWidth,
          overflow: getComputedStyle(el).overflowX,
        }));
        expect(hidden <= 0 || overflow === 'auto').toBe(true);
      });
    }
  });
}

test.describe('Maquetación en móvil (375 px)', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  /** Comprueba que cada elemento queda dentro del contenedor, sin contar su relleno. */
  async function expectInside(page: Page, container: string, items: string): Promise<void> {
    await expect(page.locator(items).first()).toBeVisible();
    const cut = await page.locator(container).evaluate((box, selector) => {
      const style = getComputedStyle(box);
      const rect = box.getBoundingClientRect();
      const left = rect.left + parseFloat(style.paddingLeft);
      const right = rect.right - parseFloat(style.paddingRight);
      return [...document.querySelectorAll(selector)]
        .filter((el) => {
          const item = el.getBoundingClientRect();
          return item.left < left - 1 || item.right > right + 1;
        })
        .map((el) => el.textContent?.trim());
    }, items);
    expect(cut).toEqual([]);
  }

  for (const role of ['Admin', 'Cliente']) {
    test(`«Cerrar sesión» se ve entero en Mi cuenta (${role})`, async ({ page }) => {
      await page.goto('/cuenta');
      await page.click(`.demo-chip:has-text("${role}")`);
      await expectInside(page, '.login-card', '.sign-out-button');
    });
  }

  test('los filtros de Clientes se ven enteros', async ({ page }) => {
    await openAsAdmin(page, '/admin/clientes');
    await expectInside(page, '.customers-toolbar', '.customers-toolbar .filter-pill');
  });
});
