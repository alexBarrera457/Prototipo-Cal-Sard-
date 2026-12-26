// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router, TitleStrategy } from '@angular/router';
import { Component, type Type } from '@angular/core';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BLOG_PHRASES } from '../i18n/blog';
import { BRAND_PHRASES } from '../i18n/brand';
import { PHRASES } from '../i18n/phrases';
import { routes } from '../app.routes';
import { B2bQuoteGeneratorComponent } from '../components/b2b-quote-generator/b2b-quote-generator';
import { HistoryBookComponent } from '../components/history-book/history-book';
import { BlogPage } from '../pages/blog-page/blog-page';
import { BrandPage } from '../pages/brand-page/brand-page';
import { storeProducts } from './products-catalog';
import { ProductsService } from './products';
import { GiftCardsService } from './gift-cards';
import { I18nService } from './i18n';
import { LocalizedTitleStrategy } from './localized-title.strategy';

type Translation = 'ca' | 'fr';

const TRANSLATIONS: Translation[] = ['ca', 'fr'];

const allPhrases = (lang: Translation) => ({
  ...PHRASES[lang],
  ...BLOG_PHRASES[lang],
  ...BRAND_PHRASES[lang],
});

/** Textos que se escriben igual en castellano y en el otro idioma. */
const sameInBoth = (lang: Translation) =>
  new Set(
    [
      ...Object.entries(allPhrases(lang))
        .filter(([es, translated]) => es === translated)
        .map(([es]) => es),
      'Cal Sardà',
      'NIF / CIF *',
      'Marta Izquierdo Sardà',
      'Barcelona',
      'Marta Garcia',
      'Blog',
      'Mapa web',
      '· 4 min de lectura',
      '· 5 min de lectura',
      '📥 Generar Factura Proforma B2B (PDF)',
    ].map((text) => text.trim()),
  );

/** Todo lo que lee una persona: texto visible y etiquetas de accesibilidad. */
function readableTexts(root: HTMLElement): string[] {
  const texts: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    texts.push(walker.currentNode.textContent ?? '');
  }
  for (const element of root.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) {
    for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
      texts.push(element.getAttribute(name) ?? '');
    }
  }
  return texts.map((text) => text.replace(/\s+/g, ' ').trim()).filter((t) => /\p{L}{3}/u.test(t));
}

function untranslated(component: Type<unknown>, lang: Translation): string[] {
  const i18n = TestBed.inject(I18nService);
  const fixture = TestBed.createComponent(component);
  i18n.setLanguage('es');
  fixture.detectChanges();
  const spanish = new Set(readableTexts(fixture.nativeElement));
  i18n.setLanguage(lang);
  fixture.detectChanges();
  const same = sameInBoth(lang);
  const texts = readableTexts(fixture.nativeElement);
  expect(texts.length).toBeGreaterThan(0);
  return texts.filter((text) => spanish.has(text) && !same.has(text));
}

describe('Textos traducidos', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  describe('I18nService.phrase', () => {
    it('devuelve el original en castellano y la traducción en catalán', () => {
      const i18n = TestBed.inject(I18nService);
      i18n.setLanguage('es');
      expect(i18n.phrase('Resultados de búsqueda')).toBe('Resultados de búsqueda');
      i18n.setLanguage('ca');
      expect(i18n.phrase('Resultados de búsqueda')).toBe('Resultats de la cerca');
    });

    it('rellena los huecos en los dos idiomas', () => {
      const i18n = TestBed.inject(I18nService);
      i18n.setLanguage('es');
      expect(i18n.phrase('Añadir {name} a la cesta', { name: 'Fuet' })).toBe(
        'Añadir Fuet a la cesta',
      );
      i18n.setLanguage('ca');
      expect(i18n.phrase('Añadir {name} a la cesta', { name: 'Fuet' })).toBe(
        'Afegir Fuet a la cistella',
      );
    });

    it('deja intacto un texto sin traducción, como el nombre de un producto', () => {
      const i18n = TestBed.inject(I18nService);
      i18n.setLanguage('ca');
      expect(i18n.phrase('constructor')).toBe('constructor');
      expect(i18n.phrase('Producto recién añadido')).toBe('Producto recién añadido');
    });

    it('traduce los textos de un objeto sin tocar números, enlaces ni el original', () => {
      const i18n = TestBed.inject(I18nService);
      i18n.setLanguage('ca');
      const original = { label: 'Productos', route: '/tienda-online', price: 3, tags: ['Buscar'] };
      expect(i18n.localize(original)).toEqual({
        label: 'Productes',
        route: '/tienda-online',
        price: 3,
        tags: ['Cercar'],
      });
      expect(original.label).toBe('Productos');
    });
  });

  describe('nombres de los productos', () => {
    const digits = (text: string) => (text.match(/\d+/g) ?? []).sort();
    const FREE_FROM = {
      ca: { gluten: 'sense gluten', sugar: 'sense sucre' },
      fr: { gluten: 'sans gluten', sugar: 'sans sucre' },
    };

    it.each(TRANSLATIONS)('traduce todo el catálogo (%s)', (lang) => {
      const missing = storeProducts
        .map((product) => product.name)
        .filter((name) => !Object.hasOwn(PHRASES[lang], name));
      expect(missing).toEqual([]);
    });

    it.each(TRANSLATIONS)('conserva pesos, calibres y «sin gluten / sin azúcar» (%s)', (lang) => {
      for (const { name } of storeProducts) {
        const translated = PHRASES[lang][name];
        expect(digits(translated), name).toEqual(digits(name));
        const claims = translated.toLowerCase();
        expect(claims.includes(FREE_FROM[lang].gluten), name).toBe(/sin gluten/i.test(name));
        expect(claims.includes(FREE_FROM[lang].sugar), name).toBe(/sin azúcar|s\/s/i.test(name));
      }
    });

    it('se buscan y se ordenan por el nombre que ve el cliente', () => {
      const i18n = TestBed.inject(I18nService);
      const products = TestBed.inject(ProductsService);
      const search = (text: string) =>
        products.searchInList(text, storeProducts).map((product) => product.name);

      i18n.setLanguage('es');
      expect(search('moules')).toEqual([]);
      i18n.setLanguage('fr');
      expect(search('moules')).toContain('Mejillones Paco Lafuente 8/10');
      expect(search('mejillones')).toContain('Mejillones Paco Lafuente 8/10');

      const shown = products
        .filterAndSort(storeProducts, { sortOrder: 'name-asc' })
        .map((product) => i18n.phrase(product.name));
      expect(shown).toEqual([...shown].sort((a, b) => a.localeCompare(b, 'fr')));
    });
  });

  it('tiene en francés todo lo que está en catalán', () => {
    const missing = Object.keys(allPhrases('ca')).filter(
      (text) => !Object.hasOwn(allPhrases('fr'), text),
    );
    expect(missing).toEqual([]);
  });

  it.each(TRANSLATIONS)('conserva los huecos y no deja traducciones vacías (%s)', (lang) => {
    const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [es, translated] of Object.entries(allPhrases(lang))) {
      expect(translated.trim(), es).not.toBe('');
      expect(holes(translated), es).toEqual(holes(es));
    }
  });

  const publicRoutes = routes.filter((route) => route.path !== 'admin');

  it.each(TRANSLATIONS)('traduce el título de todas las páginas públicas (%s)', (lang) => {
    const missing = publicRoutes
      .map((route) => route.title)
      .filter((title) => typeof title === 'string' && !Object.hasOwn(PHRASES[lang], title));
    expect(missing).toEqual([]);
  });

  const brandPages = publicRoutes
    .map((route) => route.data?.['page'] as string | undefined)
    .filter((page): page is string => !!page);

  const inEveryLanguage = <T>(items: T[]) =>
    items.flatMap((item) => TRANSLATIONS.map((lang) => ({ item, lang })));

  it.each(inEveryLanguage(brandPages))(
    'traduce la página «$item» ($lang)',
    ({ item: page, lang }) => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          {
            provide: ActivatedRoute,
            useValue: { data: of({ page }), snapshot: { routeConfig: { path: page } } },
          },
        ],
      });
      expect(untranslated(BrandPage, lang)).toEqual([]);
    },
  );

  it.each(
    inEveryLanguage<Type<unknown>>([HistoryBookComponent, B2bQuoteGeneratorComponent, BlogPage]),
  )('traduce $item.name ($lang)', ({ item: type, lang }) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    expect(untranslated(type, lang)).toEqual([]);
  });

  it.each(TRANSLATIONS)('mantiene los datos del titular en los textos legales (%s)', (lang) => {
    for (const page of ['avis-legal', 'condicions-generals']) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          {
            provide: ActivatedRoute,
            useValue: { data: of({ page }), snapshot: { routeConfig: { path: page } } },
          },
        ],
      });
      TestBed.inject(I18nService).setLanguage(lang);
      const fixture = TestBed.createComponent(BrandPage);
      expect(fixture.componentInstance.page.intro).toContain('47912103K');
    }
  });

  it.each([
    { lang: 'ca', shown: 'Lot gurmet clàssic' },
    { lang: 'fr', shown: 'Coffret gourmand classique' },
  ] as const)('mete en la cesta el nombre original del lote ($lang)', ({ lang, shown }) => {
    const page = 'lots-i-cistelles-gurmet';
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { data: of({ page }), snapshot: { routeConfig: { path: page } } },
        },
      ],
    });
    TestBed.inject(I18nService).setLanguage(lang);
    const { componentInstance } = TestBed.createComponent(BrandPage);
    const lot = componentInstance.page.giftLots!.find((l) => l.slug === 'lote-gourmet-clasico')!;
    expect(lot.name).toBe(shown);
    componentInstance.addGiftLotToCart(lot);
    const names = componentInstance['cartService'].products().map((p) => p.name);
    expect(names).toContain('Lote gourmet clásico');
  });

  it('da los avisos de tarjeta regalo en el idioma activo', async () => {
    const i18n = TestBed.inject(I18nService);
    const { message } = await TestBed.inject(GiftCardsService).checkBalance('NO-EXISTE');
    i18n.setLanguage('es');
    expect(i18n.phrase(message!)).toBe('Tarjeta regalo no encontrada o inexistente.');
    i18n.setLanguage('ca');
    expect(i18n.phrase(message!)).toBe('Targeta regal no trobada o inexistent.');
  });

  it('cambia el título de la pestaña al cambiar de idioma', async () => {
    @Component({ template: '' })
    class Blank {}
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'x', title: 'Galería | Cal Sardà', component: Blank }]),
        { provide: TitleStrategy, useExisting: LocalizedTitleStrategy },
      ],
    });
    const i18n = TestBed.inject(I18nService);
    i18n.setLanguage('es');
    await TestBed.inject(Router).navigateByUrl('/x');
    expect(TestBed.inject(Title).getTitle()).toBe('Galería | Cal Sardà');
    i18n.setLanguage('ca');
    TestBed.tick();
    expect(TestBed.inject(Title).getTitle()).toBe('Galeria | Cal Sardà');
  });
});
