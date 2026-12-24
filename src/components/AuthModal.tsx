import { AUTH_ENABLED } from '@/lib/featureFlags';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import WecLogo from './WecLogo';

interface Props {
  featureName?: string;
  onClose?: () => void;
}

export function AuthModal({ featureName, onClose }: Props) {

  const navigate = useNavigate();

  if (!AUTH_ENABLED) return null;

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center">
      <div className="max-w-md w-full mx-4 bg-card text-card-foreground rounded-2xl p-8 border border-border relative shadow-2xl">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-6">
            <WecLogo className="w-16 h-16" />
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-2 font-body">
            {featureName ? `Sign in to access ${featureName}` : 'Sign in to continue'}
          </h2>

          <p className="text-muted-foreground mb-8 font-body">
            Access Driver Comparison, Championship Battle, historical data and more.
          </p>

          <div className="w-full space-y-3">
            <button
              onClick={() => navigate('/auth')}
              className="w-full bg-secondary text-secondary-foreground py-3 px-4 rounded-lg font-semibold hover:bg-secondary/90 transition-colors font-body"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/auth')}
              className="w-full bg-transparent border border-border text-foreground py-3 px-4 rounded-lg font-semibold hover:bg-muted transition-colors font-body"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
