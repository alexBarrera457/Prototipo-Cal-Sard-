// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router, TitleStrategy } from '@angular/router';
import { Component, type Type } from '@angular/core';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BLOG_CA } from '../i18n/blog-ca';
import { BRAND_CA } from '../i18n/brand-ca';
import { PHRASES_CA } from '../i18n/phrases-ca';
import { routes } from '../app.routes';
import { B2bQuoteGeneratorComponent } from '../components/b2b-quote-generator/b2b-quote-generator';
import { HistoryBookComponent } from '../components/history-book/history-book';
import { BlogPage } from '../pages/blog-page/blog-page';
import { BrandPage } from '../pages/brand-page/brand-page';
import { GiftCardsService } from './gift-cards';
import { I18nService } from './i18n';
import { LocalizedTitleStrategy } from './localized-title.strategy';

/** Textos que se escriben igual en los dos idiomas. */
const SAME_IN_BOTH = new Set(
  [
    ...Object.entries({ ...PHRASES_CA, ...BLOG_CA, ...BRAND_CA })
      .filter(([es, ca]) => es === ca)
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

function untranslated(component: Type<unknown>): string[] {
  const i18n = TestBed.inject(I18nService);
  const fixture = TestBed.createComponent(component);
  i18n.setLanguage('es');
  fixture.detectChanges();
  const spanish = new Set(readableTexts(fixture.nativeElement));
  i18n.setLanguage('ca');
  fixture.detectChanges();
  const texts = readableTexts(fixture.nativeElement);
  expect(texts.length).toBeGreaterThan(0);
  return texts.filter((text) => spanish.has(text) && !SAME_IN_BOTH.has(text));
}

describe('Textos en catalán', () => {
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
      expect(i18n.phrase('Anchoas lata Ortiz')).toBe('Anchoas lata Ortiz');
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

  it('conserva los huecos de cada texto y no deja traducciones vacías', () => {
    const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [es, ca] of Object.entries({ ...PHRASES_CA, ...BLOG_CA, ...BRAND_CA })) {
      expect(ca.trim(), es).not.toBe('');
      expect(holes(ca), es).toEqual(holes(es));
    }
  });

  const publicRoutes = routes.filter((route) => route.path !== 'admin');

  it('tiene en catalán el título de todas las páginas públicas', () => {
    const missing = publicRoutes
      .map((route) => route.title)
      .filter((title) => typeof title === 'string' && !Object.hasOwn(PHRASES_CA, title));
    expect(missing).toEqual([]);
  });

  const brandPages = publicRoutes
    .map((route) => route.data?.['page'] as string | undefined)
    .filter((page): page is string => !!page);

  it.each(brandPages)('no deja textos en castellano en la página «%s»', (page) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { data: of({ page }), snapshot: { routeConfig: { path: page } } },
        },
      ],
    });
    expect(untranslated(BrandPage)).toEqual([]);
  });

  it.each([
    ['libro de historia', HistoryBookComponent],
    ['generador de proformas', B2bQuoteGeneratorComponent],
    ['blog', BlogPage],
  ] as Array<[string, Type<unknown>]>)('no deja textos en castellano en: %s', (_name, type) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    expect(untranslated(type)).toEqual([]);
  });

  it('mantiene los datos del titular en los textos legales en catalán', () => {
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
      TestBed.inject(I18nService).setLanguage('ca');
      const fixture = TestBed.createComponent(BrandPage);
      expect(fixture.componentInstance.page.intro).toContain('47912103K');
    }
  });

  it('mete en la cesta el nombre original del lote aunque la web esté en catalán', () => {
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
    TestBed.inject(I18nService).setLanguage('ca');
    const { componentInstance } = TestBed.createComponent(BrandPage);
    const lot = componentInstance.page.giftLots!.find((l) => l.slug === 'lote-gourmet-clasico')!;
    expect(lot.name).toBe('Lot gurmet clàssic');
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
