import { expect, test } from 'vitest';
import { parseEmailLink } from './emailLink';

test('ordinary page links are not email links', () => {
  expect(parseEmailLink('')).toBeNull();
  expect(parseEmailLink('#security')).toBeNull();
});

test('a reset link carries the login needed to set a new password', () => {
  expect(parseEmailLink('#access_token=a&refresh_token=r&type=recovery')).toEqual({
    kind: 'reset',
    session: { accessToken: 'a', refreshToken: 'r' },
  });
});

test('a verification link does not hand over a login', () => {
  expect(parseEmailLink('#access_token=a&refresh_token=r&type=signup')).toEqual({ kind: 'verified' });
});

test('an expired link explains itself', () => {
  const hash = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired';
  expect(parseEmailLink(hash)).toEqual({ kind: 'error', message: 'Email link is invalid or has expired' });
});
