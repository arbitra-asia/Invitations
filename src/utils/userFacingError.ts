const MESSAGES: Record<string, string> = {
  'auth/wrong-password': "That email and password don't match.",
  'auth/invalid-credential': "That email and password don't match.",
  'auth/invalid-login-credentials': "That email and password don't match.",
  'auth/user-not-found': "That email and password don't match.",
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-email': 'Enter your email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
  'auth/credential-already-in-use': 'That sign-in is already linked to another account.',
  'auth/account-exists-with-different-credential': 'That email already uses a different sign-in method. Try Google, or the password you set before.',
  'auth/weak-password': 'Use a password of at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment, then try again.',
  'auth/network-request-failed': "We couldn't reach the server. Check your connection and try again.",
  'auth/operation-not-allowed': "Email sign-in isn't available yet. Continue with Google.",
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Sign-in was cancelled.',
  'auth/popup-blocked': 'The sign-in window was blocked. Allow pop-ups and try again.',
  'auth/user-disabled': 'This account is paused. Contact Arbitra if you need it opened again.',
  'auth/expired-action-code': 'That reset link expired. Request a new one from Sign in.',
  'auth/invalid-action-code': 'That reset link is no longer valid. Request a new one from Sign in.',
  'auth/requires-recent-login': 'Sign in again, then retry that action.',
  'auth/internal-error': "Sign-in didn't complete. Try again.",
  'permission-denied': 'That could not be saved for this account. Sign in again and retry.',
  unauthenticated: 'Sign in again, then retry.',
  unavailable: "We couldn't reach the server. Check your connection and try again.",
  'not-found': 'That is no longer available.',
  'already-exists': 'That already exists. Try a different one.',
  'resource-exhausted': "That's over the limit right now. Try again in a moment.",
  'deadline-exceeded': 'That took too long. Try again.',
  aborted: 'That was interrupted. Try again.',
  cancelled: 'That was cancelled.',
  'failed-precondition': "That can't be done yet. Check the details and try again.",
  'invalid-argument': 'Check the details and try again.',
  'storage/unauthorized': "You don't have permission to upload that.",
  'storage/unauthenticated': 'Sign in again, then retry the upload.',
  'storage/canceled': 'The upload was cancelled.',
  'storage/retry-limit-exceeded': "The upload didn't finish. Check your connection and try again.",
  'storage/quota-exceeded': 'Storage is full right now. Try a smaller photo.',
  'storage/invalid-checksum': "That file didn't upload cleanly. Try again.",
  'storage/object-not-found': 'That file is no longer available.',
};

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return '';
}

function unwrap(error: unknown): unknown {
  const message = rawMessage(error).trim();
  if (!message.startsWith('{')) return error;
  try {
    const parsed = JSON.parse(message) as { error?: unknown };
    if (typeof parsed.error === 'string' && parsed.error.trim()) return new Error(parsed.error);
  } catch {
    return error;
  }
  return error;
}

function codeOf(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim()) return code.trim();
  }
  const message = rawMessage(error);
  const parenthetical = message.match(/\(((?:auth|storage)\/[a-z0-9-]+)\)/i);
  if (parenthetical) return parenthetical[1].toLowerCase();
  const inline = message.match(/\b((?:auth|storage)\/[a-z0-9-]+)\b/i);
  if (inline) return inline[1].toLowerCase();
  const firestore = message.match(
    /\b(permission-denied|unauthenticated|unavailable|not-found|already-exists|resource-exhausted|deadline-exceeded|failed-precondition|invalid-argument|aborted|cancelled)\b/i
  );
  if (firestore) return firestore[1].toLowerCase();
  if (/missing or insufficient permissions/i.test(message)) return 'permission-denied';
  if (/client is offline|network request failed|failed to fetch/i.test(message)) return 'unavailable';
  return '';
}

function isTechnical(message: string): boolean {
  return (
    message.startsWith('{') ||
    message.length > 180 ||
    /firebase/i.test(message) ||
    /\b(?:auth|storage|firestore)\//i.test(message) ||
    /permission-denied|PERMISSION_DENIED|unauthenticated|FirestoreError|FirebaseError/i.test(message)
  );
}

export function userFacingError(error: unknown, fallback: string): string {
  const unwrapped = unwrap(error);
  const code = codeOf(unwrapped);
  if (MESSAGES[code]) return MESSAGES[code];
  const message = rawMessage(unwrapped).trim();
  if (message && !isTechnical(message)) return message;
  return fallback;
}
