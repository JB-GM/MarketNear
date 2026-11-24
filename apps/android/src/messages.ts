import type { PublicMessage } from '@marketnear/shared';

export function mergeMessages(current: PublicMessage[], incoming: PublicMessage[], reset = false) {
  const rows = new Map((reset ? [] : current).map(message => [message.id, message]));
  for (const message of incoming) {
    const previous = rows.get(message.id);
    if (!previous || previous.updatedAt <= message.updatedAt) rows.set(message.id, message);
  }
  return [...rows.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)).slice(0, 300);
}
