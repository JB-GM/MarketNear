// Serialización local por interacción. No es un lock distribuido.
export class ConversationQueue {
  private readonly tails = new Map<string, Promise<void>>();
  async run<T>(id: string, operation: () => Promise<T>): Promise<T> {
    const key = id.toLowerCase();
    const previous = this.tails.get(key) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    this.tails.set(key, gate);
    await previous;
    try { return await operation(); }
    finally {
      release();
      if (this.tails.get(key) === gate) this.tails.delete(key);
    }
  }
}

