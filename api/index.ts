/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import { parseOfferUpload } from '../server/offerUpload.js';
import { serverSupabaseClient } from '../server/supabaseClient.js';
import { nodeAppsScriptClient, BackendResponse } from '../server/apiClient.js';

const app = express();

app.get(['/api/manual-usuario', '/api/download/manual'], (_req, res) => {
  res.redirect('/Manual_de_Usuario_Grazing_Table.docx');
});

app.use(express.json());

// ==========================================
// CAPA API PROXY DE SUPABASE
// Base URL oficial: https://gwmrgdbdrsvugtpwqhdu.supabase.co/rest/v1
// El frontend interactúa EXCLUSIVAMENTE con estos endpoints.
// Las credenciales secretas se gestionan de forma segura en el servidor.
// ==========================================

// Prevenir almacenamiento en caché HTTP en navegadores para datos en vivo
app.use(['/api', '/rest/v1', '/orders', '/offers', '/customers'], (_req: Request, res: Response, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Health check y estado de configuración de Supabase
app.get('/api/health', (_req: Request, res: Response) => {
  const status = serverSupabaseClient.getConfigurationStatus();
  const appsScriptConfigured = Boolean(nodeAppsScriptClient.getApiUrl());
  res.json({
    success: true,
    data: {
      status: 'ok',
      dataSource: 'SUPABASE',
      supabase: status,
      appsScriptPreserved: appsScriptConfigured,
      timestamp: new Date().toISOString(),
    },
    error: null,
  } satisfies BackendResponse);
});

// La clave de servidor omite RLS. Verificar la identidad antes de usarla.
app.use(['/api', '/rest/v1', '/orders', '/offers', '/customers'], async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) {
    res.status(401).json({ success: false, data: null, error: { message: 'Inicia sesión para continuar.' } });
    return;
  }
  try {
    const offerWrite = ['POST', 'PATCH'].includes(req.method) &&
      /^\/(?:api\/|rest\/v1\/)?offers(?:\/|$)/i.test(req.originalUrl.split('?')[0]);
    const status = await serverSupabaseClient.checkAccess(token, offerWrite);
    if (status === 200) return next();
    res.status(status).json({ success: false, data: null, error: {
      message: status === 503 ? 'Supabase no está disponible.' : status === 403 && offerWrite ? 'Solo un administrador puede modificar ofertas.' : 'Se requiere una sesión con perfil activo.',
    } });
  } catch {
    res.status(503).json({ success: false, data: null, error: { message: 'No se pudo verificar la sesión.' } });
  }
});

// 1. GET /api/dashboard - Dashboard con hasta 5 pedidos y métricas de Supabase
app.get('/api/dashboard', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.getDashboard(req.query as any);
    res.json({
      success: true,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al obtener dashboard desde Supabase' },
    } satisfies BackendResponse);
  }
});

// 2. GET /api/orders - Listar pedidos desde Supabase (Sección 4)
app.get('/api/orders', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.getOrders(req.query as any);
    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al obtener pedidos desde Supabase' },
    } satisfies BackendResponse);
  }
});

// 3. GET /api/orders/:id - Detalle de pedido desde Supabase
app.get('/api/orders/:id', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.getOrder(req.params.id);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al obtener pedido' },
    } satisfies BackendResponse);
  }
});

// 4. POST /api/orders - Crear pedido en Supabase (Sección 7)
app.post('/api/orders', async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const result = await serverSupabaseClient.createOrder({
      offer_id: String(body.offer_id || '').trim(),
      customer_id: String(body.customer_id || '').trim(),
      quantity: Number(body.quantity) || 1,
      unit_price: Number(body.unit_price) || 4,
      total_amount: Number(body.total_amount) || 4,
      payment_method_id: String(body.payment_method_id || '').trim(),
      status_id: String(body.status_id || '553b3ecf-5dce-4abc-a586-f90dbe11426d').trim(),
      notes: String(body.notes || '').trim(),
      marketing_opt_in: Boolean(body.marketing_opt_in),
    });

    const isSuccess = !result.error && Boolean(result.data);
    res.status(isSuccess ? 200 : 400).json({
      success: isSuccess,
      data: result.data || null,
      error: isSuccess ? null : { message: result.error || 'No se pudo registrar el pedido en la base de datos' },
    } satisfies BackendResponse);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al crear pedido en Supabase' },
    } satisfies BackendResponse);
  }
});

// 5. GET /api/offers/active - Oferta activa desde Supabase (Sección 8)
app.get('/api/offers/active', async (_req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.getActiveOffer();
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al obtener oferta activa' },
    } satisfies BackendResponse);
  }
});

// 6. GET /api/offers - Listado de ofertas desde Supabase
app.get('/api/offers', async (req: Request, res: Response) => {
  try {
    const isActiveParam = req.query.is_active !== undefined
      ? req.query.is_active === 'true'
      : undefined;

    const result = await serverSupabaseClient.getOffers({
      is_active: isActiveParam,
      date: req.query.date ? String(req.query.date) : undefined,
    });

    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al obtener ofertas' },
    } satisfies BackendResponse);
  }
});

app.get('/api/offers/:id/image', async (req, res) => {
  try {
    const data = await serverSupabaseClient.getOfferImage(req.params.id);
    if (!data) return res.status(404).json({ success: false, data: null, error: { message: 'Oferta sin portada.' } });
    res.json({ success: true, data, error: null });
  } catch {
    res.status(502).json({ success: false, data: null, error: { message: 'No se pudo obtener la portada.' } });
  }
});

app.post(['/api/offers', '/api/offers/with-image'], parseOfferUpload, async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.product_name || '').trim();
    const price = Number(body.unit_price);
    const cutoff = String(body.order_cutoff_at || '').trim();
    const delivery = String(body.delivery_at || '').trim();
    const active = body.is_active ?? true;
    if (!name || !Number.isFinite(price) || price <= 0 || !(Date.parse(cutoff) < Date.parse(delivery)) ||
        ![true, false, 'true', 'false'].includes(active) || body.image_path || body.image) {
      return res.status(400).json({ success: false, data: null, error: {
        message: 'Verifica el nombre, precio, estado y fechas. El cierre debe ser anterior a la entrega. Adjunta la imagen como archivo.',
      } });
    }
    const result = await serverSupabaseClient.createOffer({
      offer_code: String(body.offer_code || '').trim() || undefined,
      product_name: name,
      description: String(body.description || '').trim(),
      unit_price: price,
      order_cutoff_at: cutoff,
      delivery_at: delivery,
      is_active: active === true || active === 'true',
    }, res.locals.offerImage);
    const success = !result.error && Boolean(result.data?.offer_id);
    res.status(success ? 200 : 400).json({
      success, data: result.data, error: success ? null : { message: result.error || 'No se pudo crear la oferta.' },
    });
  } catch {
    res.status(500).json({ success: false, data: null, error: { message: 'No se pudo confirmar la oferta. Revisa el catálogo antes de reintentar.' } });
  }
});

// 8. POST /api/offers/:id/activate & deactivate
app.post('/api/offers/:id/activate', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.activateOffer(req.params.id);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al activar oferta' },
    } satisfies BackendResponse);
  }
});

app.post('/api/offers/:id/deactivate', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.deactivateOffer(req.params.id);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al desactivar oferta' },
    } satisfies BackendResponse);
  }
});

// 8b. PATCH /api/offers/:id - Editar campos permitidos de oferta o desactivar
app.patch('/api/offers/:id', parseOfferUpload, async (req, res) => {
  try {
    const offerId = req.params.id;
    const body = req.body || {};
    const updates: any = {};
    if (body.description !== undefined) updates.description = String(body.description || '').trim() || null;
    if (body.product_name !== undefined) updates.product_name = String(body.product_name).trim();
    if (body.unit_price !== undefined) updates.unit_price = Number(body.unit_price);
    if (body.order_cutoff_at !== undefined) updates.order_cutoff_at = String(body.order_cutoff_at).trim();
    if (body.delivery_at !== undefined) updates.delivery_at = String(body.delivery_at).trim();
    if (body.is_active !== undefined) updates.is_active = body.is_active === true || body.is_active === 'true';

    const result = await serverSupabaseClient.updateOffer(offerId, updates, res.locals.offerImage);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al actualizar oferta' },
    } satisfies BackendResponse);
  }
});

// PATCH /offers?offer_id=eq.<UUID> - Compatibilidad directa con PostgREST
app.patch(['/offers', '/rest/v1/offers'], async (req: Request, res: Response) => {
  try {
    let offerId = '';
    if (req.query.offer_id) {
      const raw = String(req.query.offer_id);
      offerId = raw.startsWith('eq.') ? raw.replace('eq.', '') : raw;
    }
    if (!offerId && req.body?.offer_id) {
      offerId = String(req.body.offer_id);
    }
    const body = req.body || {};
    const updates: any = {};
    if (body.description !== undefined) updates.description = String(body.description || '').trim() || null;
    if (body.product_name !== undefined) updates.product_name = String(body.product_name).trim();
    if (body.unit_price !== undefined) updates.unit_price = Number(body.unit_price);
    if (body.order_cutoff_at !== undefined) updates.order_cutoff_at = String(body.order_cutoff_at).trim();
    if (body.delivery_at !== undefined) updates.delivery_at = String(body.delivery_at).trim();
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const result = await serverSupabaseClient.updateOffer(offerId, updates);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al actualizar oferta' },
    } satisfies BackendResponse);
  }
});

// 9. GET /api/customers - Listar clientes desde Supabase
app.get('/api/customers', async (req: Request, res: Response) => {
  try {
    const result = await serverSupabaseClient.getCustomers({
      is_active: req.query.include_inactive === 'true' ? undefined : true,
    });
    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al obtener clientes' },
    } satisfies BackendResponse);
  }
});

// 10. GET /api/customers/search - Buscar cliente por teléfono (Sección 9)
// GET /customers?select=customer_id,customer_code,customer_name,customer_last_name,customer_phone,created_at,sector,block,house,customer_email&customer_phone=eq.<TELEFONO_INGRESADO>
app.get('/api/customers/search', async (req: Request, res: Response) => {
  try {
    const phone = String(req.query.customer_phone || req.query.phone || '').trim();
    const result = await serverSupabaseClient.searchCustomerByPhone(phone);
    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al buscar cliente por teléfono' },
    } satisfies BackendResponse);
  }
});

// 11. POST /api/customers - Crear cliente en Supabase
app.post('/api/customers', async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const result = await serverSupabaseClient.createCustomer({
      customer_name: String(body.customer_name || '').trim(),
      customer_last_name: String(body.customer_last_name || '').trim(),
      customer_email: String(body.customer_email || '').trim(),
      customer_phone: String(body.customer_phone || '').trim(),
      customer_phone_normalized: String(body.customer_phone_normalized || '').trim(),
      sector: String(body.sector || '').trim(),
      block: String(body.block || '').trim(),
      house: String(body.house || '').trim(),
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
    });

    const isSuccess = !result.error && Boolean(result.data);
    res.status(isSuccess ? 200 : 400).json({
      success: isSuccess,
      data: result.data || null,
      error: isSuccess ? null : { message: result.error || 'No se pudo crear el cliente en la base de datos' },
    } satisfies BackendResponse);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al crear cliente' },
    } satisfies BackendResponse);
  }
});

// 11b. PATCH /api/customers/:id - Editar o desactivar cliente en Supabase
app.patch('/api/customers/:id', async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id;
    const body = req.body || {};

    const updates: Record<string, any> = {};
    if (body.customer_name !== undefined) updates.customer_name = String(body.customer_name).trim();
    if (body.customer_last_name !== undefined) updates.customer_last_name = body.customer_last_name ? String(body.customer_last_name).trim() : null;
    if (body.customer_email !== undefined) updates.customer_email = body.customer_email ? String(body.customer_email).trim() : null;
    if (body.customer_phone !== undefined) {
      const p = String(body.customer_phone).trim();
      updates.customer_phone = p;
      updates.customer_phone_normalized = p.startsWith('0') ? `593${p.slice(1)}` : p;
    }
    if (body.sector !== undefined) updates.sector = body.sector ? String(body.sector).trim() : null;
    if (body.block !== undefined) updates.block = body.block ? String(body.block).trim() : null;
    if (body.house !== undefined) updates.house = body.house ? String(body.house).trim() : null;
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const result = await serverSupabaseClient.updateCustomer(customerId, updates);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al actualizar cliente' },
    } satisfies BackendResponse);
  }
});

// 12. GET /api/catalog_items - Catálogos de métodos de pago y estados (Secciones 11 y 12)
app.get('/api/catalog_items', async (req: Request, res: Response) => {
  try {
    const catalogTypeId = req.query.catalog_type_id ? String(req.query.catalog_type_id).trim() : undefined;
    const result = await serverSupabaseClient.getCatalogItems(catalogTypeId);
    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al consultar catálogo' },
    } satisfies BackendResponse);
  }
});

// 13. PATCH /api/orders/:id o PATCH /api/orders/:id - Cambio de estado de pedido
app.patch(['/orders', '/rest/v1/orders', '/api/orders/:id'], async (req: Request, res: Response, next) => {
  let orderId = req.params.id || '';
  if (!orderId && req.query.order_id) {
    const raw = String(req.query.order_id);
    orderId = raw.startsWith('eq.') ? raw.replace('eq.', '') : raw;
  }
  if (!orderId && req.body?.order_id) {
    orderId = String(req.body.order_id);
  }

  // Si trae status_id, procesar cambio de estado de pedido persistiendo status_id UUID
  if (req.body?.status_id) {
    try {
      const statusId = String(req.body.status_id).trim();
      const changedBy = req.body.changed_by ? String(req.body.changed_by).trim() : undefined;
      const result = await serverSupabaseClient.updateOrderStatus(orderId, statusId, changedBy);
      return res.json({
        success: !result.error,
        data: result.data,
        error: result.error ? { message: result.error } : null,
      } satisfies BackendResponse);
    } catch (error: any) {
      return res.json({
        success: false,
        data: null,
        error: { message: error?.message || 'Error al actualizar estado del pedido' },
      } satisfies BackendResponse);
    }
  }

  next();
});

// Compatibilidad adicional POST /api/orders/:id/status
app.post('/api/orders/:id/status', async (req: Request, res: Response) => {
  try {
    const orderId = req.params.id;
    const statusId = String(req.body?.status_id || '').trim();
    const changedBy = req.body?.changed_by ? String(req.body.changed_by).trim() : undefined;
    const result = await serverSupabaseClient.updateOrderStatus(orderId, statusId, changedBy);
    res.json({
      success: !result.error,
      data: result.data,
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: null,
      error: { message: error?.message || 'Error al cambiar estado' },
    } satisfies BackendResponse);
  }
});

// 14. GET /api/orders/:id/timeline, /api/orders/:id/history y variantes de historial
app.get([
  '/api/orders/:id/timeline',
  '/api/orders/:id/history',
  '/api/order_status_history',
  '/api/order_history',
  '/rest/v1/order_status_history',
  '/rest/v1/order_history'
], async (req: Request, res: Response) => {
  try {
    let orderId = req.params.id || '';
    if (!orderId && req.query.order_id) {
      const raw = String(req.query.order_id);
      orderId = raw.startsWith('eq.') ? raw.replace('eq.', '') : raw;
    }
    const result = await serverSupabaseClient.getOrderHistory(orderId);
    res.json({
      success: !result.error,
      data: result.data || [],
      error: result.error ? { message: result.error } : null,
    } satisfies BackendResponse);
  } catch (error: any) {
    res.json({
      success: false,
      data: [],
      error: { message: error?.message || 'Error al obtener historial de estados' },
    } satisfies BackendResponse);
  }
});

export default app;
