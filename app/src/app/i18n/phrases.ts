import { PHRASES_CA, type PhraseBook } from './phrases-ca';
import { PHRASES_FR } from './phrases-fr';
import { PRODUCT_NAMES_CA, PRODUCT_NAMES_FR } from './product-names';

/** Un mismo conjunto de textos en castellano, traducido a cada uno de los demás idiomas. */
export type PhraseBooks = Readonly<Record<'ca' | 'fr', PhraseBook>>;

export const PHRASES: PhraseBooks = {
  ca: { ...PRODUCT_NAMES_CA, ...PHRASES_CA },
  fr: { ...PRODUCT_NAMES_FR, ...PHRASES_FR },
};
