import type { ReactNode } from 'react';
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react';
import ResetPassword from '@/pages/ResetPassword';

type AuthStateCallback = (event: string, session: unknown) => void;

const mockNavigate = jest.fn();
const mockUpdateUser = jest.fn();
const mockUnsubscribe = jest.fn();
let authStateCallback: AuthStateCallback | null = null;
let mockSupabaseClient: {
  auth: {
    onAuthStateChange: jest.Mock;
    updateUser: jest.Mock;
  };
} | null = null;

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
}));

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabaseClient;
  },
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

describe('ResetPassword recovery session guard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authStateCallback = null;
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSupabaseClient = {
      auth: {
        onAuthStateChange: jest.fn((cb: AuthStateCallback) => {
          authStateCallback = cb;
          return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
        }),
        updateUser: mockUpdateUser,
      },
    };
  });

  it('blocks password submission until a PASSWORD_RECOVERY event fires', () => {
    render(<ResetPassword />);

    const submitButton = screen.getByRole('button', { name: /update password/i });
    expect(submitButton).toBeDisabled();
    expect(
      screen.getByText(/a valid password reset link is required/i),
    ).toBeInTheDocument();

    fireEvent.click(submitButton);
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('enables password submission and calls updateUser after PASSWORD_RECOVERY fires', async () => {
    render(<ResetPassword />);

    expect(authStateCallback).not.toBeNull();
    act(() => {
      authStateCallback?.('PASSWORD_RECOVERY', {});
    });

    const passwordInput = screen.getByPlaceholderText('New password');
    const confirmInput = screen.getByPlaceholderText('Confirm new password');
    const submitButton = screen.getByRole('button', { name: /update password/i });

    expect(submitButton).toBeEnabled();

    fireEvent.change(passwordInput, { target: { value: 'NewSecret123!' } });
    fireEvent.change(confirmInput, { target: { value: 'NewSecret123!' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'NewSecret123!' });
    });
  });

  it('handles supabase === null without throwing and keeps submission disabled', () => {
    mockSupabaseClient = null;

    expect(() => render(<ResetPassword />)).not.toThrow();

    const submitButton = screen.getByRole('button', { name: /update password/i });
    expect(submitButton).toBeDisabled();
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});
