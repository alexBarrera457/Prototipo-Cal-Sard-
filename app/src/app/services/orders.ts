import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, InjectionToken, Optional, PLATFORM_ID, signal } from '@angular/core';
import type {
  CartItem,
  FulfillmentMethod,
  Order,
  OrderCustomer,
  OrderStatus,
  PaymentMethodType,
  PaymentStatus,
} from '@cal-sarda/domain';
import { NotificationService } from './notifications';
import { OPENING_HOURS_TEXT } from './opening-hours';
import { SUPABASE_CLIENT, type SupabaseClient } from './supabase';

export type {
  CartItem,
  FulfillmentMethod,
  Order,
  OrderCustomer,
  OrderStatus,
  PaymentMethodType,
  PaymentStatus,
};

export interface CreateOrderInput {
  reference?: string;
  customer: OrderCustomer;
  items: CartItem[];
  fulfillment: FulfillmentMethod;
  shippingZoneLabel?: string;
  shippingCost?: number;
  discount?: number;
  couponCode?: string;
  giftCardDiscount?: number;
  giftCardCode?: string;
  subtotal?: number;
  total?: number;
  status?: OrderStatus;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  paymentMethod?: string;
  paymentMethodType?: PaymentMethodType;
  paymentStatus?: PaymentStatus;
  paymentTransactionId?: string;
  notes?: string;
}

/**
 * Seam (Costura): Interfaz que desacopla la persistencia de pedidos de la lógica de negocio.
 * Permite alternar entre almacenamiento en memoria (tests y modo sin conexión) y Supabase (Issue #19).
 */
export interface OrdersRepository {
  saveOrder(order: Order): Promise<Order>;
  getOrder(referenceOrId: string): Promise<Order | null>;
  getAllOrders?(): Promise<Order[]>;
  updateOrderStatus?(
    referenceOrId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ): Promise<Order | null>;
  updateOrder?(order: Order): Promise<Order | null>;
}

export const ORDERS_REPOSITORY = new InjectionToken<OrdersRepository>('ORDERS_REPOSITORY');

/**
 * Indica si dos registros son el mismo pedido. Los pedidos sin conexión no tienen `id`,
 * así que dos `id` ausentes no cuentan como coincidencia.
 */
export function isSameOrder(a?: Order | null, b?: Order | null): boolean {
  if (!a || !b) return false;
  return (!!a.reference && a.reference === b.reference) || (!!a.id && a.id === b.id);
}

export const DEFAULT_INITIAL_ORDERS: Order[] = [
  {
    id: 'b6f2f310-7214-4c42-b062-817366304101',
    reference: 'CS-2026-1042',
    customer: {
      name: 'Montserrat Puig',
      email: 'montserrat.puig@gmail.com',
      phone: '612 345 678',
    },
    items: [
      { name: 'Pa de Pagès Tradicional (1kg)', price: 3.5, quantity: 2 },
      { name: 'Cafè de Finca Torrat Artesanal 250g', price: 8.5, quantity: 1 },
      { name: 'Oli d’Oliva Verge Extra Siurana 500ml', price: 13.5, quantity: 2 },
    ],
    subtotal: 42.5,
    shippingCost: 0,
    total: 42.5,
    fulfillment: 'pickup',
    status: 'listo_recogida',
    estimatedDate: 'Disponible para recogida hoy en Carrer de Marina, 237, Barcelona',
    paymentMethod: 'Pago en tienda física en el momento de la recogida.',
    notes: 'Por favor, el pan cortado en rebanadas gruesas.',
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304102',
    reference: 'CS-2026-1041',
    customer: {
      name: 'Jaume Sardà',
      email: 'cliente@calsarda.com',
      phone: '633 456 789',
      address: 'Carrer de Mallorca, 184, 3º 2ª',
      postalCode: '08036',
      city: 'Barcelona',
    },
    items: [
      { name: 'Cistella Selecció Formatges Artesans', price: 42.0, quantity: 1 },
      { name: 'Llonganissa de Vic Tradicional', price: 9.8, quantity: 2 },
      { name: 'Vi Negre Selecció Priorat 75cl', price: 17.3, quantity: 1 },
    ],
    subtotal: 78.9,
    shippingCost: 4.9,
    total: 83.8,
    fulfillment: 'delivery',
    shippingZoneLabel: 'Barcelona ciutat (08001 - 08042)',
    status: 'en_preparacion',
    estimatedDate: 'Entrega estimada en 24-48 horas laborables',
    paymentMethod: 'Pago por Bizum al confirmar el encargo telefónicamente.',
    notes: 'Timbre número 2. Llamar al móvil si no contesta.',
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304109',
    reference: 'CS-2026-1043',
    customer: {
      name: 'Jaume Sardà',
      email: 'cliente@calsarda.com',
      phone: '611 223 344',
    },
    items: [
      {
        name: 'Formatge d’Ovella Curat Vell de Pastor',
        price: 16.5,
        quantity: 1,
        productNumber: '03',
      },
      { name: 'Xoriço Ibèric de Bellota Artesà', price: 9.9, quantity: 1, productNumber: '02' },
      { name: 'Pa de Pagès Tradicional d’Obrador', price: 3.8, quantity: 1, productNumber: '05' },
    ],
    subtotal: 30.2,
    shippingCost: 0,
    total: 30.2,
    fulfillment: 'pickup',
    status: 'listo_recogida',
    estimatedDate: 'A punt per recollir al mostrador de Marina 237',
    paymentMethod: 'Pago en tienda (Tarjeta o Efectivo)',
    notes: 'Pa tallat a llesques per favor.',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304106',
    reference: 'CS-2026-1035',
    customer: {
      name: 'Jaume Sardà',
      email: 'cliente@calsarda.com',
      phone: '633 999 888',
    },
    items: [
      { name: 'Cafè de Finca Torrat Artesanal 250g', price: 8.5, quantity: 2 },
      { name: 'Carquinyolis Artesans d’Ametlla 250g', price: 7.5, quantity: 1 },
    ],
    subtotal: 24.5,
    shippingCost: 0,
    total: 24.5,
    fulfillment: 'pickup',
    status: 'entregado',
    estimatedDate: 'Entregado en tienda Carrer de Marina, 237',
    paymentMethod: 'Pago en tienda',
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304103',
    reference: 'CS-2026-1040',
    customer: {
      name: 'Laia Vidal',
      email: 'laia.vidal@empresa.cat',
      phone: '677 889 900',
    },
    items: [
      { name: 'Mel Ecològica de Romaní 500g', price: 7.2, quantity: 2 },
      { name: 'Carquinyolis Artesans d’Ametlla 250g', price: 8.4, quantity: 2 },
    ],
    subtotal: 31.2,
    shippingCost: 0,
    total: 31.2,
    fulfillment: 'pickup',
    status: 'recibido',
    estimatedDate: 'Disponible para recogida a partir de mañana en Carrer de Marina, 237',
    paymentMethod: 'Pago en tienda al recoger.',
    notes: 'Recogerá mi hermana por la tarde.',
    createdAt: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304104',
    reference: 'CS-2026-1039',
    customer: {
      name: 'Marc Rovira',
      email: 'marc.rovira@bcn.cat',
      phone: '655 123 456',
      address: 'Passeig de Sant Joan, 56, 1r 1a',
      postalCode: '08010',
      city: 'Barcelona',
    },
    items: [
      { name: 'Llot de Nadal Gastronòmic Especial Cal Sardà', price: 95.0, quantity: 1 },
      { name: 'Torró d’Agramunt Artesanal 300g', price: 10.0, quantity: 2 },
    ],
    subtotal: 115.0,
    shippingCost: 0,
    total: 115.0,
    fulfillment: 'delivery',
    shippingZoneLabel: 'Barcelona ciutat (08001 - 08042)',
    status: 'entregado',
    estimatedDate: 'Entregado hoy a las 11:30h',
    paymentMethod: 'Tarjeta de crédito / Bizum.',
    notes: 'Entregar en conserjería.',
    createdAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
  },
  {
    id: 'b6f2f310-7214-4c42-b062-817366304105',
    reference: 'CS-2026-1038',
    customer: {
      name: 'Carme Soler',
      email: 'carme.soler@gencat.cat',
      phone: '644 998 877',
      address: 'Carrer d’Aragó, 312, 4º',
      postalCode: '08009',
      city: 'Barcelona',
    },
    items: [
      { name: 'Formatge d’Obrador Madurat de Cabra 400g', price: 16.5, quantity: 1 },
      { name: 'Pernil Ibèric d’Engreix Tallat a Ganivet 100g', price: 14.0, quantity: 2 },
    ],
    subtotal: 44.5,
    shippingCost: 4.9,
    total: 49.4,
    fulfillment: 'delivery',
    shippingZoneLabel: 'Barcelona ciutat',
    status: 'enviado',
    estimatedDate: 'En reparto urgente hoy antes de las 19:00h',
    paymentMethod: 'Bizum',
    notes: 'Avisar antes de subir.',
    createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
];

/**
 * Adaptador en memoria para pruebas unitarias, SSR y modo sin conexión.
 */
@Injectable()
export class InMemoryOrdersRepository implements OrdersRepository {
  private orders: Order[] = [];

  constructor(@Optional() @Inject('INITIAL_ORDERS') initialOrders?: Order[]) {
    this.orders = initialOrders ? [...initialOrders] : [];
  }

  async saveOrder(order: Order): Promise<Order> {
    const saved: Order = { ...order };
    this.orders.unshift(saved);
    return saved;
  }

  async getOrder(referenceOrId: string): Promise<Order | null> {
    return this.orders.find((o) => o.reference === referenceOrId || o.id === referenceOrId) ?? null;
  }

  async getAllOrders(): Promise<Order[]> {
    return [...this.orders];
  }

  async updateOrderStatus(
    referenceOrId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ): Promise<Order | null> {
    const orderIndex = this.orders.findIndex(
      (o) => o.reference === referenceOrId || o.id === referenceOrId,
    );
    if (orderIndex === -1) {
      return null;
    }
    this.orders[orderIndex] = {
      ...this.orders[orderIndex],
      status,
      ...(paymentStatus ? { paymentStatus } : {}),
    };
    return { ...this.orders[orderIndex] };
  }

  async updateOrder(order: Order): Promise<Order | null> {
    const orderIndex = this.orders.findIndex(
      (o) =>
        (order.reference && o.reference === order.reference) || (order.id && o.id === order.id),
    );
    if (orderIndex === -1) {
      return null;
    }
    this.orders[orderIndex] = { ...order };
    return { ...this.orders[orderIndex] };
  }
}

/**
 * Adaptador que conserva los pedidos en el localStorage del navegador entre recargas.
 *
 * Solo guarda los pedidos nuevos o modificados y los combina con los iniciales al leer. Consulta
 * el almacenamiento en cada operación para no pisar los pedidos hechos desde otra pestaña.
 */
export class LocalStorageOrdersRepository implements OrdersRepository {
  private readonly storageKey = 'cal-sarda-orders';
  /** Copia en memoria para cuando el navegador no permite guardar (cuota o modo privado). */
  private unsaved: Order[] | null = null;

  constructor(private readonly initialOrders: Order[] = []) {}

  async saveOrder(order: Order): Promise<Order> {
    const saved: Order = { ...order };
    this.write([saved, ...this.read().filter((o) => !isSameOrder(o, saved))]);
    return saved;
  }

  async getOrder(referenceOrId: string): Promise<Order | null> {
    return this.find(referenceOrId);
  }

  async getAllOrders(): Promise<Order[]> {
    const stored = this.read();
    const added = stored.filter((o) => !this.initialOrders.some((i) => isSameOrder(i, o)));
    const initial = this.initialOrders.map((i) => stored.find((o) => isSameOrder(i, o)) ?? i);
    return [...added, ...initial];
  }

  async updateOrderStatus(
    referenceOrId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ): Promise<Order | null> {
    const order = this.find(referenceOrId);
    if (!order) return null;
    return this.updateOrder({ ...order, status, ...(paymentStatus ? { paymentStatus } : {}) });
  }

  async updateOrder(order: Order): Promise<Order | null> {
    const stored = this.read();
    const updated: Order = { ...order };
    if (stored.some((o) => isSameOrder(o, order))) {
      this.write(stored.map((o) => (isSameOrder(o, order) ? updated : o)));
    } else if (this.initialOrders.some((o) => isSameOrder(o, order))) {
      this.write([...stored, updated]);
    } else {
      return null;
    }
    return { ...updated };
  }

  private find(referenceOrId: string): Order | null {
    return (
      [...this.read(), ...this.initialOrders].find(
        (o) => o.reference === referenceOrId || o.id === referenceOrId,
      ) ?? null
    );
  }

  private read(): Order[] {
    if (this.unsaved) {
      return this.unsaved;
    }
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter(this.isOrder) : [];
    } catch {
      return [];
    }
  }

  private write(orders: Order[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(orders));
      this.unsaved = null;
    } catch {
      this.unsaved = orders;
    }
  }

  private isOrder(value: unknown): value is Order {
    const order = value as Partial<Order> | null;
    return (
      typeof order === 'object' &&
      order !== null &&
      typeof order.reference === 'string' &&
      typeof order.status === 'string' &&
      Number.isFinite(order.total) &&
      typeof order.customer === 'object' &&
      order.customer !== null &&
      Array.isArray(order.items)
    );
  }
}

const ORDER_COLUMNS = `
  id,
  customer_name,
  customer_email,
  customer_phone,
  shipping_address,
  status,
  total,
  notes,
  created_at,
  order_items (
    product_name,
    unit_price,
    quantity,
    real_weight_grams
  )
`;

/**
 * Adaptador de persistencia relacional en Supabase contra las tablas `orders` y `order_items`.
 * Incorpora fallback transparente a memoria en caso de desconexión o fallo de red.
 */
@Injectable()
export class SupabaseOrdersRepository implements OrdersRepository {
  private readonly fallbackRepo: OrdersRepository;

  constructor(
    @Optional()
    @Inject(SUPABASE_CLIENT)
    private readonly supabase?: SupabaseClient | null,
    @Optional()
    @Inject('FALLBACK_ORDERS_REPO')
    fallbackRepo?: OrdersRepository,
  ) {
    this.fallbackRepo = fallbackRepo ?? new InMemoryOrdersRepository();
  }

  /**
   * Datos del pedido sin columna propia. Al actualizar se reescribe entero: un campo que falte
   * aquí o en `toOrder` se borra del pedido guardado.
   */
  private toShippingAddress(order: Order): Record<string, unknown> {
    return {
      reference: order.reference,
      fulfillment: order.fulfillment,
      shippingZoneLabel: order.shippingZoneLabel,
      shippingCost: order.shippingCost,
      subtotal: order.subtotal,
      discount: order.discount,
      couponCode: order.couponCode,
      giftCardDiscount: order.giftCardDiscount,
      giftCardCode: order.giftCardCode,
      address: order.customer.address ?? null,
      postalCode: order.customer.postalCode ?? null,
      city: order.customer.city ?? null,
      taxId: order.customer.taxId || null,
      companyName: order.customer.companyName || null,
      estimatedDate: order.estimatedDate,
      scheduledDate: order.scheduledDate,
      scheduledTimeSlot: order.scheduledTimeSlot,
      paymentMethod: order.paymentMethod,
      paymentMethodType: order.paymentMethodType,
      paymentStatus: order.paymentStatus,
      paymentTransactionId: order.paymentTransactionId,
      // `order_items` no conserva ni el orden de las líneas ni su precio antes de pesarlas
      lines: order.items.map((item) => ({
        name: item.name,
        // Si ya estaba pesado y no consta el original, se omite para poder deducirlo del peso
        unitPrice: item.originalUnitPrice ?? (item.realWeightGrams ? undefined : item.price),
      })),
    };
  }

  /** Reconstruye el pedido a partir de su fila y sus líneas. */
  private toOrder(row: any): Order {
    const shipping: Record<string, any> = row.shipping_address ?? {};
    const lines: { name: string; unitPrice?: number }[] = shipping['lines'] ?? [];
    const position = (item: CartItem) => lines.findIndex((line) => line.name === item.name);
    const items = (row.order_items ?? [])
      .map((it: any): CartItem => ({
        name: it.product_name,
        price: Number(it.unit_price),
        quantity: Number(it.quantity),
        ...(it.real_weight_grams != null
          ? {
              realWeightGrams: Number(it.real_weight_grams),
              isCutToOrder: true,
              originalUnitPrice: lines.find((line) => line.name === it.product_name)?.unitPrice,
            }
          : {}),
      }))
      .sort((a: CartItem, b: CartItem) => position(a) - position(b));

    return {
      id: row.id,
      reference: shipping['reference'] ?? `CS-${row.id.substring(0, 4)}`,
      customer: {
        name: row.customer_name,
        email: row.customer_email,
        phone: row.customer_phone ?? undefined,
        address: shipping['address'] ?? undefined,
        postalCode: shipping['postalCode'] ?? undefined,
        city: shipping['city'] ?? undefined,
        taxId: shipping['taxId'] ?? undefined,
        companyName: shipping['companyName'] ?? undefined,
      },
      items,
      subtotal: shipping['subtotal'],
      shippingCost: shipping['shippingCost'],
      discount: shipping['discount'],
      couponCode: shipping['couponCode'],
      giftCardDiscount: shipping['giftCardDiscount'],
      giftCardCode: shipping['giftCardCode'],
      total: Number(row.total),
      fulfillment: shipping['fulfillment'] ?? 'pickup',
      shippingZoneLabel: shipping['shippingZoneLabel'],
      estimatedDate: shipping['estimatedDate'],
      scheduledDate: shipping['scheduledDate'],
      scheduledTimeSlot: shipping['scheduledTimeSlot'],
      paymentMethod: shipping['paymentMethod'],
      paymentMethodType: shipping['paymentMethodType'],
      paymentStatus: shipping['paymentStatus'],
      paymentTransactionId: shipping['paymentTransactionId'],
      notes: this.toCustomerNotes(row.notes, shipping['reference']),
      status: row.status,
      createdAt: row.created_at,
    };
  }

  /** Los pedidos antiguos guardaban en 'notes' su referencia, que no es una nota del cliente. */
  private toCustomerNotes(notes: string | null, reference: unknown): string | undefined {
    return notes && notes !== `Ref: ${reference}` ? notes : undefined;
  }

  async saveOrder(order: Order): Promise<Order> {
    if (!this.supabase) {
      return this.fallbackRepo.saveOrder(order);
    }

    try {
      const clientGeneratedId =
        order.id ||
        (typeof globalThis !== 'undefined' &&
        typeof (globalThis as any).crypto?.randomUUID === 'function'
          ? (globalThis as any).crypto.randomUUID()
          : undefined);

      let currentUserId: string | null = (order as any).userId ?? null;
      if (!currentUserId && this.supabase?.auth?.getUser) {
        try {
          const { data: authData } = await this.supabase.auth.getUser();
          if (authData?.user?.id) {
            currentUserId = authData.user.id;
          }
        } catch {
          // Ignorar si auth falla
        }
      }

      const orderPayload = {
        ...(clientGeneratedId ? { id: clientGeneratedId } : {}),
        user_id: currentUserId,
        customer_name: order.customer.name,
        customer_email: order.customer.email,
        customer_phone: order.customer.phone ?? null,
        shipping_address: this.toShippingAddress(order),
        status: order.status ?? 'confirmed',
        total: order.total,
        notes: order.notes ?? null,
      };

      const { data: orderData, error: orderError } = await this.supabase
        .from('orders')
        .insert(orderPayload)
        .select()
        .single();

      if (orderError) {
        return this.fallbackRepo.saveOrder(order);
      }

      const orderId = orderData?.id || clientGeneratedId;
      if (!orderId) {
        return this.fallbackRepo.saveOrder(order);
      }

      if (order.items && order.items.length > 0) {
        const itemsPayload = order.items.map((item) => ({
          order_id: orderId,
          product_name: item.name,
          unit_price: item.price,
          quantity: item.quantity,
          real_weight_grams: item.realWeightGrams ?? null,
        }));

        await this.supabase.from('order_items').insert(itemsPayload);
      }

      const savedOrder: Order = {
        ...order,
        id: orderId,
        createdAt: orderData?.created_at ?? order.createdAt ?? new Date().toISOString(),
      };

      await this.fallbackRepo.saveOrder(savedOrder);
      return savedOrder;
    } catch {
      return this.fallbackRepo.saveOrder(order);
    }
  }

  async getOrder(referenceOrId: string): Promise<Order | null> {
    if (!this.supabase) {
      return this.fallbackRepo.getOrder(referenceOrId);
    }

    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        referenceOrId,
      );

      let query = this.supabase.from('orders').select(ORDER_COLUMNS);

      if (isUuid) {
        query = query.eq('id', referenceOrId);
      } else {
        query = query.filter('shipping_address->>reference', 'eq', referenceOrId);
      }

      const { data, error } = await query.single();
      if (error || !data) {
        return this.fallbackRepo.getOrder(referenceOrId);
      }

      return this.toOrder(data);
    } catch {
      return this.fallbackRepo.getOrder(referenceOrId);
    }
  }

  async getAllOrders(): Promise<Order[]> {
    if (!this.supabase) {
      return this.fallbackRepo.getAllOrders ? this.fallbackRepo.getAllOrders() : [];
    }

    try {
      const { data, error } = await this.supabase
        .from('orders')
        .select(ORDER_COLUMNS)
        .order('created_at', { ascending: false });

      if (error || !data) {
        return this.fallbackRepo.getAllOrders ? this.fallbackRepo.getAllOrders() : [];
      }

      return data.map((row: any) => this.toOrder(row));
    } catch {
      return this.fallbackRepo.getAllOrders ? this.fallbackRepo.getAllOrders() : [];
    }
  }

  async updateOrderStatus(
    referenceOrId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ): Promise<Order | null> {
    if (!this.supabase) {
      return this.fallbackRepo.updateOrderStatus
        ? this.fallbackRepo.updateOrderStatus(referenceOrId, status, paymentStatus)
        : null;
    }

    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        referenceOrId,
      );

      const byReference = (query: any) =>
        isUuid
          ? query.eq('id', referenceOrId)
          : query.filter('shipping_address->>reference', 'eq', referenceOrId);

      const updates: Record<string, unknown> = { status };
      if (paymentStatus) {
        const { data: current } = await byReference(
          this.supabase.from('orders').select('shipping_address'),
        ).single();
        // Sin los datos actuales no se toca el campo: reescribirlo borraría el resto
        if (current?.shipping_address) {
          updates['shipping_address'] = { ...current.shipping_address, paymentStatus };
        }
      }

      const { data, error } = await byReference(this.supabase.from('orders').update(updates))
        .select()
        .single();
      if (error || !data) {
        return this.fallbackRepo.updateOrderStatus
          ? this.fallbackRepo.updateOrderStatus(referenceOrId, status, paymentStatus)
          : null;
      }

      await this.fallbackRepo.updateOrderStatus?.(referenceOrId, status, paymentStatus);
      return this.getOrder(referenceOrId);
    } catch {
      return this.fallbackRepo.updateOrderStatus
        ? this.fallbackRepo.updateOrderStatus(referenceOrId, status, paymentStatus)
        : null;
    }
  }

  async updateOrder(order: Order): Promise<Order | null> {
    if (!this.supabase) {
      return this.fallbackRepo.updateOrder ? this.fallbackRepo.updateOrder(order) : null;
    }

    try {
      const orderId = order.id;
      const ref = order.reference;

      const updateData: Record<string, any> = {
        total: order.total,
        status: order.status,
      };

      if (order.subtotal !== undefined || order.shippingCost !== undefined || ref) {
        updateData['shipping_address'] = this.toShippingAddress(order);
      }

      let query = this.supabase.from('orders').update(updateData);
      const isUuid =
        !!orderId &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
      if (isUuid) {
        query = query.eq('id', orderId);
      } else if (ref) {
        query = query.filter('shipping_address->>reference', 'eq', ref);
      } else {
        return this.fallbackRepo.updateOrder ? this.fallbackRepo.updateOrder(order) : null;
      }

      const { data: updatedOrderData, error: updateError } = await query.select().single();
      if (updateError || !updatedOrderData) {
        return this.fallbackRepo.updateOrder ? this.fallbackRepo.updateOrder(order) : null;
      }

      const effectiveOrderId = updatedOrderData.id || orderId;

      if (order.items && effectiveOrderId) {
        for (const item of order.items) {
          await this.supabase
            .from('order_items')
            .update({
              unit_price: item.price,
              real_weight_grams: item.realWeightGrams ?? null,
            })
            .eq('order_id', effectiveOrderId)
            .eq('product_name', item.name);
        }
      }

      await this.fallbackRepo.updateOrder?.(order);
      return this.getOrder(ref || effectiveOrderId);
    } catch {
      return this.fallbackRepo.updateOrder ? this.fallbackRepo.updateOrder(order) : null;
    }
  }
}

/**
 * Módulo profundo para gestión y formalización de encargos en Cal Sardà.
 */
@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly repository: OrdersRepository;
  private readonly notificationService: NotificationService;
  private lastSequence = 0;
  readonly latestOrder = signal<Order | null>(null);
  readonly allOrders = signal<Order[]>([]);
  readonly loading = signal<boolean>(false);

  constructor(
    @Optional()
    @Inject(ORDERS_REPOSITORY)
    repository?: OrdersRepository,
    @Optional()
    @Inject(SUPABASE_CLIENT)
    supabaseClient?: SupabaseClient | null,
    @Optional()
    notificationService?: NotificationService,
    @Optional()
    @Inject(PLATFORM_ID)
    platformId?: object,
  ) {
    if (repository) {
      this.repository = repository;
    } else if (supabaseClient) {
      this.repository = new SupabaseOrdersRepository(supabaseClient);
    } else if (platformId && isPlatformBrowser(platformId)) {
      this.repository = new LocalStorageOrdersRepository(DEFAULT_INITIAL_ORDERS);
    } else {
      this.repository = new InMemoryOrdersRepository(DEFAULT_INITIAL_ORDERS);
    }
    this.notificationService = notificationService ?? new NotificationService();

    // Carga inicial reactiva de pedidos
    this.loadAllOrders();
  }

  get notifications(): NotificationService {
    return this.notificationService;
  }

  /**
   * Carga la lista completa de pedidos en el signal reactivo allOrders.
   */
  async loadAllOrders(): Promise<Order[]> {
    this.loading.set(true);
    try {
      const orders = (await this.repository.getAllOrders?.()) ?? [];
      this.allOrders.set(orders);
      return orders;
    } finally {
      this.loading.set(false);
    }
  }

  async getAllOrders(): Promise<Order[]> {
    return this.loadAllOrders();
  }

  /**
   * Actualiza el estado operativo de un encargo y refresca el signal allOrders.
   * Confirmar un presupuesto o entregar el pedido da por cobrado un pago pendiente.
   */
  async updateOrderStatus(referenceOrId: string, status: OrderStatus): Promise<Order | null> {
    const previousOrder = await this.repository.getOrder(referenceOrId);
    const previousStatus = previousOrder?.status;

    const paymentStatus = this.isPaymentCollected(previousOrder, status) ? 'confirmed' : undefined;

    const updated =
      (await this.repository.updateOrderStatus?.(referenceOrId, status, paymentStatus)) ?? null;
    if (updated) {
      this.allOrders.update((orders) =>
        orders.map((o) => (isSameOrder(o, updated) ? { ...updated } : o)),
      );
      if (isSameOrder(this.latestOrder(), updated)) {
        this.latestOrder.set({ ...updated });
      }

      try {
        await this.notificationService.sendOrderStatusChangeNotification(updated, previousStatus);
      } catch (err) {
        console.warn('Fallo al despachar notificación de cambio de estado:', err);
      }
    }
    return updated;
  }

  private isPaymentCollected(order: Order | null, nextStatus: OrderStatus): boolean {
    const awaitingPayment =
      order?.paymentStatus === 'pending' || order?.paymentStatus === 'requires_action';
    if (!awaitingPayment) return false;

    const isDelivered = nextStatus === 'entregado';
    const isCancelled = nextStatus === 'cancelado' || nextStatus === 'cancelled';
    const wasQuote = order.status === 'proforma' || order.status === 'presupuesto';
    return isDelivered || (wasQuote && !isCancelled);
  }

  /**
   * Obtiene los encargos de un cliente filtrando por email y ordenados por fecha descendente.
   */
  async getOrdersByCustomerEmail(email: string): Promise<Order[]> {
    if (!email) return [];
    const all = await this.getAllOrders();
    const cleanEmail = email.trim().toLowerCase();
    return all
      .filter((o) => o.customer?.email?.trim().toLowerCase() === cleanEmail)
      .sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da;
      });
  }

  /**
   * Identifica si un producto es apto para ajuste de pesaje en mostrador al corte / a granel.
   */
  isCutToOrderProduct(name: string): boolean {
    const n = name.toLowerCase();
    return (
      n.includes('jamón') ||
      n.includes('pernil') ||
      n.includes('paleta') ||
      n.includes('lomo') ||
      n.includes('llom') ||
      n.includes('formatge') ||
      n.includes('queso') ||
      n.includes('secallona') ||
      n.includes('llonganissa') ||
      n.includes('fuet') ||
      n.includes('xoriço') ||
      n.includes('chorizo') ||
      n.includes('corte') ||
      n.includes('granel') ||
      n.includes('tallat') ||
      n.includes('tall') ||
      n.includes('botifarra')
    );
  }

  /**
   * Infiere el peso estimado en gramos a partir del nombre del producto o retorna 250g.
   */
  inferEstimatedWeight(name: string): number {
    const match = name.match(/(\d+)\s*(g|gr|kg)/i);
    if (match) {
      const val = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();
      return unit.startsWith('k') ? val * 1000 : val;
    }
    return 250;
  }

  /**
   * Ajusta el pesaje real medido en la báscula del obrador para una línea al corte,
   * recalculando reactivamente el importe de la línea, subtotal y total del pedido.
   */
  async updateOrderWeighing(
    referenceOrId: string,
    itemIndex: number,
    realWeightGrams: number,
  ): Promise<Order | null> {
    const existing = await this.repository.getOrder(referenceOrId);
    if (!existing || !existing.items || !existing.items[itemIndex]) {
      return null;
    }

    const items = existing.items.map((it, idx) => {
      if (idx !== itemIndex) return { ...it };

      const estWeight = it.estimatedWeightGrams || this.inferEstimatedWeight(it.name);
      // Los pedidos pesados antes de guardar el precio original lo deducen del peso anotado
      const baseUnitPrice =
        it.originalUnitPrice ??
        (it.realWeightGrams
          ? Math.round(it.price * (estWeight / it.realWeightGrams) * 100) / 100
          : it.price);
      const safeRealWeight = Math.max(1, realWeightGrams);

      // Recalcular precio de la línea proporcional al gramaje real medido en báscula
      const adjustedPrice =
        estWeight > 0
          ? Math.round(baseUnitPrice * (safeRealWeight / estWeight) * 100) / 100
          : baseUnitPrice;

      return {
        ...it,
        isCutToOrder: true,
        estimatedWeightGrams: estWeight,
        realWeightGrams: safeRealWeight,
        price: adjustedPrice,
        originalUnitPrice: baseUnitPrice,
      };
    });

    const subtotal =
      Math.round(items.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100) / 100;
    const shipping = existing.shippingCost || 0;
    const discount = (existing.discount || 0) + (existing.giftCardDiscount || 0);
    const total = Math.max(0, Math.round((subtotal - discount + shipping) * 100) / 100);

    const updatedOrder: Order = {
      ...existing,
      items,
      subtotal,
      total,
    };

    if (this.repository.updateOrder) {
      await this.repository.updateOrder(updatedOrder);
    } else {
      await this.repository.saveOrder(updatedOrder);
    }

    this.allOrders.update((orders) =>
      orders.map((o) => (isSameOrder(o, updatedOrder) ? { ...updatedOrder } : o)),
    );

    if (isSameOrder(this.latestOrder(), updatedOrder)) {
      this.latestOrder.set({ ...updatedOrder });
    }

    return updatedOrder;
  }

  /**
   * Genera un código identificador único (ej: CS-2026-3081600042).
   *
   * El número combina los segundos transcurridos del año (8 dígitos) y 2 dígitos aleatorios.
   * Así no depende de un contador en memoria, que se reiniciaba en cada recarga y repetía
   * referencias, y los pedidos siguen ordenados por fecha.
   */
  generateOrderReference(): string {
    const now = new Date();
    const year = now.getFullYear();
    const seconds = Math.floor((now.getTime() - new Date(year, 0, 1).getTime()) / 1000);
    const toReference = (value: number) => `CS-${year}-${String(value).padStart(10, '0')}`;

    const candidate = seconds * 100 + Math.floor(Math.random() * 100);
    let sequence = Math.max(candidate, this.lastSequence + 1);
    while (this.allOrders().some((order) => order.reference === toReference(sequence))) {
      sequence++;
    }
    this.lastSequence = sequence;
    return toReference(sequence);
  }

  /**
   * Devuelve la estimación amigable de plazo de recogida o entrega.
   */
  getEstimatedDateLabel(fulfillment: FulfillmentMethod): string {
    if (fulfillment === 'pickup') {
      return `Disponible para recogida en tienda (Carrer de Marina, 237, Barcelona) a partir del próximo día laborable. ${OPENING_HOURS_TEXT.es}`;
    }
    return 'Entrega estimada en 24-48 horas laborables (transporte refrigerado urgente)';
  }

  /**
   * Devuelve las instrucciones y métodos de pago permitidos según la modalidad.
   */
  getPaymentInstructions(fulfillment: FulfillmentMethod): string {
    if (fulfillment === 'pickup') {
      return 'Pago en tienda física en el momento de la recogida (tarjeta bancaria o efectivo) o mediante Bizum.';
    }
    return 'Pago por Bizum al confirmar el encargo telefónicamente o contra reembolso al recibirlo.';
  }

  /**
   * Formaliza el encargo, genera su referencia única, lo persiste y despacha notificaciones.
   */
  async submitOrder(input: CreateOrderInput): Promise<Order> {
    const subtotal =
      input.subtotal ?? input.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shippingCost = input.shippingCost ?? 0;
    const discount = input.discount ?? 0;
    const total = input.total ?? Math.max(0, subtotal - discount + shippingCost);
    const reference = input.reference ?? this.generateOrderReference();
    const estimatedDate = this.getEstimatedDateLabel(input.fulfillment);
    const paymentMethod = input.paymentMethod ?? this.getPaymentInstructions(input.fulfillment);
    const paymentStatus: PaymentStatus =
      input.paymentStatus ??
      (input.paymentMethodType && input.paymentMethodType !== 'store' ? 'confirmed' : 'pending');

    const status: OrderStatus =
      input.status ??
      (input.paymentMethodType &&
      input.paymentMethodType !== 'store' &&
      paymentStatus === 'confirmed'
        ? 'en_preparacion'
        : 'confirmed');

    const order: Order = {
      reference,
      customer: { ...input.customer },
      items: input.items.map((item) => ({ ...item })),
      subtotal,
      shippingCost,
      discount,
      couponCode: input.couponCode,
      giftCardDiscount: input.giftCardDiscount,
      giftCardCode: input.giftCardCode,
      total,
      fulfillment: input.fulfillment,
      shippingZoneLabel: input.shippingZoneLabel,
      estimatedDate,
      scheduledDate: input.scheduledDate,
      scheduledTimeSlot: input.scheduledTimeSlot,
      paymentMethod,
      paymentMethodType: input.paymentMethodType,
      paymentStatus,
      paymentTransactionId: input.paymentTransactionId,
      notes: input.notes,
      status,
      createdAt: new Date().toISOString(),
    };

    const saved = await this.repository.saveOrder(order);
    this.latestOrder.set(saved);
    this.allOrders.update((orders) => [saved, ...orders.filter((o) => !isSameOrder(o, saved))]);

    try {
      if (saved.status === 'proforma' || saved.status === 'presupuesto') {
        await this.notificationService.sendProformaQuoteNotifications(saved);
      } else {
        await this.notificationService.sendOrderConfirmationNotifications(saved);
      }
    } catch (err) {
      console.warn('Fallo al despachar notificación de pedido:', err);
    }

    return saved;
  }

  async getOrder(referenceOrId: string): Promise<Order | null> {
    return this.repository.getOrder(referenceOrId);
  }

  clearLatestOrder(): void {
    this.latestOrder.set(null);
  }
}
