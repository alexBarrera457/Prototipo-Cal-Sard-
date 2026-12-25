import { describe, expect, it } from 'vitest';
import { getClosedReason, getStoreDay } from './opening-hours';

const day = (iso: string) => new Date(`${iso}T12:00:00`);

describe('Horario del comercio', () => {
  it('opens morning and afternoon on weekdays, also on 24 and 31 December', () => {
    for (const iso of ['2026-12-23', '2026-12-24', '2026-12-31']) {
      expect(getStoreDay(day(iso)).hours).toBe('09:30 - 14:30 · 16:30 - 20:30');
    }
  });

  it('opens only in the morning on Saturdays and closes on Sundays', () => {
    expect(getStoreDay(day('2027-01-09')).hours).toBe('09:30 - 14:30');
    expect(getStoreDay(day('2027-01-10')).open).toBe(false);
    expect(getClosedReason(day('2027-01-10'), 'es')).toContain('domingos');
  });

  it.each([
    ['2026-12-25', 'Navidad'],
    ['2026-12-26', 'San Esteban'],
    ['2027-01-06', 'Reyes'],
    ['2027-09-24', 'Mercè'],
    // Pascua: 28 de marzo de 2027 y 16 de abril de 2028
    ['2027-03-26', 'Viernes Santo'],
    ['2027-03-29', 'Lunes de Pascua'],
    ['2027-05-17', 'Segunda Pascua'],
    ['2028-04-14', 'Viernes Santo'],
    ['2028-06-05', 'Segunda Pascua'],
  ])('closes on %s (%s)', (iso, name) => {
    expect(getStoreDay(day(iso)).open).toBe(false);
    expect(getClosedReason(day(iso), 'es')).toContain(name);
  });

  it('explica en francés por qué está cerrado', () => {
    expect(getClosedReason(new Date('2026-12-25T12:00:00'), 'fr')).toBe(
      'Fermé pour Noël. Choisissez un autre jour.',
    );
    expect(getClosedReason(new Date('2026-12-27T12:00:00'), 'fr')).toContain('dimanche');
  });
});
