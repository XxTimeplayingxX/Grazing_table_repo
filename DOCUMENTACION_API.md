# GRAZING TABLE — Documentación de API y Postman

**Actualizado:** 25/12/2026 · **85 solicitudes** · Rama `feature/dev-dsanchez`

> Importar [Grazing-Table.postman_collection.json](Grazing-Table.postman_collection.json). Versión navegable: [DOCUMENTACION_API.html](DOCUMENTACION_API.html) (descargar y abrir en el navegador).

## Guía de uso y auditoría

### Cobertura

La colección anterior tenía 34 solicitudes. Se revisó api/index.ts y server/supabaseClient.ts en feature/dev-dsanchez (7ff35708fc24c8e169cc1db5df4435646b473b13), además de las firmas RPC, columnas, FK y políticas de Supabase. Las 34 rutas/variantes anteriores se conservan; los ejemplos se separaron en consultas y escrituras. Las operaciones v2 están disponibles directamente en Supabase, no en Express.

### Capas y autenticación

Express: baseUrl (por defecto http://localhost:3000), Bearer accessToken y perfil activo. Health y manual son públicos. El proxy usa una clave de servidor y exige ADMIN para escribir ofertas. Supabase Auth: supabaseUrl, apikey publishableKey, credenciales locales; PostgREST/RPC/Storage: apikey + Bearer JWT del usuario. Los nuevos endpoints aplican las políticas de RLS. Una clave secreta/service_role no es necesaria ni debe usarse en Postman.

### Configuración de Postman

Importar Grazing-Table.postman_collection.json. Crear y seleccionar un Environment local/de pruebas. Definir baseUrl y supabaseUrl; copiar únicamente la clave publishable de Project Settings > API Keys. Introducir email y password localmente (marcarlas sensibles); no compartir ni exportar sus valores. Ejecutar 01 > Iniciar sesión, luego Comprobar perfil activo. El login guarda accessToken y userId en el Environment; repetir cuando expire y borrar ambos al terminar.

### Escrituras seguras

Todos los cambios de negocio están bloqueados por defecto. Para pruebas aisladas: definir allowWrites=true y confirmWriteTarget EXACTAMENTE igual a baseUrl o supabaseUrl de pruebas, según carpeta. Para cambiar de capa, cambiar esta confirmación. Revisar IDs test*; nunca usar clientes ni ofertas reales. No ejecutar toda la colección con escrituras habilitadas: contiene alternativas, pagos y cancelaciones. El bloqueo es preventivo en Postman, no reemplaza RLS ni autorización. Volver a allowWrites=false. La colección no selecciona automáticamente el primer registro real.

### Orden recomendado de pruebas

1. Health, login y perfil. 2. Consultar tipos de catálogo en 07 (guarda IDs de tipo en entorno), después ítems: seleccionar paymentMethodId/statusId/nextStatusId. 3. Consultar clientes/ofertas para llenar IDs de lectura. 4. Crear cliente de prueba y dos ofertas activas mediante Data API; guardar una como testOfferId y la otra manualmente como testSecondOfferId. 5. RPC crear pedido múltiple (guarda testOrderId); consultar el detalle de prueba y obtener expectedUpdatedAt antes de editar/cancelar. 6. Registrar un cobro y verificar resumen; anular solo con ADMIN. 7. Consultar históricos y probar Storage con imágenes de prueba. No registrar pagos ficticios en producción.

### Variables

Las variables baseUrl y supabaseUrl están preconfiguradas; modificar para sandbox. Los demás IDs se obtienen consultando catálogos/entidades, no se fijan UUID de producción. orderId/offerId/customerId/orderItemId son de lectura; testOrderId, testLegacyOrderId, testCustomerId, testOfferId, testSecondOfferId, testOrderItemId, testPaymentId son de prueba. expectedUpdatedAt se copia literalmente del updated_at devuelto por la base. date: YYYY-MM-DD; fromDate/toDate: timestamps ISO con inicio inclusivo y fin exclusivo (ej: 2026-12-25T05:00:00Z a 2026-12-26T05:00:00Z para día local Ecuador). cutoff/delivery: fechas ISO futuras, cutoff anterior a delivery. statusIds: UUID separados por coma. phone/testPhone/normalizedPhone: texto; testPhone debe ser único. imagePath: offers/<testOfferId>/cover.jpg; imageMime: MIME real. No incluir credenciales en la URL ni en Git.

### Diferencias detectadas

Express no está completamente alineado con v2: getOrders usa offers!inner y no incluye cabeceras v2 sin offer_id; los filtros date/status/search no son implementados allí; active_offer_only prevalece sobre offer_id. Dashboard calcula solo con datos legados y date por prefijo UTC, sin filtro por oferta real. getOffers incluye image_path y description. El filtro date sigue sin aplicarse. GET /api/offers/active conserva una sola oferta por compatibilidad. Para obtener todas, usa GET /api/offers?is_active=true. Crear o activar una oferta conserva las demás. getCatalogItems usa constantes. POST /api/orders usa Number(unit_price)||4, ignora discount_reason/items y no permite cortesía de $0. PATCH de pedidos solamente cambia estado. /api/order_history y /rest/v1/order_history en Express leen order_status_history, no la nueva auditoría. Algunas lecturas caen a datos en memoria, incluso con success:true. Express gestiona las portadas de ofertas. Los cobros y RPC v2 siguen en Supabase.

### Contrato de respuestas

Express devuelve {success, data, error}; una respuesta 200 no implica éxito y dashboard puede devolver success:true con error. Data API devuelve arrays directamente, incluso [] al filtrar/RLS; con Prefer: return=representation devuelve la fila insertada o actualizada en un array. RPC v2 devuelve objeto JSON (no array ni envelope Express). Auth y Storage tienen formatos propios. Los errores PostgREST suelen incluir code,message,details,hint; Storage usa statusCode/message; 401 sesión inválida, 403 permisos, 400 validación, 409 unicidad pueden variar por servicio. Validar cuerpo además de HTTP; un array vacío no demuestra cambio.

### Reglas v2

save_order_v2(p_order jsonb) crea/edita en una transacción. customer_id y payment_method_id son obligatorios; items[] no vacío. Cada línea exige offer_id y quantity entera >0; unit_price opcional toma precio original, 0 <= aplicado <= original y hasta 2 decimales; descuento >=50% exige discount_reason. No enviar subtotal, original_unit_price, product_name_snapshot ni total_amount: DB calcula. Para editar, order_id y expected_updated_at coincidente, enviar todas las líneas activas: omitir una la desactiva; conservar order_item_id para editar, omitirlo para insertar. Cambiar oferta exige oferta activa. status_id válido, delivery_at ISO y notes opcionales por línea. Estado general se deriva del estado menos avanzado. Pedido cobrado o entregado requiere ADMIN y change_reason; cliente de pedido cobrado protegido. cancel_order_v2 exige p_order_id, p_reason, p_expected_updated_at; conserva historial, bloquea cobro vigente, ADMIN si entregado. No usar API legado para v2.

### Cobros y dashboard

order_payments registra abonos efectivos y método de pago, independiente del método previsto en orders. amount positivo, no supera saldo; pedido activo; referencia y notas opcionales. Anular solo ADMIN enviando voided_at y void_reason, sin cambiar otros campos. order_payment_summary calcula PENDIENTE / PARCIAL / PAGADO / SIN_VERIFICAR; no inferir cobros históricos. Para dashboard filtrar líneas activas de órdenes activas, contar pedidos distintos, sumar quantity/subtotal por offer_id, y cobros vigentes por payment_method_id. No sumar importes de cabecera repetidos por cada línea. Usar paid_at para fecha de cobranza y delivery_at para agenda de entrega, no confundir con created_at.

### Storage y Realtime

Bucket images privado. ADMIN sube JPG/JPEG/PNG/WEBP en offers/<UUID>/archivo, guarda ruta relativa en offers.image_path mediante PATCH directo. Usuarios internos activos generan URL firmada temporal; no guardar signedURL. Desvincular no elimina archivo; evitar borrado físico de imágenes históricas. Realtime publica orders, order_items, order_payments y offers; es WebSocket (supabase-js), no una ruta HTTP de la colección. Tras evento, recargar consultas y deduplicar toasts. Auth debe proporcionar JWT vigente y RLS permite SELECT.

### Validación de esta entrega

Contratos contrastados con archivos de repositorio y metadatos/funciones/políticas de la base. Validación estática de JSON, variables, scripts y cobertura; no se ejecutaron solicitudes HTTP autenticadas ni mutaciones de producción durante esta tarea. Para confirmar extremo a extremo usar una base de pruebas con usuarios ADMIN/OPERATOR/VIEWER. Las migraciones v2 existentes son order_details_payments_audit_and_offer_images, multi_item_order_rpc_and_compatibility y order_cancellation_and_customer_offer_audit.

## Inventario por carpeta

- 01 · Estado y autenticación: 3 solicitudes

- 02 · Express — consultas actuales: 15 solicitudes

- 03 · Express — manual público: 2 solicitudes

- 04 · Express — alias de historial: 5 solicitudes

- 05 · Express — escrituras LEGACY: 9 solicitudes

- 06 · Express — alias de escritura: 6 solicitudes

- 07 · Supabase — catálogos, clientes y ofertas: 14 solicitudes

- 08 · Supabase — pedidos y detalle v2: 9 solicitudes

- 09 · Supabase — RPC pedidos v2 (escritura): 4 solicitudes

- 10 · Supabase — pagos y conciliación: 6 solicitudes

- 11 · Supabase — auditoría real: 6 solicitudes

- 12 · Supabase — Storage privado: 4 solicitudes

- 13 · Express — ofertas con portada: 2 solicitudes

## Referencia de endpoints por carpeta

### 01 · Estado y autenticación

#### Estado del servidor

- **Método y URL:** `GET {{baseUrl}}/api/health`

- **Capa:** Express  
- **Acceso:** Pública  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data:{status,dataSource,supabase,appsScriptPreserved,timestamp},error}

Comprueba estado de configuración y origen de datos; no prueba que la consulta remota funcione.

#### Iniciar sesión

- **Método y URL:** `POST {{supabaseUrl}}/auth/v1/token?grant_type=password`

- **Capa:** Auth  
- **Acceso:** Pública  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • sesión con access_token y user; 400/401 si credenciales inválidas.

Autentica con Supabase Auth y guarda accessToken y userId exclusivamente en el entorno local de Postman.

Body (`Content-Type: application/json`):

```json

{
  "email": "{{email}}",
  "password": "{{password}}"
}

```

#### Comprobar perfil activo

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/profiles?select=user_id,display_name,role,is_active&user_id=eq.{{userId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array de un perfil visible.

Confirma perfil propio, rol e is_active. El servidor Express requiere perfil activo.

### 02 · Express — consultas actuales

#### Resumen

- **Método y URL:** `GET {{baseUrl}}/api/dashboard`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Incluye active_offers, active_offer por compatibilidad, métricas y hasta cinco pedidos recientes. Solo modelo antiguo; puede omitir pedidos v2.

#### Resumen por fecha

- **Método y URL:** `GET {{baseUrl}}/api/dashboard?date={{date}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Filtra created_at por prefijo YYYY-MM-DD en el servidor; no convierte a hora de Ecuador. No admite filtro offer_id real.

#### Métodos de pago

- **Método y URL:** `GET {{baseUrl}}/api/catalog_items?catalog_type_id={{paymentCatalogTypeId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Catálogo de métodos de pago; el servidor devuelve constantes locales, no consulta la tabla.

#### Estados de pedido

- **Método y URL:** `GET {{baseUrl}}/api/catalog_items?catalog_type_id={{statusCatalogTypeId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Catálogo de estados; implementado con constantes locales.

#### Catálogos sin filtro

- **Método y URL:** `GET {{baseUrl}}/api/catalog_items`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Devuelve ambos catálogos locales.

#### Clientes activos

- **Método y URL:** `GET {{baseUrl}}/api/customers`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Lista clientes activos. Puede recurrir a datos en memoria si Supabase falla.

#### Buscar cliente por teléfono

- **Método y URL:** `GET {{baseUrl}}/api/customers/search?customer_phone={{phone}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Busca por teléfono; acepta customer_phone o phone.

#### Oferta activa

- **Método y URL:** `GET {{baseUrl}}/api/offers/active`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Devuelve una sola oferta activa (la más reciente) o null; no usar para listar múltiples ofertas.

#### Ofertas

- **Método y URL:** `GET {{baseUrl}}/api/offers`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Lista ofertas; el parámetro date está aceptado en Express pero no se aplica en el servicio.

#### Ofertas activas

- **Método y URL:** `GET {{baseUrl}}/api/offers?is_active=true`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Devuelve todas las ofertas activas, con description e image_path. Usa la carpeta 13 para consultar la portada.

#### Pedidos

- **Método y URL:** `GET {{baseUrl}}/api/orders`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Lista pedidos del modelo legado usando offers!inner; los pedidos v2 con offer_id null quedan fuera. date, status y search no se aplican aunque figuran en tipos.

#### Pedidos por oferta

- **Método y URL:** `GET {{baseUrl}}/api/orders?offer_id={{offerId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Filtro por oferta del modelo legado; no aplica si active_offer_only=true.

#### Pedidos de ofertas activas

- **Método y URL:** `GET {{baseUrl}}/api/orders?active_offer_only=true`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Filtra la relación offers.is_active. Alternativa: offers.is_active=eq.true. No incluye los pedidos v2.

#### Detalle del pedido

- **Método y URL:** `GET {{baseUrl}}/api/orders/{{orderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Lee cabecera y relaciones antiguas; no devuelve items[] ni resumen de pagos.

#### Cronología del pedido

- **Método y URL:** `GET {{baseUrl}}/api/orders/{{orderId}}/timeline`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Lee order_status_history, no order_history de auditoría JSON.

### 03 · Express — manual público

#### Descargar · /api/manual-usuario

- **Método y URL:** `GET {{baseUrl}}/api/manual-usuario`

- **Capa:** Express  
- **Acceso:** Pública  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 302 o 200 tras seguir la redirección.

Redirige a /Manual_de_Usuario_Grazing_Table.docx. Con redirecciones automáticas Postman puede recibir el archivo.

#### Descargar · /api/download/manual

- **Método y URL:** `GET {{baseUrl}}/api/download/manual`

- **Capa:** Express  
- **Acceso:** Pública  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 302 o 200 tras seguir la redirección.

Redirige a /Manual_de_Usuario_Grazing_Table.docx. Con redirecciones automáticas Postman puede recibir el archivo.

### 04 · Express — alias de historial

#### Historial · /api/orders/{{orderId}}/history

- **Método y URL:** `GET {{baseUrl}}/api/orders/{{orderId}}/history`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de getOrderHistory: devuelve historial de estados, aunque la ruta diga order_history. Las rutas /rest/v1 de esta carpeta son del host Express local.

#### Historial · /api/order_history

- **Método y URL:** `GET {{baseUrl}}/api/order_history?order_id=eq.{{orderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de getOrderHistory: devuelve historial de estados, aunque la ruta diga order_history. Las rutas /rest/v1 de esta carpeta son del host Express local.

#### Historial · /api/order_status_history

- **Método y URL:** `GET {{baseUrl}}/api/order_status_history?order_id=eq.{{orderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de getOrderHistory: devuelve historial de estados, aunque la ruta diga order_history. Las rutas /rest/v1 de esta carpeta son del host Express local.

#### Historial · /rest/v1/order_history

- **Método y URL:** `GET {{baseUrl}}/rest/v1/order_history?order_id=eq.{{orderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de getOrderHistory: devuelve historial de estados, aunque la ruta diga order_history. Las rutas /rest/v1 de esta carpeta son del host Express local.

#### Historial · /rest/v1/order_status_history

- **Método y URL:** `GET {{baseUrl}}/rest/v1/order_status_history?order_id=eq.{{orderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de getOrderHistory: devuelve historial de estados, aunque la ruta diga order_history. Las rutas /rest/v1 de esta carpeta son del host Express local.

### 05 · Express — escrituras LEGACY

#### Crear cliente

- **Método y URL:** `POST {{baseUrl}}/api/customers`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Crea cliente; el teléfono debe ser único tras normalización.

Body (`Content-Type: application/json`):

```json

{
  "customer_name": "Cliente",
  "customer_last_name": "Prueba",
  "customer_email": "prueba@example.com",
  "customer_phone": "{{testPhone}}",
  "sector": "Prueba",
  "block": "A",
  "house": "1",
  "is_active": true
}

```

#### Editar cliente

- **Método y URL:** `PATCH {{baseUrl}}/api/customers/{{testCustomerId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Actualiza campos permitidos del cliente (nombre, apellidos, email, teléfono, sector, manzana, villa, estado).

Body (`Content-Type: application/json`):

```json

{
  "house": "2"
}

```

#### Desactivar cliente

- **Método y URL:** `PATCH {{baseUrl}}/api/customers/{{testCustomerId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Eliminación lógica: is_active=false. No elimina historial ni pedidos.

Body (`Content-Type: application/json`):

```json

{
  "is_active": false
}

```

#### Crear oferta inactiva

- **Método y URL:** `POST {{baseUrl}}/api/offers`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Crea una oferta sin portada. Activarla conserva las demás ofertas activas.

Body (`Content-Type: application/json`):

```json

{
  "product_name": "Oferta de prueba",
  "unit_price": 4,
  "order_cutoff_at": "{{cutoff}}",
  "delivery_at": "{{delivery}}",
  "is_active": false
}

```

#### Editar oferta

- **Método y URL:** `PATCH {{baseUrl}}/api/offers/{{testOfferId}}`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Permite product_name, description, unit_price, order_cutoff_at, delivery_at e is_active. La portada se adjunta al crear.

Body (`Content-Type: application/json`):

```json

{
  "product_name": "Oferta de prueba actualizada",
  "unit_price": 4
}

```

#### Activar oferta sin desactivar las demás

- **Método y URL:** `POST {{baseUrl}}/api/offers/{{testOfferId}}/activate`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Activa solo testOfferId y conserva las demás ofertas activas.

#### Crear pedido de un producto

- **Método y URL:** `POST {{baseUrl}}/api/orders`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Contrato legado de cabecera. Number(unit_price)||4 impide enviar precio cero; no acepta discount_reason ni items. No utilizar para cortesías ni pedidos v2.

Body (`Content-Type: application/json`):

```json

{
  "customer_id": "{{testCustomerId}}",
  "offer_id": "{{testOfferId}}",
  "quantity": 2,
  "unit_price": 4,
  "total_amount": 8,
  "payment_method_id": "{{paymentMethodId}}",
  "status_id": "{{statusId}}",
  "notes": "Prueba Postman",
  "marketing_opt_in": false
}

```

#### Cambiar estado legado

- **Método y URL:** `PATCH {{baseUrl}}/api/orders/{{testLegacyOrderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Solo procesa status_id y changed_by; no es una edición integral. No usar con órdenes v2.

Body (`Content-Type: application/json`):

```json

{
  "status_id": "{{nextStatusId}}",
  "changed_by": "{{userId}}"
}

```

#### Desactivar oferta

- **Método y URL:** `PATCH {{baseUrl}}/api/offers/{{testOfferId}}`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Desactivación lógica de oferta.

Body (`Content-Type: application/json`):

```json

{
  "is_active": false
}

```

### 06 · Express — alias de escritura

#### Cambiar estado con POST

- **Método y URL:** `POST {{baseUrl}}/api/orders/{{testLegacyOrderId}}/status`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias para cambiar estado legado.

Body (`Content-Type: application/json`):

```json

{
  "status_id": "{{nextStatusId}}",
  "changed_by": "{{userId}}"
}

```

#### Desactivar oferta con POST

- **Método y URL:** `POST {{baseUrl}}/api/offers/{{testOfferId}}/deactivate`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias para desactivar.

#### Editar oferta · /offers

- **Método y URL:** `PATCH {{baseUrl}}/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de edición. Admite description y conserva image_path.

Body (`Content-Type: application/json`):

```json

{
  "product_name": "Oferta prueba actualizada",
  "unit_price": 4
}

```

#### Editar oferta · /rest/v1/offers

- **Método y URL:** `PATCH {{baseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** Express  
- **Acceso:** ADMIN
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias de edición. Admite description y conserva image_path.

Body (`Content-Type: application/json`):

```json

{
  "product_name": "Oferta prueba actualizada",
  "unit_price": 4
}

```

#### Cambiar estado · /orders

- **Método y URL:** `PATCH {{baseUrl}}/orders?order_id=eq.{{testLegacyOrderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias Express de cambio de estado; requiere status_id.

Body (`Content-Type: application/json`):

```json

{
  "status_id": "{{nextStatusId}}",
  "changed_by": "{{userId}}"
}

```

#### Cambiar estado · /rest/v1/orders

- **Método y URL:** `PATCH {{baseUrl}}/rest/v1/orders?order_id=eq.{{testLegacyOrderId}}`

- **Capa:** Express  
- **Acceso:** Sesión con perfil activo (el proxy no distingue roles)  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • {success,data,error}; success debe ser true.

Alias Express de cambio de estado; requiere status_id.

Body (`Content-Type: application/json`):

```json

{
  "status_id": "{{nextStatusId}}",
  "changed_by": "{{userId}}"
}

```

### 07 · Supabase — catálogos, clientes y ofertas

#### Tipos de catálogo

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/catalog_types?select=*&is_active=eq.true&order=code`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Obtiene UUID reales de tipos PAYMENT_METHOD y ORDER_STATUS.

#### Métodos de pago

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/catalog_items?select=*&catalog_type_id=eq.{{paymentCatalogTypeId}}&is_active=eq.true&order=sort_order`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Consulta catálogo real; copiar el catalog_item_id del código deseado.

#### Estados

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/catalog_items?select=*&catalog_type_id=eq.{{statusCatalogTypeId}}&is_active=eq.true&order=sort_order`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Consulta catálogo real; copiar el catalog_item_id del código deseado.

#### Clientes activos

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/customers?select=*&is_active=eq.true&order=customer_name`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Lista clientes para elegir customerId; no guarda automáticamente el primer ID.

#### Buscar por teléfono normalizado

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/customers?select=*&customer_phone_normalized=eq.{{normalizedPhone}}&is_active=eq.true`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Busca por número normalizado en texto, por ejemplo 5939XXXXXXXX; no enviar + ni espacios.

#### Ofertas activas (múltiples)

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/offers?select=*&is_active=eq.true&order=delivery_at.asc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Devuelve todas las ofertas activas, incluyendo image_path y description.

#### Todas las ofertas

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/offers?select=*&order=created_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Incluye activas e inactivas y campos nuevos.

#### Detalle de oferta

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/offers?select=*&offer_id=eq.{{offerId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Consulta oferta por UUID.

#### Crear oferta sin desactivar las otras

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/offers`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Crea oferta directamente. RLS permite ADMIN. is_active=true no desactiva otras ofertas.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "product_name": "Oferta de prueba",
  "unit_price": 4,
  "order_cutoff_at": "{{cutoff}}",
  "delivery_at": "{{delivery}}",
  "is_active": true,
  "description": "Producto de prueba"
}

```

#### Activar oferta sin desactivar las demás

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Actualiza únicamente la oferta identificada. No tiene el efecto colateral del endpoint Express.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "is_active": true
}

```

#### Editar oferta y descripción

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Actualiza datos de la oferta; usar UUID exacto. Cambiar precio no modifica snapshots de ventas anteriores.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "description": "Descripción actualizada",
  "unit_price": 4
}

```

#### Desactivar oferta individual

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Elimina lógicamente una oferta.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "is_active": false
}

```

#### Crear cliente

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/customers`

- **Capa:** PostgREST  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

El trigger normaliza teléfono y la restricción única impide duplicados.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "customer_name": "Cliente",
  "customer_last_name": "Prueba",
  "customer_email": "prueba@example.com",
  "customer_phone": "{{testPhone}}",
  "sector": "Prueba",
  "block": "A",
  "house": "1",
  "is_active": true
}

```

#### Editar / desactivar cliente

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/customers?customer_id=eq.{{testCustomerId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

El ejemplo edita villa; sustituir por is_active:false para eliminación lógica, sin borrar pedidos.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "house": "2"
}

```

### 08 · Supabase — pedidos y detalle v2

#### Pedidos activos con detalles

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items(*)&is_active=eq.true&order=created_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Devuelve cabeceras y detalles, incluidos detalles desactivados. Para operación usar siguiente consulta.

#### Pedidos operativos con detalles activos

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items!inner(*)&is_active=eq.true&order_items.is_active=eq.true&order=created_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Inner join aplica filtro de detalle y excluye cabeceras sin detalles activos.

#### Pedidos por oferta activa específica

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items!inner(*,offers!inner(offer_id,product_name,is_active))&is_active=eq.true&order_items.is_active=eq.true&order_items.offer_id=eq.{{offerId}}&order_items.offers.is_active=eq.true`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Filtra cabeceras por detalles de una oferta activa, solo retorna detalles coincidentes; no usar subtotal completo de cabecera para sumar por oferta.

#### Pedidos por rango de fechas

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items(*)&is_active=eq.true&created_at=gte.{{fromDate}}&created_at=lt.{{toDate}}&order=created_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Rango semiabierto [inicio, fin) ISO 8601; usar límites UTC o codificar el + como %2B. Ecuador UTC-05:00.

#### Pedidos por varios estados

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items(*)&is_active=eq.true&status_id=in.({{statusIds}})&order=created_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

statusIds es una lista de UUID separados por coma, sin paréntesis; filtra estado general.

#### Detalle de pedido

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items(*)&order_id=eq.{{orderId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Incluye histórico lógico de líneas activas/inactivas. No confundir con Express.

#### Detalle de prueba / token de concurrencia

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/orders?select=*,order_items(*)&order_id=eq.{{testOrderId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Antes de editar o cancelar, leer updated_at actual y seleccionar los IDs de líneas que se conservarán.

#### Líneas activas del pedido

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_items?select=*&order_id=eq.{{orderId}}&is_active=eq.true&order=created_at.asc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Lee snapshots, descuentos, cantidades, subtotal y estado de cada detalle. No hay escritura directa de detalles.

#### Líneas por oferta para dashboard

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_items?select=order_id,offer_id,product_name_snapshot,quantity,subtotal,status_id,orders!inner(is_active)&is_active=eq.true&orders.is_active=eq.true&offer_id=eq.{{offerId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Agrupar quantity y subtotal del detalle; deduplicar order_id para contar pedidos; no sumar total_amount de cabecera por oferta.

### 09 · Supabase — RPC pedidos v2 (escritura)

#### Crear pedido multiproducto

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/rpc/save_order_v2`

- **Capa:** RPC  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • objeto de pedido con items[] y payment; error PostgREST {code,message,details,hint} si falla.

Crea cabecera y detalles en transacción; obtiene nombre y precio originales de ofertas activas. Omitir unit_price para precio normal.

Body (`Content-Type: application/json`):

```json

{
  "p_order": {
    "customer_id": "{{testCustomerId}}",
    "payment_method_id": "{{paymentMethodId}}",
    "notes": "Prueba multiproducto",
    "marketing_opt_in": false,
    "items": [
      {
        "offer_id": "{{testOfferId}}",
        "quantity": 2
      },
      {
        "offer_id": "{{testSecondOfferId}}",
        "quantity": 1
      }
    ]
  }
}

```

#### Crear pedido con precio especial

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/rpc/save_order_v2`

- **Capa:** RPC  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • objeto de pedido con items[] y payment; error PostgREST {code,message,details,hint} si falla.

Precio de ejemplo $2 para una oferta de $4; configurar ofertas de prueba adecuadas. Descuento >=50% exige motivo. Total se calcula en DB.

Body (`Content-Type: application/json`):

```json

{
  "p_order": {
    "customer_id": "{{testCustomerId}}",
    "payment_method_id": "{{paymentMethodId}}",
    "notes": "Prueba multiproducto",
    "marketing_opt_in": false,
    "items": [
      {
        "offer_id": "{{testOfferId}}",
        "quantity": 1,
        "unit_price": 2,
        "discount_reason": "Descuento autorizado de prueba"
      }
    ]
  }
}

```

#### Editar pedido completo / estado de línea

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/rpc/save_order_v2`

- **Capa:** RPC  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • objeto de pedido con items[] y payment; error PostgREST {code,message,details,hint} si falla.

ENVÍA TODOS los detalles que deben permanecer. El ejemplo conserva una sola línea y desactiva las omitidas; agregar manualmente las demás con sus order_item_id. expected_updated_at impide sobrescribir cambios. Si ya está cobrado/entregado, ADMIN + change_reason. Para cambiar oferta, sustituir offer_id por otra activa; si se cambia cliente, cobros vigentes lo bloquean.

Body (`Content-Type: application/json`):

```json

{
  "p_order": {
    "order_id": "{{testOrderId}}",
    "expected_updated_at": "{{expectedUpdatedAt}}",
    "customer_id": "{{testCustomerId}}",
    "payment_method_id": "{{paymentMethodId}}",
    "notes": "Corrección de prueba",
    "change_reason": "Corrección autorizada",
    "items": [
      {
        "order_item_id": "{{testOrderItemId}}",
        "offer_id": "{{testOfferId}}",
        "quantity": 3,
        "unit_price": 4,
        "status_id": "{{nextStatusId}}",
        "notes": "Observación corregida"
      }
    ]
  }
}

```

#### Cancelar pedido (eliminación lógica)

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/rpc/cancel_order_v2`

- **Capa:** RPC  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200 • objeto de cabecera con is_active=false; error si no se autoriza.

Cancela cabecera sin borrar detalles ni historial. Requiere motivo y versión expected_updated_at. Pedido entregado: ADMIN; cobros vigentes impiden cancelarlo.

Body (`Content-Type: application/json`):

```json

{
  "p_order_id": "{{testOrderId}}",
  "p_reason": "Cancelación de pedido de prueba",
  "p_expected_updated_at": "{{expectedUpdatedAt}}"
}

```

### 10 · Supabase — pagos y conciliación

#### Resumen de pagos

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_payment_summary?select=*&order=order_id`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Vista calculada: total_amount, amount_paid, balance_due, payment_status, paid_at. SIN_VERIFICAR en históricos sin evidencia.

#### Resumen de un pedido

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_payment_summary?select=*&order_id=eq.{{orderId}}`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Saldo y estado de pago del pedido.

#### Cobros del pedido

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_payments?select=*,payment_method:catalog_items!order_payments_payment_method_id_fkey(code,name)&order_id=eq.{{orderId}}&order=paid_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Incluye pagos y anulaciones con método (EFECTIVO/TRANSFERENCIA).

#### Cobros vigentes por método

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_payments?select=*,payment_method:catalog_items!order_payments_payment_method_id_fkey(code,name)&payment_method_id=eq.{{paymentMethodId}}&voided_at=is.null&order=paid_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Consulta método seleccionado para conciliación; sumar amount de la respuesta, controlar paginación.

#### Registrar cobro

- **Método y URL:** `POST {{supabaseUrl}}/rest/v1/order_payments`

- **Capa:** PostgREST  
- **Acceso:** ADMIN / OPERATOR  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Registra un cobro real; puede ser parcial. No exceder saldo; el trigger valida pedido activo, método válido y registra actor. Seleccionar método efectivo o transferencia en paymentMethodId.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "order_id": "{{testOrderId}}",
  "payment_method_id": "{{paymentMethodId}}",
  "amount": 1,
  "reference": "PRUEBA",
  "notes": "Cobro de prueba"
}

```

#### Anular cobro (solo ADMIN)

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/order_payments?payment_id=eq.{{testPaymentId}}&voided_at=is.null`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

La única actualización permitida es anular con motivo. No alterar importe, método ni pedido. Trigger reemplaza voided_at por hora actual y guarda auth.uid().

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "voided_at": "{{voidedAt}}",
  "void_reason": "Anulación de prueba"
}

```

### 11 · Supabase — auditoría real

#### Historial de cabecera

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_history?select=*&order_id=eq.{{orderId}}&order=changed_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Auditoría JSON previous_data/new_data, operation, changed_at, changed_by.

#### Historial de detalle

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_item_history?select=*&order_item_id=eq.{{orderItemId}}&order=changed_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Audita cambios por línea, incluido is_active.

#### Historial de estados

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/order_status_history?select=*&order_id=eq.{{orderId}}&order=changed_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Transiciones del estado general.

#### Historial de ofertas

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/offer_history?select=*&offer_id=eq.{{offerId}}&order=changed_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Versiones previas de oferta, incluyendo nuevos campos de imagen y descripción.

#### Historial de clientes

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/customer_history?select=*&customer_id=eq.{{customerId}}&order=changed_at.desc`

- **Capa:** PostgREST  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Versiones anteriores de cliente, incluyendo is_active.

#### Logs del sistema (ADMIN)

- **Método y URL:** `GET {{supabaseUrl}}/rest/v1/system_logs?select=*&order=created_at.desc&limit=50`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • array JSON (puede estar vacío por RLS/filtro).

Lee logs existentes. No todos los cambios generan system_logs; usar históricos para auditar.

### 12 · Supabase — Storage privado

#### Subir imagen a oferta de prueba

- **Método y URL:** `POST {{supabaseUrl}}/storage/v1/object/images/{{imagePath}}`

- **Capa:** Storage  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • metadatos del objeto; 400/409 si ya existe.

Elegir Body > binary un archivo local JPG/PNG/WEBP. imagePath = offers/<UUID_OFERTA>/cover.jpg; usar extensión y MIME coherentes. x-upsert=false evita sobrescritura accidental.

Body: `binary` (seleccionar archivo local); `Content-Type: {{imageMime}}`, `x-upsert: false`.

#### Vincular imagen y descripción a oferta

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Ejecutar después de subir; image_path debe corresponder a la misma oferta. Guardar ruta relativa, no URL.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "image_path": "{{imagePath}}",
  "description": "Descripción de prueba"
}

```

#### Generar URL firmada de lectura

- **Método y URL:** `POST {{supabaseUrl}}/storage/v1/object/sign/images/{{imagePath}}`

- **Capa:** Storage  
- **Acceso:** Perfil activo • ADMIN / OPERATOR / VIEWER  
- **Efecto:** Consulta / sesión / URL temporal  
- **Respuesta:** 200 • signedURL (ruta temporal). Ante ruta relativa, anteponer supabaseUrl + /storage/v1 según respuesta.

Genera URL temporal de lectura de bucket privado. No cambia datos de negocio. No compartir URL ni persistirla en offers.

Body (`Content-Type: application/json`):

```json

{
  "expiresIn": 300
}

```

#### Desvincular imagen de oferta

- **Método y URL:** `PATCH {{supabaseUrl}}/rest/v1/offers?offer_id=eq.{{testOfferId}}`

- **Capa:** PostgREST  
- **Acceso:** ADMIN  
- **Efecto:** Escritura real — solo pruebas  
- **Respuesta:** 200/201 • array con fila creada/modificada (Prefer: return=representation); [] indica que no hubo actualización visible.

Limpia referencia image_path; no borra el objeto. Puede conservarse para histórico.

Header: `Prefer: return=representation`.

Body (`Content-Type: application/json`):

```json

{
  "image_path": null
}

```

### 13 · Express — ofertas con portada

#### Crear oferta con portada JPEG

`POST {{baseUrl}}/api/offers/with-image`

ADMIN. En Body > form-data, selecciona un archivo local en image (.jpg o .jpeg, máximo 4 MB y 24 MP). Postman genera Content-Type. Define cutoff y delivery en formato ISO. Crea una oferta activa sin desactivar otras. Guarda testOfferId e imagePath en el entorno. Solo pruebas con allowWrites=true y confirmWriteTarget igual a baseUrl.

Campos de texto: product_name, description, unit_price, order_cutoff_at, delivery_at, is_active. Archivo: image. offer_code es opcional.

#### Obtener enlace temporal de portada

`GET {{baseUrl}}/api/offers/{{testOfferId}}/image`

Perfil activo. Usa testOfferId de la creación anterior. Devuelve data.image_url durante 300 segundos. No compartas ni guardes el enlace. Sin portada devuelve 404.

## Fuentes verificadas

- `api/index.ts` y `server/supabaseClient.ts` de la rama de desarrollo.

- Metadatos PostgreSQL (information_schema, pg_constraint, pg_policies y pg_proc) de GRAZING TABLE.

- [Supabase Data API](https://supabase.com/docs/guides/api)

- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

- [Subidas Storage](https://supabase.com/docs/guides/storage/uploads/standard-uploads)

- [Documentación API Storage](https://supabase.com/docs/guides/storage/security/access-control)

