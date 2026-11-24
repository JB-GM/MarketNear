import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';
import type { Request, Response } from 'express';
import { imagePathSchema, imageUploadMetadataSchema, MAX_IMAGE_BYTES, MAX_LISTING_IMAGES } from '@marketnear/shared';
import { AppError } from '../../middleware/error.js';

export const defaultUploadRoot = fileURLToPath(new URL('../../../var', import.meta.url));
const maxBytes = MAX_IMAGE_BYTES;
export class ImageStorage {
  readonly publicDirectory: string;
  private readonly staging: string;
  private active = 0;
  constructor(root: string = defaultUploadRoot) {
    this.publicDirectory = resolve(root, 'published');
    this.staging = resolve(root, 'staging');
  }
  async removePublished(images: readonly string[]): Promise<void> {
    for (const image of images) {
      if (!imagePathSchema.safeParse(image).success) continue;
      try { await rm(join(this.publicDirectory, basename(image)), { force: true }); }
      catch { console.warn('No se pudo limpiar una imagen retirada.'); }
    }
  }
  async ingest(req: Request, res: Response): Promise<string[]> {
    if (this.active >= 2) throw new AppError(503, 'UPLOAD_BUSY', 'Intenta subir las imágenes de nuevo en unos segundos.');
    this.active++;
    let directory: string | undefined;
    const published: string[] = [];
    try {
      await Promise.all([mkdir(this.staging, { recursive: true }), mkdir(this.publicDirectory, { recursive: true })]);
      directory = await mkdtemp(join(this.staging, 'upload-'));
      const parser = multer({
        storage: multer.diskStorage({
          destination: directory,
          filename: (_request, _file, callback) => callback(null, randomUUID()),
        }),
        limits: { fileSize: maxBytes, files: MAX_LISTING_IMAGES, fields: 0, parts: MAX_LISTING_IMAGES + 1, fieldNameSize: 100 },
      }).array('images', MAX_LISTING_IMAGES);
      try {
        await new Promise<void>((done, reject) => parser(req, res, error => error ? reject(error) : done()));
      } catch (error) {
        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
          throw new AppError(413, 'IMAGE_TOO_LARGE', 'Cada imagen debe pesar como máximo 2 MiB.');
        }
        throw new AppError(400, 'INVALID_INPUT', 'Envía de una a tres imágenes bajo el campo images.');
      }
      if (!Array.isArray(req.files) || req.files.length === 0) {
        throw new AppError(400, 'INVALID_INPUT', 'Envía al menos una imagen.');
      }
      if (!imageUploadMetadataSchema.safeParse(req.files.map(file => ({ fieldname: file.fieldname, size: file.size }))).success) {
        throw new AppError(400, 'INVALID_INPUT', 'Archivos de imagen inválidos.');
      }
      for (const file of req.files) {
        let buffer: Buffer;
        try {
          // Leer un solo original acotado evita que libvips mantenga el archivo abierto en Windows.
          const input = await readFile(file.path);
          const detected = await fileTypeFromBuffer(input);
          if (!detected || !['image/jpeg', 'image/png', 'image/webp'].includes(detected.mime)) throw new Error();
          const pipeline = sharp(input, { limitInputPixels: 16_000_000, failOn: 'warning' });
          const metadata = await pipeline.metadata();
          if (!['jpeg', 'png', 'webp'].includes(metadata.format) || (metadata.pages ?? 1) !== 1) throw new Error();
          buffer = await pipeline.rotate().resize({
            width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true,
          }).webp({ quality: 85 }).toBuffer();
        } catch { throw new AppError(415, 'INVALID_IMAGE', 'Solo se admiten imágenes JPG, PNG o WebP estáticas y válidas.'); }
        if (buffer.length > maxBytes) throw new AppError(413, 'IMAGE_TOO_LARGE', 'La imagen procesada supera 2 MiB.');
        const name = randomUUID() + '.webp';
        const image = '/uploads/' + name;
        const destination = join(this.publicDirectory, name);
        try { await writeFile(destination, buffer, { flag: 'wx' }); }
        catch (error) {
          // EEXIST significa que no creamos ese archivo; nunca borrar un archivo preexistente.
          if (!(typeof error === 'object' && error !== null && 'code' in error && error.code === 'EEXIST')) {
            await rm(destination, { force: true }).catch(() => {});
          }
          throw error;
        }
        published.push(image);
      }
      return published;
    } catch (error) {
      await this.removePublished(published);
      throw error;
    } finally {
      if (directory) {
        const target = resolve(directory);
        // Solo eliminar un temporal generado como hijo inmediato del directorio privado.
        if (dirname(target) !== this.staging || !basename(target).startsWith('upload-')) {
          this.active--;
          throw new Error('Directorio temporal inválido.');
        }
        await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {
          console.warn('No se pudo limpiar un temporal de imágenes.');
        });
      }
      this.active--;
    }
  }
}

