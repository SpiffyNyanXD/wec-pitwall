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
import { toast } from 'react-toastify';
import { supabase } from '@/integrations/supabase/client';
import {
  loginPasswordSchema,
  mapAuthPasswordError,
  PASSWORD_REQUIREMENTS_TEXT,
  signupPasswordSchema,
} from '@/lib/passwordValidation';
import { Mail, Lock, User, Loader2 } from 'lucide-react';

const emailSchema = z.string().email('Please enter a valid email address');
const REMEMBERED_EMAIL_KEY = 'wec_remembered_email';

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const getRememberedEmail = (): string => {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
};

const USERNAME_STATUS_STYLES: Record<UsernameStatus, string> = {
  available: 'text-green-500',
  taken: 'text-destructive',
  invalid: 'text-destructive',
  checking: 'text-muted-foreground',
  idle: 'text-muted-foreground',
};

const getUsernameStatusMessage = (status: UsernameStatus, username: string): string | null => {
  switch (status) {
    case 'available':
      return `✓ @${username} is available`;
    case 'taken':
      return `✗ @${username} is already taken`;
    case 'invalid':
      return '✗ Only letters, numbers, and underscores allowed';
    case 'checking':
      return 'Checking...';
    default:
      return null;
  }
};

const getSignUpUsernameError = (username: string, status: UsernameStatus): string | null => {
  if (!username || username.length < 3) {
    return 'Username must be at least 3 characters';
  }
  switch (status) {
    case 'taken':
      return 'That username is already taken';
    case 'invalid':
      return 'Username can only contain letters, numbers, and underscores';
    case 'checking':
      return 'Please wait while we check username availability';
    default:
      return null;
  }
};

interface SignUpProfileFieldsProps {
  displayName: string;
  onDisplayNameChange: (value: string) => void;
  username: string;
  onUsernameChange: (value: string) => void;
  usernameStatus: UsernameStatus;
}

const SignUpProfileFields = ({
  displayName,
  onDisplayNameChange,
  username,
  onUsernameChange,
  usernameStatus,
}: SignUpProfileFieldsProps) => {
  const statusMessage = getUsernameStatusMessage(usernameStatus, username);

  return (
    <>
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
            onChange={(e) => onDisplayNameChange(e.target.value)}
            className="pl-10 bg-muted/50 border-border focus:border-primary"
          />
        </div>
      </div>

      {/* Username field — signup only */}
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
            onChange={(e) => onUsernameChange(e.target.value)}
            className="pl-7 bg-muted/30 border-border"
            maxLength={20}
            autoCapitalize="none"
            autoCorrect="off"
          />
        </div>
        {/* Availability indicator */}
        {username.length >= 3 && statusMessage && (
          <p className={`text-xs mt-1 ${USERNAME_STATUS_STYLES[usernameStatus]}`}>
            {statusMessage}
          </p>
        )}
        <p className="text-xs text-muted-foreground">3–20 characters. Letters, numbers, underscores only.</p>
      </div>
    </>
  );
};

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState(getRememberedEmail);
  const [rememberMe, setRememberMe] = useState(() => Boolean(getRememberedEmail()));
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const usernameCheckTimer = useRef<NodeJS.Timeout | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn, signUp, session, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleUsernameChange = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(cleaned);

    if (cleaned.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    // Format check
    if (!/^[a-z0-9_]+$/.test(cleaned)) {
      setUsernameStatus('invalid');
      return;
    }

    // Debounced availability check
    if (!supabase) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);
    usernameCheckTimer.current = setTimeout(async () => {
      if (!supabase) {
        setUsernameStatus('idle');
        return;
      }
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
    setFormError(null);
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      const message = emailResult.error.errors[0].message;
      setFormError(message);
      toast.error(message);
      return false;
    }

    const activePasswordSchema = isLogin ? loginPasswordSchema : signupPasswordSchema;
    const passwordResult = activePasswordSchema.safeParse(password);
    if (!passwordResult.success) {
      const message = passwordResult.error.errors[0].message;
      setFormError(message);
      toast.error(message);
      return false;
    }

    return true;
  };

  const handleLoginSubmit = async () => {
    const { error } = await signIn(email, password);
    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        toast.error('Invalid email or password');
      } else {
        toast.error(error.message);
      }
    } else {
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
    const usernameError = getSignUpUsernameError(username, usernameStatus);
    if (usernameError) {
      toast.error(usernameError);
      return;
    }

    const { error } = await signUp(email, password, displayName);
    if (error) {
      const message = error.message.includes('already registered')
        ? 'This email is already registered. Try logging in instead.'
        : mapAuthPasswordError(error);
      setFormError(message);
      toast.error(message);
      return;
    }

    if (supabase) {
      await supabase
        .from('profiles')
        .update({ username, display_name: displayName || null })
        .eq('user_id', session?.user?.id || '');
    }
    toast.success('Account created! Please check your email to verify.');
    const from = (location.state as { from?: string })?.from || '/';
    navigate(from, { replace: true });
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast.error('Please enter your email address first.');
      return;
    }
    if (!supabase) {
      const message = 'Authentication service is currently unavailable.';
      setFormError(message);
      toast.error(message);
      return;
    }
    setIsSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsSubmitting(false);
    if (error) {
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
        <div className="glass-card p-8">
          <h2 className="text-xl text-center mb-6">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>

          {formError && (
            <p role="alert" className="text-sm text-destructive mb-4 text-center">
              {formError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <SignUpProfileFields
                displayName={displayName}
                onDisplayNameChange={setDisplayName}
                username={username}
                onUsernameChange={handleUsernameChange}
                usernameStatus={usernameStatus}
              />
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
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10 bg-muted/50 border-border focus:border-primary"
                />
              </div>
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
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 bg-muted/50 border-border focus:border-primary"
                />
              </div>
              {!isLogin && (
                <p className="text-xs text-muted-foreground">
                  {PASSWORD_REQUIREMENTS_TEXT}
                </p>
              )}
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
