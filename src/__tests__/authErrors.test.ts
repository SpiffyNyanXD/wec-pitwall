import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  AUTH_UNAVAILABLE_MESSAGE,
  PASSWORD_RESET_CONFIRMATION_MESSAGE,
  SIGNUP_CONFIRMATION_MESSAGE,
  getLoginErrorMessage,
  getPasswordResetOutcome,
  getSignUpOutcome,
} from '@/lib/authErrors';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  return {
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: null }),
    Link: ({ children, to }: { children: React.ReactNode; to: string }) =>
      ReactActual.createElement('a', { href: to }, children),
  };
});

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

const mockToastError = jest.fn();
const mockToastSuccess = jest.fn();
jest.mock('react-toastify', () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}));

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    signIn: mockSignIn,
    signUp: mockSignUp,
    session: null,
    user: null,
    loading: false,
  }),
}));

import Auth from '@/pages/Auth';

describe('getLoginErrorMessage', () => {
  it('maps invalid login credentials to a neutral message', () => {
    expect(getLoginErrorMessage({ message: 'Invalid login credentials' })).toBe(
      'Invalid email or password.'
    );
    expect(getLoginErrorMessage({ code: 'invalid_credentials', message: 'bad creds' })).toBe(
      'Invalid email or password.'
    );
  });

  it('maps unconfirmed email to the same invalid credentials message to avoid email enumeration', () => {
    expect(getLoginErrorMessage({ message: 'Email not confirmed' })).toBe(
      'Invalid email or password.'
    );
    expect(getLoginErrorMessage({ code: 'email_not_confirmed', message: 'unconfirmed' })).toBe(
      'Invalid email or password.'
    );
  });

  it('maps rate-limit errors to a safe retry message', () => {
    expect(getLoginErrorMessage({ status: 429, message: 'Too many requests' })).toBe(
      'Too many attempts. Please wait a moment and try again.'
    );
    expect(getLoginErrorMessage({ code: 'over_request_rate_limit', message: 'rate limit exceeded' })).toBe(
      'Too many attempts. Please wait a moment and try again.'
    );
  });

  it('maps null Supabase client initialization errors to the unavailable message', () => {
    expect(getLoginErrorMessage(new Error('Supabase is not initialized'))).toBe(
      AUTH_UNAVAILABLE_MESSAGE
    );
  });

  it('suppresses raw backend error details for unknown errors', () => {
    const raw = 'Database error querying schema: relation "auth.users" permission denied';
    const result = getLoginErrorMessage({ message: raw });
    expect(result).toBe('Unable to sign in right now. Please try again.');
    expect(result).not.toContain('Database error');
    expect(result).not.toContain('auth.users');
  });

  it('handles null or undefined errors safely', () => {
    expect(getLoginErrorMessage(null)).toBe('Unable to sign in right now. Please try again.');
    expect(getLoginErrorMessage(undefined)).toBe('Unable to sign in right now. Please try again.');
  });
});

describe('getSignUpOutcome', () => {
  it('returns neutral confirmation on successful signup', () => {
    expect(getSignUpOutcome(null)).toEqual({
      status: 'success',
      message: SIGNUP_CONFIRMATION_MESSAGE,
    });
  });

  it('neutralizes duplicate-email errors to match successful signup outcome', () => {
    const successOutcome = getSignUpOutcome(null);
    const alreadyRegistered = getSignUpOutcome({ message: 'User already registered' });
    const userAlreadyExistsCode = getSignUpOutcome({
      code: 'user_already_exists',
      message: 'A user with this email already exists',
    });
    const userAlreadyExistsMessage = getSignUpOutcome({
      message: 'user_already_exists',
    });

    expect(alreadyRegistered).toEqual(successOutcome);
    expect(userAlreadyExistsCode).toEqual(successOutcome);
    expect(userAlreadyExistsMessage).toEqual(successOutcome);
    expect(alreadyRegistered.message.toLowerCase()).not.toContain('already registered');
  });

  it('maps null Supabase client initialization errors to the unavailable message', () => {
    expect(getSignUpOutcome(new Error('Supabase is not initialized'))).toEqual({
      status: 'error',
      message: AUTH_UNAVAILABLE_MESSAGE,
    });
  });

  it('maps rate-limit and weak password errors to safe messages', () => {
    expect(getSignUpOutcome({ status: 429, message: 'Email rate limit exceeded' })).toEqual({
      status: 'error',
      message: 'Too many attempts. Please wait a moment and try again.',
    });
    expect(getSignUpOutcome({ code: 'weak_password', message: 'Password is too weak' })).toEqual({
      status: 'error',
      message: 'Password does not meet security requirements. Please choose a stronger password.',
    });
  });

  it('suppresses raw backend error details for unknown signup errors', () => {
    const raw = 'duplicate key value violates unique constraint "profiles_username_key"';
    const outcome = getSignUpOutcome({ message: raw });
    expect(outcome).toEqual({
      status: 'error',
      message: 'Unable to create account right now. Please try again.',
    });
    expect(outcome.message).not.toContain('profiles_username_key');
  });
});

describe('getPasswordResetOutcome', () => {
  it('returns neutral confirmation on success and on user_not_found', () => {
    const successOutcome = getPasswordResetOutcome(null);
    expect(successOutcome).toEqual({
      status: 'success',
      message: PASSWORD_RESET_CONFIRMATION_MESSAGE,
    });
    expect(getPasswordResetOutcome({ code: 'user_not_found', message: 'User not found' })).toEqual(
      successOutcome
    );
  });

  it('maps null Supabase client initialization errors to the unavailable message', () => {
    expect(getPasswordResetOutcome(new Error('Supabase is not initialized'))).toEqual({
      status: 'error',
      message: AUTH_UNAVAILABLE_MESSAGE,
    });
  });

  it('maps rate-limit errors to a safe retry message', () => {
    expect(getPasswordResetOutcome({ status: 429, message: 'For security purposes, wait 60s' })).toEqual({
      status: 'error',
      message: 'Too many attempts. Please wait a moment and try again.',
    });
  });

  it('suppresses raw backend error details for unknown reset errors', () => {
    const raw = 'SMTP relay 535 authentication failed at smtp.internal.local';
    const outcome = getPasswordResetOutcome({ message: raw });
    expect(outcome).toEqual({
      status: 'error',
      message: 'Unable to send password reset email right now. Please try again.',
    });
    expect(outcome.message).not.toContain('SMTP');
    expect(outcome.message).not.toContain('smtp.internal.local');
  });
});

describe('Auth page with null Supabase client', () => {
  const renderAuth = () => render(React.createElement(Auth));

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('handles login submission safely without throwing when supabase is null', async () => {
    renderAuth();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'driver@wecpitwall.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(AUTH_UNAVAILABLE_MESSAGE);
    });
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('handles signup username input without availability status and guards null supabase on submit', async () => {
    renderAuth();

    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    const usernameInput = screen.getByLabelText(/username/i);
    fireEvent.change(usernameInput, { target: { value: 'le_mans_24' } });

    expect(screen.queryByText(/checking/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/is available/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/is already taken/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'driver@wecpitwall.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(AUTH_UNAVAILABLE_MESSAGE);
    });
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('handles forgot password safely when supabase is null', async () => {
    renderAuth();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'driver@wecpitwall.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /forgot password/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(AUTH_UNAVAILABLE_MESSAGE);
    });
  });
});
