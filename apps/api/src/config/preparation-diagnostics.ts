import { ConfigurationError } from './configuration-error.js';
export type PreparationStep = 'config' | 'connect' | 'prepare' | 'verify' | 'seed';
const labels: Record<PreparationStep, string> = { config: 'configuración', connect: 'conexión a MongoDB', prepare: 'creación de colecciones e índices', verify: 'verificación de índices', seed: 'catálogo de zonas' };
export function preparationFailure(error: unknown, step: PreparationStep): string {
  const prefix = 'Preparación MongoDB fallida en ' + labels[step] + '. ';
  if (error instanceof ConfigurationError) return prefix + error.message;
  const entry = error && typeof error === 'object' ? error as { code?: unknown; name?: unknown; message?: unknown; cause?: { code?: unknown } } : {};
  const code = entry.code ?? entry.cause?.code;
  if (code === 18 || typeof entry.message === 'string' && /bad auth|authentication failed/i.test(entry.message)) return prefix + 'Autenticación rechazada. Revisar usuario de base de datos de Atlas, contraseña, codificación de caracteres y authSource en MONGODB_URI.';
  if (code === 13) return prefix + 'Permisos insuficientes. El usuario necesita permisos para leer, escribir y crear colecciones e índices en la base de aplicación.';
  if (code === 11000) return prefix + 'Datos duplicados impiden crear un índice único. Revisar los datos existentes; no se borró ni reinició la base.';
  if (code === 85 || code === 86) return prefix + 'Conflicto con un índice existente. Revisar su definición y planificar la corrección sin borrar datos.';
  if (['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ETIMEDOUT', 'ETIMEOUT', 'ECONNRESET'].includes(String(code)) || ['MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError'].includes(String(entry.name))) return prefix + 'No se pudo establecer conexión. Revisar hostname/DNS, estado del clúster y que Atlas permita TODOS los rangos de salida de Render.';
  if (['MongoParseError', 'MongoInvalidArgumentError'].includes(String(entry.name))) return prefix + 'Cadena de conexión inválida. Revisar MONGODB_URI, nombre de base, opciones y caracteres especiales codificados.';
  return prefix + 'Revisar la disponibilidad y los permisos de MongoDB para esta etapa. No se muestran credenciales ni errores internos.';
}
