import type { Store, Options } from 'express-rate-limit';
export class ClockStore implements Store {
  readonly localKeys = true;
  private hits = new Map<string, { totalHits: number; resetTime: Date }>();
  private windowMs = 60_000;
  private readonly timer;
  constructor(private readonly now: () => number) {
    this.timer = setInterval(() => this.purge(), 60_000);
    this.timer.unref();
  }
  init(options: Options) { this.windowMs = options.windowMs; }
  private purge() {
    for (const [key, value] of this.hits) if (value.resetTime.getTime() <= this.now()) this.hits.delete(key);
  }
  increment(key: string) {
    let hit = this.hits.get(key);
    if (!hit || hit.resetTime.getTime() <= this.now()) {
      hit = { totalHits: 0, resetTime: new Date(this.now() + this.windowMs) };
      this.hits.set(key, hit);
    }
    hit.totalHits++;
    return { ...hit };
  }
  decrement(key: string) { const hit = this.hits.get(key); if (hit) hit.totalHits = Math.max(0, hit.totalHits - 1); }
  resetKey(key: string) { this.hits.delete(key); }
  resetAll() { this.hits.clear(); }
  shutdown() { clearInterval(this.timer); this.hits.clear(); }
}

