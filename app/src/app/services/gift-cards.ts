import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { SUPABASE_CLIENT, type SupabaseClient } from './supabase';

export interface GiftCardRecord {
  code: string;
  initialBalance: number;
  currentBalance: number;
  senderName: string;
  senderEmail?: string;
  recipientName: string;
  /** Ausente al consultar por código: los emails solo los ve la administración. */
  recipientEmail?: string;
  dedication?: string;
  deliveryDate?: string;
  createdAt: string;
  isActive: boolean;
}

export interface GiftCardValidationResult {
  valid: boolean;
  balance: number;
  message?: string;
  card?: GiftCardRecord;
}

export interface GiftCardRedeemResult {
  success: boolean;
  remainingBalance: number;
}

export const DEFAULT_INITIAL_GIFT_CARDS: GiftCardRecord[] = [
  {
    code: 'REGAL-CS-50',
    initialBalance: 50.0,
    currentBalance: 50.0,
    senderName: 'Família Sardà',
    recipientName: 'Client Fidel',
    recipientEmail: 'client@calsarda.com',
    dedication: 'Bones festes amb el millor producte artesà del Colmado Cal Sardà.',
    createdAt: '2026-10-01T10:00:00Z',
    isActive: true,
  },
  {
    code: 'REGAL-CS-100',
    initialBalance: 100.0,
    currentBalance: 100.0,
    senderName: 'Empresa Associada BCN',
    recipientName: 'Equip Comercial',
    recipientEmail: 'comercial@empresa.cat',
    dedication: 'Gràcies pel vostre compromís durant tot aquest any!',
    createdAt: '2026-10-05T12:00:00Z',
    isActive: true,
  },
  {
    code: 'REGAL-CS-1930',
    initialBalance: 30.0,
    currentBalance: 30.0,
    senderName: 'Colmado Cal Sardà 1930',
    recipientName: 'Veí de Sagrada Família',
    recipientEmail: 'vei@calsarda.com',
    dedication: 'Gaudeix d’un tast tradicional al Carrer Marina 237.',
    createdAt: '2026-10-10T09:00:00Z',
    isActive: true,
  },
];

export const GIFT_CARDS_REPOSITORY = new InjectionToken<GiftCardsRepository>(
  'GIFT_CARDS_REPOSITORY',
);

export interface GiftCardsRepository {
  getAll(): Promise<GiftCardRecord[]>;
  getByCode(code: string): Promise<GiftCardRecord | null>;
  save(card: GiftCardRecord): Promise<void>;
  /** Resta el importe exacto y devuelve el saldo restante, o null si no se puede canjear. */
  redeem(code: string, amount: number): Promise<number | null>;
}

const normalizeCode = (code: string): string => code.trim().toUpperCase();
const roundCents = (amount: number): number => Math.round(amount * 100) / 100;

export class InMemoryGiftCardsRepository implements GiftCardsRepository {
  private cards: GiftCardRecord[];

  constructor(initialCards: GiftCardRecord[] = DEFAULT_INITIAL_GIFT_CARDS) {
    this.cards = initialCards.map((c) => ({ ...c }));
  }

  async getAll(): Promise<GiftCardRecord[]> {
    return this.cards.map((c) => ({ ...c }));
  }

  async getByCode(code: string): Promise<GiftCardRecord | null> {
    const found = this.cards.find((c) => c.code === normalizeCode(code));
    return found ? { ...found } : null;
  }

  async save(card: GiftCardRecord): Promise<void> {
    this.cards = [{ ...card }, ...this.cards.filter((c) => c.code !== card.code)];
  }

  async redeem(code: string, amount: number): Promise<number | null> {
    const card = this.cards.find((c) => c.code === normalizeCode(code));
    const toRedeem = roundCents(amount);
    if (!card?.isActive || !(toRedeem > 0) || toRedeem > card.currentBalance) return null;
    card.currentBalance = roundCents(card.currentBalance - toRedeem);
    card.isActive = card.currentBalance > 0;
    return card.currentBalance;
  }
}

/**
 * Tarjetas en Supabase. La tabla solo la lee la administración: consulta y canje pasan por
 * funciones de la base de datos. Los errores se propagan en lugar de recurrir a las tarjetas
 * de demostración, que darían saldo gratis.
 */
export class SupabaseGiftCardsRepository implements GiftCardsRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async getAll(): Promise<GiftCardRecord[]> {
    const { data, error } = await this.supabase
      .from('gift_cards')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => this.toRecord(row));
  }

  async getByCode(code: string): Promise<GiftCardRecord | null> {
    const { data, error } = await this.supabase
      .rpc('check_gift_card', { p_code: normalizeCode(code) })
      .maybeSingle();
    if (error) throw error;
    return data ? this.toRecord(data as Record<string, any>) : null;
  }

  async save(card: GiftCardRecord): Promise<void> {
    const { error } = await this.supabase.from('gift_cards').insert({
      code: card.code,
      initial_balance: card.initialBalance,
      current_balance: card.currentBalance,
      sender_name: card.senderName,
      sender_email: card.senderEmail ?? null,
      recipient_name: card.recipientName,
      recipient_email: card.recipientEmail,
      dedication: card.dedication ?? null,
      delivery_date: card.deliveryDate ?? null,
      is_active: card.isActive,
      created_at: card.createdAt,
    });
    if (error) throw error;
  }

  async redeem(code: string, amount: number): Promise<number | null> {
    const { data, error } = await this.supabase
      .rpc('redeem_gift_card', { p_code: normalizeCode(code), p_amount: roundCents(amount) })
      .maybeSingle();
    if (error) throw error;
    return data ? Number((data as { remaining_balance: number }).remaining_balance) : null;
  }

  private toRecord(row: Record<string, any>): GiftCardRecord {
    return {
      code: row['code'],
      initialBalance: Number(row['initial_balance']),
      currentBalance: Number(row['current_balance']),
      senderName: row['sender_name'],
      senderEmail: row['sender_email'] ?? undefined,
      recipientName: row['recipient_name'],
      recipientEmail: row['recipient_email'] ?? undefined,
      dedication: row['dedication'] ?? undefined,
      deliveryDate: row['delivery_date'] ?? undefined,
      createdAt: row['created_at'],
      isActive: row['is_active'],
    };
  }
}

@Injectable({
  providedIn: 'root',
})
export class GiftCardsService {
  private readonly repository: GiftCardsRepository;
  private readonly storageKey = 'cal_sarda_gift_cards';
  /** Sin base de datos, las tarjetas viven en este navegador para poder probar la tienda. */
  private readonly storedLocally: boolean;

  constructor(
    @Optional() @Inject(GIFT_CARDS_REPOSITORY) repository?: GiftCardsRepository,
    @Optional() @Inject(SUPABASE_CLIENT) supabaseClient?: SupabaseClient | null,
  ) {
    this.storedLocally = !repository && !supabaseClient;
    this.repository =
      repository ??
      (supabaseClient
        ? new SupabaseGiftCardsRepository(supabaseClient)
        : new InMemoryGiftCardsRepository(this.loadLocalCards()));
  }

  private loadLocalCards(): GiftCardRecord[] {
    if (typeof localStorage !== 'undefined') {
      try {
        const parsed = JSON.parse(localStorage.getItem(this.storageKey) ?? 'null');
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Ignorar errores de lectura
      }
    }
    return DEFAULT_INITIAL_GIFT_CARDS;
  }

  private async saveLocalCards(): Promise<void> {
    if (!this.storedLocally || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(await this.repository.getAll()));
    } catch {
      // Ignorar errores de guardado
    }
  }

  /** El código equivale a dinero: es aleatorio y largo para que no se pueda adivinar. */
  generateUniqueCode(): string {
    // 32 símbolos sin I, O, 0 ni 1, que se confunden al copiarlos a mano
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const random = globalThis.crypto.getRandomValues(new Uint8Array(10));
    const chars = Array.from(random, (byte) => alphabet[byte % alphabet.length]).join('');
    return `REGAL-CS-${chars.slice(0, 5)}-${chars.slice(5)}`;
  }

  /** Falla si la tarjeta no se ha podido guardar, para no entregar un código sin saldo. */
  async createGiftCard(payload: {
    amount: number;
    senderName: string;
    senderEmail?: string;
    recipientName: string;
    recipientEmail: string;
    dedication?: string;
    deliveryDate?: string;
  }): Promise<GiftCardRecord> {
    const safeAmount = Math.max(10, roundCents(payload.amount));

    const newCard: GiftCardRecord = {
      code: this.generateUniqueCode(),
      initialBalance: safeAmount,
      currentBalance: safeAmount,
      senderName: payload.senderName.trim(),
      senderEmail: payload.senderEmail?.trim(),
      recipientName: payload.recipientName.trim(),
      recipientEmail: payload.recipientEmail.trim(),
      dedication: payload.dedication?.trim(),
      deliveryDate: payload.deliveryDate,
      createdAt: new Date().toISOString(),
      isActive: true,
    };

    await this.repository.save(newCard);
    await this.saveLocalCards();
    return newCard;
  }

  async checkBalance(code: string): Promise<GiftCardValidationResult> {
    if (!code || !code.trim()) {
      return { valid: false, balance: 0, message: 'Introduce un código de tarjeta regalo.' };
    }

    let card: GiftCardRecord | null;
    try {
      card = await this.repository.getByCode(code);
    } catch {
      return {
        valid: false,
        balance: 0,
        message: 'No se ha podido comprobar la tarjeta regalo. Inténtalo de nuevo.',
      };
    }

    if (!card) {
      return { valid: false, balance: 0, message: 'Tarjeta regalo no encontrada o inexistente.' };
    }

    if (card.currentBalance <= 0) {
      return { valid: false, balance: 0, message: 'Esta tarjeta regalo no tiene saldo restante.' };
    }

    if (!card.isActive) {
      return { valid: false, balance: 0, message: 'Esta tarjeta regalo no está activa.' };
    }

    return {
      valid: true,
      balance: card.currentBalance,
      card,
      message: `Saldo disponible: ${card.currentBalance.toFixed(2)} €`,
    };
  }

  /** Canjea el importe exacto o no toca el saldo. */
  async redeemBalance(code: string, amount: number): Promise<GiftCardRedeemResult> {
    try {
      const remainingBalance = await this.repository.redeem(code, amount);
      if (remainingBalance !== null) {
        await this.saveLocalCards();
        return { success: true, remainingBalance };
      }
    } catch {
      // Un fallo de conexión se trata igual que un canje rechazado
    }
    return { success: false, remainingBalance: 0 };
  }
}
