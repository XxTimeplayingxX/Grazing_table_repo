# Manual Técnico y de Funcionamiento General
## Sistema de Gestión de Pedidos y Operaciones · GRAZING TABLE (KM)

Este documento detalla la arquitectura general, el funcionamiento de cada una de las pantallas, formularios, modales, validaciones de datos, contratos de envío y servicios de backend del sistema **GRAZING TABLE**.

---

## 1. Arquitectura y Funcionamiento General

### 1.1 Propósito
Aplicación interna y administrativa diseñada para gestionar el ciclo de vida de pedidos gastronómicos bajo el modelo de ofertas por fechas/turnos, administración de clientes, catálogos de métodos de pago y estados de pedido, monitoreo en tiempo real y métricas financieras.

### 1.2 Stack Tecnológico
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide React, Motion.
- **Backend / API Proxy:** Node.js Express (`server.ts`) operando como proxy seguro hacia Supabase REST y base de datos relacional.
- **Base de Datos & Auth:** Supabase PostgreSQL con RLS (Row Level Security), Supabase Auth y Realtime WebSockets.
- **Persistencia & Estado:** `AuthContext` para sesión segura de usuario con token JWT, `store.ts` para estado sincronizado en memoria y `apiClient.ts` para consumo de endpoints.
- **Tiempo Real (Realtime):** Conexión WebSocket directa a `wss://gwmrgdbdrsvugtpwqhdu.supabase.co/realtime/v1/websocket` escuchando eventos `INSERT` y `UPDATE` sobre `public.orders`.

```
[ Navegador Cliente (React + Auth JWT) ]
       │                         │
       │ (REST /api/*)           │ (WebSockets Realtime)
       ▼                         ▼
[ Servidor Node.js (server.ts) ]  [ Supabase Realtime Server ]
       │                                  │
       ▼ (Service Key / Auth)             │ (Postgres Changes WAL)
[ Supabase PostgreSQL (public.orders, public.profiles, etc.) ]
```

---

## 2. Pantallas del Sistema

### 2.1 Pantalla de Inicio de Sesión (`LoginView`)
Pantalla de entrada obligatoria que protege toda la aplicación. Si el usuario no cuenta con una sesión activa en Supabase Auth, el sistema bloquea la renderización de cualquier módulo operativo.

- **Campos del formulario:**
  1. `email`: Correo electrónico del usuario (tipo `email`, requerido).
  2. `password`: Contraseña (tipo `password`, requerido).
- **Validaciones que realiza:**
  - Verifica que ambos campos no estén vacíos antes de enviar.
  - Valida formato de correo electrónico en navegador.
  - Verifica credenciales mediante Supabase Auth (`signInWithPassword`).
  - Consulta en `public.profiles` (`user_id = auth.uid()`): si `is_active === false`, deniega el acceso y cierra la sesión automáticamente.
- **Datos enviados:**
  ```json
  {
    "email": "usuario@ejemplo.com",
    "password": "••••••••"
  }
  ```
- **Servicio destino:**
  - `supabase.auth.signInWithPassword()` (Endpoint oficial de Supabase Auth).

---

### 2.2 Barra Superior de Navegación (`Header`)
Componente permanente que organiza la navegación entre pestañas y muestra el estado del usuario activo.

- **Elementos y Datos:**
  - Wordmark de marca: `KM / GRAZING TABLE`.
  - Pestañas de navegación desktop: **Dashboard**, **Pedidos**, **Ofertas**, **Clientes**, **Logs**.
  - Badge de usuario autenticado: Muestra `profile.display_name` (o en su defecto `user.email`) y el rol asignado (`ADMIN`, `VIEWER`).
  - Botón de cierre de sesión (`LogOut`): Invoca `supabase.auth.signOut()`, limpiando tokens locales y retornando de inmediato a `LoginView`.
- **Servicio destino:**
  - `supabase.auth.signOut()`.

---

### 2.3 Dashboard Principal (`DashboardView`)
Vista ejecutiva centrada en el monitoreo del desempeño de la **Oferta Activa** actual.

- **Contenido y Secciones:**
  1. **Banner de Oferta Activa:**
     - Nombre del producto/menú activo.
     - Código de oferta (`offer_code`).
     - Precio unitario por plato ($).
     - Fecha y hora límite de pedidos (`order_cutoff_at` en hora Ecuador).
     - Fecha y hora estimada de entrega (`delivery_at` en hora Ecuador).
     - Indicador visual si los pedidos están abiertos o cerrados.
  2. **Tarjetas de Métricas:**
     - **Total Pedidos:** Cantidad de órdenes registradas en la oferta activa.
     - **Platos Vendidos:** Sumatoria total de unidades de platos solicitados.
     - **Venta Estimada:** Total acumulado en dólares ($).
     - **Desglose por Estado:** Contadores segmentados en:
       - *Pedido recibido* (`PEDIDO`)
       - *En preparación* (`PREPARACION`)
       - *Enviado* (`ENVIADO`)
       - *Entregado* (`ENTREGADO`)
  3. **Últimos 5 Pedidos:**
     - Lista de los 5 pedidos más recientes con código, cliente, platos, monto total, estado con badge de color y botón para inspeccionar.
- **Acciones disponibles:**
  - Botón *"Nuevo Pedido"*: Abre el modal `NewOrderModal`.
  - Clic en pedido: Abre el drawer lateral `OrderDetailDrawer`.
  - Botón *"Ver todos los pedidos"*: Redirige a la pestaña `Pedidos`.
- **Servicio destino:**
  - `GET /api/dashboard` (Retorna oferta activa, métricas agregadas y últimos pedidos).

---

### 2.4 Gestión de Pedidos (`OrdersView`)
Módulo operativo principal para el seguimiento, filtrado y despacho de todos los pedidos.

- **Campos y Filtros:**
  1. **Barra de Búsqueda:** Entrada de texto para búsqueda en vivo por cliente, sector, manzana, villa, teléfono, notas o código de orden.
  2. **Píldoras de Estado (Filtro Rápido):**
     - `Todos` (con contador global)
     - `Pedido` (con contador)
     - `Preparación` (con contador)
     - `Enviado` (con contador)
     - `Entregado` (con contador)
  3. **Ámbito de Oferta:** Selector entre *Solo Oferta Activa* o *Histórico Completo de Ofertas*.
  4. **Filtros Avanzados (Desplegables):**
     - `Fecha Desde` (`created_at`).
     - `Fecha Hasta` (`created_at`).
     - `Ordenar por llegada:` *Más recientes primero* | *Más antiguos primero*.
- **Tabla y Tarjetas Móviles:**
  - Código y fecha formateada a Ecuador (`dd/MM/yyyy HH:mm`).
  - Nombre completo del cliente, teléfono y dirección (Sector, Mz, Villa).
  - Producto y cantidad de platos.
  - Método de pago (`Efectivo` o `Transferencia`).
  - Badge interactivo de estado.
  - Botón de inspección rápida (`Eye`).
- **Conexión Realtime:**
  - Conectado permanentemente a Supabase Realtime vía `subscribeToOrdersRealtime`.
  - Al recibir un `INSERT`: Despliega un toast flotante con la cantidad de platos y actualiza automáticamente la tabla y contadores sin recargar (`F5`).
  - Al recibir un `UPDATE`: Actualiza el pedido modificado y las métricas en vivo.
- **Servicio destino:**
  - `GET /api/orders?active_offer_only=true|false`
  - WebSocket: `orders-realtime` en `public.orders`.

---

### 2.5 Catálogo de Ofertas (`OffersView`)
Módulo para la planificación, creación y activación de los menús gastronómicos por fechas.

- **Contenido y Elementos:**
  1. **Selector de Fecha:** Filtro por fecha de oferta.
  2. **Tarjeta de Oferta Activa Destacada:** Muestra el producto en curso, precio unitario, fecha de cierre, entrega y opciones de gestión directa.
  3. **Listado de Ofertas:** Tarjetas con el historial completo de ofertas activas e inactivas.
  4. **Acciones por Oferta:**
     - Botón *"Activar Oferta"*: Desactiva cualquier otra oferta previa y convierte a la seleccionada en la fuente activa única del sistema.
     - Botón *"Desactivar Oferta"*: Pasa la oferta a estado inactivo (abre modal de confirmación).
     - Botón *"Editar Oferta"*: Abre el modal `EditOfferModal`.
- **Servicios destino:**
  - `GET /api/offers`
  - `POST /api/offers/:id/activate`
  - `POST /api/offers/:id/deactivate`

---

### 2.6 Directorio de Clientes (`CustomersView`)
Gestión de la base de clientes fidelizados, direcciones y teléfonos para entregas.

- **Filtros de Búsqueda:**
  - Filtro por `Sector`.
  - Filtro por `Manzana / Bloque`.
  - Filtro por `Villa / Casa`.
  - Filtro por `Teléfono` (coincidencia normalizada).
  - Filtro por `Nombre` o `Apellido`.
- **Información mostrada por cliente:**
  - Nombre completo.
  - Teléfono formateado con enlace directo de llamada (`tel:...`) y botón de acceso directo a chat de WhatsApp (`https://wa.me/593...`).
  - Dirección completa de entrega (Sector, Manzana, Villa).
  - Correo electrónico (si aplica).
  - Fecha de registro en hora Ecuador.
- **Acciones:**
  - Botón *"Nuevo Cliente"*: Abre `AddCustomerModal`.
  - Botón *"Editar"*: Abre `EditCustomerModal`.
  - Botón *"Desactivar"*: Abre modal de confirmación para archivar el cliente (`is_active: false`).
- **Servicio destino:**
  - `GET /api/customers?is_active=true`.

---

### 2.7 Historial y Logs del Sistema (`LogsView`)
Registro de auditoría interna de todas las acciones operativas.

- **Filtros:**
  - Módulo: `Orders`, `Offers`, `OrderStatus`, `Customers`, `System`.
  - Nivel de severidad: `INFO`, `WARN`, `ERROR`.
- **Datos mostrados:**
  - Marca de tiempo precisa.
  - Nivel y módulo.
  - ID de referencia (ej. ID de pedido u oferta).
  - Mensaje detallando la acción y el operador que la ejecutó.

---

## 3. Modales y Paneles Desplegables (Drawers)

### 3.1 Modal Nuevo Pedido (`NewOrderModal`)
Permite registrar un pedido manualmente seleccionando la oferta activa y enlazando un cliente existente o nuevo.

- **Datos que ingresa el usuario:**
  1. **Oferta:** Selector desplegable con las ofertas vigentes.
  2. **Búsqueda de Cliente por Teléfono:**
     - Campo de búsqueda por número celular.
     - Si el cliente existe en Supabase: Carga automáticamente su nombre, apellido, teléfono, sector, manzana y villa.
     - Si el cliente NO existe: Despliega los campos para crearlo en el mismo paso:
       - `customer_name` (Requerido)
       - `customer_last_name` (Requerido)
       - `customer_phone` (Requerido, 10 dígitos)
       - `customer_email` (Opcional)
       - `sector` (Requerido)
       - `block` (Requerido)
       - `house` (Requerido)
  3. **Cantidad de platos:** Número entero mayor a 0 (con botones `+` y `-`).
  4. **Método de Pago:**
     - `Efectivo` (`f87358d3-5cb9-4b6f-af76-a1acb684a178`)
     - `Transferencia` (`375453db-636e-4fc2-8113-1f1308f83417`)
  5. **Notas del Pedido:** Observaciones culinarias o de entrega (ej. *"Sin cebolla", "Llamar al llegar"*).
  6. **Opt-in de Promociones:** Checkbox de aceptación de marketing.
- **Validaciones:**
  - Oferta obligatoria.
  - Cantidad `>= 1`.
  - Si es cliente nuevo: Valida nombre, apellido, dirección completa y teléfono celular ecuatoriano (10 dígitos).
  - Cálculo automático: `total_amount = quantity * unit_price`.
- **Datos que se envían al backend:**
  ```json
  {
    "offer_id": "b526a892-0cca-4886-9220-28d842e3e22b",
    "customer_id": "ba029b6d-30c2-4034-9e38-3e88c1a005e6",
    "quantity": 2,
    "unit_price": 4.00,
    "total_amount": 8.00,
    "payment_method_id": "f87358d3-5cb9-4b6f-af76-a1acb684a178",
    "status_id": "553b3ecf-5dce-4abc-a586-f90dbe11426d",
    "notes": "12 en punto",
    "marketing_opt_in": true
  }
  ```
- **Servicios destino:**
  - `POST /api/customers` (si el cliente es nuevo).
  - `POST /api/orders` (crea el registro en `public.orders`).

---

### 3.2 Panel Lateral Detalle del Pedido (`OrderDetailDrawer`)
Panel lateral deslizable (drawer) para consultar toda la información de un pedido y realizar transiciones de estado.

- **Datos y Controles:**
  - Encabezado con código de orden, oferta y fecha de creación.
  - Ficha del cliente: Nombre, dirección, enlaces a teléfono y chat de WhatsApp con plantilla contextual precargada.
  - Resumen del pedido: Plato, cantidad, precio unitario y total.
  - Método de pago y notas.
  - Historial de estados (`Timeline`): Consulta `GET /api/orders/:id/timeline` para ver la trazabilidad de cada cambio con fecha, hora y responsable.
- **Botón de Avance de Estado Guiado:**
  Avanza de forma estricta según el flujo del negocio enviando los UUIDs oficiales a Supabase:
  1. **PEDIDO** (`553b3ecf-5dce-4abc-a586-f90dbe11426d`) ➔ Pasa a **PREPARACIÓN** (`7372c615-2c27-42f0-b93f-a022e081dea7`)
  2. **PREPARACIÓN** ➔ Pasa a **ENVIADO** (`5de005ec-04bc-4c7e-9c9f-5d4971cfc20b`)
  3. **ENVIADO** ➔ Pasa a **ENTREGADO** (`7803211a-de23-4991-a539-513c079c4c5d`)
- **Datos que se envían al backend:**
  ```json
  {
    "status_id": "7372c615-2c27-42f0-b93f-a022e081dea7",
    "changed_by": "INTERNAL_APP"
  }
  ```
- **Servicios destino:**
  - `PATCH /orders?order_id=eq.<UUID>`
  - `GET /api/orders/:id/timeline`

---

### 3.3 Modal Crear Oferta (`showNewOfferModal`)
Permite registrar una nueva oferta gastronómica en el sistema.

- **Campos del formulario:**
  1. `product_name`: Nombre del menú o plato principal (tipo texto, requerido).
  2. `unit_price`: Precio unitario en dólares (tipo número con decimales, requerido).
  3. `order_cutoff_at`: Fecha y hora límite para recibir pedidos (tipo `datetime-local`, requerido).
  4. `delivery_at`: Fecha y hora de entrega/despacho (tipo `datetime-local`, requerido).
  5. `is_active`: Checkbox para establecer como oferta activa inmediata.
- **Validaciones:**
  - `product_name` no vacío.
  - `unit_price > 0`.
  - Fechas requeridas y cronológicamente válidas (`order_cutoff_at <= delivery_at`).
- **Datos que se envían:**
  ```json
  {
    "product_name": "Arroz Moro con Costilla a la Naranja",
    "unit_price": 4.50,
    "order_cutoff_at": "2026-10-18T23:00:00+00:00",
    "delivery_at": "2026-10-19T13:00:00+00:00",
    "is_active": true
  }
  ```
- **Servicio destino:**
  - `POST /api/offers`.

---

### 3.4 Modal Editar Oferta (`EditOfferModal`)
Permite corregir o actualizar la información de una oferta existente.

- **Campos:** `product_name`, `unit_price`, `order_cutoff_at`, `delivery_at`.
- **Validaciones:** Valida campos requeridos, precio numérico positivo y coherencia de fechas. Solo actualiza los campos permitidos por el contrato de base de datos.
- **Datos que se envían:**
  ```json
  {
    "product_name": "Nombre Corregido",
    "unit_price": 4.00,
    "order_cutoff_at": "2026-10-18T22:00:00+00:00",
    "delivery_at": "2026-10-19T12:30:00+00:00"
  }
  ```
- **Servicio destino:**
  - `PATCH /api/offers/:id`.

---

### 3.5 Modal Agregar Cliente (`AddCustomerModal`)
Registra un cliente directamente en el directorio de clientes.

- **Campos:**
  1. `customer_name`: Nombres (requerido).
  2. `customer_last_name`: Apellidos (requerido).
  3. `customer_phone`: Número de teléfono (requerido, formato celular Ecuador).
  4. `customer_email`: Correo electrónico (opcional).
  5. `sector`: Sector o urbanización (requerido).
  6. `block`: Manzana o bloque (requerido).
  7. `house`: Villa o número de casa (requerido).
- **Validaciones:**
  - Teléfono celular de 10 dígitos (inicia con `09`).
  - Normalización automática a código de país: `5939XXXXXXXX`.
  - Formato de email válido si se incluye.
- **Datos que se envían:**
  ```json
  {
    "customer_name": "Andrea",
    "customer_last_name": "Villacís",
    "customer_phone": "0981234567",
    "customer_phone_normalized": "593981234567",
    "customer_email": "andrea@correo.com",
    "sector": "Los Prados 2",
    "block": "8",
    "house": "14",
    "is_active": true
  }
  ```
- **Servicio destino:**
  - `POST /api/customers`.

---

### 3.6 Modal Editar Cliente (`EditCustomerModal`)
Permite actualizar la información de contacto o dirección de un cliente.

- **Campos:** Mismos campos que `AddCustomerModal`.
- **Validaciones:** Aplica las mismas validaciones de teléfono y campos de entrega.
- **Datos que se envían:**
  ```json
  {
    "customer_name": "Andrea",
    "customer_last_name": "Villacís",
    "customer_phone": "0981234567",
    "customer_phone_normalized": "593981234567",
    "customer_email": "nuevo@correo.com",
    "sector": "Los Prados 2",
    "block": "8",
    "house": "16"
  }
  ```
- **Servicio destino:**
  - `PATCH /api/customers/:id`.

---

### 3.7 Modal Confirmar Acción (`ConfirmActionModal`)
Modal genérico de confirmación para acciones críticas (desactivación de ofertas o clientes).

- **Propósito:** Previene clics accidentales en operaciones que alteran la visibilidad de registros.
- **Datos:** No ingresa campos de texto; solicita confirmación explícita con botón de acción destructiva / confirmatoria.

---

## 4. Tabla Consolidada de Servicios y Endpoints

| Método | Endpoint / Canal | Módulo | Descripción / Payload |
| :---: | :--- | :--- | :--- |
| `POST` | `supabase.auth.signInWithPassword` | Autenticación | Login con `email` y `password` para obtener JWT. |
| `POST` | `supabase.auth.signOut` | Autenticación | Cierra la sesión activa y elimina tokens en memoria/storage. |
| `GET` | `/api/health` | Diagnóstico | Verifica conectividad con Supabase y estado de credenciales. |
| `GET` | `/api/dashboard` | Dashboard | Métricas agregadas, oferta activa y últimos 5 pedidos. |
| `GET` | `/api/orders` | Pedidos | Lista de pedidos con joins a clientes, ofertas y catálogos. |
| `GET` | `/api/orders/:id` | Pedidos | Detalle individual de un pedido. |
| `POST` | `/api/orders` | Pedidos | Crea una nueva orden en `public.orders`. |
| `PATCH` | `/orders?order_id=eq.<id>` | Pedidos | Actualiza el estado (`status_id` UUID) y auditoría. |
| `GET` | `/api/orders/:id/timeline` | Pedidos | Historial de transiciones desde `public.order_status_history`. |
| `GET` | `/api/offers` | Ofertas | Lista de ofertas (parámetros: `is_active`, `date`). |
| `GET` | `/api/offers/active` | Ofertas | Obtiene la oferta actualmente activa (`is_active = true`). |
| `POST` | `/api/offers` | Ofertas | Crea una nueva oferta gastronómica. |
| `PATCH` | `/api/offers/:id` | Ofertas | Modifica campos permitidos de una oferta. |
| `POST` | `/api/offers/:id/activate` | Ofertas | Activa una oferta y desactiva las demás de forma atómica. |
| `POST` | `/api/offers/:id/deactivate` | Ofertas | Desactiva una oferta activa. |
| `GET` | `/api/customers` | Clientes | Lista de clientes activos (`is_active = true`). |
| `GET` | `/api/customers/search` | Clientes | Búsqueda por número de teléfono exacto. |
| `POST` | `/api/customers` | Clientes | Registra un nuevo cliente con teléfono normalizado. |
| `PATCH` | `/api/customers/:id` | Clientes | Actualiza datos de un cliente o lo desactiva. |
| `GET` | `/api/catalog_items` | Catálogos | Consulta catálogo de métodos de pago y estados. |
| `WSS` | `orders-realtime` | Realtime | WebSocket sobre `postgres_changes` en `public.orders`. |

---

## 5. Posibles Mejoras Recomendadas

1. **Notificaciones Sonoras y Push para Nuevos Pedidos:**
   - Incorporar una alerta de audio sutil (o notificación push de navegador con la API nativa de Notifications) cada vez que el canal de Realtime emita un evento `INSERT`. Esto es de alto valor en cocina para no perder ningún pedido entrante.

2. **Generación de Ticket de Despacho e Impresión Térmica:**
   - Agregar un botón para imprimir o descargar en PDF un ticket de 58mm/80mm con el resumen del pedido, cliente, dirección destacada y notas culinarias, facilitando el trabajo de empaque y delivery.

3. **Integración con API Oficial de WhatsApp (Cloud API o Twilio):**
   - Actualmente el sistema abre enlaces manuales a `wa.me/593...`. Se puede integrar un webhook en el servidor para que, al pasar el estado a `PREPARACION`, `ENVIADO` o `ENTREGADO`, el cliente reciba un mensaje automático de confirmación con el estado de su orden.

4. **Gestión de Roles y Permisos Granulares (RBAC):**
   - El sistema ya lee el `role` desde `public.profiles` (`ADMIN`, `VIEWER`). Se puede restringir en la UI que los usuarios con rol operativo o de cocina solo puedan cambiar estados de pedidos, bloqueando la edición o desactivación de ofertas para proteger las reglas del negocio.

5. **Caché y Revalidación Reactiva (TanStack Query / SWR):**
   - Implementar TanStack Query para optimizar el consumo de la API REST, con revalidación en segundo plano y mutaciones optimistas para cambios de estado ultra-rápidos.

6. **Exportación de Reportes Financieros en Excel / CSV:**
   - Añadir en el Dashboard o en la vista de Pedidos un botón para descargar el reporte de ventas filtrado por fecha, oferta o método de pago, simplificando la conciliación contable semanal.
