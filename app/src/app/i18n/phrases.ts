import { PHRASES_CA, type PhraseBook } from './phrases-ca';
import { PHRASES_FR } from './phrases-fr';

/** Un mismo conjunto de textos en castellano, traducido a cada uno de los demás idiomas. */
export type PhraseBooks = Readonly<Record<'ca' | 'fr', PhraseBook>>;

export const PHRASES: PhraseBooks = { ca: PHRASES_CA, fr: PHRASES_FR };
