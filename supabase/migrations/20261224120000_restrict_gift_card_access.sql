-- =================================================================
-- Migration: 20261224120000_restrict_gift_card_access.sql
-- Description: Cerrar la lectura y modificación pública de tarjetas regalo
-- Tests: scripts/supabase-policies.test.mjs
-- =================================================================

-- 1. Solo administradores leen o modifican la tabla. Quien tiene un código usa las
--    funciones de abajo, que actúan sobre esa única tarjeta.
drop policy if exists "Gift cards can be read for redemption" on public.gift_cards;
drop policy if exists "Admins can view gift cards" on public.gift_cards;
create policy "Admins can view gift cards"
    on public.gift_cards
    for select
    to authenticated
    using (
        exists (
            select 1 from public.profiles
            where profiles.id = auth.uid()
            and profiles.role = 'admin'
        )
    );

drop policy if exists "Admins or redemption can update gift cards" on public.gift_cards;
drop policy if exists "Admins can update gift cards" on public.gift_cards;
create policy "Admins can update gift cards"
    on public.gift_cards
    for update
    to authenticated
    using (
        exists (
            select 1 from public.profiles
            where profiles.id = auth.uid()
            and profiles.role = 'admin'
        )
    )
    with check (
        exists (
            select 1 from public.profiles
            where profiles.id = auth.uid()
            and profiles.role = 'admin'
        )
    );

-- 2. Alta: saldo íntegro y a partir de 10 €. El límite superior descarta 'NaN', que en
--    PostgreSQL es mayor que cualquier número.
--    PENDIENTE: cualquiera puede dar de alta una tarjeta sin pagarla. Cuando haya una pasarela
--    real, el alta debe hacerla el servidor con service_role y esta política debe eliminarse.
drop policy if exists "Anyone can purchase gift cards" on public.gift_cards;
create policy "Anyone can purchase gift cards"
    on public.gift_cards
    for insert
    to anon, authenticated
    with check (
        is_active
        and current_balance = initial_balance
        and initial_balance between 10 and 99999999
    );

-- 3. Consulta por código exacto. No devuelve los emails.
create or replace function public.check_gift_card(p_code text)
returns table (
    code text,
    initial_balance numeric,
    current_balance numeric,
    sender_name text,
    recipient_name text,
    dedication text,
    delivery_date date,
    is_active boolean,
    created_at timestamp with time zone
)
language sql stable security definer set search_path = ''
as $$
    select g.code, g.initial_balance, g.current_balance, g.sender_name, g.recipient_name,
           g.dedication, g.delivery_date, g.is_active, g.created_at
    from public.gift_cards g
    where g.code = upper(trim(p_code));
$$;

-- 4. Canje: resta el importe exacto o no hace nada (devuelve cero filas). Al ser un único
--    UPDATE, dos canjes simultáneos no pueden gastar el mismo saldo.
create or replace function public.redeem_gift_card(p_code text, p_amount numeric)
returns table (remaining_balance numeric)
language sql volatile security definer set search_path = ''
as $$
    update public.gift_cards g
    set current_balance = g.current_balance - round(p_amount, 2),
        is_active = g.current_balance > round(p_amount, 2)
    where g.code = upper(trim(p_code))
      and g.is_active
      and round(p_amount, 2) > 0
      and round(p_amount, 2) <= g.current_balance
    returning g.current_balance;
$$;

revoke execute on function public.check_gift_card(text) from public;
revoke execute on function public.redeem_gift_card(text, numeric) from public;
grant execute on function public.check_gift_card(text) to anon, authenticated, service_role;
grant execute on function public.redeem_gift_card(text, numeric) to anon, authenticated, service_role;
