import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_INITIAL_ORDERS,
  InMemoryOrdersRepository,
  LocalStorageOrdersRepository,
  ORDERS_REPOSITORY,
  OrdersRepository,
  OrdersService,
  SupabaseOrdersRepository,
} from './orders';
import type { Order } from './orders';
import { SUPABASE_CLIENT, type SupabaseClient } from './supabase';

function createMockSupabaseClient() {
  const ordersDb: any[] = [];
  const orderItemsDb: any[] = [];

  const client = {
    ordersDb,
    orderItemsDb,
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: 'usr-auth-test-uuid' } },
        error: null,
      }),
    },
    from: (table: string) => {
      if (table === 'orders') {
        return {
          insert: (payload: any) => ({
            select: () => ({
              single: async () => {
                const inserted = {
                  ...payload,
                  id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
                  created_at: new Date().toISOString(),
                };
                ordersDb.push(inserted);
                return { data: inserted, error: null };
              },
            }),
          }),
          update: (updates: any) => {
            let matched: any = null;
            const chain: any = {
              eq: (col: string, val: any) => {
                matched = ordersDb.find((o) => o[col] === val);
                if (matched) Object.assign(matched, updates);
                return chain;
              },
              filter: (_p: string, _op: string, val: any) => {
                matched = ordersDb.find((o) => o.shipping_address?.reference === val);
                if (matched) Object.assign(matched, updates);
                return chain;
              },
              select: () => ({
                single: async () => ({
                  data: matched ? { ...matched } : null,
                  error: matched ? null : { message: 'Not found' },
                }),
              }),
            };
            return chain;
          },
          select: () => {
            const queryObj: any = {
              eq: (col: string, val: any) => ({
                single: async () => {
                  const found = ordersDb.find((o) => o[col] === val);
                  if (!found) return { data: null, error: { message: 'Not found' } };
                  const items = orderItemsDb.filter((it) => it.order_id === found.id);
                  return { data: { ...found, order_items: items }, error: null };
                },
              }),
              filter: (_path: string, _op: string, val: any) => ({
                single: async () => {
                  const found = ordersDb.find((o) => o.shipping_address?.reference === val);
                  if (!found) return { data: null, error: { message: 'Not found' } };
                  const items = orderItemsDb.filter((it) => it.order_id === found.id);
                  return { data: { ...found, order_items: items }, error: null };
                },
              }),
              order: () =>
                Promise.resolve({
                  data: ordersDb.map((o) => ({
                    ...o,
                    order_items: orderItemsDb.filter((it) => it.order_id === o.id),
                  })),
                  error: null,
                }),
            };
            return queryObj;
          },
        };
      }
      if (table === 'order_items') {
        return {
          insert: async (items: any[]) => {
            orderItemsDb.push(...items);
            return { error: null };
          },
          update: (updates: any) => {
            let orderId: string | null = null;
            let productName: string | null = null;
            const chain: any = {
              eq: (col: string, val: any) => {
                if (col === 'order_id') orderId = val;
                if (col === 'product_name') productName = val;
                if (orderId && productName) {
                  const item = orderItemsDb.find(
                    (it) => it.order_id === orderId && it.product_name === productName,
                  );
                  if (item) {
                    // Postgres devuelve al final las filas recién actualizadas
                    orderItemsDb.splice(orderItemsDb.indexOf(item), 1);
                    orderItemsDb.push(Object.assign(item, updates));
                  }
                }
                return chain;
              },
            };
            return chain;
          },
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return client as unknown as SupabaseClient & {
    ordersDb: any[];
    orderItemsDb: any[];
    auth: { getUser: any };
  };
}

describe('OrdersService', () => {
  describe('generateOrderReference', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('generates reference codes formatted as CS-YYYY-number', () => {
      const currentYear = new Date().getFullYear();
      expect(new OrdersService().generateOrderReference()).toMatch(
        new RegExp(`^CS-${currentYear}-\\d{10}$`),
      );
    });

    it('never repeats a reference within a session, even in the same instant', () => {
      vi.useFakeTimers({ now: new Date(2026, 11, 23, 16, 0, 0) });
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const service = new OrdersService();

      const refs = Array.from({ length: 200 }, () => service.generateOrderReference());
      expect(new Set(refs).size).toBe(200);
    });

    it('does not restart the numbering after reloading the page', () => {
      vi.useFakeTimers({ now: new Date(2026, 11, 23, 16, 0, 0) });
      const beforeReload = new OrdersService().generateOrderReference();

      vi.setSystemTime(new Date(2026, 11, 23, 16, 0, 1));
      const afterReload = new OrdersService().generateOrderReference();

      expect(afterReload > beforeReload).toBe(true);
    });

    it('skips references already used by a known order', async () => {
      vi.useFakeTimers({ now: new Date(2026, 11, 23, 16, 0, 0) });
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const taken = new OrdersService().generateOrderReference();

      const service = new OrdersService(
        new InMemoryOrdersRepository([{ ...DEFAULT_INITIAL_ORDERS[0], reference: taken }]),
      );
      await service.loadAllOrders();

      expect(service.generateOrderReference()).not.toBe(taken);
    });

    it('keeps new orders separate from the sample orders when updating their status', async () => {
      const service = new OrdersService();
      const created = await service.submitOrder({
        customer: { name: 'Carles Puig', email: 'carles@test.cat', phone: '612345678' },
        items: [{ name: 'Cava Sardà', price: 14.75, quantity: 1 }],
        fulfillment: 'pickup',
      });

      await service.updateOrderStatus('CS-2026-1042', 'entregado');

      expect((await service.getOrder(created.reference!))?.status).toBe('confirmed');
      expect((await service.getOrder('CS-2026-1042'))?.status).toBe('entregado');
    });
  });

  it('provides appropriate estimated dates and payment instructions for pickup and delivery', () => {
    const service = new OrdersService();

    const pickupDate = service.getEstimatedDateLabel('pickup');
    expect(pickupDate).toContain('recogida en tienda');
    expect(pickupDate).toContain('Marina, 237');

    const deliveryDate = service.getEstimatedDateLabel('delivery');
    expect(deliveryDate).toContain('24-48 horas laborables');
    expect(deliveryDate).toContain('refrigerado');

    const pickupPayment = service.getPaymentInstructions('pickup');
    expect(pickupPayment).toContain('tienda física');
    expect(pickupPayment).toContain('Bizum');

    const deliveryPayment = service.getPaymentInstructions('delivery');
    expect(deliveryPayment).toContain('Bizum');
    expect(deliveryPayment).toContain('reembolso');
  });

  it('submits an order, assigns reference and calculations, persists in repository, and updates signal', async () => {
    const service = new OrdersService();
    expect(service.latestOrder()).toBeNull();

    const order = await service.submitOrder({
      customer: {
        name: 'Carles Puig',
        email: 'carles@test.cat',
        phone: '612345678',
      },
      items: [
        {
          name: 'Secallona artesana',
          price: 6.8,
          quantity: 2,
          productNumber: '02',
        },
        {
          name: 'Formatge de Maó semicurat',
          price: 9.5,
          quantity: 1,
          productNumber: '05',
        },
      ],
      fulfillment: 'pickup',
      shippingCost: 0,
      shippingZoneLabel: 'Recogida en tienda (gratis)',
    });

    expect(order.reference).toMatch(/^CS-\d{4}-\d+$/);
    expect(order.subtotal).toBeCloseTo(6.8 * 2 + 9.5, 2);
    expect(order.shippingCost).toBe(0);
    expect(order.total).toBeCloseTo(23.1, 2);
    expect(order.status).toBe('confirmed');
    expect(order.items.length).toBe(2);
    expect(order.customer.name).toBe('Carles Puig');

    expect(service.latestOrder()).toEqual(order);

    const fetched = await service.getOrder(order.reference!);
    expect(fetched).toEqual(order);

    const sentEmails = service.notifications.getSentEmails();
    expect(sentEmails.length).toBe(2);
    expect(sentEmails.some((e) => e.to === 'carles@test.cat')).toBe(true);
    expect(sentEmails.some((e) => e.to === 'sarda@calsarda.com')).toBe(true);

    service.clearLatestOrder();
    expect(service.latestOrder()).toBeNull();
  });

  it('supports custom repository via OrdersRepository Seam interface', async () => {
    const customOrders: Order[] = [];
    const customRepo: OrdersRepository = {
      saveOrder: async (ord) => {
        customOrders.push(ord);
        return ord;
      },
      getOrder: async (ref) => customOrders.find((o) => o.reference === ref) ?? null,
      getAllOrders: async () => [...customOrders],
    };

    const service = new OrdersService(customRepo);
    await service.submitOrder({
      customer: {
        name: 'Marta Soler',
        email: 'marta@test.cat',
        phone: '699887766',
        address: 'Carrer Aragó 400',
        postalCode: '08013',
        city: 'Barcelona',
      },
      items: [
        {
          name: 'Café 100% Arábica',
          price: 5.5,
          quantity: 2,
        },
      ],
      fulfillment: 'delivery',
      shippingCost: 7.99,
      shippingZoneLabel: 'Cataluña (7,99 €)',
    });

    expect(customOrders.length).toBe(1);
    expect(customOrders[0].customer.name).toBe('Marta Soler');
    expect(customOrders[0].shippingCost).toBe(7.99);
    expect(customOrders[0].total).toBeCloseTo(11.0 + 7.99, 2);

    const fetched = await customRepo.getOrder(customOrders[0].reference!);
    expect(fetched).toEqual(customOrders[0]);
  });

  it('InMemoryOrdersRepository correctly stores and fetches orders', async () => {
    const repo = new InMemoryOrdersRepository();
    const sampleOrder: Order = {
      reference: 'CS-2026-9999',
      customer: { name: 'Joan', email: 'joan@test.cat' },
      items: [],
      total: 50,
      status: 'confirmed',
    };

    await repo.saveOrder(sampleOrder);
    const found = await repo.getOrder('CS-2026-9999');
    expect(found).toEqual(sampleOrder);

    const notFound = await repo.getOrder('CS-9999-0000');
    expect(notFound).toBeNull();

    const all = await repo.getAllOrders!();
    expect(all.length).toBe(1);
  });
});

describe('SupabaseOrdersRepository', () => {
  it('persists order into orders table and line items into order_items table in Supabase', async () => {
    const mockClient = createMockSupabaseClient();
    const repo = new SupabaseOrdersRepository(mockClient);

    const newOrder: Order = {
      reference: 'CS-2026-1042',
      customer: {
        name: 'Montserrat Caballe',
        email: 'montserrat@test.cat',
        phone: '932325508',
        address: 'Carrer Gran de Gràcia, 12',
        postalCode: '08012',
        city: 'Barcelona',
      },
      items: [
        { name: 'Secallona artesana', price: 6.8, quantity: 2 },
        { name: 'Formatge Garrotxa', price: 14.5, quantity: 1 },
      ],
      subtotal: 28.1,
      shippingCost: 7.99,
      total: 36.09,
      fulfillment: 'delivery',
      shippingZoneLabel: 'Cataluña (7,99 €)',
      estimatedDate: 'Entrega en 24-48h',
      paymentMethod: 'Bizum',
      status: 'confirmed',
    };

    const saved = await repo.saveOrder(newOrder);

    expect(saved.id).toBe('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    expect(saved.reference).toBe('CS-2026-1042');

    // Verify orders table received record
    expect(mockClient.ordersDb.length).toBe(1);
    expect(mockClient.ordersDb[0].user_id).toBe('usr-auth-test-uuid');
    expect(mockClient.ordersDb[0].customer_name).toBe('Montserrat Caballe');
    expect(mockClient.ordersDb[0].total).toBe(36.09);
    expect(mockClient.ordersDb[0].shipping_address.reference).toBe('CS-2026-1042');

    // Verify order_items table received 2 items with foreign key
    expect(mockClient.orderItemsDb.length).toBe(2);
    expect(mockClient.orderItemsDb[0].order_id).toBe('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    expect(mockClient.orderItemsDb[0].product_name).toBe('Secallona artesana');
    expect(mockClient.orderItemsDb[0].quantity).toBe(2);
    expect(mockClient.orderItemsDb[1].product_name).toBe('Formatge Garrotxa');

    // Verify fetching by reference
    const fetched = await repo.getOrder('CS-2026-1042');
    expect(fetched).toBeTruthy();
    expect(fetched?.customer.name).toBe('Montserrat Caballe');
    expect(fetched?.items.length).toBe(2);

    // Verify fetching by UUID id
    const fetchedById = await repo.getOrder('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    expect(fetchedById).toBeTruthy();
    expect(fetchedById?.reference).toBe('CS-2026-1042');

    // Verify getAllOrders
    const all = await repo.getAllOrders!();
    expect(all.length).toBe(1);
    expect(all[0].customer.email).toBe('montserrat@test.cat');
  });

  describe('scheduled date, time slot and customer notes', () => {
    const scheduledOrder: Order = {
      reference: 'CS-2026-1225',
      customer: { name: 'Núria', email: 'nuria@test.cat' },
      items: [{ name: 'Pernil ibèric', price: 20, quantity: 1 }],
      subtotal: 20,
      total: 20,
      fulfillment: 'pickup',
      status: 'recibido',
      scheduledDate: '2026-12-29',
      scheduledTimeSlot: '17:00 - 19:00',
      notes: 'Tallat ben fi, si us plau',
    };
    const schedule = {
      scheduledDate: '2026-12-29',
      scheduledTimeSlot: '17:00 - 19:00',
      notes: 'Tallat ben fi, si us plau',
    };

    it('are stored in Supabase and read back by the workshop and the customer', async () => {
      const client = createMockSupabaseClient();
      await new SupabaseOrdersRepository(client).saveOrder(scheduledOrder);

      // Otro navegador, sin nada en memoria
      const repo = new SupabaseOrdersRepository(client);
      expect(await repo.getOrder('CS-2026-1225')).toMatchObject(schedule);
      expect((await repo.getAllOrders())[0]).toMatchObject(schedule);
    });

    it('survive changing the status and weighing the products', async () => {
      const client = createMockSupabaseClient();
      await new SupabaseOrdersRepository(client).saveOrder(scheduledOrder);

      const repo = new SupabaseOrdersRepository(client);
      await repo.updateOrderStatus('CS-2026-1225', 'en_preparacion');
      const [order] = await repo.getAllOrders();
      const updated = await repo.updateOrder({ ...order, total: 21.5 });

      expect(updated).toMatchObject({ ...schedule, total: 21.5, status: 'en_preparacion' });
    });

    it('does not show the internal reference of older orders as a customer note', async () => {
      const client = createMockSupabaseClient();
      const repo = new SupabaseOrdersRepository(client);
      await repo.saveOrder({ ...scheduledOrder, notes: undefined });
      expect((await repo.getOrder('CS-2026-1225'))?.notes).toBeUndefined();

      client.ordersDb[0].notes = 'Ref: CS-2026-1225';
      expect((await repo.getOrder('CS-2026-1225'))?.notes).toBeUndefined();
      expect((await repo.getAllOrders())[0].notes).toBeUndefined();
    });
  });

  describe('billing data, payment and discounts', () => {
    const paidOrder: Order = {
      reference: 'CS-2026-1226',
      customer: {
        name: 'Laia Vidal',
        email: 'laia@empresa.cat',
        taxId: 'B12345678',
        companyName: 'Empresa Vidal SL',
      },
      items: [
        { name: 'Pernil ibèric 200g', price: 20, quantity: 1 },
        { name: 'Cava', price: 30, quantity: 1 },
      ],
      subtotal: 50,
      shippingCost: 5,
      discount: 10,
      couponCode: 'BENVINGUTS10',
      giftCardDiscount: 15,
      giftCardCode: 'REGAL-CS-TEST',
      total: 30,
      fulfillment: 'delivery',
      status: 'en_preparacion',
      paymentMethodType: 'card',
      paymentStatus: 'confirmed',
      paymentTransactionId: 'tx_123',
    };
    const { reference: _reference, items: _items, status: _status, ...stored } = paidOrder;

    async function reopen() {
      const client = createMockSupabaseClient();
      await new SupabaseOrdersRepository(client).saveOrder(paidOrder);
      // Otro navegador, sin nada en memoria
      return { client, repo: new SupabaseOrdersRepository(client) };
    }

    it('are stored in Supabase and read back in both the order and the list', async () => {
      const { repo } = await reopen();
      expect(await repo.getOrder('CS-2026-1226')).toMatchObject(stored);
      expect((await repo.getAllOrders())[0]).toMatchObject(stored);
    });

    it('survive changing the status', async () => {
      const { repo } = await reopen();
      const updated = await repo.updateOrderStatus('CS-2026-1226', 'enviado');
      expect(updated).toMatchObject({ ...stored, status: 'enviado' });
    });

    it('survive weighing, which keeps the coupon and the gift card in the total', async () => {
      const { client } = await reopen();
      const service = new OrdersService(undefined, client);
      await service.updateOrderWeighing('CS-2026-1226', 0, 220);

      // 22 + 30 de productos, 5 de envío, menos 10 de cupón y 15 de tarjeta regalo
      const expected = { ...stored, subtotal: 52, total: 32 };
      const reread = new SupabaseOrdersRepository(client);
      expect(await reread.getOrder('CS-2026-1226')).toMatchObject(expected);
      expect(client.ordersDb[0].total).toBe(32);
    });

    it('are left empty when the customer did not fill them in', async () => {
      const client = createMockSupabaseClient();
      const repo = new SupabaseOrdersRepository(client);
      await repo.saveOrder({
        reference: 'CS-2026-1227',
        customer: { name: 'Pau', email: 'pau@test.cat', taxId: '', companyName: '' },
        items: [],
        total: 10,
        status: 'recibido',
      });
      const order = await repo.getOrder('CS-2026-1227');
      expect(order?.customer.taxId).toBeUndefined();
      expect(order?.customer.companyName).toBeUndefined();
      expect(order?.paymentStatus).toBeUndefined();
      expect(order?.discount).toBeUndefined();
    });
  });

  it('falls back to memory repository gracefully when Supabase client is null', async () => {
    const fallbackRepo = new InMemoryOrdersRepository();
    const repo = new SupabaseOrdersRepository(null, fallbackRepo);

    const testOrder: Order = {
      reference: 'CS-2026-5555',
      customer: { name: 'Pere', email: 'pere@test.cat' },
      items: [{ name: 'Llonganissa', price: 8.0, quantity: 1 }],
      total: 8.0,
      status: 'confirmed',
    };

    const saved = await repo.saveOrder(testOrder);
    expect(saved.reference).toBe('CS-2026-5555');

    const fetched = await repo.getOrder('CS-2026-5555');
    expect(fetched).toEqual(testOrder);

    const all = await repo.getAllOrders!();
    expect(all.length).toBe(1);
  });

  it('falls back to local repository when Supabase query returns error or throws exception', async () => {
    const failingClient = {
      from: () => ({
        insert: () => ({
          select: () => ({
            single: async () => ({ data: null, error: { message: 'Database connection failed' } }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    const fallbackRepo = new InMemoryOrdersRepository();
    const repo = new SupabaseOrdersRepository(failingClient, fallbackRepo);

    const testOrder: Order = {
      reference: 'CS-2026-7777',
      customer: { name: 'Laia', email: 'laia@test.cat' },
      items: [],
      total: 10,
      status: 'confirmed',
    };

    const saved = await repo.saveOrder(testOrder);
    expect(saved.reference).toBe('CS-2026-7777');

    const fetched = await fallbackRepo.getOrder('CS-2026-7777');
    expect(fetched).toBeTruthy();
  });

  it('OrdersService utilizes SupabaseOrdersRepository when SUPABASE_CLIENT is provided', async () => {
    const mockClient = createMockSupabaseClient();
    const service = new OrdersService(undefined, mockClient);

    const order = await service.submitOrder({
      customer: { name: 'Ramon', email: 'ramon@test.cat' },
      items: [{ name: 'Fuet artesà', price: 4.5, quantity: 1 }],
      fulfillment: 'pickup',
    });

    expect(order.id).toBe('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    expect(mockClient.ordersDb.length).toBe(1);
    expect(mockClient.orderItemsDb.length).toBe(1);
  });

  it('uses client-generated UUID and inserts order items when select return is empty (RLS restricted)', async () => {
    let capturedOrderPayload: any = null;
    let capturedItemsPayload: any = null;

    const rlsMockClient = {
      from: (table: string) => ({
        insert: (payload: any) => {
          if (table === 'orders') {
            capturedOrderPayload = payload;
            return {
              select: () => ({
                single: async () => ({ data: null, error: null }),
              }),
            };
          }
          if (table === 'order_items') {
            capturedItemsPayload = payload;
            return Promise.resolve({ error: null });
          }
          return Promise.resolve({ error: null });
        },
      }),
    } as unknown as SupabaseClient;

    const repo = new SupabaseOrdersRepository(rlsMockClient);
    const orderToSave: Order = {
      reference: 'CS-2026-8888',
      customer: { name: 'Jordi', email: 'jordi@test.cat' },
      items: [{ name: 'Sobrassada de Mallorca', price: 7.2, quantity: 2 }],
      total: 14.4,
      status: 'confirmed',
    };

    const saved = await repo.saveOrder(orderToSave);

    expect(saved.id).toBeTruthy();
    expect(capturedOrderPayload.id).toBe(saved.id);
    expect(capturedItemsPayload.length).toBe(1);
    expect(capturedItemsPayload[0].order_id).toBe(saved.id);
    expect(capturedItemsPayload[0].product_name).toBe('Sobrassada de Mallorca');
  });

  it('updates order status in InMemoryOrdersRepository and in OrdersService signal', async () => {
    const memoryRepo = new InMemoryOrdersRepository();
    const service = new OrdersService(memoryRepo);

    const created = await service.submitOrder({
      customer: { name: 'Marta Roca', email: 'marta@test.cat' },
      items: [{ name: 'Pa de Pagès', price: 3.5, quantity: 1 }],
      fulfillment: 'pickup',
    });

    expect(created.status).toBe('confirmed');

    // Actualizar estado a 'en_preparacion'
    const updated1 = await service.updateOrderStatus(created.reference!, 'en_preparacion');
    expect(updated1).not.toBeNull();
    expect(updated1?.status).toBe('en_preparacion');
    expect(service.allOrders().find((o) => o.reference === created.reference)?.status).toBe(
      'en_preparacion',
    );
    expect(service.latestOrder()?.status).toBe('en_preparacion');

    // Actualizar a 'listo_recogida'
    const updated2 = await service.updateOrderStatus(created.reference!, 'listo_recogida');
    expect(updated2?.status).toBe('listo_recogida');
    expect(service.allOrders().find((o) => o.reference === created.reference)?.status).toBe(
      'listo_recogida',
    );
    expect(service.notifications.lastDispatchedAlert()?.newStatus).toBe('listo_recogida');
    expect(service.notifications.lastDispatchedAlert()?.orderReference).toBe(created.reference);

    // Intentar actualizar pedido inexistente
    const notFound = await service.updateOrderStatus('CS-UNKNOWN-999', 'cancelado');
    expect(notFound).toBeNull();
  });

  it('preserves status: proforma and dispatches proforma quote notifications without confirming order', async () => {
    const memoryRepo = new InMemoryOrdersRepository();
    const service = new OrdersService(memoryRepo);

    const proformaSpy = vi.spyOn(service.notifications, 'sendProformaQuoteNotifications');
    const confirmSpy = vi.spyOn(service.notifications, 'sendOrderConfirmationNotifications');

    const created = await service.submitOrder({
      reference: 'PRF-2026-9999',
      customer: { name: 'Empresa Test', companyName: 'Empresa Test SL', email: 'b2b@test.cat' },
      items: [{ name: 'Lote Navidad Gourmet', price: 60.0, quantity: 10 }],
      total: 600.0,
      fulfillment: 'delivery',
      status: 'proforma',
      paymentStatus: 'pending',
    });

    expect(created.status).toBe('proforma');
    expect(created.paymentStatus).toBe('pending');
    expect(proformaSpy).toHaveBeenCalledWith(created);
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  describe('marking the payment as collected', () => {
    const order: Order = {
      reference: 'CS-2026-1228',
      customer: { name: 'Laia', email: 'laia@test.cat', taxId: 'B12345678' },
      items: [{ name: 'Cava', price: 30, quantity: 1 }],
      subtotal: 30,
      discount: 5,
      total: 25,
      fulfillment: 'pickup',
      status: 'listo_recogida',
      paymentStatus: 'pending',
    };

    const repositories: [string, () => OrdersRepository][] = [
      ['Supabase', () => new SupabaseOrdersRepository(createMockSupabaseClient())],
      ['this browser', () => new LocalStorageOrdersRepository()],
      ['memory', () => new InMemoryOrdersRepository()],
    ];

    afterEach(() => localStorage.removeItem('cal-sarda-orders'));

    describe.each(repositories)('in %s', (_name, createRepository) => {
      async function changeStatus(initial: Partial<Order>, status: Order['status']) {
        const repo = createRepository();
        await repo.saveOrder({ ...order, ...initial });
        const service = new OrdersService(repo);
        await service.loadAllOrders();
        await service.updateOrderStatus(order.reference!, status);
        const stored = await repo.getOrder(order.reference!);
        expect(service.allOrders()[0].paymentStatus).toBe(stored?.paymentStatus);
        return stored;
      }

      it('happens when the order is delivered, keeping everything else', async () => {
        expect(await changeStatus({}, 'entregado')).toMatchObject({
          ...order,
          status: 'entregado',
          paymentStatus: 'confirmed',
        });
      });

      it('happens when a quote is confirmed', async () => {
        const stored = await changeStatus({ status: 'proforma' }, 'recibido');
        expect(stored).toMatchObject({ status: 'recibido', paymentStatus: 'confirmed' });
      });

      it('does not happen when a quote is cancelled', async () => {
        const cancelled = await changeStatus({ status: 'proforma' }, 'cancelado');
        expect(cancelled?.paymentStatus).toBe('pending');
      });

      it('does not happen in the steps before delivery', async () => {
        const ready = await changeStatus({ status: 'en_preparacion' }, 'listo_recogida');
        expect(ready?.paymentStatus).toBe('pending');
      });

      it('leaves a failed payment as it is', async () => {
        const failed = await changeStatus({ paymentStatus: 'failed' }, 'entregado');
        expect(failed?.paymentStatus).toBe('failed');
      });
    });

    it('does not invent a payment for older orders that never stored one', async () => {
      const repo = new InMemoryOrdersRepository([{ ...order, paymentStatus: undefined }]);
      const updated = await new OrdersService(repo).updateOrderStatus(
        order.reference!,
        'entregado',
      );
      expect(updated?.paymentStatus).toBeUndefined();
    });
  });

  describe('Cut-to-order weighing in obrador (#54)', () => {
    it('correctly identifies cut-to-order products and infers estimated weights', () => {
      const service = new OrdersService(new InMemoryOrdersRepository());

      expect(service.isCutToOrderProduct('Jamón Ibérico de Bellota al corte 200g')).toBe(true);
      expect(service.isCutToOrderProduct('Formatge Garrotxa semicurat tallat')).toBe(true);
      expect(service.isCutToOrderProduct('Secallona artesana d’Osona')).toBe(true);
      expect(service.isCutToOrderProduct('Conservas Espinaler Berberechos')).toBe(false);

      expect(service.inferEstimatedWeight('Pernil ibèric 200g')).toBe(200);
      expect(service.inferEstimatedWeight('Formatge Mahó 1kg')).toBe(1000);
      expect(service.inferEstimatedWeight('Llonganissa artesana')).toBe(250);
    });

    it('adjusts weight on scale and recalculates item price, subtotal and order total proportionally', async () => {
      const memoryRepo = new InMemoryOrdersRepository();
      const service = new OrdersService(memoryRepo);

      const order: Order = {
        reference: 'CS-2026-WEIGH-01',
        customer: {
          name: 'Ferran Adrià',
          email: 'ferran@elbulli.cat',
          phone: '932000000',
          address: 'Cala Montjoi',
          postalCode: '17480',
          city: 'Roses',
        },
        items: [
          {
            name: 'Pernil Ibèric al tall 200g',
            price: 20.0,
            quantity: 1,
            estimatedWeightGrams: 200,
          },
          {
            name: 'Pa amb Tomàquet artesà',
            price: 4.0,
            quantity: 2,
          },
        ],
        subtotal: 28.0,
        shippingCost: 5.0,
        total: 33.0,
        status: 'en_preparacion',
      };

      await memoryRepo.saveOrder(order);
      await service.loadAllOrders();

      // Ajustar peso de 200g a 220g (+10% -> precio de 20.0 a 22.0)
      const updated = await service.updateOrderWeighing('CS-2026-WEIGH-01', 0, 220);

      expect(updated).not.toBeNull();
      expect(updated?.items[0].realWeightGrams).toBe(220);
      expect(updated?.items[0].price).toBe(22.0); // 20 * (220 / 200) = 22.0
      expect(updated?.subtotal).toBe(30.0); // 22.0 + 8.0 = 30.0
      expect(updated?.total).toBe(35.0); // 30.0 + 5.0 shipping = 35.0

      // Re-verificar que en memoria quedó guardado
      const fetched = await memoryRepo.getOrder('CS-2026-WEIGH-01');
      expect(fetched?.items[0].realWeightGrams).toBe(220);
      expect(fetched?.total).toBe(35.0);
    });

    describe('correcting a weight already saved in Supabase', () => {
      const reference = 'CS-2026-WEIGH-03';
      async function placeOrder() {
        const client = createMockSupabaseClient();
        await new SupabaseOrdersRepository(client).saveOrder({
          reference,
          customer: { name: 'Ona', email: 'ona@test.cat' },
          items: [
            { name: 'Pernil 200g', price: 19.99, quantity: 1 },
            { name: 'Fuet 150g', price: 6, quantity: 1 },
            { name: 'Cava', price: 10, quantity: 1 },
          ],
          subtotal: 35.99,
          total: 35.99,
          status: 'en_preparacion',
        });
        // Cada pesaje se hace desde una sesión nueva del panel
        const weigh = (index: number, grams: number) =>
          new OrdersService(undefined, client).updateOrderWeighing(reference, index, grams);
        const names = async () =>
          (await new SupabaseOrdersRepository(client).getOrder(reference))?.items.map(
            (item) => item.name,
          );
        return { client, weigh, names };
      }

      it('starts again from the original price, however many times it is corrected', async () => {
        const { weigh } = await placeOrder();
        await weigh(0, 3);
        await weigh(0, 220);
        const order = await weigh(0, 200);
        expect(order?.items[0]).toMatchObject({ price: 19.99, realWeightGrams: 200 });
        expect(order?.total).toBe(35.99);
      });

      it('keeps the lines in order, so the corrected product is the chosen one', async () => {
        const { client, weigh, names } = await placeOrder();
        await weigh(1, 300);
        // Una sola línea reescrita queda la última en la tabla
        client.orderItemsDb.push(client.orderItemsDb.shift());
        expect(await names()).toEqual(['Pernil 200g', 'Fuet 150g', 'Cava']);

        const order = await weigh(1, 150);
        expect(order?.items.map((item) => item.price)).toEqual([19.99, 6, 10]);
      });

      it('recovers the price of orders weighed before the original price was stored', async () => {
        const { client, weigh } = await placeOrder();
        delete client.ordersDb[0].shipping_address.lines;
        Object.assign(client.orderItemsDb[0], { unit_price: 21.99, real_weight_grams: 220 });

        expect((await weigh(0, 200))?.items[0].price).toBe(19.99);
        expect((await weigh(0, 400))?.items[0].price).toBe(39.98);
      });

      it('also recovers it after weighing another product of the same order', async () => {
        const { client, weigh } = await placeOrder();
        delete client.ordersDb[0].shipping_address.lines;
        Object.assign(client.orderItemsDb[0], { unit_price: 21.99, real_weight_grams: 220 });

        await weigh(1, 300);
        const order = await weigh(0, 200);
        expect(order?.items.map((item) => item.price)).toEqual([19.99, 12, 10]);
      });
    });

    it('never lowers the total below zero when the gift card covers the weighed order', async () => {
      const repo = new InMemoryOrdersRepository();
      const service = new OrdersService(repo);
      await repo.saveOrder({
        reference: 'CS-2026-WEIGH-02',
        customer: { name: 'Ada', email: 'ada@test.cat' },
        items: [{ name: 'Fuet 200g', price: 20, quantity: 1 }],
        subtotal: 20,
        giftCardDiscount: 20,
        total: 0,
        status: 'en_preparacion',
      });

      expect((await service.updateOrderWeighing('CS-2026-WEIGH-02', 0, 180))?.total).toBe(0);
    });

    it('persists weighing adjustment to Supabase orders and order_items tables via SupabaseOrdersRepository', async () => {
      const mockClient = createMockSupabaseClient();
      const service = new OrdersService(undefined, mockClient);

      const created = await service.submitOrder({
        customer: { name: 'Josep Roca', email: 'josep@celler.cat' },
        items: [
          {
            name: 'Pernil Ibèric de Bellota 200g',
            price: 25.0,
            quantity: 1,
            estimatedWeightGrams: 200,
          },
          {
            name: 'Formatge d’Ovellla Curat',
            price: 10.0,
            quantity: 1,
          },
        ],
        fulfillment: 'pickup',
      });

      expect(mockClient.ordersDb.length).toBe(1);
      expect(mockClient.orderItemsDb.length).toBe(2);

      // Scale weight measured in store: 240g instead of 200g (+20% -> 30.0 €)
      const adjusted = await service.updateOrderWeighing(created.reference!, 0, 240);

      expect(adjusted).not.toBeNull();
      expect(adjusted?.items[0].realWeightGrams).toBe(240);
      expect(adjusted?.items[0].price).toBe(30.0);
      expect(adjusted?.subtotal).toBe(40.0); // 30.0 + 10.0 = 40.0
      expect(adjusted?.total).toBe(40.0);

      // Verify Supabase orders table received the new total and subtotal
      expect(mockClient.ordersDb[0].total).toBe(40.0);
      expect(mockClient.ordersDb[0].shipping_address.subtotal).toBe(40.0);

      // Verify Supabase order_items table received updated unit_price and real_weight_grams
      const pernilItem = mockClient.orderItemsDb.find(
        (it) => it.product_name === 'Pernil Ibèric de Bellota 200g',
      );
      expect(pernilItem).toBeTruthy();
      expect(pernilItem.unit_price).toBe(30.0);
      expect(pernilItem.real_weight_grams).toBe(240);

      // Verify fetching from Supabase repository returns updated weight and price
      const fetchedFromRepo = await service.getOrder(created.reference!);
      expect(fetchedFromRepo?.total).toBe(40.0);
      expect(fetchedFromRepo?.items[0].realWeightGrams).toBe(240);
      expect(fetchedFromRepo?.items[0].price).toBe(30.0);
    });
  });
});

describe('Persistencia de pedidos en el navegador', () => {
  const STORAGE_KEY = 'cal-sarda-orders';

  /** Crea un servicio nuevo, como ocurre al recargar la página. */
  function loadPage(platform = 'browser'): OrdersService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        { provide: SUPABASE_CLIENT, useValue: null },
      ],
    });
    return TestBed.inject(OrdersService);
  }

  const submit = (service: OrdersService, name: string) =>
    service.submitOrder({
      customer: { name, email: 'cliente@example.com', phone: '600000000' },
      items: [{ name: 'Fuet 200g', price: 10, quantity: 1 }],
      fulfillment: 'pickup',
    });

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps submitted orders after reloading, newest first and before the samples', async () => {
    const service = loadPage();
    const first = await submit(service, 'Primero');
    const second = await submit(service, 'Segundo');

    const reloaded = loadPage();
    const orders = await reloaded.getAllOrders();

    expect(orders.slice(0, 2).map((o) => o.reference)).toEqual([second.reference, first.reference]);
    expect(orders.length).toBe(DEFAULT_INITIAL_ORDERS.length + 2);
    expect(await reloaded.getOrder(first.reference!)).toEqual(first);
    const own = await reloaded.getOrdersByCustomerEmail('cliente@example.com');
    expect(own.length).toBe(2);
  });

  it('keeps status and weighing changes after reloading, also on sample orders', async () => {
    const service = loadPage();
    const order = await submit(service, 'Cliente');
    await service.updateOrderStatus(order.reference!, 'listo_recogida');
    await service.updateOrderWeighing(order.reference!, 0, 220);
    await service.updateOrderStatus('CS-2026-1042', 'cancelado');

    const reloaded = loadPage();
    const stored = await reloaded.getOrder(order.reference!);
    expect(stored?.status).toBe('listo_recogida');
    expect(stored?.total).toBe(11);
    expect((await reloaded.getOrder('CS-2026-1042'))?.status).toBe('cancelado');
    const orders = await reloaded.getAllOrders();
    expect(orders.length).toBe(DEFAULT_INITIAL_ORDERS.length + 1);
  });

  it('does not lose orders placed from two open tabs', async () => {
    const tabA = loadPage();
    const tabB = loadPage();
    const a = await submit(tabA, 'Pestaña A');
    const b = await submit(tabB, 'Pestaña B');

    const references = (await loadPage().getAllOrders()).map((o) => o.reference);
    expect(references).toEqual(expect.arrayContaining([a.reference, b.reference]));
  });

  it('ignores corrupted data and keeps the valid orders', async () => {
    const order = await submit(loadPage(), 'Válido');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([null, 'texto', { reference: 'CS-2026-1' }, ...stored]),
    );
    const orders = await loadPage().getAllOrders();
    expect(orders[0].reference).toBe(order.reference);
    expect(orders.length).toBe(DEFAULT_INITIAL_ORDERS.length + 1);

    localStorage.setItem(STORAGE_KEY, '{no es json');
    expect((await loadPage().getAllOrders()).length).toBe(DEFAULT_INITIAL_ORDERS.length);
  });

  it('keeps the order during the session when the browser storage is full', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const service = loadPage();
    const order = await submit(service, 'Sin espacio');

    expect((await service.getOrder(order.reference!))?.customer.name).toBe('Sin espacio');
    expect((await service.getAllOrders())[0].reference).toBe(order.reference);
  });

  it('does not touch the browser storage on the server', async () => {
    await submit(loadPage('server'), 'SSR');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('does not mix up orders that have no id', async () => {
    const service = loadPage();
    const first = await submit(service, 'Primero');
    const second = await submit(service, 'Segundo');
    await service.updateOrderStatus(first.reference!, 'cancelado');

    const byReference = (ref?: string) => service.allOrders().find((o) => o.reference === ref);
    expect(byReference(first.reference)?.status).toBe('cancelado');
    expect(byReference(second.reference)?.customer.name).toBe('Segundo');
    expect(byReference(second.reference)?.status).toBe('confirmed');
    expect(service.latestOrder()?.reference).toBe(second.reference);
  });
});
