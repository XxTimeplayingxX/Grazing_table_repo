import assert from 'node:assert/strict';
import test from 'node:test';

test('Dashboard incluye todas las fechas y solo detalles de ofertas activas', async t => {
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_SECRET_KEY = 'fake';
  const line = (id, offer, quantity, subtotal, code) => ({
    order_item_id: id, offer_id: offer, quantity, subtotal, status: { code },
    product_name_snapshot: offer, offers: { is_active: offer !== 'X' },
  });
  t.mock.method(globalThis, 'fetch', async url => {
    const { pathname, searchParams: q } = new URL(url);
    switch (pathname.split('/').pop()) {
      case 'offers':
        assert.equal(q.get('is_active'), 'eq.true');
        return Response.json(['A','B','C'].map(offer_id => ({ offer_id, is_active: true })));
      case 'orders':
        assert.equal(q.get('is_active'), 'eq.true');
        assert.equal(q.get('order_items.is_active'), 'eq.true');
        assert.equal(q.has('created_at'), false);
        return Response.json([
          { order_id: 'mix', created_at: '2025-01-01', quantity: 20, total_amount: 100,
            order_items: [line('mA','A',2,10,'ENVIADO'), line('mX','X',18,90,'PEDIDO')] },
          { order_id: 'pure', created_at: '2024-12-01',
            order_items: [line('pA','A',1,4,'ENTREGADO'), line('pB','B',2,8,'ENTREGADO')] },
          { order_id: 'excluded', order_items: [line('x','X',5,50,'PEDIDO')] },
        ]);
      case 'order_payment_summary':
      case 'order_item_payment_summary':
        return Response.json([]);
      case 'order_payments':
        assert.equal(q.get('voided_at'), 'is.null');
        return Response.json([
          { order_id: 'mix', amount: 30, payment_method: { code: 'EFECTIVO' },
            allocations: [{ order_item_id: 'mA', amount: 4 }, { order_item_id: 'mX', amount: 20 }] },
          { order_id: 'pure', amount: 12, payment_method: { code: 'TRANSFERENCIA' }, allocations: [] },
        ]);
      default: throw Error(pathname);
    }
  });
  const { serverSupabaseClient } = await import('../server/supabaseClient.ts');
  const { data } = await serverSupabaseClient.getDashboard();
  const m = data.metrics;
  assert.deepEqual([m.total_orders, m.total_details, m.total_quantity, m.total_sales,
    m.collected, m.pending, m.mixed_unallocated], [2,3,5,22,16,6,6]);
  assert.equal(m.by_status.ENVIADO, 1);
  assert.deepEqual(data.operations.map(o => o.id), ['mA']);
  assert.deepEqual(data.ranking.map(r => r.offer_id), ['A','B']);
  assert.deepEqual(data.distribution.map(d => d.amount), [4,12]);
  const mix = data.latest_orders.find(o => o.order_id === 'mix');
  assert.deepEqual([mix.quantity, mix.total_amount], [2,10]);
});
