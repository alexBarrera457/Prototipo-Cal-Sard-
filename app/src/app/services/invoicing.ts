import { Injectable } from '@angular/core';
import { STORE_PHONE } from './opening-hours';
import { jsPDF } from 'jspdf';
import type { Invoice, InvoiceItem, Order, TaxBreakdownItem } from '@cal-sarda/domain';

export const CAL_SARDA_COMPANY_INFO = {
  legalName: 'Cal Sardà Obrador Gastronòmic S.L.',
  tradeName: 'Cal Sardà (Des de 1930)',
  cif: 'B-08193026',
  address: 'Carrer de la Marina, 237',
  postalCode: '08013',
  city: 'Barcelona',
  country: 'España',
  phone: `+34 ${STORE_PHONE}`,
  email: 'obrador@calsarda.com',
};

/**
 * Determina el tipo impositivo de IVA según la naturaleza del producto alimenticio o servicio.
 * - 4% Superreducido: Panes artesanales de obrador y productos de primera necesidad.
 * - 10% Reducido: Alimentos en general (café, conservas, turrones, dulces, embutidos, frutos secos).
 * - 21% General: Bodega (vinos, cavas, licores), lotes de empresa y gastos de logística/envío.
 */
export function determineVatRate(item: { name: string; productNumber?: string }): number {
  const name = item.name.toLowerCase();

  // 21% Bodega / Bebidas alcohólicas
  if (
    name.includes('vino') ||
    name.includes('cava') ||
    name.includes('bodega') ||
    name.includes('vermut') ||
    name.includes('licor') ||
    name.includes('espumoso')
  ) {
    return 21;
  }

  // 4% Pan artesanal de masa madre y pan de molde obrador
  if (
    name.includes('pan ') ||
    name.includes('pa ') ||
    name.includes('pagès') ||
    name.includes('pages') ||
    name.includes('hogaza') ||
    name.includes('baguette')
  ) {
    return 4;
  }

  // 10% Alimentación general gourmet
  return 10;
}

export function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

@Injectable({
  providedIn: 'root',
})
export class InvoicingService {
  readonly company = CAL_SARDA_COMPANY_INFO;

  /**
   * Genera el desglose fiscal formal de una factura simplificada / ticket a partir de un pedido.
   */
  generateInvoice(
    order: Order,
    fiscalData?: {
      companyName?: string;
      taxId?: string;
      address?: string;
      postalCode?: string;
      city?: string;
    },
  ): Invoice {
    const ref = order.reference ?? 'CS-DEMO-001';
    const invoiceNumber = ref.startsWith('PRF-') ? ref : `FS-${ref.replace(/^CS-/, '')}`;
    const issuedAt = order.createdAt ?? new Date().toISOString();

    // 1. Procesar líneas de pedido
    const invoiceItems: InvoiceItem[] = (order.items ?? []).map((item) => {
      const quantity = Math.max(1, item.quantity ?? 1);
      const unitPrice = round2(item.price ?? 0);
      const total = round2(unitPrice * quantity);
      const vatRate = determineVatRate(item);
      const baseAmount = round2(total / (1 + vatRate / 100));
      const vatAmount = round2(total - baseAmount);

      const weightLabel = item.realWeightGrams
        ? ` [Pes real bàscula: ${item.realWeightGrams}g]`
        : '';
      const customLotLabel = item.customLot
        ? ` [${item.customLot.packagingName}: ${item.customLot.items.map((ci) => `${ci.quantity}x ${ci.name}`).join(', ')}]`
        : '';

      return {
        name: `${item.name}${weightLabel}${customLotLabel}`,
        quantity,
        unitPrice,
        total,
        vatRate,
        baseAmount,
        vatAmount,
      };
    });

    // 2. Gastos de envío (IVA General 21%)
    const rawShippingTotal = round2(order.shippingCost ?? 0);
    const shippingVatRate = 21;

    // 3. Distribución proporcional de descuentos sobre bases imponibles
    const rateGrossMap = new Map<number, number>();
    for (const item of invoiceItems) {
      rateGrossMap.set(item.vatRate, round2((rateGrossMap.get(item.vatRate) ?? 0) + item.total));
    }

    const itemsGrossTotal = round2(invoiceItems.reduce((acc, it) => acc + it.total, 0));
    const preDiscountTotal = round2(itemsGrossTotal + rawShippingTotal);

    const nominalDiscount = round2((order.discount ?? 0) + (order.giftCardDiscount ?? 0));
    const targetGrandTotal =
      typeof order.total === 'number'
        ? round2(order.total)
        : round2(Math.max(0, preDiscountTotal - nominalDiscount));
    const totalDiscount = round2(Math.max(0, preDiscountTotal - targetGrandTotal));

    // El descuento aplica preferentemente al total de productos; el excedente a envíos si corresponde
    const productDiscount = round2(Math.min(totalDiscount, itemsGrossTotal));
    const shippingDiscount = round2(
      Math.min(rawShippingTotal, Math.max(0, totalDiscount - itemsGrossTotal)),
    );

    const effectiveShippingTotal = round2(Math.max(0, rawShippingTotal - shippingDiscount));
    const shippingBase = round2(effectiveShippingTotal / (1 + shippingVatRate / 100));
    const shippingVat = round2(effectiveShippingTotal - shippingBase);

    // Distribuir el descuento de productos proporcionalmente entre los tipos de IVA
    const sortedRates = Array.from(rateGrossMap.keys()).sort((a, b) => b - a);
    let remainingDiscountToDistribute = productDiscount;
    const rateEffectiveGross = new Map<number, number>();

    sortedRates.forEach((vatRate, index) => {
      const gross = rateGrossMap.get(vatRate)!;
      if (index === sortedRates.length - 1) {
        // Remanente exacto en el último grupo para evitar cualquier descuadre de redondeo
        const discountForRate = remainingDiscountToDistribute;
        rateEffectiveGross.set(vatRate, round2(Math.max(0, gross - discountForRate)));
      } else {
        const proportion = itemsGrossTotal > 0 ? gross / itemsGrossTotal : 0;
        const discountForRate = round2(productDiscount * proportion);
        remainingDiscountToDistribute = round2(remainingDiscountToDistribute - discountForRate);
        rateEffectiveGross.set(vatRate, round2(Math.max(0, gross - discountForRate)));
      }
    });

    // 4. Construir taxBreakdown a partir de los importes netos tras descuentos
    const taxMap = new Map<number, { base: number; vat: number; total: number }>();

    for (const [vatRate, effGross] of rateEffectiveGross.entries()) {
      if (effGross <= 0 && (rateGrossMap.get(vatRate) ?? 0) === 0) continue;
      const base = round2(effGross / (1 + vatRate / 100));
      const vat = round2(effGross - base);
      taxMap.set(vatRate, { base, vat, total: effGross });
    }

    if (rawShippingTotal > 0 || effectiveShippingTotal > 0) {
      const current = taxMap.get(shippingVatRate) ?? { base: 0, vat: 0, total: 0 };
      current.base = round2(current.base + shippingBase);
      current.vat = round2(current.vat + shippingVat);
      current.total = round2(current.total + effectiveShippingTotal);
      taxMap.set(shippingVatRate, current);
    }

    const taxBreakdown: TaxBreakdownItem[] = Array.from(taxMap.entries())
      .filter(([_, val]) => val.total > 0 || val.base > 0)
      .map(([vatRate, val]) => ({
        vatRate,
        baseAmount: round2(val.base),
        vatAmount: round2(val.vat),
        total: round2(val.total),
      }))
      .sort((a, b) => a.vatRate - b.vatRate);

    // 5. Totales consolidados (invariante fiscal garantizado: subtotalBase + totalVat === grandTotal)
    const subtotalBase = round2(taxBreakdown.reduce((sum, t) => sum + t.baseAmount, 0));
    const totalVat = round2(taxBreakdown.reduce((sum, t) => sum + t.vatAmount, 0));
    const grandTotal = round2(subtotalBase + totalVat);

    const isCancelled = order.status === 'cancelado' || order.status === 'cancelled';

    const customerName =
      fiscalData?.companyName ||
      order.customer?.companyName ||
      order.customer?.name ||
      'Cliente Particular';
    const customerTaxId = fiscalData?.taxId || order.customer?.taxId;
    const customerCompanyName = fiscalData?.companyName || order.customer?.companyName;
    const customerAddress = fiscalData?.address || order.customer?.address;
    const customerPostalCode = fiscalData?.postalCode || order.customer?.postalCode;
    const customerCity = fiscalData?.city || order.customer?.city;

    return {
      invoiceNumber,
      orderReference: ref,
      issuedAt,
      company: this.company,
      customer: {
        name: customerName,
        email: order.customer?.email ?? '',
        phone: order.customer?.phone,
        address: customerAddress,
        postalCode: customerPostalCode,
        city: customerCity,
        taxId: customerTaxId,
        companyName: customerCompanyName,
      },
      items: invoiceItems,
      taxBreakdown,
      subtotalBase,
      totalVat,
      shippingBase,
      shippingVat,
      shippingTotal: effectiveShippingTotal,
      total: grandTotal,
      discount: totalDiscount > 0 ? totalDiscount : undefined,
      isCancelled,
      paymentMethod: order.paymentMethod,
      fulfillment: order.fulfillment,
    };
  }

  /**
   * Genera el HTML formateado para impresión formal o exportación a PDF.
   */
  generateInvoiceHtml(invoice: Invoice): string {
    const formatCurrency = (val: number) =>
      new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(val);

    const formattedDate = new Date(invoice.issuedAt).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const itemsRows = invoice.items
      .map(
        (it) => `
        <tr>
          <td>${it.name}</td>
          <td style="text-align:center;">${it.quantity}</td>
          <td style="text-align:right;">${formatCurrency(it.unitPrice)}</td>
          <td style="text-align:center;">${it.vatRate}%</td>
          <td style="text-align:right; font-weight:600;">${formatCurrency(it.total)}</td>
        </tr>`,
      )
      .join('');

    const shippingRow =
      invoice.shippingTotal > 0
        ? `
        <tr>
          <td>Gastos de envío refrigerado a domicilio</td>
          <td style="text-align:center;">1</td>
          <td style="text-align:right;">${formatCurrency(invoice.shippingTotal)}</td>
          <td style="text-align:center;">21%</td>
          <td style="text-align:right; font-weight:600;">${formatCurrency(invoice.shippingTotal)}</td>
        </tr>`
        : '';

    const taxRows = invoice.taxBreakdown
      .map(
        (t) => `
        <tr>
          <td>IVA ${t.vatRate}%</td>
          <td style="text-align:right;">${formatCurrency(t.baseAmount)}</td>
          <td style="text-align:right;">${formatCurrency(t.vatAmount)}</td>
          <td style="text-align:right; font-weight:600;">${formatCurrency(t.total)}</td>
        </tr>`,
      )
      .join('');

    const isCancelled = Boolean(invoice.isCancelled);
    const isProforma = invoice.invoiceNumber.startsWith('PRF-');
    const docTitle = isCancelled
      ? `Factura Anulada / Abono ${invoice.invoiceNumber} - Cal Sardà`
      : isProforma
        ? `Factura Proforma ${invoice.invoiceNumber} - Cal Sardà`
        : `Factura Simplificada ${invoice.invoiceNumber} - Cal Sardà`;
    const docHeading = isCancelled
      ? 'FACTURA ANULADA / ABONO'
      : isProforma
        ? 'FACTURA PROFORMA (B2B)'
        : 'FACTURA SIMPLIFICADA';

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>${docTitle}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.5;
      font-size: 13px;
      margin: 0;
      padding: 24px;
    }
    .invoice-card {
      position: relative;
      overflow: hidden;
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #e5e0d8;
      padding: 32px;
      border-radius: 8px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      border-bottom: 2px solid #8c2423;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 700;
      color: #8c2423;
      letter-spacing: 0.05em;
      margin: 0;
    }
    .brand-sub {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #666;
    }
    .invoice-meta {
      text-align: right;
    }
    .invoice-meta h2 {
      margin: 0;
      font-size: 18px;
      color: #1a1a1a;
    }
    .invoice-meta p {
      margin: 2px 0 0;
      color: #666;
    }
    .columns {
      display: flex;
      justify-content: space-between;
      margin-bottom: 28px;
      gap: 20px;
    }
    .box {
      flex: 1;
      background: #faf8f5;
      border: 1px solid #eee8e0;
      padding: 14px 18px;
      border-radius: 6px;
    }
    .box-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #8c2423;
      margin-bottom: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th {
      background: #f4ede4;
      color: #5c432d;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 8px 10px;
      border-bottom: 1px solid #d4cdc5;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #eee;
    }
    .tax-table {
      margin-top: 14px;
      font-size: 12px;
    }
    .tax-table th {
      background: #f8f6f2;
    }
    .totals-area {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 2px solid #8c2423;
    }
    .grand-total {
      text-align: right;
    }
    .grand-total-val {
      font-size: 24px;
      font-weight: 700;
      color: #8c2423;
    }
    .footer-note {
      margin-top: 32px;
      text-align: center;
      font-size: 11px;
      color: #777;
      border-top: 1px dashed #d4cdc5;
      padding-top: 14px;
    }
    @media print {
      body { padding: 0; }
      .invoice-card { border: none; padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    ${
      isCancelled
        ? `
    <div style="background-color: #fee2e2; border: 2px solid #ef4444; color: #991b1b; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; font-weight: 700; text-align: center; font-size: 14px; letter-spacing: 0.05em;">
      ⚠️ FACTURA ANULADA / DOCUMENTO DE ABONO - Pedido cancelado
    </div>
    <div style="position: absolute; top: 40%; left: 8%; transform: rotate(-30deg); font-size: 44px; font-weight: 900; color: rgba(220, 38, 38, 0.16); border: 5px solid rgba(220, 38, 38, 0.2); padding: 14px 28px; pointer-events: none; text-transform: uppercase; z-index: 10;">
      FACTURA ANULADA / ABONO
    </div>`
        : ''
    }
    <div class="header">
      <div>
        <h1 class="brand-title">CAL SARDÀ</h1>
        <div class="brand-sub">OBRADOR GASTRONÒMIC DES DE 1930</div>
      </div>
      <div class="invoice-meta">
        <h2>${docHeading}</h2>
        <p><strong>Nº:</strong> ${invoice.invoiceNumber}</p>
        <p><strong>Fecha:</strong> ${formattedDate}</p>
        <p><strong>Pedido:</strong> ${invoice.orderReference}</p>
        ${isProforma ? '<p style="color:#8c2423; font-weight:600; font-size:11px;">VALIDEZ: 30 DÍAS NATURALES</p>' : ''}
      </div>
    </div>

    <div class="columns">
      <div class="box">
        <div class="box-title">Emisor / Vendedor</div>
        <strong>${invoice.company.legalName}</strong><br>
        NIF: ${invoice.company.cif}<br>
        ${invoice.company.address}<br>
        ${invoice.company.postalCode} ${invoice.company.city} (${invoice.company.country})<br>
        Tel: ${invoice.company.phone} · ${invoice.company.email}
      </div>
      <div class="box">
        <div class="box-title">Cliente / Destinatario</div>
        <strong>${invoice.customer.name}</strong><br>
        ${invoice.customer.companyName && invoice.customer.companyName !== invoice.customer.name ? `Empresa: ${invoice.customer.companyName}<br>` : ''}
        ${invoice.customer.taxId ? `NIF/CIF: <strong>${invoice.customer.taxId}</strong><br>` : ''}
        ${invoice.customer.email ? `Email: ${invoice.customer.email}<br>` : ''}
        ${invoice.customer.phone ? `Tel: ${invoice.customer.phone}<br>` : ''}
        ${invoice.customer.address ? `${invoice.customer.address}, ${invoice.customer.postalCode || ''} ${invoice.customer.city || ''}<br>` : ''}
        Modalidad: ${invoice.fulfillment === 'delivery' ? 'Entrega a domicilio / Envíos empresa' : 'Recogida en tienda (Marina 237)'}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="text-align:left;">Concepto</th>
          <th style="text-align:center;">Cant.</th>
          <th style="text-align:right;">Precio Ud.</th>
          <th style="text-align:center;">IVA</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
        ${shippingRow}
        ${
          invoice.discount && invoice.discount > 0
            ? `
        <tr style="color: #8c2423; font-weight: 600;">
          <td colspan="4">Descuento aplicado (Cupón / Tarjeta regalo)</td>
          <td style="text-align:right;">-${formatCurrency(invoice.discount)}</td>
        </tr>`
            : ''
        }
      </tbody>
    </table>

    <div class="box-title">Desglose de Impuestos (IVA)</div>
    <table class="tax-table">
      <thead>
        <tr>
          <th style="text-align:left;">Tipo de Impuesto</th>
          <th style="text-align:right;">Base Imponible</th>
          <th style="text-align:right;">Cuota IVA</th>
          <th style="text-align:right;">Total con IVA</th>
        </tr>
      </thead>
      <tbody>
        ${taxRows}
      </tbody>
    </table>

    <div class="totals-area">
      <div>
        <p style="margin:0; font-size:12px; color:#666;">
          Régimen General de IVA español.<br>
          Método de pago: <strong>${invoice.paymentMethod || 'Transferencia bancaria B2B'}</strong>
        </p>
      </div>
      <div class="grand-total">
        <span style="font-size:12px; font-weight:600; text-transform:uppercase; color:#666;">${isProforma ? 'TOTAL PRESUPUESTO PROFORMA' : 'TOTAL FACTURA'}</span><br>
        <span class="grand-total-val">${formatCurrency(invoice.total)}</span>
      </div>
    </div>

    ${
      isProforma
        ? `
    <div class="box" style="margin-top: 22px; background: #fffcf7; border: 1.5px solid #d4c3b3; border-left: 5px solid #8c2423;">
      <div class="box-title" style="color: #8c2423; font-size: 12px; margin-bottom: 8px;">DATOS BANCARIOS PARA TRANSFERENCIA (PAGO B2B)</div>
      <p style="margin: 4px 0; font-size: 13px;"><strong>Entidad Bancaria:</strong> CaixaBank</p>
      <p style="margin: 4px 0; font-size: 13px;"><strong>Titular:</strong> Cal Sardà Obrador Gastronòmic S.L.</p>
      <p style="margin: 4px 0; font-size: 13px;"><strong>IBAN:</strong> <strong style="font-family: monospace; font-size: 14px; color: #8c2423; letter-spacing: 1px;">ES66 2100 0418 4502 0005 1930</strong></p>
      <p style="margin: 4px 0; font-size: 13px;"><strong>BIC / SWIFT:</strong> <span style="font-family: monospace;">CAIXESBBXXX</span></p>
      <p style="margin: 4px 0; font-size: 13px;"><strong>Concepto obligatorio:</strong> <span style="font-weight: 600;">${invoice.invoiceNumber} - ${invoice.customer.companyName || invoice.customer.name}</span></p>
      <small style="display: block; margin-top: 8px; color: #666; font-size: 11px;">
        * Este documento proforma es un presupuesto oficial previo. Al recibir la transferencia bancaria, el obrador procederá a la preparación y entrega de los lotes junto con la factura oficial definitiva.
      </small>
    </div>`
        : ''
    }

    <div class="footer-note">
      ${
        isProforma
          ? `Factura Proforma B2B para pedidos corporativos de lotes gourmet. Validez: 30 días naturales.<br>Cal Sardà · Carrer de la Marina, 237 · 08013 Barcelona · Tel: ${STORE_PHONE} · obrador@calsarda.com`
          : 'Documento válido como justificante y factura simplificada según el RD 1619/2012 de facturación.<br>Cal Sardà · Carrer de la Marina, 237 · 08013 Barcelona · Gràcies per la vostra confiança!'
      }
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Abre la factura simplificada en una ventana o iframe lista para imprimir de forma segura.
   */
  printInvoice(invoice: Invoice): void {
    if (typeof window === 'undefined') {
      return;
    }
    const html = this.generateInvoiceHtml(invoice);
    this.printHtmlSafely(html);
  }

  /**
   * Imprime HTML utilizando un iframe invisible para evitar el bloqueo por popup blockers,
   * con fallback automático a window.open si iframes están deshabilitados.
   */
  private printHtmlSafely(html: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
        iframe.contentWindow?.focus();
        setTimeout(() => {
          try {
            iframe.contentWindow?.print();
          } finally {
            setTimeout(() => {
              iframe.remove();
            }, 1000);
          }
        }, 250);
        return;
      }
    } catch {
      // En caso de fallo con iframe, fallback a window.open
    }

    const printWindow = window.open('', '_blank', 'width=840,height=900');
    if (!printWindow) {
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  }

  /**
   * Genera el documento PDF oficial de la factura simplificada / abono / proforma.
   */
  generateInvoicePdf(invoice: Invoice): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const isCancelled = Boolean(invoice.isCancelled);
    const isProforma = invoice.invoiceNumber.startsWith('PRF-');
    const docHeading = isCancelled
      ? 'FACTURA ANULADA / ABONO'
      : isProforma
        ? 'FACTURA PROFORMA (B2B)'
        : 'FACTURA SIMPLIFICADA';

    const formattedDate = new Date(invoice.issuedAt).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const formatMoney = (val: number) =>
      new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        val,
      ) + ' €';

    let currentY = 14;

    // Línea superior burdeos corporativa
    doc.setFillColor(140, 36, 35);
    doc.rect(14, currentY, 182, 1.5, 'F');
    currentY += 8;

    // Cabecera marca Cal Sardà
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(140, 36, 35);
    doc.text('CAL SARDÀ', 14, currentY);

    // Encabezado documento alineado a la derecha
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(26, 26, 26);
    doc.text(docHeading, 196, currentY - 1, { align: 'right' });

    currentY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(102, 102, 102);
    doc.text('OBRADOR GASTRONÒMIC DES DE 1930 · SAGRADA FAMÍLIA', 14, currentY);

    doc.setFontSize(8);
    doc.text(`Nº: ${invoice.invoiceNumber}`, 196, currentY, { align: 'right' });

    currentY += 4;
    doc.text(`Fecha: ${formattedDate}`, 196, currentY, { align: 'right' });

    currentY += 4;
    doc.text(`Pedido: ${invoice.orderReference}`, 196, currentY, { align: 'right' });

    if (isProforma) {
      currentY += 4;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(140, 36, 35);
      doc.text('VALIDEZ: 30 DÍAS NATURALES', 196, currentY, { align: 'right' });
    }

    currentY += 5;

    // Aviso de factura anulada si procede
    if (isCancelled) {
      doc.setFillColor(254, 226, 226);
      doc.setDrawColor(239, 68, 68);
      doc.rect(14, currentY, 182, 7, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(153, 27, 27);
      doc.text('⚠️ FACTURA ANULADA / DOCUMENTO DE ABONO - Pedido cancelado', 105, currentY + 4.8, {
        align: 'center',
      });
      currentY += 10;
    }

    // Tarjetas Emisor y Cliente
    const boxY = currentY;
    const boxH = 28;
    const boxW = 88;

    // Tarjeta 1: Emisor / Vendedor
    doc.setFillColor(250, 248, 245);
    doc.setDrawColor(229, 223, 213);
    doc.roundedRect(14, boxY, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(140, 36, 35);
    doc.text('EMISOR / VENDEDOR', 17, boxY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(26, 26, 26);
    doc.text(invoice.company.legalName, 17, boxY + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 60, 60);
    doc.text(`NIF: ${invoice.company.cif}`, 17, boxY + 14.5);
    doc.text(
      `${invoice.company.address}, ${invoice.company.postalCode} ${invoice.company.city}`,
      17,
      boxY + 18.5,
    );
    doc.text(`Tel: ${invoice.company.phone} · ${invoice.company.email}`, 17, boxY + 22.5);

    // Tarjeta 2: Cliente / Destinatario
    const box2X = 108;
    doc.setFillColor(250, 248, 245);
    doc.setDrawColor(229, 223, 213);
    doc.roundedRect(box2X, boxY, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(140, 36, 35);
    doc.text('CLIENTE / DESTINATARIO', box2X + 3, boxY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(26, 26, 26);
    const clientName = invoice.customer.companyName || invoice.customer.name;
    doc.text(doc.splitTextToSize(clientName, 82)[0] ?? '', box2X + 3, boxY + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 60, 60);
    let clientLineY = boxY + 14.5;
    if (invoice.customer.taxId) {
      doc.text(`NIF/CIF: ${invoice.customer.taxId}`, box2X + 3, clientLineY);
      clientLineY += 4;
    }
    if (invoice.customer.address) {
      const addr = `${invoice.customer.address}, ${invoice.customer.postalCode || ''} ${invoice.customer.city || ''}`;
      doc.text(doc.splitTextToSize(addr, 82)[0] ?? '', box2X + 3, clientLineY);
      clientLineY += 4;
    }
    const fulfillmentLabel =
      invoice.fulfillment === 'delivery'
        ? 'Modalidad: Entrega a domicilio refrigerada'
        : 'Modalidad: Recogida en colmado (Marina 237)';
    doc.text(fulfillmentLabel, box2X + 3, clientLineY);

    currentY = boxY + boxH + 6;

    // Cabecera tabla de productos
    const drawTableHeader = (y: number) => {
      doc.setFillColor(244, 237, 228);
      doc.setDrawColor(212, 205, 197);
      doc.rect(14, y, 182, 6, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(92, 67, 45);
      doc.text('CONCEPTO / PRODUCTO', 16, y + 4.2);
      doc.text('CANT.', 122, y + 4.2, { align: 'center' });
      doc.text('PRECIO UD.', 145, y + 4.2, { align: 'right' });
      doc.text('IVA', 163, y + 4.2, { align: 'center' });
      doc.text('TOTAL', 194, y + 4.2, { align: 'right' });
    };

    drawTableHeader(currentY);
    currentY += 6;

    // Líneas de producto
    for (const item of invoice.items) {
      if (currentY > 240) {
        doc.addPage();
        currentY = 15;
        drawTableHeader(currentY);
        currentY += 6;
      }

      const itemLines = doc.splitTextToSize(item.name, 98);
      const rowHeight = Math.max(6, itemLines.length * 3.8 + 2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(26, 26, 26);
      doc.text(itemLines, 16, currentY + 3.8);

      doc.text(`${item.quantity}`, 122, currentY + 3.8, { align: 'center' });
      doc.text(formatMoney(item.unitPrice), 145, currentY + 3.8, { align: 'right' });
      doc.text(`${item.vatRate}%`, 163, currentY + 3.8, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.text(formatMoney(item.total), 194, currentY + 3.8, { align: 'right' });

      currentY += rowHeight;
      doc.setDrawColor(240, 237, 233);
      doc.line(14, currentY, 196, currentY);
    }

    // Fila de gastos de envío
    if (invoice.shippingTotal > 0) {
      if (currentY > 240) {
        doc.addPage();
        currentY = 15;
        drawTableHeader(currentY);
        currentY += 6;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(26, 26, 26);
      doc.text('Gastos de envío refrigerado a domicilio', 16, currentY + 3.8);
      doc.text('1', 122, currentY + 3.8, { align: 'center' });
      doc.text(formatMoney(invoice.shippingTotal), 145, currentY + 3.8, { align: 'right' });
      doc.text('21%', 163, currentY + 3.8, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.text(formatMoney(invoice.shippingTotal), 194, currentY + 3.8, { align: 'right' });
      currentY += 6;
      doc.setDrawColor(240, 237, 233);
      doc.line(14, currentY, 196, currentY);
    }

    // Fila de descuento
    if (invoice.discount && invoice.discount > 0) {
      if (currentY > 240) {
        doc.addPage();
        currentY = 15;
        drawTableHeader(currentY);
        currentY += 6;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(140, 36, 35);
      doc.text('Descuento aplicado (Cupón / Tarjeta regalo)', 16, currentY + 3.8);
      doc.text(`-${formatMoney(invoice.discount)}`, 194, currentY + 3.8, { align: 'right' });
      currentY += 6;
      doc.setDrawColor(240, 237, 233);
      doc.line(14, currentY, 196, currentY);
    }

    currentY += 5;

    // Desglose de impuestos y totales
    if (currentY > 215) {
      doc.addPage();
      currentY = 15;
    }

    const sectionY = currentY;

    // Desglose de IVA (izquierda)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(140, 36, 35);
    doc.text('DESGLOSE DE IMPUESTOS (IVA - RD 1619/2012)', 14, sectionY + 3);

    doc.setFillColor(248, 246, 242);
    doc.setDrawColor(220, 215, 205);
    doc.rect(14, sectionY + 5, 105, 5, 'FD');
    doc.setFontSize(7);
    doc.setTextColor(92, 67, 45);
    doc.text('Tipo IVA', 16, sectionY + 8.5);
    doc.text('Base Imp.', 50, sectionY + 8.5, { align: 'right' });
    doc.text('Cuota IVA', 75, sectionY + 8.5, { align: 'right' });
    doc.text('Total con IVA', 116, sectionY + 8.5, { align: 'right' });

    let taxRowY = sectionY + 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 30, 30);

    for (const t of invoice.taxBreakdown) {
      doc.text(`IVA ${t.vatRate}%`, 16, taxRowY + 3.5);
      doc.text(formatMoney(t.baseAmount), 50, taxRowY + 3.5, { align: 'right' });
      doc.text(formatMoney(t.vatAmount), 75, taxRowY + 3.5, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(formatMoney(t.total), 116, taxRowY + 3.5, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      taxRowY += 4.5;
      doc.setDrawColor(245, 242, 238);
      doc.line(14, taxRowY, 119, taxRowY);
    }

    // Totales (derecha)
    const totalsX = 125;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.text('Subtotal Base:', totalsX, sectionY + 5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(26, 26, 26);
    doc.text(formatMoney(invoice.subtotalBase), 194, sectionY + 5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text('Total Cuota IVA:', totalsX, sectionY + 10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(26, 26, 26);
    doc.text(formatMoney(invoice.totalVat), 194, sectionY + 10, { align: 'right' });

    doc.setDrawColor(140, 36, 35);
    doc.setLineWidth(0.4);
    doc.line(totalsX, sectionY + 13, 196, sectionY + 13);
    doc.setLineWidth(0.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 100, 100);
    doc.text(isProforma ? 'TOTAL PROFORMA' : 'TOTAL FACTURA', totalsX, sectionY + 18);

    doc.setFontSize(14);
    doc.setTextColor(140, 36, 35);
    doc.text(formatMoney(invoice.total), 194, sectionY + 18, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text(`Pago: ${invoice.paymentMethod || 'Transferencia B2B'}`, totalsX, sectionY + 23);

    currentY = Math.max(taxRowY + 4, sectionY + 27);

    // Si es proforma, cuadro de cuenta bancaria
    if (isProforma) {
      if (currentY > 230) {
        doc.addPage();
        currentY = 15;
      }
      doc.setFillColor(255, 252, 247);
      doc.setDrawColor(212, 195, 179);
      doc.rect(14, currentY, 182, 20, 'FD');
      doc.setFillColor(140, 36, 35);
      doc.rect(14, currentY, 2.5, 20, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(140, 36, 35);
      doc.text('DATOS BANCARIOS PARA TRANSFERENCIA (PAGO B2B)', 20, currentY + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(40, 40, 40);
      doc.text(
        'Entidad: CaixaBank · Titular: Cal Sardà Obrador Gastronòmic S.L.',
        20,
        currentY + 9,
      );
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(140, 36, 35);
      doc.text('IBAN: ES66 2100 0418 4502 0005 1930   ·   BIC: CAIXESBBXXX', 20, currentY + 13.5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text(
        `Concepto obligatorio: ${invoice.invoiceNumber} - ${invoice.customer.name}`,
        20,
        currentY + 17.5,
      );

      currentY += 24;
    }

    // Marca de agua central para facturas anuladas
    if (isCancelled) {
      doc.setTextColor(220, 38, 38);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(28);
      doc.text('FACTURA ANULADA / ABONO', 105, 140, { align: 'center', angle: 30 });
    }

    // Pie de página legal en todas las páginas
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setDrawColor(212, 205, 197);
      doc.line(14, 282, 196, 282);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(120, 120, 120);
      const legalNote = isProforma
        ? 'Factura Proforma B2B para pedidos corporativos. Validez: 30 días naturales · Cal Sardà · Carrer de la Marina, 237 · 08013 Barcelona'
        : 'Documento válido como justificante y factura simplificada según el Real Decreto 1619/2012 de facturación.';
      doc.text(legalNote, 14, 286);
      doc.text(`Página ${p} de ${totalPages}`, 196, 286, { align: 'right' });
      doc.text(
        `Cal Sardà · Carrer de la Marina, 237 · 08013 Barcelona · Tel: +34 ${STORE_PHONE} · obrador@calsarda.com`,
        14,
        290,
      );
    }

    return doc;
  }

  /**
   * Descarga directamente en el navegador el archivo PDF oficial de la factura.
   */
  downloadInvoicePdf(invoice: Invoice, filename?: string): void {
    const doc = this.generateInvoicePdf(invoice);
    const targetFilename = filename || `Factura-${invoice.invoiceNumber}.pdf`;
    if (typeof window !== 'undefined') {
      doc.save(targetFilename);
    }
  }

  /**
   * Obtiene el Blob binario del PDF oficial de la factura.
   */
  getInvoicePdfBlob(invoice: Invoice): Blob {
    const doc = this.generateInvoicePdf(invoice);
    return doc.output('blob');
  }

  /**
   * Genera el HTML de la comanda de preparación / hoja de obrador del colmado.
   */
  generatePreparationSlipHtml(order: Order, lang: 'es' | 'ca' = 'es'): string {
    const isCa = lang === 'ca';
    const formattedDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString(isCa ? 'ca-ES' : 'es-ES', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : new Date().toLocaleDateString();

    const fulfillmentText =
      order.fulfillment === 'delivery'
        ? isCa
          ? '🚚 REPARTIMENT A DOMICILI'
          : '🚚 REPARTO A DOMICILIO'
        : isCa
          ? '🏪 RECOLLIDA AL COLMADO (Marina 237)'
          : '🏪 RECOGIDA EN COLMADO (Marina 237)';

    const itemsRows = (order.items ?? [])
      .map(
        (it) => `
      <tr>
        <td style="text-align:center; width: 40px; font-size: 16px;">[ &nbsp; ]</td>
        <td style="font-weight: 600;">
          ${it.name}
          ${it.realWeightGrams ? `<br><small style="color: #8b261e; font-weight: 700;">⚖️ Pes real bàscula: ${it.realWeightGrams}g ${it.estimatedWeightGrams ? `(Estimat: ${it.estimatedWeightGrams}g)` : ''}</small>` : ''}
          ${it.customLot ? `<br><small style="color: #6a5a4d;">🎁 <strong>Estuche:</strong> ${it.customLot.packagingName}<br><strong>Contenido:</strong> ${it.customLot.items.map((ci) => `${ci.quantity}x ${ci.name}`).join(', ')}${it.customLot.dedication ? `<br><strong>Dedicatoria:</strong> «${it.customLot.dedication}»` : ''}</small>` : ''}
        </td>
        <td style="text-align: center; font-size: 14px; font-weight: 700;">${it.quantity}</td>
        <td style="text-align: right; color: #555;">${new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(it.price * it.quantity)}</td>
      </tr>
    `,
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <title>${isCa ? 'Comanda de Preparació' : 'Comanda de Preparación'} ${order.reference} - Cal Sardà</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.4;
      font-size: 13px;
      margin: 0;
      padding: 20px;
    }
    .slip-container {
      max-width: 760px;
      margin: 0 auto;
      border: 2px solid #2b2520;
      padding: 24px;
      border-radius: 8px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      border-bottom: 2px solid #9e3a24;
      padding-bottom: 14px;
      margin-bottom: 16px;
    }
    .brand-title {
      font-size: 22px;
      font-weight: 800;
      color: #9e3a24;
      margin: 0;
      letter-spacing: 0.05em;
    }
    .brand-sub {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.15em;
      color: #555;
    }
    .meta-box {
      text-align: right;
    }
    .meta-box h2 {
      margin: 0;
      font-size: 20px;
      font-family: monospace;
      color: #1a1a1a;
    }
    .fulfillment-badge {
      display: inline-block;
      margin-top: 4px;
      padding: 4px 10px;
      background: #f4eee2;
      border: 1px solid #dfd8cc;
      font-weight: 700;
      font-size: 12px;
      border-radius: 4px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 16px;
    }
    .info-card {
      background: #faf8f5;
      border: 1px solid #e5dfd5;
      padding: 10px 14px;
      border-radius: 6px;
    }
    .info-title {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 700;
      color: #9e3a24;
      letter-spacing: 0.05em;
      margin-bottom: 4px;
    }
    .notes-box {
      background: #fffbeb;
      border: 2px dashed #d97706;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 16px;
    }
    .notes-title {
      font-size: 11px;
      font-weight: 700;
      color: #b45309;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th {
      background: #2b2520;
      color: #fff;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      padding: 8px 10px;
      text-align: left;
    }
    td {
      padding: 9px 10px;
      border-bottom: 1px solid #ddd;
    }
    .footer-control {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
      margin-top: 24px;
      border-top: 1px solid #2b2520;
      padding-top: 14px;
      font-size: 11px;
    }
    .control-box {
      border: 1px solid #ccc;
      padding: 8px;
      height: 48px;
      border-radius: 4px;
    }
    @media print {
      body { padding: 0; }
      .slip-container { border: 1px solid #000; }
    }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="header">
      <div>
        <h1 class="brand-title">CAL SARDÀ</h1>
        <div class="brand-sub">${isCa ? 'COLMADO FAMILIAR DES DE 1930 · SAGRADA FAMÍLIA' : 'COLMADO FAMILIAR DESDE 1930 · SAGRADA FAMILIA'}</div>
      </div>
      <div class="meta-box">
        <h2>${order.reference}</h2>
        <div class="fulfillment-badge">${fulfillmentText}</div>
        <div style="font-size: 11px; color: #555; margin-top: 4px;">${formattedDate}</div>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-card">
        <div class="info-title">${isCa ? 'Client' : 'Cliente'}</div>
        <strong style="font-size: 14px;">${order.customer?.name}</strong><br>
        ${order.customer?.phone ? `📞 Tel: <strong>${order.customer.phone}</strong><br>` : ''}
        ${order.customer?.email ? `✉️ ${order.customer.email}` : ''}
      </div>
      <div class="info-card">
        <div class="info-title">${isCa ? 'Destinació / Lliurament' : 'Destino / Entrega'}</div>
        ${
          order.fulfillment === 'delivery'
            ? `
          <strong>${order.customer?.address || ''}</strong><br>
          ${order.customer?.postalCode || ''} ${order.customer?.city || ''}
        `
            : `
          <strong>Cal Sardà Colmado</strong><br>
          Carrer de la Marina, 237, 08013 Barcelona
        `
        }
      </div>
    </div>

    ${
      order.scheduledDate
        ? `
      <div style="background: #fff8f0; border: 2px solid #9e3a24; border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 11px; font-weight: 700; color: #9e3a24; text-transform: uppercase;">
            📅 ${isCa ? 'FRANJA CONCERTADA DE PREPARACIÓ I LLIURAMENT' : 'FRANJA CONCERTADA DE PREPARACIÓN Y ENTREGA'}
          </div>
          <div style="font-size: 15px; font-weight: 800; color: #2b2520; margin-top: 2px;">
            ${order.scheduledDate} ${order.scheduledTimeSlot ? `· ⏰ ${order.scheduledTimeSlot}` : ''}
          </div>
        </div>
        <div style="background: #9e3a24; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 8px; border-radius: 4px;">
          ${order.fulfillment === 'delivery' ? (isCa ? 'REPARTIMENT' : 'REPARTO') : isCa ? 'RECOLLIDA' : 'RECOGIDA'}
        </div>
      </div>
    `
        : ''
    }

    ${
      order.notes
        ? `
      <div class="notes-box">
        <div class="notes-title">⚠️ ${isCa ? 'INDICACIONS ESPECIALS DEL CLIENT (Tall / Envasat)' : 'INDICACIONES ESPECIALES DEL CLIENTE (Corte / Envasado)'}</div>
        <div style="font-size: 13px; font-weight: 600;">« ${order.notes} »</div>
      </div>
    `
        : ''
    }

    <table>
      <thead>
        <tr>
          <th style="width: 40px; text-align: center;">OK</th>
          <th>${isCa ? 'Producte / Article del Colmado' : 'Producto / Artículo del Colmado'}</th>
          <th style="text-align: center; width: 70px;">${isCa ? 'Quant.' : 'Cant.'}</th>
          <th style="text-align: right; width: 90px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div style="text-align: right; font-size: 14px; margin-bottom: 14px;">
      <strong>Total comanda: ${new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(order.total)}</strong>
    </div>

    <div class="footer-control">
      <div class="control-box">
        <strong>${isCa ? 'Preparat per:' : 'Preparado por:'}</strong>
      </div>
      <div class="control-box">
        <strong>${isCa ? 'Comprovat per:' : 'Comprobado por:'}</strong>
      </div>
      <div class="control-box">
        <strong>${isCa ? 'Hora recollida/sortida:' : 'Hora recogida/salida:'}</strong>
      </div>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Abre la comanda de preparación en una ventana o iframe lista para imprimir de forma segura.
   */
  printPreparationSlip(order: Order, lang: 'es' | 'ca' = 'es'): void {
    if (typeof window === 'undefined') {
      return;
    }
    const html = this.generatePreparationSlipHtml(order, lang);
    this.printHtmlSafely(html);
  }

  /**
   * Genera el documento PDF del albarán de preparación / hoja de obrador del colmado.
   */
  generatePreparationSlipPdf(order: Order, lang: 'es' | 'ca' = 'es'): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const isCa = lang === 'ca';
    const formattedDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString(isCa ? 'ca-ES' : 'es-ES', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : new Date().toLocaleDateString();

    const fulfillmentText =
      order.fulfillment === 'delivery'
        ? isCa
          ? '🚚 REPARTIMENT A DOMICILI'
          : '🚚 REPARTO A DOMICILIO'
        : isCa
          ? '🏪 RECOLLIDA AL COLMADO (Marina 237)'
          : '🏪 RECOGIDA EN COLMADO (Marina 237)';

    const formatMoney = (val: number) =>
      new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        val,
      ) + ' €';

    let currentY = 14;

    // Barra superior
    doc.setFillColor(43, 37, 32);
    doc.rect(14, currentY, 182, 1.5, 'F');
    currentY += 8;

    // Título
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(158, 58, 36);
    doc.text('CAL SARDÀ', 14, currentY);

    // Referencia de la comanda
    doc.setFont('courier', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(26, 26, 26);
    doc.text(order.reference ?? 'CS-COMANDA', 196, currentY, { align: 'right' });

    currentY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      isCa
        ? 'COLMADO FAMILIAR DES DE 1930 · SAGRADA FAMÍLIA'
        : 'COLMADO FAMILIAR DESDE 1930 · SAGRADA FAMILIA',
      14,
      currentY,
    );

    // Tipo de entrega
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(43, 37, 32);
    doc.text(fulfillmentText, 196, currentY, { align: 'right' });

    currentY += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text(formattedDate, 196, currentY, { align: 'right' });

    currentY += 5;

    // Tarjetas informativas
    const boxY = currentY;
    const boxH = 22;
    const boxW = 88;

    // Cliente
    doc.setFillColor(250, 248, 245);
    doc.setDrawColor(229, 223, 213);
    doc.roundedRect(14, boxY, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(158, 58, 36);
    doc.text(isCa ? 'CLIENT' : 'CLIENTE', 17, boxY + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(26, 26, 26);
    doc.text(order.customer?.name ?? 'Cliente', 17, boxY + 9.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 60, 60);
    if (order.customer?.phone) {
      doc.text(`Tel: ${order.customer.phone}`, 17, boxY + 14);
    }
    if (order.customer?.email) {
      doc.text(`Email: ${order.customer.email}`, 17, boxY + 18);
    }

    // Destino / Entrega
    const box2X = 108;
    doc.roundedRect(box2X, boxY, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(158, 58, 36);
    doc.text(isCa ? 'DESTINACIÓ / LLIURAMENT' : 'DESTINO / ENTREGA', box2X + 3, boxY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(26, 26, 26);
    if (order.fulfillment === 'delivery') {
      doc.setFont('helvetica', 'bold');
      doc.text(order.customer?.address || 'Dirección de entrega', box2X + 3, boxY + 9.5);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `${order.customer?.postalCode || ''} ${order.customer?.city || ''}`,
        box2X + 3,
        boxY + 14,
      );
    } else {
      doc.setFont('helvetica', 'bold');
      doc.text('Cal Sardà Colmado', box2X + 3, boxY + 9.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Carrer de la Marina, 237 · 08013 Barcelona', box2X + 3, boxY + 14);
    }

    currentY = boxY + boxH + 4;

    // Franja concertada
    if (order.scheduledDate) {
      doc.setFillColor(255, 248, 240);
      doc.setDrawColor(158, 58, 36);
      doc.roundedRect(14, currentY, 182, 9, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(158, 58, 36);
      const slotTitle = isCa
        ? '📅 FRANJA CONCERTADA DE PREPARACIÓ I LLIURAMENT:'
        : '📅 FRANJA CONCERTADA DE PREPARACIÓN Y ENTREGA:';
      doc.text(slotTitle, 17, currentY + 5.8);

      const slotTime = `${order.scheduledDate} ${order.scheduledTimeSlot ? `· ⏰ ${order.scheduledTimeSlot}` : ''}`;
      doc.setFontSize(9);
      doc.setTextColor(43, 37, 32);
      doc.text(slotTime, 95, currentY + 5.8);

      currentY += 13;
    }

    // Indicaciones especiales
    if (order.notes) {
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(217, 119, 6);
      doc.roundedRect(14, currentY, 182, 10, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(180, 83, 9);
      doc.text(
        isCa
          ? '⚠️ INDICACIONS ESPECIALS DEL CLIENT (Tall / Envasat):'
          : '⚠️ INDICACIONES ESPECIALES DEL CLIENTE (Corte / Envasado):',
        17,
        currentY + 4,
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(43, 37, 32);
      const notesWrapped = doc.splitTextToSize(`« ${order.notes} »`, 176);
      doc.text(notesWrapped[0] ?? '', 17, currentY + 7.8);

      currentY += 14;
    }

    // Cabecera tabla de preparación
    const drawSlipTableHeader = (y: number) => {
      doc.setFillColor(43, 37, 32);
      doc.rect(14, y, 182, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text('OK', 19, y + 4.2, { align: 'center' });
      doc.text(
        isCa ? 'PRODUCTE / ARTICLE DEL COLMADO' : 'PRODUCTO / ARTÍCULO DEL COLMADO',
        28,
        y + 4.2,
      );
      doc.text(isCa ? 'QUANT.' : 'CANT.', 148, y + 4.2, { align: 'center' });
      doc.text('TOTAL', 194, y + 4.2, { align: 'right' });
    };

    drawSlipTableHeader(currentY);
    currentY += 6;

    // Filas
    for (const item of order.items ?? []) {
      if (currentY > 245) {
        doc.addPage();
        currentY = 15;
        drawSlipTableHeader(currentY);
        currentY += 6;
      }

      let extraText = '';
      if (item.realWeightGrams) {
        extraText += ` [Pes bàscula: ${item.realWeightGrams}g${item.estimatedWeightGrams ? ` / Estimat: ${item.estimatedWeightGrams}g` : ''}]`;
      }
      if (item.customLot) {
        extraText += ` [${item.customLot.packagingName}: ${item.customLot.items.map((ci) => `${ci.quantity}x ${ci.name}`).join(', ')}]`;
      }

      const fullItemName = `${item.name}${extraText}`;
      const itemLines = doc.splitTextToSize(fullItemName, 115);
      const rowHeight = Math.max(7, itemLines.length * 3.8 + 2.5);

      // Casilla verificación
      doc.setDrawColor(120, 120, 120);
      doc.rect(17, currentY + 1.5, 4, 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(26, 26, 26);
      doc.text(itemLines, 28, currentY + 4);

      doc.setFontSize(9);
      doc.text(`${item.quantity}`, 148, currentY + 4.5, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(60, 60, 60);
      doc.text(formatMoney(item.price * item.quantity), 194, currentY + 4.5, { align: 'right' });

      currentY += rowHeight;
      doc.setDrawColor(230, 225, 220);
      doc.line(14, currentY, 196, currentY);
    }

    currentY += 4;

    // Total comanda
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(26, 26, 26);
    doc.text(
      `${isCa ? 'Total comanda' : 'Total pedido'}: ${formatMoney(order.total)}`,
      194,
      currentY + 2,
      { align: 'right' },
    );

    currentY += 8;

    // Firmas de control
    if (currentY > 245) {
      doc.addPage();
      currentY = 15;
    }

    const sigW = 58;
    const sigH = 16;
    const sigY = Math.min(255, Math.max(currentY, 245));

    doc.setDrawColor(180, 175, 170);
    doc.setFillColor(252, 250, 248);

    doc.roundedRect(14, sigY, sigW, sigH, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(158, 58, 36);
    doc.text(isCa ? 'Preparat per:' : 'Preparado por:', 17, sigY + 4.5);

    doc.roundedRect(76, sigY, sigW, sigH, 1, 1, 'FD');
    doc.text(isCa ? 'Comprovat per:' : 'Comprobado por:', 79, sigY + 4.5);

    doc.roundedRect(138, sigY, sigW, sigH, 1, 1, 'FD');
    doc.text(isCa ? 'Hora recollida / sortida:' : 'Hora recogida / salida:', 141, sigY + 4.5);

    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(120, 120, 120);
      doc.text(
        'Cal Sardà Obrador · Marina, 237 Barcelona · Document intern de preparació i control de qualitat',
        14,
        286,
      );
      doc.text(`Pàg. ${p}/${totalPages}`, 196, 286, { align: 'right' });
    }

    return doc;
  }

  /**
   * Descarga directamente en el navegador el archivo PDF del albarán de preparación.
   */
  downloadPreparationSlipPdf(order: Order, lang: 'es' | 'ca' = 'es', filename?: string): void {
    const doc = this.generatePreparationSlipPdf(order, lang);
    const targetFilename = filename || `Albaran-Comanda-${order.reference}.pdf`;
    if (typeof window !== 'undefined') {
      doc.save(targetFilename);
    }
  }

  /**
   * Obtiene el Blob binario del PDF del albarán de preparación de obrador.
   */
  getPreparationSlipPdfBlob(order: Order, lang: 'es' | 'ca' = 'es'): Blob {
    const doc = this.generatePreparationSlipPdf(order, lang);
    return doc.output('blob');
  }
}
