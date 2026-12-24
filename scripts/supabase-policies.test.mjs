import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';

const migrationsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../supabase/migrations',
);

// Lo mínimo que Supabase aporta antes de ejecutar las migraciones: sus roles,
// el esquema auth y los permisos que concede por defecto sobre el esquema public.
const SUPABASE_BASE = `
  set timezone to 'UTC';
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

const ANA = { id: '00000000-0000-4000-a000-00000000000a', email: 'ana@example.com' };
const BRU = { id: '00000000-0000-4000-a000-00000000000b', email: 'bru@example.com' };
const ADMIN = { id: '00000000-0000-4000-a000-0000000000ad', email: 'admin@example.com' };

let db;

/** Ejecuta una consulta como lo haría la API de Supabase: con su rol, su JWT y su transacción. */
async function as(user, sql, params = []) {
  return db.transaction(async (tx) => {
    const claims = user ? { sub: user.id, email: user.email } : {};
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, params)).rows;
  });
}

const asAnon = (sql, params) => as(null, sql, params);
const signUp = (user, metadata = {}) =>
  db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [
    user.id,
    user.email,
    JSON.stringify(metadata),
  ]);
const roleOf = async (user) =>
  (await db.query('select role from public.profiles where id = $1', [user.id])).rows[0]?.role;

const INSERT_ORDER = `insert into public.orders (customer_name, customer_email, user_id, total)
  values ($1, $2, $3, 20) returning id`;
const INSERT_ITEM = `insert into public.order_items (order_id, product_name, unit_price, quantity)
  values ($1, 'Fuet', 10, 2)`;

before(async () => {
  db = new PGlite({ extensions: { uuid_ossp } });
  await db.exec(SUPABASE_BASE);
  for (const file of fs.readdirSync(migrationsDir).sort()) {
    await db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
  }
});

after(() => db.close());

beforeEach(async () => {
  await db.exec(
    'delete from public.orders; delete from public.gift_cards; delete from auth.users;',
  );
  await signUp(ANA, { name: 'Ana' });
  await signUp(BRU, { name: 'Bru' });
  await signUp(ADMIN, { name: 'Admin' });
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [ADMIN.id]);
});

test('signing up with an admin or staff role in the metadata still creates a customer', async () => {
  for (const [index, role] of ['admin', 'staff'].entries()) {
    const intruder = {
      id: `00000000-0000-4000-a000-0000000000e${index}`,
      email: `${role}@evil.test`,
    };
    await signUp(intruder, { name: 'Intruso', phone: '600000000', role });
    assert.equal(await roleOf(intruder), 'customer');
    const profile = await as(intruder, 'select name, phone from public.profiles');
    assert.deepEqual(profile, [{ name: 'Intruso', phone: '600000000' }]);
  }
});

test('customers cannot change their own role', async () => {
  await assert.rejects(
    as(ANA, `update public.profiles set role = 'admin' where id = $1`, [ANA.id]),
    /permission denied/,
  );
  assert.equal(await roleOf(ANA), 'customer');
});

test('customers can edit every profile field the account page saves, only on their own profile', async () => {
  const update = `update public.profiles set name = 'Nou', phone = '1', address = 'a',
    postal_code = '08013', city = 'b', province = 'c', country = 'd', addresses = '[]',
    fiscal_data = '{}', preferences = '{}', favorites = '{x}', updated_at = now()
    where id = $1 returning name`;
  assert.deepEqual(await as(ANA, update, [ANA.id]), [{ name: 'Nou' }]);
  assert.deepEqual(await as(ANA, update, [BRU.id]), []);
});

test('profiles can only be inserted by their owner and as customers', async () => {
  await db.query('delete from public.profiles where id = $1', [ANA.id]);
  const insert = 'insert into public.profiles (id, email, name, role) values ($1, $2, $3, $4)';
  await assert.rejects(asAnon(insert, [ANA.id, ANA.email, 'X', 'admin']));
  await assert.rejects(asAnon(insert, [ANA.id, ANA.email, 'X', 'customer']));
  await assert.rejects(as(BRU, insert, [ANA.id, ANA.email, 'X', 'customer']));
  await assert.rejects(as(ANA, insert, [ANA.id, ANA.email, 'X', 'admin']));
  await as(ANA, insert, [ANA.id, ANA.email, 'Ana', 'customer']);
  assert.equal(await roleOf(ANA), 'customer');
});

test('guests can place an order and get its id back, as the shop does', async () => {
  const [order] = await asAnon(INSERT_ORDER, ['Guest', 'guest@example.com', null]);
  assert.ok(order.id);
  await asAnon(INSERT_ITEM, [order.id]);
  const items = await db.query('select product_name from public.order_items');
  assert.equal(items.rows.length, 1);
});

test('guests cannot read orders or their items, not even just after they are placed', async () => {
  const [order] = await asAnon(INSERT_ORDER, ['Guest', 'guest@example.com', null]);
  await asAnon(INSERT_ITEM, [order.id]);
  assert.deepEqual(await asAnon('select * from public.orders'), []);
  assert.deepEqual(await asAnon('select * from public.orders where id = $1', [order.id]), []);
  assert.deepEqual(await asAnon('select * from public.order_items'), []);
});

test('customers only see their own orders and administrators see them all', async () => {
  const [order] = await as(ANA, INSERT_ORDER, ['Ana', ANA.email, ANA.id]);
  await as(ANA, INSERT_ITEM, [order.id]);
  for (const table of ['orders', 'order_items']) {
    assert.equal((await as(ANA, `select * from public.${table}`)).length, 1);
    assert.equal((await as(BRU, `select * from public.${table}`)).length, 0);
    assert.equal((await as(ADMIN, `select * from public.${table}`)).length, 1);
  }
});

test('customers can place an order with a different contact email', async () => {
  const [order] = await as(ANA, INSERT_ORDER, ['Ana', 'otra@example.com', ANA.id]);
  assert.ok(order.id);
});

test('nobody can place an order in the name of another account', async () => {
  await assert.rejects(asAnon(INSERT_ORDER, ['X', 'x@example.com', ANA.id]), /row-level security/);
  await assert.rejects(as(BRU, INSERT_ORDER, ['X', BRU.email, ANA.id]), /row-level security/);
});

test('only administrators can update orders', async () => {
  const [order] = await as(ANA, INSERT_ORDER, ['Ana', ANA.email, ANA.id]);
  const update = `update public.orders set status = 'entregado' where id = $1 returning id`;
  assert.equal((await asAnon(update, [order.id])).length, 0);
  assert.equal((await as(ANA, update, [order.id])).length, 0);
  assert.equal((await as(ADMIN, update, [order.id])).length, 1);
});

const CARD = 'REGAL-CS-TEST';
const INSERT_CARD = `insert into public.gift_cards
  (code, initial_balance, current_balance, sender_name, sender_email, recipient_name, recipient_email)
  values ($1, $2, $3, 'Pau', 'pau@example.com', 'Núria', 'nuria@example.com')`;
const REDEEM = 'select * from public.redeem_gift_card($1, $2)';
const issueCard = () => asAnon(INSERT_CARD, [CARD, 50, 50]);
const cardRow = async () =>
  (
    await db.query('select current_balance, is_active from public.gift_cards where code = $1', [
      CARD,
    ])
  ).rows[0];

test('only administrators can list gift cards', async () => {
  await issueCard();
  assert.deepEqual(await asAnon('select * from public.gift_cards'), []);
  assert.deepEqual(await as(ANA, 'select * from public.gift_cards'), []);
  assert.equal((await as(ADMIN, 'select * from public.gift_cards')).length, 1);
});

test('only administrators can edit a gift card directly', async () => {
  await issueCard();
  const update = 'update public.gift_cards set current_balance = 999 where true returning code';
  assert.equal((await asAnon(update)).length, 0);
  assert.equal((await as(ANA, update)).length, 0);
  assert.equal((await cardRow()).current_balance, '50.00');
  assert.equal((await as(ADMIN, update)).length, 1);
});

test('new gift cards start active with their full, real balance', async () => {
  await assert.rejects(asAnon(INSERT_CARD, [CARD, 10, 500]), /row-level security/);
  await assert.rejects(asAnon(INSERT_CARD, [CARD, 5, 5]), /row-level security/);
  await assert.rejects(asAnon(INSERT_CARD, [CARD, 'NaN', 'NaN']), /row-level security/);
  await issueCard();
  assert.deepEqual(await cardRow(), { current_balance: '50.00', is_active: true });
});

test('whoever holds the code can check the card, without seeing any email', async () => {
  await issueCard();
  const check = 'select * from public.check_gift_card($1)';
  const [card] = await asAnon(check, [` ${CARD.toLowerCase()} `]);
  assert.equal(card.current_balance, '50.00');
  assert.equal(card.recipient_name, 'Núria');
  assert.ok(!JSON.stringify(card).includes('@'));
  assert.deepEqual(await asAnon(check, ['REGAL-CS-NOPE']), []);
  assert.deepEqual(await asAnon(check, ['%']), []);
});

test('redeeming subtracts the balance and never more than what is left', async () => {
  await issueCard();
  assert.deepEqual(await asAnon(REDEEM, [CARD, 20]), [{ remaining_balance: '30.00' }]);
  assert.deepEqual(await as(ANA, REDEEM, [CARD, 35]), []);
  assert.equal((await cardRow()).current_balance, '30.00');
  assert.deepEqual(await asAnon(REDEEM, [CARD, 30]), [{ remaining_balance: '0.00' }]);
  assert.deepEqual(await cardRow(), { current_balance: '0.00', is_active: false });
});

test('redeeming cannot raise a balance nor use an inactive card', async () => {
  await issueCard();
  for (const amount of [-10, 0, 0.001, 'NaN', null]) {
    assert.deepEqual(await asAnon(REDEEM, [CARD, amount]), []);
  }
  await db.query('update public.gift_cards set is_active = false');
  assert.deepEqual(await asAnon(REDEEM, [CARD, 10]), []);
  assert.equal((await cardRow()).current_balance, '50.00');
});
