# Cal Sardà · Prototipo de tienda online

[![CI](https://github.com/alexBarrera457/Prototipo-Cal-Sard-/actions/workflows/ci.yml/badge.svg)](https://github.com/alexBarrera457/Prototipo-Cal-Sard-/actions/workflows/ci.yml)

Tienda online para **Cal Sardà**, una charcutería de Barcelona fundada en 1930. Trabajé cinco meses en su mostrador y diseñé este prototipo a partir de lo que vi allí: encargos apuntados en libretas, dudas repetidas sobre alérgenos y colas para quien solo venía a recoger un encargo.

![Tienda online de Cal Sardà](https://alexbarrera457.github.io/images/calsarda-tienda.jpg)

> **Es un prototipo.** Los productos son reales, pero la tienda no está publicada: los pedidos no se envían ni se cobran.

[Ver más capturas y la explicación del proyecto](https://alexbarrera457.github.io/cal-sarda)

## Qué se puede hacer

**Como cliente**

- Buscar entre 455 productos y filtrarlos por categoría.
- Montar un lote de regalo a medida.
- Hacer un pedido y elegir día y hora de recogida o entrega.
- Ver la web en catalán o en castellano.

**Como tienda**

- Gestionar pedidos, productos, clientes y cupones desde un panel de administración.
- Descargar facturas y albaranes en PDF.

## Tecnologías

| Parte         | Herramientas                                        |
| ------------- | --------------------------------------------------- |
| Web           | Angular 22, TypeScript y CSS                        |
| Servidor      | Express 5, con las páginas generadas en el servidor |
| Base de datos | Supabase (PostgreSQL), opcional en local            |
| Tests         | Vitest y Playwright                                 |

## Ponerlo en marcha

Necesitas Node.js 22 o superior.

```bash
git clone https://github.com/alexBarrera457/Prototipo-Cal-Sard-.git
cd Prototipo-Cal-Sard-
npm ci
npm start
```

La tienda se abre en `http://localhost:4200`. No hace falta configurar nada más: sin Supabase usa el catálogo incluido y guarda los datos en el navegador.

## Tests

```bash
npm test                          # más de 400 tests unitarios
npx playwright install chromium   # solo la primera vez
npm run test:e2e                  # compra y administración en un navegador real
```

GitHub comprueba el formato, los tests unitarios y la compilación en cada cambio.

## Cómo está organizado

```text
app/               Aplicación Angular y servidor
packages/domain/   Tipos de datos compartidos
supabase/          Tablas, permisos y datos iniciales
e2e/               Tests en el navegador
docs/adr/          Decisiones técnicas y sus motivos
```

Para entrar en detalle: [decisiones de arquitectura](./docs/adr/), [vocabulario del negocio](./GLOSSARY.md) y [guía de despliegue](./docs/DEPLOYMENT.md).

## Autor

**Àlex Barrera Sardà** · [Portfolio](https://alexbarrera457.github.io) · [LinkedIn](https://www.linkedin.com/in/alex-barrera-sarda/)
