import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GiftCardsService } from './gift-cards';
import { SUPABASE_CLIENT } from './supabase';

const NEW_CARD = {
  amount: 75,
  senderName: 'Marta Soler',
  recipientName: 'Oriol Valls',
  recipientEmail: 'oriol@example.cat',
};

describe('GiftCardsService without a database (#64)', () => {
  let service: GiftCardsService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: SUPABASE_CLIENT, useValue: null }],
    });
    service = TestBed.inject(GiftCardsService);
  });

  it('creates a gift card that can be checked afterwards', async () => {
    const created = await service.createGiftCard({ ...NEW_CARD, dedication: 'Gaudeix!' });

    expect(created).toMatchObject({ initialBalance: 75, currentBalance: 75, isActive: true });
    const check = await service.checkBalance(created.code);
    expect(check).toMatchObject({ valid: true, balance: 75, card: created });
  });

  it('issues long random codes without ambiguous characters', () => {
    const codes = Array.from({ length: 200 }, () => service.generateUniqueCode());
    for (const code of codes) {
      expect(code).toMatch(/^REGAL-CS-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
    }
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('checks the balance of a card, ignoring case and spaces', async () => {
    const result = await service.checkBalance(' regal-cs-50 ');
    expect(result).toMatchObject({ valid: true, balance: 50 });
    expect(result.card?.recipientName).toBe('Client Fidel');
    expect(await service.checkBalance('INVENTADO-999')).toMatchObject({ valid: false, balance: 0 });
    expect(await service.checkBalance('  ')).toMatchObject({ valid: false, balance: 0 });
  });

  it('redeems the exact amount and never more than the balance', async () => {
    expect(await service.redeemBalance('REGAL-CS-50', 20)).toEqual({
      success: true,
      remainingBalance: 30,
    });
    for (const amount of [35, 0, -5, NaN]) {
      expect((await service.redeemBalance('REGAL-CS-50', amount)).success).toBe(false);
    }
    expect((await service.checkBalance('REGAL-CS-50')).balance).toBe(30);

    expect((await service.redeemBalance('REGAL-CS-50', 30)).remainingBalance).toBe(0);
    expect((await service.checkBalance('REGAL-CS-50')).message).toContain('no tiene saldo');
  });

  it('remembers the remaining balance after reloading the page', async () => {
    await service.redeemBalance('REGAL-CS-50', 20);
    const reloaded = new GiftCardsService();
    expect((await reloaded.checkBalance('REGAL-CS-50')).balance).toBe(30);
  });
});

describe('GiftCardsService with Supabase', () => {
  const rpc = vi.fn();
  const insert = vi.fn();
  let service: GiftCardsService;

  const rpcReturns = (data: unknown, error: unknown = null) =>
    rpc.mockReturnValue({ maybeSingle: async () => ({ data, error }) });

  beforeEach(() => {
    localStorage.clear();
    rpc.mockReset();
    insert.mockReset().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      providers: [{ provide: SUPABASE_CLIENT, useValue: { rpc, from: () => ({ insert }) } }],
    });
    service = TestBed.inject(GiftCardsService);
  });

  it('checks a card through the database function', async () => {
    rpcReturns({
      code: 'REGAL-CS-AAAAA-BBBBB',
      initial_balance: '100.00',
      current_balance: '40.50',
      sender_name: 'Anna',
      recipient_name: 'Bernat',
      is_active: true,
    });
    const result = await service.checkBalance('regal-cs-aaaaa-bbbbb');
    expect(rpc).toHaveBeenCalledWith('check_gift_card', { p_code: 'REGAL-CS-AAAAA-BBBBB' });
    expect(result).toMatchObject({ valid: true, balance: 40.5 });
    expect(result.card?.recipientEmail).toBeUndefined();
  });

  it('never accepts the public demo cards, not even when the database fails', async () => {
    rpcReturns(null);
    expect((await service.checkBalance('REGAL-CS-50')).valid).toBe(false);
    expect((await service.redeemBalance('REGAL-CS-50', 10)).success).toBe(false);

    rpcReturns(null, { message: 'offline' });
    expect((await service.checkBalance('REGAL-CS-50')).message).toContain('No se ha podido');
    expect((await service.redeemBalance('REGAL-CS-50', 10)).success).toBe(false);
  });

  it('redeems through the database function', async () => {
    rpcReturns({ remaining_balance: '27.40' });
    expect(await service.redeemBalance('X', 12.6)).toEqual({
      success: true,
      remainingBalance: 27.4,
    });
    expect(rpc).toHaveBeenCalledWith('redeem_gift_card', { p_code: 'X', p_amount: 12.6 });
  });

  it('stores new cards only in the database and fails when it cannot', async () => {
    const card = await service.createGiftCard(NEW_CARD);
    expect(insert.mock.calls[0][0]).toMatchObject({ code: card.code, current_balance: 75 });
    expect(localStorage.length).toBe(0);

    insert.mockResolvedValue({ error: { message: 'denied' } });
    await expect(service.createGiftCard(NEW_CARD)).rejects.toBeTruthy();
  });
});
