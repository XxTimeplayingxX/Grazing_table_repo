/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
} from 'docx';

function createHeading1(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 32, // 16pt
        color: '9C4A28', // Color terracota Grazing Table
        font: 'Segoe UI',
      }),
    ],
  });
}

function createHeading2(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 26, // 13pt
        color: '231F1C', // Color carbón cálido
        font: 'Segoe UI',
      }),
    ],
  });
}

function createHeading3(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 22, // 11pt
        color: '524B43',
        font: 'Segoe UI',
      }),
    ],
  });
}

function createParagraph(text: string, options?: { italic?: boolean; bold?: boolean }): Paragraph {
  return new Paragraph({
    spacing: { before: 60, after: 120, line: 280 },
    children: [
      new TextRun({
        text,
        size: 22, // 11pt
        font: 'Segoe UI',
        color: '231F1C',
        italics: options?.italic,
        bold: options?.bold,
      }),
    ],
  });
}

function createBullet(title: string, desc: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 80, line: 260 },
    children: [
      new TextRun({
        text: title + ': ',
        bold: true,
        size: 22,
        font: 'Segoe UI',
        color: '231F1C',
      }),
      new TextRun({
        text: desc,
        size: 22,
        font: 'Segoe UI',
        color: '4A443E',
      }),
    ],
  });
}

function createStep(stepNumber: number, title: string, desc: string): Paragraph {
  return new Paragraph({
    spacing: { before: 80, after: 80, line: 260 },
    children: [
      new TextRun({
        text: `Paso ${stepNumber}. `,
        bold: true,
        color: '9C4A28',
        size: 22,
        font: 'Segoe UI',
      }),
      new TextRun({
        text: title + ' — ',
        bold: true,
        color: '231F1C',
        size: 22,
        font: 'Segoe UI',
      }),
      new TextRun({
        text: desc,
        size: 22,
        color: '4A443E',
        font: 'Segoe UI',
      }),
    ],
  });
}

function createCallout(title: string, text: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.SINGLE, size: 24, color: '9C4A28' }, // Borde izquierdo terracota
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'FAF5F0' },
            margins: { top: 120, bottom: 120, left: 180, right: 180 },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: '📌 ' + title,
                    bold: true,
                    size: 22,
                    color: '9C4A28',
                    font: 'Segoe UI',
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 0, line: 260 },
                children: [
                  new TextRun({
                    text,
                    size: 20,
                    color: '524B43',
                    font: 'Segoe UI',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

async function buildManual() {
  const doc = new Document({
    creator: 'Grazing Table Operations Team',
    title: 'Manual de Usuario - Sistema Grazing Table',
    description: 'Guía paso a paso en lenguaje sencillo para operadores y personal de Grazing Table',
    styles: {
      default: {
        document: {
          run: {
            font: 'Segoe UI',
            size: 22,
            color: '231F1C',
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }, // 1 pulgada (2.54 cm)
          },
        },
        children: [
          // PORTADA / ENCABEZADO PRINCIPAL
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 400, after: 120 },
            children: [
              new TextRun({
                text: 'GRAZING TABLE',
                bold: true,
                size: 48, // 24pt
                color: '9C4A28',
                font: 'Georgia',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 200 },
            children: [
              new TextRun({
                text: 'MANUAL DE USUARIO Y GUÍA OPERATIVA',
                bold: true,
                size: 28, // 14pt
                color: '231F1C',
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 400 },
            children: [
              new TextRun({
                text: 'Manual práctico diseñado para todo el equipo de trabajo (sin términos técnicos confusos)',
                italics: true,
                size: 20,
                color: '7A7269',
                font: 'Segoe UI',
              }),
            ],
          }),

          createCallout(
            'Bienvenido a Grazing Table',
            'Este sistema le permite registrar pedidos, buscar clientes, consultar qué plato se prepara hoy y actualizar el estado de las entregas de manera rápida y fácil desde cualquier computadora o teléfono celular.'
          ),

          new Paragraph({ spacing: { before: 200, after: 100 }, children: [] }),

          // SECCIÓN 1: CÓMO INGRESAR AL SISTEMA (LOGIN)
          createHeading1('1. Cómo ingresar al sistema (Inicio de sesión)'),
          createParagraph(
            'Al abrir el enlace del sistema en su navegador web (Google Chrome, Safari, Edge o Firefox), lo primero que verá es la pantalla de bienvenida con el logotipo de Grazing Table.'
          ),

          createHeading2('Pasos para iniciar sesión:'),
          createStep(
            1,
            'Escribir su correo electrónico',
            'En la casilla "Correo electrónico", escriba su dirección de correo autorizada (por ejemplo: daviquesan@gmail.com).'
          ),
          createStep(
            2,
            'Escribir su contraseña',
            'En la casilla "Contraseña", ingrese su clave secreta. Por seguridad, los caracteres se mostrarán con puntos.'
          ),
          createStep(
            3,
            'Hacer clic en "Iniciar Sesión"',
            'Presione el botón terracota "Iniciar Sesión". El botón mostrará "Verificando..." durante un instante y entrará de inmediato a la aplicación.'
          ),

          createCallout(
            '¿Qué hacer si no puede ingresar?',
            'Si el correo o la contraseña no coinciden, aparecerá un aviso en color rojo que le indicará el problema. Asegúrese de que no tenga activada la tecla de mayúsculas (Bloq Mayús) y verifique que no haya espacios en blanco de más.'
          ),

          // SECCIÓN 2: PANTALLA DE INICIO (DASHBOARD)
          createHeading1('2. Pantalla de Inicio (Dashboard): ¿Qué contiene?'),
          createParagraph(
            'El Dashboard es el panel principal de control. Le brinda un resumen al instante de cómo va la jornada de trabajo sin necesidad de buscar en listas largas.'
          ),

          createHeading2('Componentes del Dashboard:'),
          createBullet(
            'Oferta Activa del Día',
            'En la parte superior verá una tarjeta destacada con el plato que se está vendiendo hoy (por ejemplo: "Arroz con choclo y pollo al horno"), su precio unitario por plato ($4.00), la fecha límite para recibir pedidos y la hora estimada de entrega.'
          ),
          createBullet(
            'Total de Pedidos',
            'Muestra el número total de pedidos confirmados para la oferta actual (por ejemplo: 18 pedidos).'
          ),
          createBullet(
            'Total de Platos / Porciones',
            'Indica cuántos platos en total debe preparar la cocina (un cliente puede pedir 1, 2, 3 o más platos en un solo pedido).'
          ),
          createBullet(
            'Total en Ventas ($)',
            'La suma total de dinero que representa la venta del día.'
          ),
          createBullet(
            'Contadores por Estado',
            'Cuatro casillas claras que le indican cuántos pedidos están: "Pedido recibido", cuántos "En preparación", cuántos "Enviado" en ruta, y cuántos "Entregado" al cliente.'
          ),
          createBullet(
            'Últimos Pedidos',
            'Una lista con los pedidos más recientes para que pueda hacer clic en cualquiera de ellos y revisar sus detalles de inmediato.'
          ),
          createBullet(
            'Botón "Crear pedido"',
            'Un botón directo en la esquina superior para registrar un nuevo pedido sin tener que cambiar de pantalla.'
          ),

          // SECCIÓN 3: SECCIÓN DE PEDIDOS
          createHeading1('3. Sección de Pedidos: Gestión completa de las entregas'),
          createParagraph(
            'Haga clic en la pestaña "Pedidos" en la barra superior (o inferior en celulares). Aquí encontrará el listado completo y detallado de cada orden de comida.'
          ),

          createHeading2('Componentes de la pantalla de Pedidos:'),
          createBullet(
            'Contador Global',
            'En la parte superior izquierda verá un indicador tipo etiqueta que le dice exactamente cuántos pedidos y platos están a la vista (ejemplo: "18 pedidos · 34 platos").'
          ),
          createBullet(
            'Selector de Ámbito',
            'Dos botones prácticos: "Oferta activa" (muestra solo los pedidos del plato que se cocina hoy) y "Todos los pedidos" (muestra el histórico completo acumulado).'
          ),
          createBullet(
            'Botón "Actualizar"',
            'Permite refrescar la lista de pedidos al instante si desea verificar si llegó un pedido nuevo.'
          ),
          createBullet(
            'Botón "Filtros"',
            'Al hacer clic en este botón se abre un panel con filtros avanzados para buscar con precisión: por fecha de llegada (Desde / Hasta), por estado del pedido (Pedido, En preparación, Enviado, Entregado), ordenar de más recientes a más antiguos, o buscar por texto.'
          ),
          createBullet(
            'Búsqueda Rápida',
            'Escriba cualquier dato (nombre del cliente, sector, número de teléfono o plato) y la lista se filtrará en tiempo real.'
          ),
          createBullet(
            'Tabla y Tarjetas de Pedidos',
            'Muestra cada pedido con su Código, Nombre y Apellido del Cliente, Ubicación (Sector, Manzana y Villa), Cantidad de platos, Total a cobrar en dólares ($), Método de pago (Efectivo o Transferencia) y Estado actual en color.'
          ),

          // SECCIÓN 4: CÓMO CAMBIAR EL ESTADO DE UN PEDIDO
          createHeading1('4. Cómo cambiar el estado de un pedido (Flujo de 4 pasos)'),
          createParagraph(
            'Todos los pedidos avanzan de manera ordenada y segura a través de 4 etapas:'
          ),

          createStep(
            1,
            'PEDIDO RECIBIDO (Color gris/naranja)',
            'El pedido acaba de ingresar. El botón dice "Iniciar preparación". Cuando la cocina comience a elaborar el plato, haga clic en este botón.'
          ),
          createStep(
            2,
            'EN PREPARACIÓN (Color azul)',
            'La comida se está cocinando y empacando. El botón cambia a "Marcar como enviado". Al entregarlo al motorizado o repartidor, presione este botón.'
          ),
          createStep(
            3,
            'ENVIADO (Color verde lima)',
            'El pedido va en camino hacia la casa del cliente. El botón dice "Marcar como entregado".'
          ),
          createStep(
            4,
            'ENTREGADO (Color verde oscuro)',
            'El cliente recibió su comida y se completó la entrega. El sistema muestra "Pedido entregado — Operación finalizada".'
          ),

          createCallout(
            'Sincronización automática entre teléfonos y computadoras',
            'Si un compañero cambia el estado de un pedido desde su teléfono (por ejemplo, el repartidor marca "Entregado"), usted verá el cambio en su pantalla inmediatamente sin tener que recargar la página.'
          ),

          // SECCIÓN 5: CÓMO CREAR UN PEDIDO PASO A PASO
          createHeading1('5. Guía paso a paso para Crear un Nuevo Pedido'),
          createParagraph(
            'Para registrar un pedido que llegó por WhatsApp, llamada o mensaje, siga estos sencillos pasos:'
          ),

          createStep(
            1,
            'Abrir la ventana de registro',
            'Haga clic en el botón terracota "Crear pedido" (ubicado en la parte superior derecha de la pantalla).'
          ),
          createStep(
            2,
            'Seleccionar la Oferta',
            'El sistema seleccionará automáticamente el plato activo de hoy. Verifique que sea el producto correcto y revise el precio por unidad.'
          ),
          createStep(
            3,
            'Buscar o registrar al Cliente por Teléfono',
            'En el campo "Teléfono del cliente", escriba los 10 dígitos del número (ejemplo: 0982286558). Si el cliente ya nos ha comprado antes, el sistema autocompletará su Nombre, Apellido, Sector, Manzana y Villa. Si es un cliente nuevo, escriba sus nombres y su dirección completa.'
          ),
          createStep(
            4,
            'Ingresar la Cantidad de platos y Método de pago',
            'Escriba cuántos platos desea (ejemplo: 2). El sistema multiplicará automáticamente la cantidad por el precio y le mostrará el total a cobrar. Luego elija si pagará en "Efectivo" o por "Transferencia bancaria".'
          ),
          createStep(
            5,
            'Agregar Notas especiales (opcional)',
            'En la casilla "Notas", escriba cualquier pedido especial del cliente, por ejemplo: "Sin cebolla", "Entregar a las 12:30 pm" o "Dejar en garita".'
          ),
          createStep(
            6,
            'Guardar el Pedido',
            'Haga clic en "Registrar Pedido". El pedido se guardará al instante, se sumará a los contadores de la cocina y se mostrará en la lista de pedidos.'
          ),

          // SECCIÓN 6: SECCIÓN DE OFERTAS
          createHeading1('6. Sección de Ofertas: Menú y Platos del Día'),
          createParagraph(
            'Una "Oferta" es el plato estrella o menú que Grazing Table prepara y entrega en una fecha determinada.'
          ),

          createHeading2('¿Cómo crear una nueva oferta?'),
          createStep(
            1,
            'Hacer clic en "Nueva oferta"',
            'En la pestaña Ofertas, pulse el botón terracota "Nueva oferta" ubicado arriba a la derecha.'
          ),
          createStep(
            2,
            'Escribir el Nombre del producto',
            'Ingrese el nombre del plato tal como lo leerá el cliente (ejemplo: "Seco de Pollo con Maduros y Ensalada").'
          ),
          createStep(
            3,
            'Fijar el Precio unitario ($)',
            'Indique el valor de cada porción (ejemplo: 4.50).'
          ),
          createStep(
            4,
            'Establecer la Fecha y Hora límite de pedidos',
            'Indique hasta qué día y qué hora exacta se aceptarán pedidos (después de esa hora la cocina no acepta más encargos).'
          ),
          createStep(
            5,
            'Establecer la Fecha y Hora de entrega',
            'Indique qué día y a qué hora saldrán las entregas hacia los clientes.'
          ),
          createStep(
            6,
            'Casilla "Activar inmediatamente"',
            'Si marca esta casilla, el plato pasará a ser de inmediato la oferta activa en el Dashboard y en la recepción de pedidos.'
          ),
          createStep(
            7,
            'Guardar',
            'Haga clic en "Crear oferta".'
          ),

          createHeading2('Listado y Gestión de Ofertas:'),
          createParagraph(
            'En la pantalla verá dos bloques principales:'
          ),
          createBullet(
            'Ficha de la Oferta Activa',
            'Aparece en grande con borde verde. Solo puede existir UNA oferta activa a la vez. Muestra cuántos pedidos ha recibido y la opción de "Desactivar" si ya se cerró la jornada.'
          ),
          createBullet(
            'Catálogo e Historial de Ofertas',
            'Una lista con todas las ofertas registradas con sus fechas y precios. Puede hacer clic en "Activar" en cualquier oferta archivada para volver a venderla cuando lo desee.'
          ),

          // SECCIÓN 7: SECCIÓN DE CLIENTES
          createHeading1('7. Sección de Clientes: Directorio y Direcciones'),
          createParagraph(
            'La sección "Clientes" es su libreta de direcciones digital. Le ayuda a conocer a los clientes frecuentes y sus direcciones exactas para que las entregas nunca se pierdan.'
          ),

          createHeading2('¿Cómo se registra un cliente?'),
          createParagraph(
            'Existen dos maneras muy sencillas de registrar a un cliente:'
          ),
          createBullet(
            'Forma 1 (Automática al tomar un pedido)',
            'Cuando usted crea un pedido y el número de teléfono no existía, el sistema guarda automáticamente al cliente con su nombre y dirección. ¡No tiene que hacer doble trabajo!'
          ),
          createBullet(
            'Forma 2 (Directa en la sección Clientes)',
            'Vaya a la pestaña "Clientes" y haga clic en "Nuevo cliente". Complete el nombre, apellido, teléfono, sector residencial (ejemplo: "Los Prados 1"), manzana (block) y villa o casa. Luego haga clic en "Guardar cliente".'
          ),

          createHeading2('Búsqueda y consulta de historial:'),
          createParagraph(
            'En la casilla de búsqueda puede escribir el nombre o apellido del cliente, o su número de teléfono. Al hacer clic sobre cualquier cliente, podrá ver cuántos pedidos ha realizado en total y sus direcciones guardadas.'
          ),

          // SECCIÓN 8: CERRAR SESIÓN
          createHeading1('8. Cómo Cerrar Sesión de forma segura'),
          createParagraph(
            'Al terminar su turno de trabajo o si va a dejar desatendida la computadora o teléfono, siempre es recomendable cerrar la sesión para proteger la privacidad de los clientes.'
          ),
          createStep(
            1,
            'Localizar el botón en la cabecera',
            'En la barra superior de la pantalla, en el extremo derecho, verá su correo electrónico con un ícono de salida.'
          ),
          createStep(
            2,
            'Hacer clic en "Cerrar sesión"',
            'Pulse el botón. El sistema cerrará la sesión de forma inmediata y volverá a la pantalla de Login.'
          ),

          // SECCIÓN 9: CONSEJOS PRÁCTICOS
          createHeading1('9. Consejos prácticos para el día a día'),
          createBullet(
            'Números de teléfono de 10 dígitos',
            'Ingrese siempre los números celulares con sus 10 números completos (ejemplo: 0982286558). Esto garantiza que la búsqueda automática funcione a la perfección.'
          ),
          createBullet(
            'Ubicación detallada',
            'Recuerde que los repartidores necesitan el Sector, la Manzana y la Villa/Casa. Complete siempre estos tres datos para evitar demoras en la entrega.'
          ),
          createBullet(
            'Línea de tiempo de auditoría',
            'Si alguna vez tiene dudas sobre a qué hora salió un pedido o quién lo cambió de estado, abra el pedido haciendo clic sobre él y revise el bloque "Línea de tiempo". Allí queda grabada la hora exacta y el operador que realizó cada cambio.'
          ),
          createBullet(
            'Conexión a Internet',
            'Si nota que el internet de su local falló por unos segundos, el sistema le mostrará un aviso con un botón "Reintentar". Al restablecerse la conexión, presione el botón y continuará trabajando normalmente sin perder sus datos.'
          ),

          // PIE DE PÁGINA FINAL
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 400, after: 100 },
            children: [
              new TextRun({
                text: '— Fin del Manual de Usuario —',
                bold: true,
                size: 20,
                color: '9C4A28',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 100 },
            children: [
              new TextRun({
                text: 'Grazing Table · Sistema de Gestión de Pedidos · Versión 1.0 Operativa',
                italics: true,
                size: 18,
                color: '7A7269',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);

  // Guardar en /public para descarga directa desde web
  const publicDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const publicFilePath = path.join(publicDir, 'Manual_de_Usuario_Grazing_Table.docx');
  fs.writeFileSync(publicFilePath, buffer);
  console.log(`[Manual Docx] Archivo generado exitosamente en: ${publicFilePath}`);

  // Guardar también en la raíz del proyecto para acceso directo
  const rootFilePath = path.resolve(process.cwd(), 'Manual_de_Usuario_Grazing_Table.docx');
  fs.writeFileSync(rootFilePath, buffer);
  console.log(`[Manual Docx] Archivo generado exitosamente en: ${rootFilePath}`);
}

buildManual().catch((err) => {
  console.error('[Manual Docx] Error generando archivo docx:', err);
  process.exit(1);
});
