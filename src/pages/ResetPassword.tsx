import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import SEOHead from '@/components/SEOHead';
import Header from '@/components/Header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { LiveStatus } from '@/components/LiveStatus';
import { FormFieldMessage } from '@/components/FormFieldMessage';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Supabase sends the user back with a session in the URL hash.
  // The Supabase client picks this up automatically on mount.
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // User is authenticated via the reset link — they can now set a new password.
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setSuccess('');

    let hasError = false;
    let firstError = '';

    if (password.length < 8) {
      const msg = 'Password must be at least 8 characters.';
      setPasswordError(msg);
      firstError = firstError || msg;
      hasError = true;
    }

    if (password !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setConfirmPasswordError(msg);
      firstError = firstError || msg;
      hasError = true;
    }

    if (hasError) {
      setError(firstError);
      return;
    }

    if (!supabase) {
      setError('Authentication service is currently unavailable.');
      return;
    }

    setIsLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setIsLoading(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Password updated successfully. Redirecting...');
      setTimeout(() => navigate('/'), 2000);
    }
  };

  const isMismatch = Boolean(confirmPasswordError);
  const isPasswordInvalid = Boolean(passwordError) || isMismatch;
  const passwordDescribedBy = [
    passwordError ? 'new-password-error' : null,
    isMismatch ? 'confirm-password-error' : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <>
      <SEOHead
        title="Reset Password — WEC Pitwall"
        description="Set a new password for your WEC Pitwall account."
        noIndex={true}
      />
      <Header />
      <div className="min-h-screen bg-background flex items-center justify-center px-4 pt-20 pb-8">
        <div className="glass-card p-6 sm:p-8 w-full max-w-md space-y-6">
          <h1 className="text-2xl font-bold text-foreground">Set New Password</h1>

          <LiveStatus
            id="reset-password-error"
            politeness="assertive"
            className={
              error
                ? 'rounded-lg border border-destructive/50 p-3 text-sm text-destructive break-words'
                : '!mt-0'
            }
          >
            {error}
          </LiveStatus>

          <LiveStatus
            id="reset-password-status"
            politeness="polite"
            className={
              success
                ? 'rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm text-primary break-words'
                : '!mt-0'
            }
          >
            {success}
          </LiveStatus>

          <form onSubmit={handleReset} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-muted-foreground">
                New Password
              </Label>
              <Input
                id="new-password"
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (error) setError('');
                }}
                aria-invalid={isPasswordInvalid}
                aria-describedby={passwordDescribedBy}
              />
              <FormFieldMessage id="new-password-error" message={passwordError} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-muted-foreground">
                Confirm New Password
              </Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPasswordError) setConfirmPasswordError('');
                  if (error) setError('');
                }}
                aria-invalid={isMismatch}
                aria-describedby={confirmPasswordError ? 'confirm-password-error' : undefined}
              />
              <FormFieldMessage id="confirm-password-error" message={confirmPasswordError} />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full racing-gradient text-primary-foreground"
            >
              {isLoading ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
