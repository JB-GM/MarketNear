export type LegalDoc = 'privacidad' | 'terminos';
export const PUBLIC_ORIGIN = 'https://marketnear.onrender.com';
/** Las políticas viven en la web pública; en pruebas internas el origen puede ser una IP local sin HTTPS. */
export function legalUrl(doc: LegalDoc, origin: string): string {
  const base = /^https:\/\/[^/]+\/?$/.test(origin) ? origin.replace(/\/+$/, '') : PUBLIC_ORIGIN;
  return base + '/#/' + doc;
}
export function reviewCountLabel(count: number) { return count + (count === 1 ? ' reseña' : ' reseñas'); }
export function starsLabel(rating: number) { const full = Math.max(0, Math.min(5, Math.round(rating))); return '★'.repeat(full) + '☆'.repeat(5 - full); }
