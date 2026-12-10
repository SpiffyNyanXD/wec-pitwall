import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Auth from '@/pages/Auth';
import { AuthContext, AuthProvider } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

jest.mock('react-router-dom', () => {
  if (typeof globalThis.TextEncoder === 'undefined') {
    const { TextEncoder, TextDecoder } = jest.requireActual<typeof import('util')>('util');
    Object.assign(globalThis, { TextEncoder, TextDecoder });
  }
  return jest.requireActual('react-router-dom');
});

jest.mock('react-toastify', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const mockSignUp = jest.fn();
const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();
const mockRpc = jest.fn();
const mockEq = jest.fn();
const mockUpdate = jest.fn(() => ({ eq: mockEq }));
const mockFrom = jest.fn(() => ({ update: mockUpdate }));

jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

const renderAuthWithProvider = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/auth']}>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<div>Home Page</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </HelmetProvider>
  );

const fillAndSubmitSignUp = async (email: string) => {
  // Switch from Login mode to Sign Up mode
  fireEvent.click(screen.getByRole('button', { name: /Sign Up/i }));

  fireEvent.change(screen.getByLabelText(/Display Name/i), {
    target: { value: 'Test Driver' },
  });
  fireEvent.change(screen.getByLabelText(/Username/i), {
    target: { value: 'test_driver' },
  });

  // Wait for debounced username availability check to resolve
  await waitFor(
    () => {
      expect(screen.getByText(/is available/i)).toBeInTheDocument();
    },
    { timeout: 2000 }
  );

  fireEvent.change(screen.getByLabelText(/Email/i), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/Password/i), {
    target: { value: 'secret123' },
  });

  fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
};

describe('Auth sign-up confirmation handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
    mockRpc.mockResolvedValue({ data: true, error: null });
    mockEq.mockResolvedValue({ error: null });
  });

  it('produces identical user-facing feedback for already-registered and new emails', async () => {
    // 1. Duplicate-email sign-up
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: new Error('User already registered'),
    });

    const firstRender = renderAuthWithProvider();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sign Up/i })).toBeInTheDocument();
    });

    await fillAndSubmitSignUp('existing@example.com');

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    const duplicateSuccessMessage = (toast.success as jest.Mock).mock.calls[0][0];
    const errorCalls = (toast.error as jest.Mock).mock.calls.map((c) => String(c[0]));
    expect(errorCalls.some((msg) => /already registered/i.test(msg))).toBe(false);
    expect(toast.error).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
    expect(await screen.findByText('Home Page')).toBeInTheDocument();

    firstRender.unmount();
    jest.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
    mockRpc.mockResolvedValue({ data: true, error: null });

    // 2. New-email sign-up
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: null,
    });

    renderAuthWithProvider();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sign Up/i })).toBeInTheDocument();
    });

    await fillAndSubmitSignUp('newuser@example.com');

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    const newUserSuccessMessage = (toast.success as jest.Mock).mock.calls[0][0];
    expect(newUserSuccessMessage).toBe(duplicateSuccessMessage);
    expect(toast.error).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
    expect(await screen.findByText('Home Page')).toBeInTheDocument();
  });

  it('shows a generic error without leaking raw backend messages on non-duplicate errors', async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: new Error('Rate limit exceeded: upstream auth gateway 429'),
    });

    renderAuthWithProvider();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sign Up/i })).toBeInTheDocument();
    });

    await fillAndSubmitSignUp('racer@example.com');

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    const errorMessage = String((toast.error as jest.Mock).mock.calls[0][0]);
    expect(errorMessage).not.toMatch(/rate limit|upstream|429/i);
    expect(toast.success).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
    expect(screen.queryByText('Home Page')).not.toBeInTheDocument();
  });

  it('updates the profile only when sign-up succeeds and an active session user exists', async () => {
    const contextSignUp = jest.fn().mockResolvedValue({ error: null });
    const mockSession = {
      user: { id: 'user-123' },
    } as NonNullable<React.ComponentProps<typeof AuthContext.Provider>['value']>['session'];

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/auth']}>
          <AuthContext.Provider
            value={{
              user: null,
              session: mockSession,
              loading: false,
              profile: null,
              profileLoading: false,
              signUp: contextSignUp,
              signIn: jest.fn(),
              signOut: jest.fn(),
              refreshProfile: jest.fn(),
            }}
          >
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/" element={<div>Home Page</div>} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      </HelmetProvider>
    );

    await fillAndSubmitSignUp('active@example.com');

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    expect(supabase?.from).toBeDefined();
    expect(mockFrom).toHaveBeenCalledWith('profiles');
    expect(mockUpdate).toHaveBeenCalledWith({
      username: 'test_driver',
      display_name: 'Test Driver',
    });
    expect(mockEq).toHaveBeenCalledWith('user_id', 'user-123');
  });

  it('initializes email and rememberMe from localStorage without an effect', async () => {
    localStorage.setItem('wec_remembered_email', 'remembered@example.com');

    renderAuthWithProvider();

    await waitFor(() => {
      expect(screen.getByLabelText(/Email/i)).toHaveValue('remembered@example.com');
    });
    expect(screen.getByLabelText(/Remember Me/i)).toBeChecked();
  });
});
