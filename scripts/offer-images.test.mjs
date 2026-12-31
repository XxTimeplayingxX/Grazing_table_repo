import { once } from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import { encode } from 'jpeg-js';

test('ofertas activas simultáneas, portada privada y errores de carga', async t => {
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_SECRET_KEY = 'fake';
  const local = globalThis.fetch;
  const offers = [];
  const files = new Set();
  let role = 'ADMIN';
  let failUpload = false;
  let failInsert = false;
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    requests.push([init.method, pathname, searchParams.get('offer_id')]);
    if (pathname === '/auth/v1/user') return Response.json({ id: 'user' });
    if (pathname === '/rest/v1/profiles') return Response.json([{ is_active: true, role }]);
    if (pathname === '/rest/v1/orders') return Response.json([]);
    if (pathname.startsWith('/storage/v1/object/sign/images/')) {
      const path = pathname.split('/images/')[1];
      assert.ok(files.has(path));
      return Response.json({ signedURL: '/object/sign/images/' + path + '?token=fake' });
    }
    if (pathname.startsWith('/storage/v1/object/images/')) {
      if (failUpload) return Response.json({ message: 'failed' }, { status: 400 });
      const path = pathname.split('/images/')[1];
      files.add(path);
      return Response.json({ Key: 'images/' + path, Id: 'file' });
    }
    if (pathname === '/storage/v1/object/images' && init.method === 'DELETE') {
      for (const path of JSON.parse(init.body).prefixes) files.delete(path);
      return Response.json([]);
    }
    assert.equal(pathname, '/rest/v1/offers');
    const id = searchParams.get('offer_id')?.slice(3);
    if (init.method === 'POST') {
      if (failInsert) return Response.json({ message: 'duplicate' }, { status: 409 });
      const data = JSON.parse(init.body);
      offers.push(data);
      return Response.json(data, { status: 201 });
    }
    if (init.method === 'PATCH') {
      const offer = offers.find(o => o.offer_id === id);
      return Response.json(Object.assign(offer, JSON.parse(init.body)));
    }
    let list = offers.filter(o => !id || id === o.offer_id);
    if (searchParams.get('is_active') === 'eq.true') list = list.filter(o => o.is_active);
    return Response.json(list);
  });
  const { default: app } = await import('../api/index.ts');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const call = async (path, body) => {
    const headers = { Authorization: 'Bearer fake' };
    const form = body instanceof FormData;
    if (body && !form) headers['Content-Type'] = 'application/json';
    const res = await local(base + path, { method: body ? 'POST' : 'GET', headers,
      body: form ? body : JSON.stringify(body) });
    return { status: res.status, ...await res.json() };
  };
  const input = { product_name: 'Prueba', description: 'Con fruta', unit_price: 5,
    order_cutoff_at: '2030-07-01T10:00:00-05:00', delivery_at: '2030-07-02T10:00:00-05:00', is_active: true };
  const jpg = encode({ width: 1, height: 1, data: Buffer.from([100, 135, 175, 255]) }).data;
  function form(bytes = jpg, name = 'foto.JPEG') {
    const data = new FormData();
    for (const [k, v] of Object.entries(input)) data.set(k, String(v));
    data.set('image', new Blob([bytes], { type: 'image/jpeg' }), name);
    return data;
  }
  const upload = '/offers/with-image';
  role = 'VIEWER';
  assert.equal((await call(upload, form())).status, 403);
  role = 'ADMIN';
  assert.equal((await call(upload, form(jpg, 'x.png'))).status, 415);
  assert.equal((await call(upload, form(Buffer.from([255,216,255])))).status, 400);
  assert.equal((await call(upload, form(Buffer.alloc(4 * 1024 * 1024 + 1)))).status, 413);
  const two = form();
  two.append('image', two.get('image'));
  assert.equal((await call(upload, two)).status, 400);
  failUpload = true;
  assert.equal((await call(upload, form())).success, false);
  assert.equal(offers.length, 0);
  failUpload = false;
  failInsert = true;
  assert.equal((await call(upload, form())).success, false);
  assert.equal(files.size, 0);
  failInsert = false;
  const first = await call('/offers', input);
  assert.equal(first.success, true);
  assert.equal(first.data.image_path, null);
  const second = await call(upload, form());
  assert.equal(second.success, true, JSON.stringify(second.error));
  assert.equal(second.data.description, input.description);
  assert.equal(second.data.image_path, 'offers/' + second.data.offer_id + '/cover.jpg');
  assert.ok(files.has(second.data.image_path));
  const third = await call('/offers', { ...input, is_active: false });
  assert.equal((await call('/offers?is_active=true')).data.length, 2);
  assert.equal((await call('/offers/' + third.data.offer_id + '/activate', {})).success, true);
  assert.deepEqual(requests.filter(([method]) => method === 'PATCH'),
    [['PATCH', '/rest/v1/offers', 'eq.' + third.data.offer_id]]);
  role = 'VIEWER';
  const dashboard = await call('/dashboard');
  assert.equal(dashboard.data.active_offers.length, 3);
  assert.ok(dashboard.data.active_offer);
  const image = await call('/offers/' + second.data.offer_id + '/image');
  assert.match(image.data.image_url, /cover.jpg\?token=/);
  assert.equal((await call('/offers/' + first.data.offer_id + '/image')).status, 404);
});
