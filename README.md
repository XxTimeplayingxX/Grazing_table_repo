# Grazing Table

## Desarrollo local

Usa Node.js 24 y npm. En una copia nueva, copia `.env.example` a `.env`.
Si ya existe `.env`, conserva el archivo y actualiza las variables necesarias.

- Configura `SUPABASE_SECRET_KEY` solo en el servidor. Nunca uses el prefijo `VITE_` para un secreto.
- El cliente conserva la URL y la clave pública del proyecto original. Para migrar, define `SUPABASE_URL` y `VITE_SUPABASE_URL` con la misma URL, y `VITE_SUPABASE_PUBLISHABLE_KEY` con la clave pública del nuevo proyecto.
- El acceso a los datos requiere un usuario de Supabase Auth y una fila en `profiles` con su `user_id` e `is_active = true`. Los perfiles activos pueden consultar las ofertas y sus portadas. Crear, editar, activar y desactivar ofertas requiere el rol ADMIN. Restringe la edición de perfiles desde Supabase.

```sh
npm ci
npm run dev
```

Abre http://localhost:3000. El servidor local monta Express y Vite juntos.
Para comprobar cambios, ejecuta `npm run lint`, `node --import tsx --test scripts/api-access.test.mjs` y `npm run build`.

## Vercel

1. Importa el repositorio desde GitHub. Usa la raíz del repositorio y el preset Vite. El archivo `vercel.json` configura npm, la salida `dist` y la función Express de `api/index.ts`.
2. En Settings > Environment Variables, configura `SUPABASE_SECRET_KEY` para producción. Usa credenciales separadas para pruebas. Guarda las variables antes del despliegue y vuelve a desplegar si cambian.
3. Abre `/api/health` y comprueba que `data.supabase.isConfigured` sea verdadero. Esto confirma que se inicializó el cliente. Comprueba la conexión iniciando sesión con un perfil activo y consultando pedidos.

Si una clave privada aparece en Git, genera otra en Supabase, actualiza los entornos que la usan y revoca la anterior. No envíes archivos de entorno a GitHub.

## Referencia de API y pruebas

- [Colección Postman](Grazing-Table.postman_collection.json): Express, Supabase Data API, RPC v2 y Storage.
- [Documentación técnica de endpoints](DOCUMENTACION_API.md): contratos, auditoría de rutas y reglas de negocio.
- [Referencia HTML navegable](DOCUMENTACION_API.html): descargar y abrir localmente.

Las escrituras están deshabilitadas por defecto; usa un entorno de pruebas, JWT de usuario y clave publicable. La integración del frontend con v2 aún está pendiente.

## Manual de usuario

- [Manual de usuario y evolución (HTML)](manual-de-usuario/index.html): guía de operación, modelo V2, pagos, próximas integraciones y propuesta de WhatsApp. Descargar y abrir en el navegador; incluye navegación responsive e impresión a PDF.
