import { expect, test } from 'vitest';
import { emptyChat, isWaiting, toHistory } from './chatHistory';

test('leaves out questions that failed or are still waiting', () => {
  const history = toHistory([
    { id: 1, question: 'one', reply: 'first' },
    { id: 2, question: 'two', error: 'busy' },
    { id: 3, question: 'three' },
  ]);
  expect(history).toEqual([
    { role: 'user', content: 'one' },
    { role: 'assistant', content: 'first' },
  ]);
});

test('stays within the limits the server accepts', () => {
  const long = Array.from({ length: 9 }, (_, id) => ({ id, question: `q${id}`, reply: 'x'.repeat(9000) }));
  const history = toHistory(long);
  expect(history).toHaveLength(10);
  expect(history[0]).toEqual({ role: 'user', content: 'q4' });
  expect(Math.max(...history.map((turn) => turn.content.length))).toBe(8000);
});

test('a chat waits only while its last question has no answer or error', () => {
  const chat = (last: object) => ({ exchanges: [{ id: 1, question: 'one', reply: 'first' }, { id: 2, question: 'two', ...last }], cleared: null });
  expect(isWaiting(emptyChat)).toBe(false);
  expect(isWaiting(chat({}))).toBe(true);
  expect(isWaiting(chat({ reply: '' }))).toBe(false);
  expect(isWaiting(chat({ error: 'busy' }))).toBe(false);
});
