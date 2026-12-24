-- =================================================================
-- Migration: 20261224100000_restrict_roles_and_order_access.sql
-- Description: Impedir que un usuario se asigne un rol y cerrar la lectura anónima de pedidos
-- Tests: scripts/supabase-policies.test.mjs
-- =================================================================

-- 1. Registro: el rol nunca sale de raw_user_meta_data, porque lo escribe quien se registra.
--    Los roles 'admin' y 'staff' se asignan desde el panel de Supabase o con service_role.
create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.profiles (
        id,
        email,
        name,
        phone,
        address,
        postal_code,
        city,
        province,
        country,
        role,
        addresses,
        fiscal_data,
        preferences,
        favorites
    ) values (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
        new.raw_user_meta_data->>'phone',
        new.raw_user_meta_data->>'address',
        new.raw_user_meta_data->>'postalCode',
        new.raw_user_meta_data->>'city',
        new.raw_user_meta_data->>'province',
        coalesce(new.raw_user_meta_data->>'country', 'España'),
        'customer',
        coalesce(new.raw_user_meta_data->'addresses', '[]'::jsonb),
        coalesce(new.raw_user_meta_data->'fiscalData', '{}'::jsonb),
        coalesce(new.raw_user_meta_data->'preferences', '{}'::jsonb),
        case
            when new.raw_user_meta_data->'favorites' is not null
            then array(select jsonb_array_elements_text(new.raw_user_meta_data->'favorites'))
            else '{}'::text[]
        end
    )
    on conflict (id) do update set
        email = excluded.email,
        name = excluded.name,
        addresses = coalesce(excluded.addresses, public.profiles.addresses),
        fiscal_data = coalesce(excluded.fiscal_data, public.profiles.fiscal_data),
        preferences = coalesce(excluded.preferences, public.profiles.preferences),
        favorites = coalesce(excluded.favorites, public.profiles.favorites),
        updated_at = timezone('utc'::text, now());
    return new;
end;
$$ language plpgsql security definer set search_path = '';

-- 2. Perfiles: cada usuario edita solo sus datos. RLS filtra filas, no columnas, así que
--    'role', 'email' e 'id' se protegen con permisos de columna.
--    Una columna nueva que el usuario deba editar tiene que añadirse a esta lista.
revoke update on public.profiles from anon, authenticated;
grant update (
    name,
    phone,
    address,
    postal_code,
    city,
    province,
    country,
    addresses,
    fiscal_data,
    preferences,
    favorites,
    updated_at
) on public.profiles to authenticated;

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
    on public.profiles
    for insert
    to authenticated
    with check (auth.uid() = id and role = 'customer');

-- 3. Pedidos: un invitado no puede leer ningún pedido ya guardado.
--    La tienda guarda con insert().select(), que exige una política de lectura sobre la fila
--    recién creada. now() es la hora de inicio de la transacción: solo coincide con created_at
--    dentro de la misma petición que crea el pedido.
alter table public.orders alter column created_at set default now();

drop policy if exists "Anon can view recent orders" on public.orders;
drop policy if exists "Anon can view order while placing it" on public.orders;
create policy "Anon can view order while placing it"
    on public.orders
    for select
    to anon
    using (created_at = now());

drop policy if exists "Anon can view recent order items" on public.order_items;

-- 4. Nadie puede crear un pedido a nombre de la cuenta de otra persona.
drop policy if exists "Anyone can insert orders" on public.orders;
create policy "Anyone can insert orders"
    on public.orders
    for insert
    to anon, authenticated
    with check (user_id is null or user_id = auth.uid());
