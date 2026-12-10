import { objectIdSchema } from '@marketnear/shared';
export type Route = { name: 'feed' | 'profile' | 'create' | 'mine' | 'chats' | 'settings' | 'privacy' | 'terms' | 'missing' }
  | { name: 'listing' | 'edit' | 'chat' | 'reviews'; id: string };
export function parseRoute(hash: string): Route {
  const parts = hash.split('?')[0]!.replace(/^#\/?/, '').split('/');
  const [part, id] = parts;
  const simple = { '': 'feed', explorar: 'feed', perfil: 'profile', publicar: 'create', 'mis-publicaciones': 'mine', chats: 'chats', ajustes: 'settings', privacidad: 'privacy', terminos: 'terms' } as const;
  if (parts.length === 1 && part !== undefined && Object.hasOwn(simple, part)) return { name: simple[part as keyof typeof simple] };
  const detail = { publicaciones: 'listing', editar: 'edit', chat: 'chat', resenas: 'reviews' } as const;
  if (parts.length === 2 && part && Object.hasOwn(detail, part) && objectIdSchema.safeParse(id).success) {
    return { name: detail[part as keyof typeof detail], id: id! };
  }
  return { name: 'missing' };
}
export function navigate(path: string) { window.location.hash = '/' + path; }
