# 📖 MANUAL DE USUARIO
## Sistema de Gestión de Pedidos y Ofertas — Grazing Table & Picadas Gourmet

> **Dirigido a:** Todo el equipo de atención, cocina, ventas y administración.  
> **Nivel técnico:** Ninguno (escrito en lenguaje sencillo, directo y paso a paso).  
> **Descarga en Word:** Puedes descargar la versión oficial para Microsoft Word (`.docx`) desde el botón **"Manual Word"** en la barra superior del sistema o accediendo a `/Manual_de_Usuario_Grazing_Table.docx`.

---

## 📑 Tabla de Contenidos
1. [Introducción y Bienvenida](#1-introducción-y-bienvenida)
2. [Inicio de Sesión (Login)](#2-inicio-de-sesión-login)
3. [El Dashboard (Panel Principal)](#3-el-dashboard-panel-principal)
4. [Módulo de Pedidos](#4-módulo-de-pedidos)
   - 4.1 Componentes de la pantalla
   - 4.2 Cómo buscar y filtrar pedidos
   - 4.3 Estados del pedido y cómo cambiarlos
5. [Paso a Paso: Cómo Crear un Nuevo Pedido](#5-paso-a-paso-cómo-crear-un-nuevo-pedido)
6. [Módulo de Ofertas](#6-módulo-de-ofertas)
   - 6.1 ¿Qué es una oferta en el sistema?
   - 6.2 Cómo crear una nueva oferta
   - 6.3 Activar, desactivar y catálogo de ofertas
7. [Módulo de Clientes](#7-módulo-de-clientes)
   - 7.1 Directorio de clientes
   - 7.2 Cómo registrar un cliente nuevo
   - 7.3 Creación automática al registrar un pedido
8. [Historial y Registro de Actividades (Logs)](#8-historial-y-registro-de-actividades-logs)
9. [Cerrar Sesión de Forma Segura](#9-cerrar-sesión-de-forma-segura)
10. [Preguntas Frecuentes y Solución de Problemas Comunes](#10-preguntas-frecuentes-y-solución-de-problemas-comunes)

---

## 1. Introducción y Bienvenida

¡Te damos la bienvenida al sistema de **Grazing Table & Picadas Gourmet**!

Este sistema fue diseñado para ayudarte a organizar el trabajo diario sin complicaciones. Aquí podrás:
- Registrar los pedidos de tus clientes de forma rápida.
- Saber en tiempo real qué pedidos están pendientes de armar, cuáles están en cocina y cuáles ya salieron a entrega.
- Publicar ofertas y combos semanales con fecha límite y hora de entrega.
- Mantener la libreta de clientes ordenada con sus teléfonos y direcciones exactas (Sector, Manzana y Villa).

No necesitas saber de computación avanzada: cada pantalla cuenta con botones claros, alertas visuales y confirmaciones para evitar equivocaciones.

---

## 2. Inicio de Sesión (Login)

Para proteger la información de nuestros clientes y el control de las ventas, el sistema requiere un inicio de sesión seguro.

### Pasos para ingresar:
1. Abre tu navegador de internet (Google Chrome, Edge, Safari o Firefox).
2. Ingresa la dirección del sistema.
3. En la pantalla de bienvenida verás dos campos:
   - **Correo electrónico:** Ingresa tu correo asignado (por ejemplo: `operador@grazingtable.com` o `admin@grazingtable.com`).
   - **Contraseña:** Escribe tu clave secreta.
4. Presiona el botón verde/marrón **"Iniciar sesión"**.
5. ¡Listo! El sistema te llevará inmediatamente al **Dashboard** (Panel Principal).

> 💡 **Consejo de seguridad:** No compartas tu clave con personas ajenas al negocio. Si dejas tu puesto de trabajo, te recomendamos cerrar sesión.

---

## 3. El Dashboard (Panel Principal)

El **Dashboard** es tu vista panorámica del negocio. En cuanto entras, puedes ver cómo va el día sin tener que abrir menús complicados.

### ¿Qué contiene el Dashboard?

1. **Tarjetas de Resumen (Indicadores Clave):**
   - **Pedidos Totales:** El número total de pedidos registrados en el ciclo activo.
   - **Pedidos en Preparación:** Cuántos pedidos están actualmente armándose en cocina.
   - **Pedidos Entregados:** Cuántos pedidos llegaron exitosamente a manos del cliente.
   - **Ingresos Totales:** La suma en dólares ($) de las ventas confirmadas.

2. **Oferta Activa del Momento:**
   - Una tarjeta destacada que te muestra qué producto o combo se está vendiendo actualmente.
   - Te indica el **precio unitario**, la **fecha y hora límite para recibir pedidos**, y el **día de entrega programado**.

3. **Accesos Rápidos:**
   - Botón directo para **"Crear Pedido"** sin tener que cambiar de pestaña.
   - Lista de **Últimos Pedidos Registrados** con su cliente, hora y estado actual.

---

## 4. Módulo de Pedidos

Esta es la sección donde pasarás la mayor parte del tiempo durante la jornada de ventas y preparación.

### 4.1 Componentes de la pantalla
Al hacer clic en **"Pedidos"** en la barra superior, verás:
- **Barra de Búsqueda:** Escribe el nombre del cliente o su número de teléfono para encontrar su pedido al instante.
- **Filtros por Estado:** Botones que te permiten ver solo los pedidos que están en:
  - *Todos* (todos los pedidos)
  - *Recibido* (pedidos recién tomados)
  - *En Preparación* (en armado o cocina)
  - *Enviado* (en camino con el repartidor)
  - *Entregado* (completados exitosamente)
- **Botón "Crear pedido":** Ubicado arriba a la derecha para registrar una nueva orden.
- **Listado de Pedidos:** Muestra cada pedido con:
  - Código único del pedido (ej. `#P-1042`).
  - Nombre del cliente y teléfono con enlace directo a WhatsApp.
  - Dirección detallada de entrega (Sector, Manzana, Villa / Casa).
  - Producto solicitado, cantidad y total a pagar.
  - Método de pago (Efectivo o Transferencia bancaria).
  - Barra de progreso del estado actual.

### 4.2 Estados del Pedido y su Ciclo de Vida
Cada pedido pasa por 4 etapas claras:

1. 🟡 **PEDIDO (Recibido):** El cliente confirmó su compra. Está en espera de pasar a preparación.
2. 🟠 **PREPARACIÓN (En Cocina):** El equipo está armando la bandeja o picada gourmet.
3. 🔵 **ENVIADO (En Camino):** El pedido ya salió con el motorizado o servicio de entrega.
4. 🟢 **ENTREGADO (Finalizado):** El cliente recibió su pedido a satisfacción.

### 4.3 ¿Cómo cambiar el estado de un pedido?
¡Es tan fácil como hacer un solo clic!
En la tarjeta o fila del pedido verás el botón de avance (por ejemplo: **"Pasar a Preparación"**, **"Marcar como Enviado"** o **"Marcar como Entregado"**). Al presionarlo, el estado se actualiza al instante para todo el equipo.

---

## 5. Paso a Paso: Cómo Crear un Nuevo Pedido

Crear un pedido toma menos de 1 minuto gracias al **autocompletado inteligente**.

### Paso 1: Abrir el formulario
Haz clic en el botón marrón **"Crear pedido"** (disponible en el Dashboard y en la sección de Pedidos). Se abrirá una ventana emergente.

### Paso 2: Teléfono del Cliente (Búsqueda Rápida)
- Escribe el número celular de 10 dígitos del cliente (por ejemplo: `0982286558`).
- **¡Magia del sistema!**: Si el cliente ya nos ha comprado antes, sus datos (Nombre, Sector, Manzana, Villa) **se llenarán automáticamente en pantalla**.
- Si es un cliente nuevo, simplemente completa su Nombre y Apellido.

### Paso 3: Dirección de Entrega
Verifica o ingresa los 3 datos de ubicación:
- **Sector / Urbanización:** (ej. *La Joya*, *Samborondón*, *Ceibos*).
- **Manzana:** (ej. *Mz. 14*).
- **Villa / Casa:** (ej. *Villa 8*).
- *Referencia opcional:* (ej. *Frente al parque, portón blanco*).

### Paso 4: Producto y Cantidad
- El sistema selecciona automáticamente la **Oferta Activa** si existe una en curso.
- Puedes modificar el producto o agregar una descripción manual.
- Ingresa la **Cantidad** (ej. 1, 2, 3...). El sistema calcula el total en dinero automáticamente.

### Paso 5: Forma de Pago y Notas
- Selecciona el método de pago:
  - 💵 **Efectivo:** Si el cliente pagará al recibir.
  - 🏦 **Transferencia Bancaria:** Si envía comprobante previo.
- En **Notas Especiales**, puedes escribir indicaciones como: *"Sin frutos secos"*, *"Mensaje de cumpleaños adjunto"* o *"Entregar antes de las 5:00 PM"*.

### Paso 6: Guardar
Presiona el botón **"Guardar Pedido"**.  
El sistema registrará el pedido de inmediato, lo mostrará en el listado y guardará al cliente en la base de datos si era nuevo.

> ⚠️ **Atención:** Si comenzaste a escribir datos y deseas cerrar la ventana sin guardar, el sistema te mostrará una alerta de seguridad preguntándote si de verdad deseas salir para proteger tu trabajo.

---

## 6. Módulo de Ofertas

### 6.1 ¿Qué es una oferta en el sistema?
Una **Oferta** representa la campaña, combo o producto estrella disponible para una fecha determinada (por ejemplo: *"Tabla Familiar de Quesos y Carnes Frías - Entrega Domingo 15"*).

Tener una oferta activa permite:
- Que al crear un pedido se asigne automáticamente el producto y su precio.
- Que el equipo sepa exactamente cuántas unidades se pueden vender antes del cierre.

### 6.2 Cómo crear una nueva oferta
1. Ve a la pestaña **"Ofertas"** en el menú superior.
2. Haz clic en el botón **"Nueva oferta"**.
3. Llena los siguientes campos sencillos:
   - **Nombre de la oferta:** Nombre atractivo (ej. *"Picada Premium San Valentín"*).
   - **Precio unitario ($):** Valor en dólares de cada unidad (ej. `35.00`).
   - **Fecha y Hora de Cierre:** El momento exacto en que ya no se aceptan más pedidos para esta fecha.
   - **Fecha y Hora de Entrega:** El momento en que se realizarán los repartos a los clientes.
   - **Casilla "¿Activar inmediatamente?":** Si la marcas, esta oferta se convertirá de inmediato en la oferta principal de la tienda.
4. Presiona **"Guardar oferta"**.

### 6.3 Listado y Gestión de Ofertas
En la pantalla de ofertas verás dos secciones:
1. **Oferta Activa:** La oferta que está vigente en este momento, con un botón para pausarla o editarla.
2. **Historial de Ofertas:** Todas las ofertas anteriores. Si deseas volver a activar una oferta pasada, puedes hacerlo con un solo clic.

---

## 7. Módulo de Clientes

En la pestaña **"Clientes"** tienes tu libreta de contactos centralizada.

### 7.1 Directorio de Clientes
- Verás una tabla ordenada con el nombre de cada cliente, su teléfono directo, su dirección completa y la cantidad de pedidos que ha realizado.
- Incluye un buscador en tiempo real para encontrar a cualquier cliente en segundos.
- Cada número de teléfono cuenta con un botón para **abrir una conversación de WhatsApp** con un solo toque.

### 7.2 Cómo registrar un cliente nuevo manualmente
1. En la pestaña **"Clientes"**, presiona **"Nuevo cliente"**.
2. Ingresa su Nombre, Teléfono (10 dígitos) y su Dirección dividida en Sector, Manzana y Villa.
3. Presiona **"Guardar"**.

### 7.3 Registro Automático
No es obligatorio registrar al cliente antes de vender: cada vez que creas un pedido con un número de teléfono nuevo, **el sistema guarda automáticamente al cliente en la libreta**. ¡Así ahorras tiempo!

---

## 8. Historial y Registro de Actividades (Logs)

La pestaña **"Logs"** o **Historial** es una herramienta de transparencia para el negocio.
- Cada vez que un usuario crea un pedido, cambia un estado o modifica una oferta, el sistema anota:
  - Qué acción se realizó.
  - La fecha y la hora exacta.
  - Quién fue el operador responsable.
- Si alguna vez tienes dudas sobre quién atendió un pedido o a qué hora se despachó, puedes consultarlo aquí rápidamente.

---

## 9. Cerrar Sesión de Forma Segura

Cuando termine tu turno de trabajo o vayas a dejar la computadora compartida:
1. Mira en la esquina superior derecha de la pantalla (donde aparece tu nombre de usuario).
2. Verás el botón con el ícono de salida y el texto **"Cerrar sesión"**.
3. Haz clic sobre él.
4. El sistema cerrará tu acceso de inmediato y volverá a la pantalla de Login, protegiendo los datos del negocio.

---

## 10. Preguntas Frecuentes y Solución de Problemas Comunes

### ¿Qué hago si escribo un teléfono y no autocompleta los datos?
Significa que es la primera vez que ese cliente nos contacta. Solo escribe su nombre y dirección una vez; para sus siguientes compras, el sistema lo recordará automáticamente.

### ¿Puedo cambiar el estado de un pedido si me equivoqué?
Sí, en la vista del pedido puedes ajustar el estado al que corresponda en cualquier momento.

### ¿Cómo descargo este manual en formato Word?
En la parte superior de la aplicación verás un botón que dice **"Manual Word"**. Al hacer clic se descargará el archivo `Manual_de_Usuario_Grazing_Table.docx` directamente a tu computadora o celular para que puedas imprimirlo o compartirlo.

### ¿Se pueden editar las notas de entrega de un pedido?
Sí, al abrir el pedido puedes agregar notas adicionales (por ejemplo, si el cliente pide que lo llamen al llegar a la garita).

---

*Manual elaborado para el equipo de Grazing Table & Picadas Gourmet. Versión 1.0.*
