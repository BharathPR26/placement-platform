import express from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export const maxFileBytes = Math.min(env.CERT_MAX_BYTES, 5242880);
const read = express.raw({ type: 'multipart/form-data', limit: maxFileBytes + 16384, inflate: false });

export function certificateUpload(req, res, next) {
  read(req, res, async error => {
    if (error) return next(new AppError(error.status === 413 ? 'FILE_TOO_LARGE' : 'VALIDATION_ERROR', 'Invalid upload size or encoding'));
    try {
      if (!Buffer.isBuffer(req.body)) throw new Error();
      const form = await new Response(req.body, { headers: { 'Content-Type': req.headers['content-type'] } }).formData();
      const file = form.get('file');
      if (!file || typeof file === 'string' || !file.size) throw new Error();
      if (file.size > maxFileBytes) return next(new AppError('FILE_TOO_LARGE', 'Certificate exceeds the size limit'));
      const fields = {};
      for (const [key, value] of form) {
        if (form.getAll(key).length !== 1) throw new Error();
        if (key === 'file') continue;
        if (typeof value !== 'string' || !['title', 'certificate_type'].includes(key)) throw new Error();
        fields[key] = value;
      }
      req.file = file;
      req.body = fields;
      return next();
    } catch {
      return next(new AppError('VALIDATION_ERROR', 'Submit one certificate file, title and certificate type'));
    }
  });
}
