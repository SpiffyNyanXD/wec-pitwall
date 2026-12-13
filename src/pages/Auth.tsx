import SEOHead from "@/components/SEOHead";
import WecLogo from '@/components/WecLogo';
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LiveStatus } from '@/components/LiveStatus';
import { FormFieldMessage } from '@/components/FormFieldMessage';
import { Mail, Lock, User, Loader2, AlertCircle } from 'lucide-react';

const emailSchema = z.string().email('Please enter a valid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const usernameCheckTimer = useRef<NodeJS.Timeout | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    username?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const { signIn, signUp, session, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    return () => {
      if (usernameCheckTimer.current) {
        clearTimeout(usernameCheckTimer.current);
      }
    };
  }, []);

  const clearFieldError = (field: 'email' | 'password' | 'username') => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
    if (formError) setFormError(null);
  };

  const handleUsernameChange = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(cleaned);
    clearFieldError('username');

    if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);

    if (cleaned.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    // Format check
    if (!/^[a-z0-9_]+$/.test(cleaned)) {
      setUsernameStatus('invalid');
      return;
    }

    if (!supabase) {
      setUsernameStatus('idle');
      return;
    }

    // Debounced availability check
    setUsernameStatus('checking');
    usernameCheckTimer.current = setTimeout(async () => {
      if (!supabase) return;
      const { data, error } = await supabase.rpc('is_username_available', { uname: cleaned });
      if (!error) {
        setUsernameStatus(data ? 'available' : 'taken');
      }
    }, 500);
  };

  useEffect(() => {
    if (!loading && user) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const validateForm = () => {
    const errors: { email?: string; password?: string; username?: string } = {};

    if (!isLogin) {
      if (!username || username.length < 3) {
        errors.username = 'Username must be at least 3 characters';
      } else if (usernameStatus === 'taken') {
        errors.username = 'That username is already taken';
      } else if (usernameStatus === 'invalid') {
        errors.username = 'Username can only contain letters, numbers, and underscores';
      } else if (usernameStatus === 'checking') {
        errors.username = 'Please wait while we check username availability';
      }
    }

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      errors.email = emailResult.error.errors[0].message;
    }

    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      errors.password = passwordResult.error.errors[0].message;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstError = errors.username || errors.email || errors.password || 'Please fix the highlighted errors.';
      setFormError(firstError);
      toast.error(firstError);
      return false;
    }

    setFieldErrors({});
    setFormError(null);
    return true;
  };

  useEffect(() => {
    const remembered = localStorage.getItem('wec_remembered_email');
    if (remembered) {
      setEmail(remembered);
      setRememberMe(true);
    }
  }, []);

  const handleLoginSubmit = async () => {
    const { error } = await signIn(email, password);
    if (error) {
      const message = error.message.includes('Invalid login credentials')
        ? 'Invalid email or password'
        : error.message;
      setFormError(message);
      toast.error(message);
    } else {
      setFormError(null);
      toast.success('Welcome back!');
      if (rememberMe) {
        localStorage.setItem('wec_remembered_email', email);
      } else {
        localStorage.removeItem('wec_remembered_email');
      }
      const from = (location.state as { from?: string })?.from || '/';
      navigate(from, { replace: true });
    }
  };

  const handleSignUpSubmit = async () => {
    if (!username || username.length < 3) {
      const message = 'Username must be at least 3 characters';
      setFieldErrors((prev) => ({ ...prev, username: message }));
      setFormError(message);
      toast.error(message);
      return;
    }
    if (usernameStatus === 'taken') {
      const message = 'That username is already taken';
      setFieldErrors((prev) => ({ ...prev, username: message }));
      setFormError(message);
      toast.error(message);
      return;
    }
    if (usernameStatus === 'invalid') {
      const message = 'Username can only contain letters, numbers, and underscores';
      setFieldErrors((prev) => ({ ...prev, username: message }));
      setFormError(message);
      toast.error(message);
      return;
    }
    if (usernameStatus === 'checking') {
      const message = 'Please wait while we check username availability';
      setFieldErrors((prev) => ({ ...prev, username: message }));
      setFormError(message);
      toast.error(message);
      return;
    }

    const { error } = await signUp(email, password, displayName);
    if (error) {
      const message = error.message.includes('already registered')
        ? 'This email is already registered. Try logging in instead.'
        : error.message;
      setFormError(message);
      toast.error(message);
    } else {
      setFormError(null);
      if (supabase && session?.user?.id) {
        await supabase
          .from('profiles')
          .update({ username, display_name: displayName || null })
          .eq('user_id', session.user.id);
      }
      toast.success('Account created! Please check your email to verify.');
      const from = (location.state as { from?: string })?.from || '/';
      navigate(from, { replace: true });
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      const message = 'Please enter your email address first.';
      setFieldErrors((prev) => ({ ...prev, email: message }));
      setFormError(message);
      toast.error(message);
      return;
    }
    const emailResult = emailSchema.safeParse(email.trim());
    if (!emailResult.success) {
      const message = emailResult.error.errors[0].message;
      setFieldErrors((prev) => ({ ...prev, email: message }));
      setFormError(message);
      toast.error(message);
      return;
    }
    if (!supabase) {
      const message = 'Authentication service is currently unavailable.';
      setFormError(message);
      toast.error(message);
      return;
    }
    setFieldErrors((prev) => ({ ...prev, email: undefined }));
    setFormError(null);
    setIsSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsSubmitting(false);
    if (error) {
      setFormError(error.message);
      toast.error(error.message);
    } else {
      toast.success('Password reset email sent. Check your inbox.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (isLogin) {
        await handleLoginSubmit();
      } else {
        await handleSignUpSubmit();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-8">
      <SEOHead
        title="Sign In"
        description="Sign in to WEC Pitwall to save favourites and get race alerts."
        url="/auth"
        noIndex={true}
      />
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="relative">
            <WecLogo className="w-12 h-12 [&>span]:text-2xl" />
            <div className="absolute -inset-1 rounded-lg racing-gradient opacity-30 blur-md -z-10" />
          </div>
          <h1 className="text-4xl font-black text-foreground">WEC Pitwall</h1>
        </div>

        {/* Subtitle */}
        <p className="text-center text-sm text-muted-foreground mb-6 mt-3">
          Analytics platform for the FIA World Endurance Championship. Track standings, race strategy, teams and drivers.
        </p>

        {/* Feature highlights */}
        <div className="mb-6 grid grid-cols-3 gap-3 text-center">
          <div className="glass-card p-3 rounded-xl">
            <p className="text-xl mb-1">🏁</p>
            <p className="text-xs font-medium text-foreground">Race Results</p>
            <p className="text-xs text-muted-foreground">Full WEC coverage</p>
          </div>
          <div className="glass-card p-3 rounded-xl">
            <p className="text-xl mb-1">🏆</p>
            <p className="text-xs font-medium text-foreground">Standings</p>
            <p className="text-xs text-muted-foreground">Live championship</p>
          </div>
          <div className="glass-card p-3 rounded-xl">
            <p className="text-xl mb-1">⭐</p>
            <p className="text-xs font-medium text-foreground">Favourites</p>
            <p className="text-xs text-muted-foreground">Track your teams</p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="glass-card p-6 sm:p-8">
          <h2 className="text-xl text-center mb-6">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <Alert variant="destructive" className="break-words">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="displayName" className="text-muted-foreground">
                  Display Name
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Your racing alias"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="pl-10 bg-muted/50 border-border focus:border-primary"
                  />
                </div>
              </div>
            )}

            {/* Username field — signup only */}
            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-muted-foreground">
                  Username
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">@</span>
                  <Input
                    id="username"
                    type="text"
                    placeholder="yourname"
                    value={username}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.username) || usernameStatus === 'taken' || usernameStatus === 'invalid'}
                    aria-describedby={
                      [
                        fieldErrors.username ? 'username-error' : null,
                        username.length >= 3 && usernameStatus !== 'idle' ? 'username-status' : null,
                        'username-hint',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                    className="pl-7 bg-muted/30 border-border"
                    maxLength={20}
                    autoCapitalize="none"
                    autoCorrect="off"
                  />
                </div>
                <FormFieldMessage id="username-error" message={fieldErrors.username} />
                {/* Availability indicator — kept mounted for assistive tech */}
                <LiveStatus
                  id="username-status"
                  politeness="polite"
                  className={
                    username.length >= 3 && usernameStatus !== 'idle'
                      ? `text-xs mt-1 break-words ${
                          usernameStatus === 'available'
                            ? 'text-green-600 dark:text-green-400'
                            : usernameStatus === 'taken' || usernameStatus === 'invalid'
                              ? 'text-destructive'
                              : 'text-muted-foreground'
                        }`
                      : undefined
                  }
                >
                  {username.length >= 3 && usernameStatus === 'available' && `✓ @${username} is available`}
                  {username.length >= 3 && usernameStatus === 'taken' && `✗ @${username} is already taken`}
                  {username.length >= 3 && usernameStatus === 'invalid' && '✗ Only letters, numbers, and underscores allowed'}
                  {username.length >= 3 && usernameStatus === 'checking' && 'Checking...'}
                </LiveStatus>
                <p id="username-hint" className="text-xs text-muted-foreground">
                  3–20 characters. Letters, numbers, underscores only.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-muted-foreground">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="racer@wecpitwall.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                  className="pl-10 bg-muted/50 border-border focus:border-primary"
                />
              </div>
              <FormFieldMessage id="email-error" message={fieldErrors.email} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  className="pl-10 bg-muted/50 border-border focus:border-primary"
                />
              </div>
              <FormFieldMessage id="password-error" message={fieldErrors.password} />
            </div>

            <div className="flex justify-between items-center mt-2 mb-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border border-border bg-muted cursor-pointer"
                />
                <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                  Remember Me
                </label>
              </div>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={isSubmitting}
                className="text-xs text-primary hover:underline transition-colors disabled:opacity-50"
              >
                Forgot Password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full racing-gradient text-primary-foreground font-semibold hover:opacity-90 transition-opacity"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {isLogin ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setFieldErrors({});
                setFormError(null);
              }}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span className="text-primary font-medium">
                {isLogin ? 'Sign Up' : 'Sign In'}
              </span>
            </button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-6">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-primary hover:underline">
            Terms of Use
          </Link>{' '}
          and acknowledge our{' '}
          <Link to="/privacy" className="text-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
