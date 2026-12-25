/**
 * Fuente única del teléfono, el horario y los días de cierre del comercio.
 */
export type StoreLang = 'es' | 'ca' | 'fr';

export const STORE_PHONE = '93 232 55 08';

export const MORNING_HOURS = { opens: '09:30', closes: '14:30' } as const;
export const AFTERNOON_HOURS = { opens: '16:30', closes: '20:30' } as const;

const MORNING = `${MORNING_HOURS.opens} - ${MORNING_HOURS.closes}`;
const AFTERNOON = `${AFTERNOON_HOURS.opens} - ${AFTERNOON_HOURS.closes}`;

/** Horario semanal en una frase, para textos, correos y avisos. */
export const OPENING_HOURS_TEXT: Record<StoreLang, string> = {
  es: `Lunes a viernes: ${MORNING} y ${AFTERNOON}. Sábados: ${MORNING}.`,
  ca: `Dilluns a divendres: ${MORNING} i ${AFTERNOON}. Dissabtes: ${MORNING}.`,
  fr: `Du lundi au vendredi : ${MORNING} et ${AFTERNOON}. Samedi : ${MORNING}.`,
};

/** Festivos de fecha fija (MM-DD): oficiales de Cataluña y la Mercè, local de Barcelona. */
const FIXED_HOLIDAYS: Record<string, Record<StoreLang, string>> = {
  '01-01': { es: 'Año Nuevo', ca: 'Cap d’Any', fr: 'le jour de l’An' },
  '01-06': { es: 'Reyes', ca: 'Reis', fr: 'l’Épiphanie' },
  '05-01': { es: 'Fiesta del Trabajo', ca: 'Festa del Treball', fr: 'la fête du Travail' },
  '06-24': { es: 'San Juan', ca: 'Sant Joan', fr: 'la Saint-Jean' },
  '08-15': { es: 'la Asunción', ca: 'l’Assumpció', fr: 'l’Assomption' },
  '09-11': { es: 'la Diada', ca: 'la Diada', fr: 'la fête nationale de Catalogne' },
  '09-24': { es: 'la Mercè', ca: 'la Mercè', fr: 'la Mercè' },
  '10-12': { es: 'la Fiesta Nacional', ca: 'la Festa Nacional', fr: 'la fête nationale espagnole' },
  '11-01': { es: 'Todos los Santos', ca: 'Tots Sants', fr: 'la Toussaint' },
  '12-06': { es: 'la Constitución', ca: 'la Constitució', fr: 'le jour de la Constitution' },
  '12-08': { es: 'la Inmaculada', ca: 'la Immaculada', fr: 'l’Immaculée Conception' },
  '12-25': { es: 'Navidad', ca: 'Nadal', fr: 'Noël' },
  '12-26': { es: 'San Esteban', ca: 'Sant Esteve', fr: 'la Saint-Étienne' },
};

/** Festivos que dependen de la Pascua, en días respecto al Domingo de Pascua. */
const EASTER_HOLIDAYS: Record<number, Record<StoreLang, string>> = {
  [-2]: { es: 'Viernes Santo', ca: 'Divendres Sant', fr: 'le Vendredi saint' },
  1: { es: 'Lunes de Pascua', ca: 'Dilluns de Pasqua', fr: 'le lundi de Pâques' },
  50: { es: 'Segunda Pascua', ca: 'Segona Pasqua', fr: 'le lundi de Pentecôte' },
};

export interface StoreDay {
  open: boolean;
  /** Hora de cierre del día en minutos desde medianoche (0 si no abre). */
  closesAt: number;
  hours: string;
  /** Festivo que motiva el cierre, si lo hay. */
  holiday?: Record<StoreLang, string>;
}

/** Horario de un día concreto, teniendo en cuenta domingos, sábados y festivos. */
export function getStoreDay(date: Date): StoreDay {
  const holiday = findHoliday(date);
  const weekday = date.getDay();
  if (holiday || weekday === 0) {
    return { open: false, closesAt: 0, hours: '', holiday };
  }
  return weekday === 6
    ? { open: true, closesAt: toMinutes(MORNING_HOURS.closes), hours: MORNING }
    : {
        open: true,
        closesAt: toMinutes(AFTERNOON_HOURS.closes),
        hours: `${MORNING} · ${AFTERNOON}`,
      };
}

/** Motivo por el que no se abre ese día, o `null` si se abre. */
export function getClosedReason(date: Date, lang: StoreLang): string | null {
  const day = getStoreDay(date);
  if (day.open) {
    return null;
  }
  if (day.holiday) {
    return {
      es: `Cerrado por festivo (${day.holiday.es}). Elige otro día.`,
      ca: `Tancat per festiu (${day.holiday.ca}). Tria un altre dia.`,
      fr: `Fermé pour ${day.holiday.fr}. Choisissez un autre jour.`,
    }[lang];
  }
  return {
    es: 'El obrador de Cal Sardà permanece cerrado los domingos por descanso semanal.',
    ca: 'L’obrador de Cal Sardà roman tancat els diumenges per descans setmanal.',
    fr: 'Cal Sardà est fermé le dimanche, jour de repos hebdomadaire.',
  }[lang];
}

function findHoliday(date: Date): Record<StoreLang, string> | undefined {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  // En UTC para que el cambio de hora no altere la diferencia en días
  const time = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const daysFromEaster = (time - easterSunday(date.getFullYear())) / 86_400_000;
  return FIXED_HOLIDAYS[`${month}-${day}`] ?? EASTER_HOLIDAYS[daysFromEaster];
}

/** Domingo de Pascua en UTC (algoritmo gregoriano de Meeus/Jones/Butcher). */
function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
