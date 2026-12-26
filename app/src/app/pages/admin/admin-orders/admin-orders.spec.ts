import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, beforeEach, it, expect } from 'vitest';
import { AdminOrders } from './admin-orders';
import {
  OrdersService,
  InMemoryOrdersRepository,
  ORDERS_REPOSITORY,
  DEFAULT_INITIAL_ORDERS,
  type Order,
} from '../../../services/orders';
import { I18nService } from '../../../services/i18n';

describe('AdminOrders', () => {
  let component: AdminOrders;
  let fixture: ComponentFixture<AdminOrders>;
  let ordersService: OrdersService;
  let inMemoryRepo: InMemoryOrdersRepository;

  beforeEach(async () => {
    inMemoryRepo = new InMemoryOrdersRepository([...DEFAULT_INITIAL_ORDERS]);

    await TestBed.configureTestingModule({
      imports: [AdminOrders],
      providers: [
        provideRouter([]),
        OrdersService,
        I18nService,
        { provide: ORDERS_REPOSITORY, useValue: inMemoryRepo },
      ],
    }).compileComponents();

    ordersService = TestBed.inject(OrdersService);
    fixture = TestBed.createComponent(AdminOrders);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the component and loads initial orders', () => {
    expect(component).toBeTruthy();
    expect(component.filteredOrders().length).toBe(DEFAULT_INITIAL_ORDERS.length);
    expect(component.statusCounts().todos).toBe(DEFAULT_INITIAL_ORDERS.length);
  });

  it('filters orders by operational status', () => {
    // Filtrar por 'en_preparacion'
    component.setStatusFilter('en_preparacion');
    const prepOrders = component.filteredOrders();
    expect(prepOrders.length).toBeGreaterThan(0);
    expect(prepOrders.every((o) => component.normalizeStatus(o.status) === 'en_preparacion')).toBe(
      true,
    );

    // Filtrar por 'listo_recogida'
    component.setStatusFilter('listo_recogida');
    const readyOrders = component.filteredOrders();
    expect(readyOrders.length).toBeGreaterThan(0);
    expect(readyOrders.every((o) => component.normalizeStatus(o.status) === 'listo_recogida')).toBe(
      true,
    );

    // Restablecer a 'todos'
    component.setStatusFilter('todos');
    expect(component.filteredOrders().length).toBe(DEFAULT_INITIAL_ORDERS.length);
  });

  it('filters orders by fulfillment modality (pickup vs delivery)', () => {
    // Filtrar solo recogidas en tienda
    component.setFulfillmentFilter('pickup');
    const pickupOrders = component.filteredOrders();
    expect(pickupOrders.length).toBeGreaterThan(0);
    expect(pickupOrders.every((o) => o.fulfillment === 'pickup')).toBe(true);

    // Filtrar solo entregas a domicilio
    component.setFulfillmentFilter('delivery');
    const deliveryOrders = component.filteredOrders();
    expect(deliveryOrders.length).toBeGreaterThan(0);
    expect(deliveryOrders.every((o) => o.fulfillment === 'delivery')).toBe(true);
  });

  it('searches orders live by reference, customer name or phone', () => {
    // Búsqueda por referencia
    component.searchQuery.set('CS-2026-1042');
    let results = component.filteredOrders();
    expect(results.length).toBe(1);
    expect(results[0].reference).toBe('CS-2026-1042');

    // Búsqueda por nombre de cliente
    component.searchQuery.set('Montserrat');
    results = component.filteredOrders();
    expect(results.length).toBe(1);
    expect(results[0].customer.name).toBe('Montserrat Puig');

    // Búsqueda por teléfono
    component.searchQuery.set('633 456');
    results = component.filteredOrders();
    expect(results.length).toBe(1);
    expect(results[0].customer.name).toBe('Jaume Sardà');

    // Limpiar búsqueda
    component.clearSearch();
    expect(component.searchQuery()).toBe('');
    expect(component.filteredOrders().length).toBe(DEFAULT_INITIAL_ORDERS.length);
  });

  it('opens and closes the order detail modal', () => {
    const targetOrder = DEFAULT_INITIAL_ORDERS[0];
    expect(component.selectedOrder()).toBeNull();

    component.openOrderDetail(targetOrder);
    expect(component.selectedOrder()).toEqual(targetOrder);

    component.closeOrderDetail();
    expect(component.selectedOrder()).toBeNull();
  });

  it('advances order status and updates reactive signals and modal state', async () => {
    const orderToAdvance = DEFAULT_INITIAL_ORDERS.find((o) => o.reference === 'CS-2026-1040')!;
    expect(component.normalizeStatus(orderToAdvance.status)).toBe('recibido');

    // Abrir modal y avanzar a 'en_preparacion'
    component.openOrderDetail(orderToAdvance);
    await component.advanceStatus(orderToAdvance, 'en_preparacion');

    expect(component.selectedOrder()?.status).toBe('en_preparacion');

    const updatedInList = component
      .filteredOrders()
      .find((o) => o.reference === orderToAdvance.reference);
    expect(updatedInList?.status).toBe('en_preparacion');

    // Avanzar de 'en_preparacion' a 'listo_recogida'
    await component.advanceStatus(orderToAdvance, 'listo_recogida');
    expect(component.selectedOrder()?.status).toBe('listo_recogida');
  });

  it('cancels order through cancelOrder action', async () => {
    const orderToCancel = DEFAULT_INITIAL_ORDERS.find((o) => o.reference === 'CS-2026-1041')!;
    component.openOrderDetail(orderToCancel);

    await component.cancelOrder(orderToCancel);

    expect(component.selectedOrder()?.status).toBe('cancelado');
    const updated = component.filteredOrders().find((o) => o.reference === orderToCancel.reference);
    expect(updated?.status).toBe('cancelado');
  });

  it('refreshes orders list via refreshOrders', async () => {
    await component.refreshOrders();
    expect(component.isRefreshing()).toBe(false);
    expect(component.filteredOrders().length).toBe(DEFAULT_INITIAL_ORDERS.length);
  });

  it('calls invoicingService.printInvoice when printInvoice is triggered', () => {
    const order = DEFAULT_INITIAL_ORDERS[0];
    const printSpy = vi
      .spyOn(component.invoicingService, 'printInvoice')
      .mockImplementation(() => {});
    component.printInvoice(order);
    expect(printSpy).toHaveBeenCalled();
  });

  it('calls invoicingService.downloadInvoicePdf when downloadInvoice is triggered', () => {
    const order = DEFAULT_INITIAL_ORDERS[0];
    const downloadSpy = vi
      .spyOn(component.invoicingService, 'downloadInvoicePdf')
      .mockImplementation(() => {});
    component.downloadInvoice(order);
    expect(downloadSpy).toHaveBeenCalled();
    expect(component.toastMessage()).toBeTruthy();
  });

  it('calls invoicingService.printPreparationSlip when printPreparationSlip is triggered', () => {
    const order = DEFAULT_INITIAL_ORDERS[0];
    const slipSpy = vi
      .spyOn(component.invoicingService, 'printPreparationSlip')
      .mockImplementation(() => {});
    component.printPreparationSlip(order);
    expect(slipSpy).toHaveBeenCalledWith(order, component.i18n.currentLang());
  });

  it('calls invoicingService.downloadPreparationSlipPdf when downloadPreparationSlip is triggered', () => {
    const order = DEFAULT_INITIAL_ORDERS[0];
    const downloadSlipSpy = vi
      .spyOn(component.invoicingService, 'downloadPreparationSlipPdf')
      .mockImplementation(() => {});
    component.downloadPreparationSlip(order);
    expect(downloadSlipSpy).toHaveBeenCalledWith(order, component.i18n.currentLang());
    expect(component.toastMessage()).toBeTruthy();
  });

  it('formats WhatsApp URL correctly and opens chat window for customer with phone', () => {
    const order = DEFAULT_INITIAL_ORDERS[0]; // Montserrat Puig, 612 345 678
    const waUrl = component.getWhatsAppUrl(order);
    expect(waUrl).toContain('https://wa.me/34612345678');
    expect(waUrl).toContain(encodeURIComponent(order.reference!));

    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    component.openWhatsApp(order);
    expect(openSpy).toHaveBeenCalledWith(waUrl, '_blank', 'noopener,noreferrer');
  });

  it('shows toast notification when customer has no phone number for WhatsApp', () => {
    const orderWithoutPhone: Order = {
      ...DEFAULT_INITIAL_ORDERS[0],
      customer: {
        ...DEFAULT_INITIAL_ORDERS[0].customer,
        phone: undefined,
      },
    };
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    component.openWhatsApp(orderWithoutPhone);
    expect(openSpy).not.toHaveBeenCalled();
    expect(component.toastMessage()).toBeTruthy();
  });

  it('permite gestionar carritos abandonados y enviar recordatorio amistoso desde el backoffice', async () => {
    expect(component.abandonedCarts().length).toBeGreaterThan(0);
    const cartRecord = component.abandonedCarts()[0];

    const reminderSpy = vi
      .spyOn(component.abandonedCartService, 'sendFriendlyReminder')
      .mockResolvedValue(true);

    await component.sendAbandonedCartReminder(cartRecord);

    expect(reminderSpy).toHaveBeenCalledWith({
      name: cartRecord.customerName,
      email: cartRecord.customerEmail,
    });
    expect(cartRecord.reminderSent).toBe(true);
    expect(component.toastMessage()).toBeTruthy();
  });

  describe('payment, billing data and discounts in the order detail', () => {
    const baseOrder: Order = {
      reference: 'CS-2026-1300',
      customer: { name: 'Laia Vidal', email: 'laia@empresa.cat' },
      items: [{ name: 'Cava', price: 50, quantity: 1 }],
      subtotal: 50,
      total: 50,
      fulfillment: 'pickup',
      status: 'recibido',
    };

    function openDetail(order: Partial<Order>): HTMLElement {
      TestBed.inject(I18nService).setLanguage('es');
      component.openOrderDetail({ ...baseOrder, ...order });
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.order-modal');
    }
    const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

    it('shows the company, the tax id, the payment and each discount', () => {
      const modal = openDetail({
        customer: { ...baseOrder.customer, companyName: 'Empresa Vidal SL', taxId: 'B12345678' },
        discount: 10,
        couponCode: 'BENVINGUTS10',
        giftCardDiscount: 15,
        giftCardCode: 'REGAL-CS-TEST',
        total: 25,
        paymentMethod: 'Bizum',
        paymentStatus: 'confirmed',
        paymentTransactionId: 'tx_123',
      });

      const billing = text(modal.querySelector('.modal-billing'));
      expect(billing).toContain('Empresa Vidal SL');
      expect(billing).toContain('B12345678');

      const payment = text(modal.querySelector('.modal-payment-card'));
      expect(payment).toContain('Bizum');
      expect(payment).toContain('Pagado');
      expect(payment).toContain('tx_123');

      const [coupon, giftCard] = Array.from(modal.querySelectorAll('.discount-row'), text);
      expect(coupon).toContain('BENVINGUTS10');
      expect(coupon).toMatch(/-10,00/);
      expect(giftCard).toContain('REGAL-CS-TEST');
      expect(giftCard).toMatch(/-15,00/);
    });

    it.each([
      ['pending', 'Pendiente de cobro'],
      ['requires_action', 'Pendiente de confirmar'],
      ['failed', 'Pago fallido'],
    ] as const)('labels a %s payment', (paymentStatus, label) => {
      const modal = openDetail({ paymentStatus });
      expect(text(modal.querySelector('.payment-badge'))).toBe(label);
    });

    it('hides what the order does not have', () => {
      const modal = openDetail({ discount: 0, paymentMethod: 'Bizum' });
      expect(modal.querySelector('.modal-billing')).toBeNull();
      expect(modal.querySelector('.discount-row')).toBeNull();
      expect(modal.querySelector('.payment-badge')).toBeNull();
    });
  });

  describe('Pesaje real en obrador al corte (#54)', () => {
    it('detects cut-to-order items and calculates estimated weight', () => {
      const cutItem = { name: 'Pernil Ibèric al tall 200g', price: 18.0, quantity: 1 };
      const nonCutItem = { name: 'Vino Tinto Priorat', price: 22.0, quantity: 1 };

      expect(component.isCutToOrder(cutItem)).toBe(true);
      expect(component.isCutToOrder(nonCutItem)).toBe(false);
      expect(component.getEstimatedWeight(cutItem)).toBe(200);
    });

    it('adjusts weight on scale, updating selectedOrder and showing confirmation toast', async () => {
      const order = DEFAULT_INITIAL_ORDERS.find((o) => o.reference === 'CS-2026-1041')!;
      component.openOrderDetail(order);
      expect(component.selectedOrder()).toBeTruthy();

      const itemIndex = order.items.findIndex((it) => component.isCutToOrder(it));
      expect(itemIndex).toBeGreaterThanOrEqual(0);

      const targetItem = order.items[itemIndex];
      const initialWeight = component.getCurrentWeight(order, itemIndex, targetItem);
      const newWeight = initialWeight + 50;

      // Simular cambio en input
      const fakeEvent = {
        target: { value: String(newWeight) },
      } as unknown as Event;
      component.onWeightChange(order, itemIndex, fakeEvent);

      expect(component.getCurrentWeight(order, itemIndex, targetItem)).toBe(newWeight);

      // Guardar pesaje en báscula
      await component.saveLineWeight(order, itemIndex);

      expect(component.selectedOrder()?.items[itemIndex].realWeightGrams).toBe(newWeight);
      expect(component.toastMessage()).toContain('Pes');
    });
  });
});
