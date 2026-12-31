import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { readCustomerResponse } from '../src/services/readApiResponse.ts';
import { readAll } from '../server/readAll.ts';

const id = '550e8400-e29b-41d4-a716-446655440000';
const row = { customer_id: id, is_active: true };
const ok = { success: true, data: row, error: null };

test('un HTTP 400, error o cliente sin UUID nunca se confirman', async () => {
  await assert.rejects(readCustomerResponse(Response.json(ok, { status: 400 })), /400/);
  for (const data of [null, {}, [], { customer_id: 'malformado' }]) {
    await assert.rejects(readCustomerResponse(Response.json({ ...ok, data })));
  }
  await assert.rejects(readCustomerResponse(Response.json({ ...ok, error: { message: 'falló' } })));
  await assert.rejects(readCustomerResponse(Response.json(ok), 'otro-id'));
  assert.deepEqual(await readCustomerResponse(Response.json(ok)), ok);
});

test('recupera todas las filas aunque el servidor limite cada bloque y descarta resultados parciales', async () => {
  const rows = Array.from({ length: 1201 }, (_, i) => i);
  const result = await readAll(async (from, to) => ({
    data: rows.slice(from, Math.min(from + 137, to + 1)), count: rows.length, error: null,
  }));
  assert.deepEqual(result.data, rows);
  await assert.rejects(readAll(async from => ({
    data: from ? [] : [1], count: 2, error: null,
  })), /incompleto/);
});

test('directorio, altas y reactivación con Supabase simulado', async t => {
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_SECRET_KEY = 'fake';
  const request = globalThis.fetch;
  const records = Array.from({ length: 42 }, (_, i) => ({ ...row, is_active: i < 40 }));
  let writeResult = row;
  let payload;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/auth/v1/user') return Response.json({ id: 'test-user' });
    if (pathname === '/rest/v1/profiles') return Response.json([{ is_active: true }]);
    assert.equal(pathname, '/rest/v1/customers');
    if (init.method === 'GET') {
      const filtered = searchParams.get('is_active') === 'eq.true' ? records.slice(0, 40) : records;
      const from = Number(searchParams.get('offset'));
      const end = Math.min(from + 15, filtered.length);
      return Response.json(filtered.slice(from, end), {
        status: 206, headers: { 'content-range': `${from}-${end - 1}/${filtered.length}` },
      });
    }
    payload = JSON.parse(init.body);
    return Response.json(writeResult);
  });
  const { default: app } = await import('../api/index.ts');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const call = (suffix = '', method = 'GET', body) =>
    request('http://127.0.0.1:' + server.address().port + '/api/customers' + suffix, {
      method, body: JSON.stringify(body),
      headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' },
    });
  assert.equal((await (await call()).json()).data.length, 40);
  assert.equal((await (await call('?include_inactive=true')).json()).data.length, 42);
  for (writeResult of [{}, []]) {
    const res = await call('', 'POST', { customer_name: 'Test' });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).success, false);
  }
  writeResult = { ...row, is_active: false };
  assert.equal((await (await call('/' + id, 'PATCH', { is_active: true })).json()).success, false);
  writeResult = row;
  assert.deepEqual(await (await call('/' + id, 'PATCH', { is_active: true })).json(), ok);
  assert.deepEqual(payload, { is_active: true });
});
