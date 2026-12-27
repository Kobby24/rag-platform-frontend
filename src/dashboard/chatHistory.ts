import type { ChatSource, ChatTurn } from '../api';

export type Exchange = { id: number; question: string; reply?: string; sources?: ChatSource[]; error?: string };

/** `cleared` holds the messages removed by "New chat", so that it can be undone. */
export type Chat = { exchanges: Exchange[]; cleared: Exchange[] | null };

export const emptyChat: Chat = { exchanges: [], cleared: null };

export function isWaiting({ exchanges }: Chat): boolean {
  const last = exchanges[exchanges.length - 1];
  return last !== undefined && last.reply === undefined && last.error === undefined;
}

// These match the limits on the server.
const MAX_TURNS = 10;
const MAX_LENGTH = 8000;

/** What the assistant should remember. Questions that got no answer are left out. */
export function toHistory(exchanges: Exchange[]): ChatTurn[] {
  return exchanges
    .flatMap(({ question, reply }): ChatTurn[] =>
      reply
        ? [
            { role: 'user', content: question.slice(0, MAX_LENGTH) },
            { role: 'assistant', content: reply.slice(0, MAX_LENGTH) },
          ]
        : [],
    )
    .slice(-MAX_TURNS);
}
