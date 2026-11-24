import type { z } from 'zod';
import { CHAT_POLL_INTERVAL_MS, type messagesResponseSchema, type PublicMessage } from '@marketnear/shared';
import { ApiError } from './api.js';
type Page = z.infer<typeof messagesResponseSchema>;
type Load = (path: string, signal: AbortSignal) => Promise<Page>;
export class ChatSync {
  private readonly controller = new AbortController();
  private stopped = false;
  private busy = false;
  private after: string | null = null;
  private epoch: string | undefined;
  private rows = new Map<string, PublicMessage>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private delay = CHAT_POLL_INTERVAL_MS;
  constructor(private readonly load: Load, private readonly id: string,
    private readonly update: (rows: PublicMessage[]) => void, private readonly error: (message: string) => void) {}
  private emit() { if (!this.stopped) this.update([...this.rows.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))); }
  merge(message: PublicMessage) {
    if (this.stopped) return;
    const existing = this.rows.get(message.id);
    if (!existing || existing.updatedAt <= message.updatedAt) this.rows.set(message.id, message);
    this.emit();
  }
  async poll() {
    if (this.stopped || this.busy) return;
    this.busy = true; this.delay = CHAT_POLL_INTERVAL_MS;
    try {
      let more = true;
      while (more && !this.stopped) {
        const query = new URLSearchParams({ limit: '100' });
        if (this.after) query.set('after', this.after);
        if (this.epoch) query.set('epoch', this.epoch);
        const page = await this.load('/interactions/' + this.id + '/messages?' + query, this.controller.signal);
        if (this.stopped) return;
        if (page.reset) this.rows.clear();
        for (const message of page.messages) {
          const old = this.rows.get(message.id);
          if (!old || old.updatedAt <= message.updatedAt) this.rows.set(message.id, message);
        }
        this.after = page.nextAfter; this.epoch = page.epoch; more = page.hasMore;
        this.emit(); this.error('');
      }
    } catch (error) {
      if (!this.stopped && !(error instanceof Error && error.name === 'AbortError')) {
        this.delay = error instanceof ApiError && error.status === 429 ? Math.max(CHAT_POLL_INTERVAL_MS, error.retryAfter * 1000) : CHAT_POLL_INTERVAL_MS;
        this.error(error instanceof Error ? error.message : 'No se pudo actualizar el chat.');
      }
    } finally { this.busy = false; }
  }
  start() {
    const tick = async () => {
      await this.poll();
      if (!this.stopped) this.timer = setTimeout(() => { void tick(); }, this.delay);
    };
    void tick();
  }
  stop() { this.stopped = true; this.controller.abort(); if (this.timer) clearTimeout(this.timer); }
}
