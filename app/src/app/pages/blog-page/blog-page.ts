import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BlogPost } from '@cal-sarda/domain';
import { BlogService } from '../../services/blog';
import { I18nService } from '../../services/i18n';
import { BLOG_PHRASES } from '../../i18n/blog';
import { SeoService } from '../../services/seo';

@Component({
  selector: 'app-blog-page',
  imports: [RouterLink],
  templateUrl: './blog-page.html',
  styleUrl: './blog-page.css',
})
export class BlogPage {
  private readonly blogService = inject(BlogService);
  private readonly seo = inject(SeoService);
  public readonly i18n = inject(I18nService);

  private readonly localizedArticles = computed(() =>
    this.i18n.localize(this.blogService.getArticles(), BLOG_PHRASES),
  );

  get articles(): BlogPost[] {
    return this.localizedArticles();
  }

  constructor() {
    this.seo.setMeta({
      title: 'Blog gastronómico y recetas de obrador | Cal Sardà',
      description:
        'Historias de obrador, guías de maridaje, café de especialidad y secretos gastronómicos desde 1930 en Barcelona.',
      url: '/blog',
      image: '/images/products/cafe.jpg',
      type: 'website',
    });
  }

  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat(this.i18n.locale(), {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return dateString;
    }
  }
}
