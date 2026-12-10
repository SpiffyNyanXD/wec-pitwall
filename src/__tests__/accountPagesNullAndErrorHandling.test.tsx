import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

let mockSupabase: Record<string, unknown> | null = null;
const mockNavigate = jest.fn();
let mockLocation: { search: string; hash: string; state: unknown } = {
  search: '',
  hash: '',
  state: null,
};
const mockRefreshProfile = jest.fn();
const mockSignOut = jest.fn();
const mockSignIn = jest.fn();
const mockSignUp = jest.fn();

let mockAuthState: {
  user: { id: string; email: string } | null;
  profile: { username: string; display_name: string; marketing_emails: boolean } | null;
  session: { user: { id: string } } | null;
  loading: boolean;
  refreshProfile: jest.Mock;
  signOut: jest.Mock;
  signIn: jest.Mock;
  signUp: jest.Mock;
};

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabase;
  },
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react').createElement('a', { href: to }, children),
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/WecLogo', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'dark', setTheme: jest.fn() }),
}));

jest.mock('@/hooks/useTimezone', () => ({
  useTimezone: () => ({ timezone: 'UTC', setTimezone: jest.fn() }),
  useTimeFormat: () => ({ timeFormat: '24h', setTimeFormat: jest.fn() }),
  TIMEZONE_OPTIONS: [{ value: 'UTC', label: 'UTC' }],
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

import { toast as sonnerToast } from 'sonner';
import { toast as reactToastify } from 'react-toastify';
import SettingsPage from '@/pages/Settings';
import ResetPassword from '@/pages/ResetPassword';
import Auth from '@/pages/Auth';
import FavoritesPage from '@/pages/Favorites';
import AuthCallback from '@/pages/AuthCallback';

describe('Account pages — Supabase null guards and async error handling', () => {
  let consoleErrorSpy: jest.SpyInstance;
  let consoleDebugSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabase = null;
    mockLocation = { search: '', hash: '', state: null };
    mockRefreshProfile.mockResolvedValue(undefined);
    mockSignOut.mockResolvedValue(undefined);
    mockSignIn.mockResolvedValue({ error: null });
    mockSignUp.mockResolvedValue({ error: null });
    mockAuthState = {
      user: { id: 'user-1', email: 'driver@wecpitwall.com' },
      profile: { username: 'driver1', display_name: 'Driver One', marketing_emails: true },
      session: { user: { id: 'user-1' } },
      loading: false,
      refreshProfile: mockRefreshProfile,
      signOut: mockSignOut,
      signIn: mockSignIn,
      signUp: mockSignUp,
    };
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    consoleDebugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    consoleErrorSpy.mockRestore();
    consoleDebugSpy.mockRestore();
  });

  describe('Settings.tsx', () => {
    it('updates marketing consent cleanly when supabase returns no error', async () => {
      const updateEq = jest.fn().mockResolvedValue({ error: null });
      const update = jest.fn().mockReturnValue({ eq: updateEq });
      const single = jest.fn().mockResolvedValue({ data: null, error: null });
      const selectEq = jest.fn().mockReturnValue({ single });
      const select = jest.fn().mockReturnValue({ eq: selectEq });

      mockSupabase = {
        from: jest.fn((table: string) => (table === 'profiles' ? { update } : { select })),
      };

      render(<SettingsPage />);

      const toggle = screen.getByRole('switch', { name: /marketing communications toggle/i });
      expect(toggle).toHaveAttribute('aria-checked', 'true');

      fireEvent.click(toggle);

      await waitFor(() => {
        expect(sonnerToast.success).toHaveBeenCalledWith('Privacy preferences updated');
      });
      expect(mockRefreshProfile).toHaveBeenCalled();
      expect(toggle).toHaveAttribute('aria-checked', 'false');
    });

    it('reverts marketing consent and shows error toast when profileError is returned', async () => {
      const updateEq = jest.fn().mockResolvedValue({ error: { message: 'DB failure' } });
      const update = jest.fn().mockReturnValue({ eq: updateEq });
      const single = jest.fn().mockResolvedValue({ data: null, error: null });
      const selectEq = jest.fn().mockReturnValue({ single });
      const select = jest.fn().mockReturnValue({ eq: selectEq });

      mockSupabase = {
        from: jest.fn((table: string) => (table === 'profiles' ? { update } : { select })),
      };

      render(<SettingsPage />);

      const toggle = screen.getByRole('switch', { name: /marketing communications toggle/i });
      fireEvent.click(toggle);

      await waitFor(() => {
        expect(sonnerToast.error).toHaveBeenCalledWith('Failed to update privacy preferences');
      });
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('reverts marketing consent and shows error toast when update promise rejects', async () => {
      const updateEq = jest.fn().mockRejectedValue(new Error('Network down'));
      const update = jest.fn().mockReturnValue({ eq: updateEq });
      const single = jest.fn().mockResolvedValue({ data: null, error: null });
      const selectEq = jest.fn().mockReturnValue({ single });
      const select = jest.fn().mockReturnValue({ eq: selectEq });

      mockSupabase = {
        from: jest.fn((table: string) => (table === 'profiles' ? { update } : { select })),
      };

      render(<SettingsPage />);

      const toggle = screen.getByRole('switch', { name: /marketing communications toggle/i });
      fireEvent.click(toggle);

      await waitFor(() => {
        expect(sonnerToast.error).toHaveBeenCalledWith('Failed to update privacy preferences');
      });
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('reverts marketing consent and shows error toast when supabase is null', async () => {
      mockSupabase = null;

      render(<SettingsPage />);

      const toggle = screen.getByRole('switch', { name: /marketing communications toggle/i });
      fireEvent.click(toggle);

      await waitFor(() => {
        expect(sonnerToast.error).toHaveBeenCalledWith('Supabase is not configured');
      });
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('resets username status instead of staying stuck in checking when rpc rejects', async () => {
      jest.useFakeTimers();
      const single = jest.fn().mockResolvedValue({ data: null, error: null });
      const selectEq = jest.fn().mockReturnValue({ single });
      const select = jest.fn().mockReturnValue({ eq: selectEq });
      const rpc = jest.fn().mockRejectedValue(new Error('RPC failed'));

      mockSupabase = {
        from: jest.fn().mockReturnValue({ select }),
        rpc,
      };

      render(<SettingsPage />);

      const usernameInput = screen.getByLabelText(/username/i);
      fireEvent.change(usernameInput, { target: { value: 'newdriver' } });

      expect(screen.getByText('Checking...')).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(screen.queryByText('Checking...')).not.toBeInTheDocument();
      });
    });

    it('catches rejected loadNotificationSettings promise and shows error toast', async () => {
      const single = jest.fn().mockRejectedValue(new Error('Offline'));
      const selectEq = jest.fn().mockReturnValue({ single });
      const select = jest.fn().mockReturnValue({ eq: selectEq });

      mockSupabase = {
        from: jest.fn().mockReturnValue({ select }),
      };

      render(<SettingsPage />);

      await waitFor(() => {
        expect(sonnerToast.error).toHaveBeenCalledWith('Failed to load notification settings');
      });
    });
  });

  describe('ResetPassword.tsx', () => {
    it('renders safely when supabase is null and shows inline error on submit', async () => {
      mockSupabase = null;

      render(<ResetPassword />);

      fireEvent.change(screen.getByPlaceholderText('New password'), {
        target: { value: 'password123' },
      });
      fireEvent.change(screen.getByPlaceholderText('Confirm new password'), {
        target: { value: 'password123' },
      });
      fireEvent.click(screen.getByRole('button', { name: /update password/i }));

      await waitFor(() => {
        expect(screen.getByText('Authentication service is not configured.')).toBeInTheDocument();
      });
      expect(screen.getByRole('button', { name: /update password/i })).not.toBeDisabled();
    });

    it('clears isLoading and displays error when updateUser rejects', async () => {
      mockSupabase = {
        auth: {
          onAuthStateChange: jest.fn().mockReturnValue({
            data: { subscription: { unsubscribe: jest.fn() } },
          }),
          updateUser: jest.fn().mockRejectedValue(new Error('Network timeout')),
        },
      };

      render(<ResetPassword />);

      fireEvent.change(screen.getByPlaceholderText('New password'), {
        target: { value: 'password123' },
      });
      fireEvent.change(screen.getByPlaceholderText('Confirm new password'), {
        target: { value: 'password123' },
      });
      fireEvent.click(screen.getByRole('button', { name: /update password/i }));

      await waitFor(() => {
        expect(screen.getByText('Network timeout')).toBeInTheDocument();
      });
      expect(screen.getByRole('button', { name: /update password/i })).not.toBeDisabled();
    });
  });

  describe('Auth.tsx', () => {
    beforeEach(() => {
      mockAuthState.user = null;
      mockAuthState.session = null;
    });

    it('handles null supabase client in forgot password and username checks', async () => {
      mockSupabase = null;

      render(<Auth />);

      fireEvent.change(screen.getByLabelText(/email/i), {
        target: { value: 'racer@wecpitwall.com' },
      });
      fireEvent.click(screen.getByRole('button', { name: /forgot password/i }));

      await waitFor(() => {
        expect(reactToastify.error).toHaveBeenCalledWith(
          'Authentication service is not configured.'
        );
      });

      // Switch to Sign Up mode and test username input with null supabase
      fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
      fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'lemans24' } });
      expect(screen.queryByText('Checking...')).not.toBeInTheDocument();
    });

    it('recovers from rejected username RPC and rejected forgot-password request', async () => {
      jest.useFakeTimers();
      mockSupabase = {
        rpc: jest.fn().mockRejectedValue(new Error('RPC timeout')),
        auth: {
          resetPasswordForEmail: jest.fn().mockRejectedValue(new Error('Reset failed')),
        },
      };

      render(<Auth />);

      fireEvent.change(screen.getByLabelText(/email/i), {
        target: { value: 'racer@wecpitwall.com' },
      });
      const forgotButton = screen.getByRole('button', { name: /forgot password/i });
      fireEvent.click(forgotButton);

      await waitFor(() => {
        expect(reactToastify.error).toHaveBeenCalledWith('Reset failed');
      });
      expect(forgotButton).not.toBeDisabled();

      fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
      fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'lemans24' } });
      expect(screen.getByText('Checking...')).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(screen.queryByText('Checking...')).not.toBeInTheDocument();
      });
    });

    it('completes signup cleanly even when supabase is null during profile update', async () => {
      mockSupabase = null;
      mockSignUp.mockResolvedValue({ error: null });

      render(<Auth />);

      fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
      fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'lemans24' } });
      fireEvent.change(screen.getByLabelText(/email/i), {
        target: { value: 'racer@wecpitwall.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'secret123' },
      });
      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(reactToastify.success).toHaveBeenCalledWith(
          'Account created! Please check your email to verify.'
        );
      });
    });
  });

  describe('Favorites.tsx', () => {
    it('catches rejected loadFavorites promise and shows error toast', async () => {
      const eq = jest.fn().mockRejectedValue(new Error('DB offline'));
      const select = jest.fn().mockReturnValue({ eq });
      mockSupabase = { from: jest.fn().mockReturnValue({ select }) };

      render(<FavoritesPage />);

      await waitFor(() => {
        expect(sonnerToast.error).toHaveBeenCalledWith('Failed to load favorites');
      });
    });
  });

  describe('AuthCallback.tsx', () => {
    it('catches rejected exchangeCodeForSession promise, shows error toast, and redirects to /auth', async () => {
      mockLocation = { search: '?code=abc123', hash: '', state: null };
      mockSupabase = {
        auth: {
          exchangeCodeForSession: jest.fn().mockRejectedValue(new Error('Exchange failed')),
        },
      };

      render(<AuthCallback />);

      await waitFor(() => {
        expect(reactToastify.error).toHaveBeenCalledWith('Exchange failed');
        expect(mockNavigate).toHaveBeenCalledWith('/auth', { replace: true });
      });
    });
  });
});
