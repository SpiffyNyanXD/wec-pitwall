import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  mapAuthPasswordError,
  PASSWORD_REQUIREMENTS_TEXT,
  validateNewPassword,
} from '@/lib/passwordValidation';
import SEOHead from '@/components/SEOHead';
import Header from '@/components/Header';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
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

  const handleReset = async () => {
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const passwordError = validateNewPassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (!supabase) {
      setError('Authentication service is currently unavailable.');
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);
    if (error) {
      setError(mapAuthPasswordError(error));
    } else {
      setSuccess('Password updated successfully. Redirecting...');
      setTimeout(() => navigate('/'), 2000);
    }
  };

  return (
    <>
      <SEOHead
        title="Reset Password — WEC Pitwall"
        description="Set a new password for your WEC Pitwall account."
        noIndex={true}
      />
      <Header />
      <div className="min-h-screen bg-background flex items-center justify-center px-4 pt-20">
        <div className="glass-card p-8 w-full max-w-md space-y-6">
          <h1 className="text-2xl font-bold text-foreground">Set New Password</h1>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-primary">{success}</p>}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Input
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {PASSWORD_REQUIREMENTS_TEXT}
              </p>
            </div>
            <Input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button
              onClick={handleReset}
              disabled={isLoading}
              className="w-full racing-gradient text-white"
            >
              {isLoading ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
