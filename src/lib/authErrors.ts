export interface AuthErrorLike {
  message?: string | null;
  code?: string | null;
  status?: number | null;
}

export interface AuthOutcome {
  status: 'success' | 'error';
  message: string;
}

export const AUTH_UNAVAILABLE_MESSAGE =
  'Authentication is currently unavailable. Please try again later.';

export const SIGNUP_CONFIRMATION_MESSAGE =
  'If an account can be created with this email, please check your inbox to verify your account.';

export const PASSWORD_RESET_CONFIRMATION_MESSAGE =
  'If an account exists for this email, a password reset link has been sent.';

const RATE_LIMIT_MESSAGE =
  'Too many attempts. Please wait a moment and try again.';

function normalizeErrorText(error: AuthErrorLike): { message: string; code: string; status: number | null } {
  return {
    message: (error.message ?? '').toLowerCase(),
    code: (error.code ?? '').toLowerCase(),
    status: error.status ?? null,
  };
}

function isRateLimitError(message: string, code: string, status: number | null): boolean {
  return (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  );
}

function isServiceUnavailableError(message: string): boolean {
  return (
    message.includes('supabase is not initialized') ||
    message.includes('supabase is not configured')
  );
}

export function getLoginErrorMessage(error: AuthErrorLike | null | undefined): string {
  if (!error) {
    return 'Unable to sign in right now. Please try again.';
  }

  const { message, code, status } = normalizeErrorText(error);

  if (isServiceUnavailableError(message)) {
    return AUTH_UNAVAILABLE_MESSAGE;
  }

  if (isRateLimitError(message, code, status)) {
    return RATE_LIMIT_MESSAGE;
  }

  if (
    code === 'invalid_credentials' ||
    code === 'email_not_confirmed' ||
    message.includes('invalid login credentials') ||
    message.includes('invalid credentials') ||
    message.includes('email not confirmed')
  ) {
    return 'Invalid email or password.';
  }

  return 'Unable to sign in right now. Please try again.';
}

export function getSignUpOutcome(error: AuthErrorLike | null | undefined): AuthOutcome {
  if (!error) {
    return {
      status: 'success',
      message: SIGNUP_CONFIRMATION_MESSAGE,
    };
  }

  const { message, code, status } = normalizeErrorText(error);

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('user_already_exists')
  ) {
    return {
      status: 'success',
      message: SIGNUP_CONFIRMATION_MESSAGE,
    };
  }

  if (isServiceUnavailableError(message)) {
    return {
      status: 'error',
      message: AUTH_UNAVAILABLE_MESSAGE,
    };
  }

  if (isRateLimitError(message, code, status)) {
    return {
      status: 'error',
      message: RATE_LIMIT_MESSAGE,
    };
  }

  if (code === 'weak_password' || message.includes('weak password')) {
    return {
      status: 'error',
      message: 'Password does not meet security requirements. Please choose a stronger password.',
    };
  }

  return {
    status: 'error',
    message: 'Unable to create account right now. Please try again.',
  };
}

export function getPasswordResetOutcome(error: AuthErrorLike | null | undefined): AuthOutcome {
  if (!error) {
    return {
      status: 'success',
      message: PASSWORD_RESET_CONFIRMATION_MESSAGE,
    };
  }

  const { message, code, status } = normalizeErrorText(error);

  if (code === 'user_not_found' || message.includes('user not found')) {
    return {
      status: 'success',
      message: PASSWORD_RESET_CONFIRMATION_MESSAGE,
    };
  }

  if (isServiceUnavailableError(message)) {
    return {
      status: 'error',
      message: AUTH_UNAVAILABLE_MESSAGE,
    };
  }

  if (isRateLimitError(message, code, status)) {
    return {
      status: 'error',
      message: RATE_LIMIT_MESSAGE,
    };
  }

  return {
    status: 'error',
    message: 'Unable to send password reset email right now. Please try again.',
  };
}
