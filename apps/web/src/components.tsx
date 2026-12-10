import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ApiError } from './lib/api.js';
export type IconName = 'leaf' | 'search' | 'grid' | 'chat' | 'plus' | 'user' | 'pin' | 'arrow' | 'bag' | 'image' | 'check' | 'star' | 'exit' | 'sliders' | 'send' | 'list' | 'home' | 'monitor' | 'shirt' | 'car' | 'food' | 'tools';
const paths: Record<IconName, ReactNode> = {
  list: <><path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/></>,
  home: <><path d="m3 10 9-7 9 7v11H3V10Z"/><path d="M9 21v-8h6v8"/></>,
  monitor: <><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/></>,
  shirt: <path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c-1 4-7 4-8 0Z"/>,
  car: <><path d="m4 10 2-6h12l2 6M3 17v-7h18v7H3Zm2 0v3m14-3v3M6 13h2m8 0h2"/></>,
  food: <><path d="M5 3v7m3-7v7m-6-7v7c0 4 6 4 6 0M5 13v8M19 3c-6 3-6 10 0 10v8V3Z"/></>,
  tools: <><path d="m14 6 4 4 4-4a7 7 0 0 1-9 9l-7 7-4-4 7-7a7 7 0 0 1 9-9l-4 4Z"/></>,
  leaf: <><path d="M20 3C7 2 2 9 5 16c7 3 14-2 15-13Z"/><path d="m4 21 11-12"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
  chat: <path d="M21 11a9 9 0 0 1-9 9H4l-2 2V11a9 9 0 0 1 19 0Z"/>,
  plus: <path d="M12 4v16M4 12h16"/>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></>,
  pin: <><path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Z"/><circle cx="12" cy="9" r="2"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  bag: <><rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><path d="m3 17 6-6 5 5 3-3 4 4"/></>,
  check: <path d="m5 12 4 4L20 5"/>,
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>,
  exit: <><path d="M10 3H4v18h6M9 12h12m-5-5 5 5-5 5"/></>,
  sliders: <><path d="M4 5h16M4 12h16M4 19h16"/><circle cx="8" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="19" r="2"/></>,
  send: <path d="m22 2-7 20-4-9-9-4 20-7ZM11 13l5-5"/>,
};
export function Icon({ name, size = 20, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
const brandLogo = new URL('./assets/brand.png', import.meta.url).href;
export function Brand() { return <span className="brand"><span className="brand-mark"><img src={brandLogo} alt=""/></span>Market<span>Near</span></span>; }
export function Feedback({ error = '', success = '' }: { error?: string; success?: string }) {
  return <>{error && <p className="feedback error" role="alert">{error}</p>}{success && <p className="feedback success" role="status"><Icon name="check"/>{success}</p>}</>;
}
export function Loading({ label = 'Cargando…' }: { label?: string }) { return <div className="loading" role="status"><span className="spinner"/>{label}</div>; }
export function LoadError({ error, retry }: { error: string; retry: () => void }) {
  return <div className="empty"><Icon name="sliders" size={32}/><h2>No pudimos cargar esto</h2><Feedback error={error}/><button className="button secondary" onClick={retry}>Volver a intentar</button></div>;
}
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><span className="empty-icon"><Icon name="leaf" size={30}/></span><h2>{title}</h2><p>{children}</p>{action}</div>;
}
export function PageHeading({ eyebrow, title, children, action }: { eyebrow: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p className="subtle">{children}</p>}</div>{action}</div>;
}
export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); const id = useId();
  useEffect(() => {
    const dialog = ref.current; const previous = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { dialog?.close(); previous?.focus(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="dialog-head"><h2 id={id}>{title}</h2><button className="icon-button" aria-label="Cerrar diálogo" onClick={onClose}>×</button></div>{children}
  </dialog>;
}
export function Confirm({ title, text, label, busy, error, onCancel, onConfirm }: {
  title: string; text: string; label: string; busy: boolean; error: string; onCancel: () => void; onConfirm: () => void;
}) {
  return <Modal title={title} onClose={onCancel}><p className="subtle">{text}</p><Feedback error={error}/><div className="actions"><button className="button secondary" disabled={busy} onClick={onCancel}>Cancelar</button><button className="button danger" disabled={busy} onClick={onConfirm}>{busy ? 'Guardando…' : label}</button></div></Modal>;
}
export const formatPrice = (price: number | null) => price === null ? 'A convenir' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 }).format(price);
export const formatDate = (date: string) => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(new Date(date));
export const labels: Record<string, string> = { hogar: 'Hogar', tecnologia: 'Tecnología', ropa: 'Ropa', vehiculos: 'Vehículos', alimentos: 'Alimentos', servicios: 'Servicios', otros: 'Otros', articulo: 'Artículo', servicio: 'Servicio', spam: 'Spam', fraude: 'Fraude', contenido_inapropiado: 'Contenido inapropiado', otro: 'Otro motivo' };
export function isConflict(error: unknown) { return error instanceof ApiError && error.code === 'REVIEW_EXISTS'; }
