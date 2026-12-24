# Supabase Migrations & Database Setup

Este directorio gestiona la persistencia y migraciones de base de datos PostgreSQL de **Cal Sardà** utilizando Supabase.

## Estructura

- `migrations/`: Archivos SQL de migración versionados con timestamp (`YYYYMMDDHHMMSS_name.sql`).
  - `20261005000000_initial_schema.sql`: Creación de extensiones y tablas `categories`, `products`, `orders` y `order_items`.
  - `20261014100000_enable_rls_and_policies.sql`: Habilitación de Row Level Security (RLS) y políticas de seguridad (lectura pública de categorías y productos activos, inserción anónima de pedidos, denegación de lectura/modificación de pedidos a terceros y acceso administrativo a `service_role`).
  - `20261014110000_create_newsletter_subscribers.sql`: Creación de tabla `newsletter_subscribers` con índice y RLS para suscripciones públicas al boletín.
  - `20261224100000_restrict_roles_and_order_access.sql`: Impide que un usuario se asigne un rol y cierra la lectura anónima de pedidos.
  - `20261224120000_restrict_gift_card_access.sql`: Cierra la tabla de tarjetas regalo; la consulta y el canje pasan por las funciones `check_gift_card` y `redeem_gift_card`.
- `seed.sql`: Catálogo completo oficial de categorías y 455 productos gourmet generado desde `products-catalog.ts`.

## Roles y permisos

Toda cuenta nueva es `customer`. Para nombrar a una persona administradora (`admin`) o dependienta (`staff`), ejecute en el editor SQL de Supabase, una vez creada su cuenta:

```sql
update public.profiles set role = 'admin' where email = '<email>';
```

Antes de activar la tienda con datos reales:

- Revise quién tiene ya un rol especial, porque la migración no cambia los existentes: `select email, role from public.profiles where role <> 'customer';`
- Mantenga activada la confirmación de email en Supabase Auth: cada cliente ve los pedidos hechos con su email.

- No venda tarjetas regalo hasta conectar una pasarela de pago real: hoy cualquiera puede dar de alta una tarjeta con saldo sin pagarla. El alta deberá hacerla el servidor con `service_role` tras confirmar el cobro.
- Sustituya las tarjetas regalo con códigos antiguos de 4 cifras, porque se pueden adivinar.

## Comandos Útiles

```bash
# Probar los permisos en un PostgreSQL embebido (no requiere Docker)
npm run test:db

# Iniciar Supabase localmente (requiere Docker)
npx supabase start

# Aplicar migraciones y poblar seed.sql localmente
npx supabase db reset

# Regenerar seed.sql a partir del catálogo de la aplicación
npm run generate:seed

# Crear nueva migración
npx supabase migration new <nombre_migracion>

# Enlazar con proyecto remoto
npx supabase link --project-ref <project-id>

# Aplicar migraciones a producción/remoto
npx supabase db push
```
