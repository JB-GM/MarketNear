import { randomUUID } from 'node:crypto';
import {
  publicMessageSchema, CHAT_POLL_INTERVAL_MS, type PublicMessage, type PublicUser,
  type SendMessage, type MessagesQuery,
} from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import type { InteractionsService } from '../interactions/interactions.service.js';
import type { MessageRecord } from './message.model.js';
import { ConversationQueue } from './conversation-queue.js';
import { AppError } from '../../middleware/error.js';

const unavailable = () => new AppError(404, 'MESSAGE_NOT_FOUND', 'Mensaje no disponible.');
function serializeMessage(row: MessageRecord): PublicMessage {
  return publicMessageSchema.parse({
    id: row._id.toString(), interactionId: row.interactionId.toString(),
    senderId: row.senderId.toString(), text: row.deletedAt ? null : row.text,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  });
}
export class MessagesService {
  private readonly queue = new ConversationQueue();
  private readonly epoch = randomUUID();
  constructor(
    private readonly models: Models, private readonly interactions: InteractionsService,
    private readonly now: () => number,
  ) {}
  private async nextChange(interactionId: string): Promise<Date> {
    // Solo llamar dentro de la cola, después del commit de la operación anterior.
    const last = await this.models.Message.findOne({ interactionId })
      .sort({ updatedAt: -1, _id: -1 }).select({ updatedAt: 1 }).lean();
    return new Date(Math.max(this.now(), (last?.updatedAt.getTime() ?? -1) + 1));
  }
  async send(user: PublicUser, interactionId: string, input: SendMessage) {
    return this.queue.run(interactionId, async () => {
      await this.interactions.participant(user, interactionId);
      const changedAt = await this.nextChange(interactionId);
      const row = await this.models.Message.create({
        interactionId, senderId: user.id, text: input.text,
        createdAt: changedAt, updatedAt: changedAt,
      });
      return serializeMessage(row.toObject());
    });
  }
  async list(user: PublicUser, interactionId: string, query: MessagesQuery) {
    return this.queue.run(interactionId, async () => {
      await this.interactions.participant(user, interactionId);
      const reset = query.epoch !== undefined && query.epoch !== this.epoch;
      const after = reset ? undefined : query.after;
      const rows = await this.models.Message.find({
        interactionId, ...(after ? { updatedAt: { $gt: new Date(after) } } : {}),
      }).select('+text').sort({ updatedAt: 1, _id: 1 }).limit(query.limit + 1).lean();
      const hasMore = rows.length > query.limit;
      const page = rows.slice(0, query.limit);
      return {
        messages: page.map(serializeMessage),
        nextAfter: page.at(-1)?.updatedAt.toISOString() ?? after ?? null,
        hasMore, epoch: this.epoch, reset, pollIntervalMs: CHAT_POLL_INTERVAL_MS,
      };
    });
  }
  async remove(user: PublicUser, id: string): Promise<void> {
    const found = await this.models.Message.findById(id).select({ interactionId: 1 }).lean();
    if (!found) throw unavailable();
    const interactionId = found.interactionId.toString();
    return this.queue.run(interactionId, async () => {
      await this.interactions.participant(user, interactionId);
      const row = await this.models.Message.findOne({ _id: id, interactionId }).lean();
      if (!row) throw unavailable();
      if (row.senderId.toString() !== user.id) throw new AppError(403, 'FORBIDDEN', 'Solo el autor puede retirar el mensaje.');
      if (row.deletedAt) return;
      const changedAt = await this.nextChange(interactionId);
      const result = await this.models.Message.updateOne(
        { _id: row._id, senderId: user.id, deletedAt: null },
        { $set: { text: null, deletedAt: changedAt, updatedAt: changedAt } },
        { runValidators: true },
      );
      if (result.modifiedCount !== 1) throw unavailable();
    });
  }
}

