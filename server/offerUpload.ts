import express, { type RequestHandler } from 'express';
import { decode } from 'jpeg-js';

const maxBytes = 4 * 1024 * 1024;
const readBody = express.raw({ type: 'multipart/form-data', limit: maxBytes + 64 * 1024 });

export const parseOfferUpload: RequestHandler = (req, res, next) => {
  const reject = (status: number, message: string) =>
    res.status(status).json({ success: false, data: null, error: { message } });

  if (!req.is('multipart/form-data')) {
    if (req.path.endsWith('/with-image')) return reject(415, 'Envía la oferta como multipart/form-data.');
    return next();
  }

  readBody(req, res, async err => {
    if (err) return reject(err.status === 413 ? 413 : 400, 'No se pudo leer la imagen. Máximo 4 MB.');
    try {
      const form = await new Response(req.body, {
        headers: { 'Content-Type': req.get('Content-Type')! },
      }).formData();
      const file = form.get('image');
      if (!file || typeof file === 'string' || form.getAll('image').length !== 1 ||
          [...form.values()].filter(v => typeof v !== 'string').length !== 1) {
        return reject(400, 'Selecciona una sola imagen en el campo image.');
      }
      if (file.size > maxBytes) return reject(413, 'La imagen supera los 4 MB.');
      if (!/\.jpe?g$/i.test(file.name) || file.type !== 'image/jpeg') {
        return reject(415, 'Solo se permiten imágenes .jpg o .jpeg.');
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      decode(bytes, { maxResolutionInMP: 24, maxMemoryUsageInMB: 256, tolerantDecoding: false, formatAsRGBA: false });
      form.delete('image');
      req.body = Object.fromEntries(form.entries());
      res.locals.offerImage = bytes;
    } catch {
      return reject(400, 'No se pudo abrir el JPEG. Verifica el archivo y que no supere 24 megapíxeles.');
    }
    next();
  });
};
