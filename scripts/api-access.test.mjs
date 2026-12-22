import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

test('API access requires a verified session and an active profile', async (t) => {
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_SECRET_KEY = 'fake-test-key';
  const request = globalThis.fetch;
  let active = false;
  let valid = false;
  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = new URL(url).pathname;
    if (path === '/auth/v1/user') {
      return valid ? Response.json({ id: 'test-user' }) : Response.json({ message: 'invalid' }, { status: 401 });
    }
    if (path === '/rest/v1/profiles') return Response.json([{ is_active: active }]);
    if (path === '/rest/v1/customers') return Response.json([]);
    throw new Error('Unexpected request');
  });
  const { default: app } = await import('../api/index.ts');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const getCustomers = () => request(base + '/api/customers', { headers: { Authorization: 'Bearer test-token' } });
  assert.equal((await request(base + '/api/health')).status, 200);
  assert.equal((await request(base + '/api/orders/123', { method: 'PATCH' })).status, 401);
  assert.equal((await getCustomers()).status, 401);
  valid = true;
  assert.equal((await getCustomers()).status, 403);
  active = true;
  const response = await getCustomers();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).success, true);
});
