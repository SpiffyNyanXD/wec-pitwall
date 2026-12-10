import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_REQUIREMENTS_TEXT =
  'At least 8 characters, including at least one letter and one number.';

export const signupPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

export const loginPasswordSchema = z
  .string()
  .min(1, 'Please enter your password.');

export function validateNewPassword(password: string): string | null {
  const result = signupPasswordSchema.safeParse(password);
  if (result.success) {
    return null;
  }
  return result.error.errors[0]?.message ?? PASSWORD_REQUIREMENTS_TEXT;
}

export interface AuthErrorLike {
  message?: string;
  code?: string;
  reasons?: string[];
}

interface AuthErrorRule {
  codes?: readonly string[];
  reasons?: readonly string[];
  substrings: readonly string[];
  message: string;
}

const AUTH_PASSWORD_ERROR_RULES: readonly AuthErrorRule[] = [
  {
    reasons: ['pwned'],
    substrings: [
      'pwned',
      'leaked',
      'data breach',
      'compromised',
      'known to be weak',
      'easy to guess',
      'haveibeenpwned',
    ],
    message:
      'This password has appeared in a known data breach. Please choose a different, stronger password.',
  },
  {
    codes: ['weak_password'],
    substrings: [
      'weak password',
      'password should contain',
      'password should be at least',
      'password does not meet',
    ],
    message:
      'Password does not meet security requirements. Use at least 8 characters with at least one letter and one number.',
  },
  {
    codes: ['same_password'],
    substrings: ['different from the old password', 'same password'],
    message: 'New password must be different from your current password.',
  },
  {
    codes: ['reauthentication_needed'],
    substrings: ['reauthentication'],
    message: 'Please verify your identity again before updating your password.',
  },
  {
    codes: ['session_not_found'],
    substrings: [
      'auth session missing',
      'session expired',
      'jwt expired',
      'invalid refresh token',
    ],
    message:
      'Your recovery link has expired or is invalid. Please request a new password reset email.',
  },
];

interface NormalizedAuthError {
  rawMessage: string;
  lowerMessage: string;
  code: string;
  reasons: string[];
}

function normalizeAuthError(
  error: AuthErrorLike | string | null | undefined,
): NormalizedAuthError {
  if (typeof error === 'string') {
    return {
      rawMessage: error,
      lowerMessage: error.toLowerCase(),
      code: '',
      reasons: [],
    };
  }
  const rawMessage = error?.message ?? '';
  const code = error?.code?.toLowerCase() ?? '';
  const reasons = Array.isArray(error?.reasons)
    ? error.reasons.map((r) => r.toLowerCase())
    : [];
  return {
    rawMessage,
    lowerMessage: rawMessage.toLowerCase(),
    code,
    reasons,
  };
}

function matchesAuthErrorRule(
  rule: AuthErrorRule,
  normalized: NormalizedAuthError,
): boolean {
  if (rule.codes?.includes(normalized.code)) {
    return true;
  }
  if (rule.reasons?.some((reason) => normalized.reasons.includes(reason))) {
    return true;
  }
  return rule.substrings.some((substring) =>
    normalized.lowerMessage.includes(substring),
  );
}

export function mapAuthPasswordError(
  error: AuthErrorLike | string | null | undefined,
): string {
  const normalized = normalizeAuthError(error);
  const matchedRule = AUTH_PASSWORD_ERROR_RULES.find((rule) =>
    matchesAuthErrorRule(rule, normalized),
  );
  if (matchedRule) {
    return matchedRule.message;
  }

  const trimmed = normalized.rawMessage.trim();
  return trimmed || 'Unable to process password request. Please try again.';
}
