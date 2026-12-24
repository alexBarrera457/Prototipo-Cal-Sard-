import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from './i18n';

/** Muestra el título de cada ruta en el idioma activo y lo actualiza si el idioma cambia. */
@Injectable({ providedIn: 'root' })
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private readonly routeTitle = signal<string | undefined>(undefined);

  constructor() {
    super();
    effect(() => this.render());
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.routeTitle.set(this.buildTitle(snapshot));
    this.render();
  }

  private render(): void {
    const title = this.routeTitle();
    if (title !== undefined) {
      this.title.setTitle(this.i18n.phrase(title));
    }
  }
}
