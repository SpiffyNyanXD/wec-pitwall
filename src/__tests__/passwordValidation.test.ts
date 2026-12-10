import {
  loginPasswordSchema,
  mapAuthPasswordError,
  PASSWORD_MIN_LENGTH,
  signupPasswordSchema,
  validateNewPassword,
} from '@/lib/passwordValidation';

describe('signupPasswordSchema', () => {
  it('rejects passwords shorter than 8 characters', () => {
    const sixChars = signupPasswordSchema.safeParse('abc123');
    expect(sixChars.success).toBe(false);
    if (!sixChars.success) {
      expect(sixChars.error.errors[0].message).toContain(`${PASSWORD_MIN_LENGTH}`);
    }

    const sevenChars = signupPasswordSchema.safeParse('abcd123');
    expect(sevenChars.success).toBe(false);
  });

  it('rejects passwords without at least one ASCII letter', () => {
    const digitsOnly = signupPasswordSchema.safeParse('12345678');
    expect(digitsOnly.success).toBe(false);
    if (!digitsOnly.success) {
      expect(digitsOnly.error.errors[0].message).toMatch(/letter/i);
    }

    const digitsAndSymbols = signupPasswordSchema.safeParse('1234!@#$');
    expect(digitsAndSymbols.success).toBe(false);
  });

  it('rejects passwords without at least one digit', () => {
    const lettersOnly = signupPasswordSchema.safeParse('abcdefgh');
    expect(lettersOnly.success).toBe(false);
    if (!lettersOnly.success) {
      expect(lettersOnly.error.errors[0].message).toMatch(/number/i);
    }

    const lettersAndSymbols = signupPasswordSchema.safeParse('AbCdEf!@');
    expect(lettersAndSymbols.success).toBe(false);
  });

  it('accepts passwords with at least 8 characters, one letter, and one digit', () => {
    expect(signupPasswordSchema.safeParse('pitwall1').success).toBe(true);
    expect(signupPasswordSchema.safeParse('LEMANS24').success).toBe(true);
    expect(signupPasswordSchema.safeParse('Wec#2026!').success).toBe(true);
  });
});

describe('loginPasswordSchema', () => {
  it('rejects empty passwords', () => {
    expect(loginPasswordSchema.safeParse('').success).toBe(false);
  });

  it('accepts non-empty legacy passwords without enforcing signup complexity', () => {
    expect(loginPasswordSchema.safeParse('short').success).toBe(true);
    expect(loginPasswordSchema.safeParse('123456').success).toBe(true);
    expect(loginPasswordSchema.safeParse('lettersonly').success).toBe(true);
  });
});

describe('validateNewPassword', () => {
  it('returns null for valid passwords', () => {
    expect(validateNewPassword('Hypercar2026')).toBeNull();
  });

  it('returns an actionable error message for invalid passwords', () => {
    expect(validateNewPassword('abc123')).toMatch(/at least 8 characters/i);
    expect(validateNewPassword('abcdefgh')).toMatch(/number/i);
    expect(validateNewPassword('12345678')).toMatch(/letter/i);
  });
});

describe('mapAuthPasswordError', () => {
  it('maps leaked/pwned password errors by reason and message', () => {
    expect(
      mapAuthPasswordError({
        code: 'weak_password',
        reasons: ['pwned'],
        message: 'Password is known to be weak and easy to guess, please choose a different one.',
      }),
    ).toMatch(/data breach/i);

    expect(
      mapAuthPasswordError({
        message: 'This password has been leaked in a breach.',
      }),
    ).toMatch(/data breach/i);
  });

  it('maps weak password errors to requirements guidance', () => {
    expect(
      mapAuthPasswordError({
        code: 'weak_password',
        message: 'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, 0123456789.',
      }),
    ).toMatch(/at least 8 characters/i);
  });

  it('maps same password errors', () => {
    expect(
      mapAuthPasswordError({
        code: 'same_password',
        message: 'New password should be different from the old password.',
      }),
    ).toMatch(/different from your current password/i);
  });

  it('maps reauthentication and expired recovery session errors', () => {
    expect(
      mapAuthPasswordError({
        code: 'reauthentication_needed',
        message: 'Password update requires reauthentication',
      }),
    ).toMatch(/verify your identity/i);

    expect(
      mapAuthPasswordError({
        message: 'Auth session missing!',
      }),
    ).toMatch(/recovery link has expired/i);
  });

  it('falls back to original message or default message for unknown errors', () => {
    expect(mapAuthPasswordError({ message: 'Rate limit exceeded' })).toBe('Rate limit exceeded');
    expect(mapAuthPasswordError('Custom error')).toBe('Custom error');
    expect(mapAuthPasswordError(null)).toMatch(/try again/i);
  });
});
