import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { LiveStatus } from '@/components/LiveStatus';

const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [statusMessage, setStatusMessage] = useState('Verifying your email...');

  useEffect(() => {
    const handleCallback = async () => {
      const urlParams = new URLSearchParams(location.search);
      let code = urlParams.get('code');
      const next = urlParams.get('next') || '/';
      
      // Fallback to hash if not in query string (Supabase uses hash by default)
      if (!code && location.hash) {
        const hashParams = new URLSearchParams(location.hash.replace('#', '?'));
        code = hashParams.get('code');
      }

      if (code) {
        console.debug('[Auth Callback] Exchanging code for session...');
        if (!supabase) {
          const message = 'Supabase client is not initialized.';
          setStatusMessage(message);
          toast.error(message);
          navigate('/auth', { replace: true });
          return;
        }
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error('[Auth Callback] Error exchanging code:', error);
          const message = error.message || 'Failed to verify email.';
          setStatusMessage(message);
          toast.error(message);
          navigate('/auth', { replace: true });
        } else {
          const message = 'Email verified! You are now signed in.';
          setStatusMessage(message);
          toast.success(message);
          navigate(next, { replace: true });
        }
      } else {
        console.debug('[Auth Callback] No code found, redirecting to home.');
        setStatusMessage('Redirecting...');
        navigate(next, { replace: true });
      }
    };

    handleCallback();
  }, [navigate, location]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 bg-background text-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
      <LiveStatus politeness="polite" className="text-sm text-muted-foreground max-w-sm break-words">
        {statusMessage}
      </LiveStatus>
    </div>
  );
};

export default AuthCallback;
