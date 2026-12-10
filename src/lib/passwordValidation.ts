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

export function mapAuthPasswordError(
  error: AuthErrorLike | string | null | undefined,
): string {
  const rawMessage =
    typeof error === 'string' ? error : error?.message ?? '';
  const code =
    typeof error === 'object' && error !== null ? error.code?.toLowerCase() ?? '' : '';
  const reasons =
    typeof error === 'object' && error !== null && Array.isArray(error.reasons)
      ? error.reasons.map((r) => r.toLowerCase())
      : [];
  const lowerMessage = rawMessage.toLowerCase();

  if (
    reasons.includes('pwned') ||
    lowerMessage.includes('pwned') ||
    lowerMessage.includes('leaked') ||
    lowerMessage.includes('data breach') ||
    lowerMessage.includes('compromised') ||
    lowerMessage.includes('known to be weak') ||
    lowerMessage.includes('easy to guess') ||
    lowerMessage.includes('haveibeenpwned')
  ) {
    return 'This password has appeared in a known data breach. Please choose a different, stronger password.';
  }

  if (
    code === 'weak_password' ||
    lowerMessage.includes('weak password') ||
    lowerMessage.includes('password should contain') ||
    lowerMessage.includes('password should be at least') ||
    lowerMessage.includes('password does not meet')
  ) {
    return 'Password does not meet security requirements. Use at least 8 characters with at least one letter and one number.';
  }

  if (
    code === 'same_password' ||
    lowerMessage.includes('different from the old password') ||
    lowerMessage.includes('same password')
  ) {
    return 'New password must be different from your current password.';
  }

  if (
    code === 'reauthentication_needed' ||
    lowerMessage.includes('reauthentication')
  ) {
    return 'Please verify your identity again before updating your password.';
  }

  if (
    code === 'session_not_found' ||
    lowerMessage.includes('auth session missing') ||
    lowerMessage.includes('session expired') ||
    lowerMessage.includes('jwt expired') ||
    lowerMessage.includes('invalid refresh token')
  ) {
    return 'Your recovery link has expired or is invalid. Please request a new password reset email.';
  }

  const trimmed = rawMessage.trim();
  return trimmed || 'Unable to process password request. Please try again.';
}
