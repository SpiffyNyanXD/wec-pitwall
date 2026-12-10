import { AUTH_ENABLED } from '@/lib/featureFlags';
import SEOHead from "@/components/SEOHead";
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Settings, Bell, Heart, User, ChevronRight, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTimezone, TIMEZONE_OPTIONS, useTimeFormat } from '@/hooks/useTimezone';
import { useTheme } from 'next-themes';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


const getProfileFieldDefaults = (profile: ReturnType<typeof useAuth>['profile']) => ({
  username: profile?.username ?? '',
  displayName: profile?.display_name ?? '',
  marketingConsent: profile?.marketing_emails ?? true,
});

const useNotificationSettings = (user: ReturnType<typeof useAuth>['user']) => {
  const [notifications, setNotifications] = useState({
    raceStartAlerts: true,
    favoriteTeamAlerts: true,
    pushNotifications: false,
  });
  const [loading, setLoading] = useState(Boolean(user && supabase));
  const [prevUser, setPrevUser] = useState(user);

  if (user !== prevUser) {
    setPrevUser(user);
    setLoading(Boolean(user && supabase));
  }

  useEffect(() => {
    if (!user || !supabase) return;
    let cancelled = false;

    const loadNotificationSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('notification_subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Failed to load notification settings:', error);
          toast.error('Failed to load notification settings');
        } else if (data && !cancelled) {
          setNotifications({
            raceStartAlerts: data.race_start_alerts,
            favoriteTeamAlerts: data.favorite_team_alerts,
            pushNotifications: data.push_notifications,
          });
        }
      } catch (err) {
        console.error('Failed to load notification settings:', err);
        toast.error('Failed to load notification settings');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadNotificationSettings();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return { notifications, setNotifications, loading };
};

const useSyncedProfileFields = (profile: ReturnType<typeof useAuth>['profile']) => {
  const initialFields = getProfileFieldDefaults(profile);
  const [editUsername, setEditUsername] = useState(initialFields.username);
  const [editDisplayName, setEditDisplayName] = useState(initialFields.displayName);
  const [marketingConsent, setMarketingConsent] = useState<boolean>(initialFields.marketingConsent);
  const [prevProfile, setPrevProfile] = useState(profile);

  if (profile !== prevProfile) {
    setPrevProfile(profile);
    if (profile) {
      const nextFields = getProfileFieldDefaults(profile);
      setEditUsername(nextFields.username);
      setEditDisplayName(nextFields.displayName);
      if (profile.marketing_emails !== undefined) {
        setMarketingConsent(profile.marketing_emails);
      }
    }
  }

  return {
    editUsername,
    setEditUsername,
    editDisplayName,
    setEditDisplayName,
    marketingConsent,
    setMarketingConsent,
  };
};

const SettingsPage = () => {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const { timezone, setTimezone } = useTimezone();
  const {
    editUsername,
    setEditUsername,
    editDisplayName,
    setEditDisplayName,
    marketingConsent,
    setMarketingConsent,
  } = useSyncedProfileFields(profile);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'unchanged'>('idle');
  const [savingProfile, setSavingProfile] = useState(false);
  const usernameCheckTimer = useRef<NodeJS.Timeout | null>(null);
  const { timeFormat, setTimeFormat } = useTimeFormat();
  const { theme, setTheme } = useTheme();
  const { notifications, setNotifications } = useNotificationSettings(user);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleMarketingConsentChange = async (checked: boolean) => {
    setMarketingConsent(checked);
    if (!user) return;
    if (!supabase) {
      setMarketingConsent(!checked);
      toast.error('Supabase is not configured');
      return;
    }
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ marketing_emails: checked })
        .eq('user_id', user.id);
      if (profileError) {
        console.error('Failed to update marketing consent:', profileError);
        setMarketingConsent(!checked); // revert on error
        toast.error('Failed to update privacy preferences');
      } else {
        toast.success('Privacy preferences updated');
        await refreshProfile();
      }
    } catch (err) {
      console.error('Failed to update marketing consent:', err);
      setMarketingConsent(!checked); // revert on error
      toast.error('Failed to update privacy preferences');
    }
  };

  const handleUsernameEdit = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setEditUsername(cleaned);

    if (cleaned === profile?.username) {
      setUsernameStatus('unchanged');
      return;
    }
    if (cleaned.length < 3) {
      setUsernameStatus('idle');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(cleaned)) {
      setUsernameStatus('invalid');
      return;
    }

    if (!supabase) {
      if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);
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
      try {
        const { data, error } = await supabase.rpc('is_username_available', { uname: cleaned });
        if (error) {
          console.error('Failed to check username availability:', error);
          setUsernameStatus('idle');
          return;
        }
        setUsernameStatus(data ? 'available' : 'taken');
      } catch (err) {
        console.error('Failed to check username availability:', err);
        setUsernameStatus('idle');
      }
    }, 500);
  };

  const saveProfile = async () => {
    if (!user || !supabase) return;
    if (usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'checking') {
      toast.error('Fix username issues before saving');
      return;
    }
    if (editUsername.length > 0 && editUsername.length < 3) {
      toast.error('Username must be at least 3 characters');
      return;
    }

    setSavingProfile(true);
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        username: editUsername || null,
        display_name: editDisplayName || null,
      })
      .eq('user_id', user?.id);

    if (profileError) {
      toast.error('Failed to save profile');
    } else {
      toast.success('Profile updated');
      await refreshProfile();
      setUsernameStatus('idle');
    }
    setSavingProfile(false);
  };

  const updateNotificationSetting = async (key: string, value: boolean) => {
    if (AUTH_ENABLED && !user) {
      toast.error('Please sign in to update settings');
      return;
    }
    if (!supabase) {
      toast.error('Supabase is not configured');
      return;
    }

    const dbKey = key === 'raceStartAlerts' ? 'race_start_alerts' 
      : key === 'favoriteTeamAlerts' ? 'favorite_team_alerts' 
      : 'push_notifications';

    const { error } = await supabase
      .from('notification_subscriptions')
      .update({ [dbKey]: value })
      .eq('user_id', user?.id);

    if (error) {
      toast.error('Failed to update setting');
    } else {
      setNotifications(prev => ({ ...prev, [key]: value }));
      toast.success('Setting updated');
    }
  };

  if (AUTH_ENABLED && !user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md mx-auto text-center glass-card p-8"
          >
            <Settings className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl mb-2">Sign In Required</h2>
            <p className="text-muted-foreground mb-6">
              Please sign in to access your settings and preferences.
            </p>
            <Button asChild className="racing-gradient">
              <Link to="/auth">
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Link>
            </Button>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Settings" url="/settings" noIndex={true} />
      <Header />
      
      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto"
        >
          <h1 className="text-3xl font-bold mb-6">Settings</h1>

          {/* Account */}
          {user && (
            <div className="glass-card p-6 mb-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Account
              </h3>

              <div className="space-y-4">
                {/* Email — read only */}
                <div>
                  <Label className="text-muted-foreground text-xs uppercase tracking-wide">Email</Label>
                  <p className="text-foreground mt-1 text-sm">{user?.email}</p>
                </div>

                {/* Username */}
                <div>
                  <Label htmlFor="settings-username" className="text-muted-foreground text-xs uppercase tracking-wide">
                    Username
                  </Label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">@</span>
                    <Input
                      id="settings-username"
                      value={editUsername}
                      onChange={(e) => handleUsernameEdit(e.target.value)}
                      className="pl-7 bg-muted/30 border-border"
                      placeholder="yourname"
                      maxLength={20}
                      autoCapitalize="none"
                      autoCorrect="off"
                    />
                  </div>
                  {editUsername.length >= 3 && usernameStatus !== 'unchanged' && (
                    <p className={`text-xs mt-1 ${
                      usernameStatus === 'available' ? 'text-green-500' :
                      usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'text-destructive' :
                      'text-muted-foreground'
                    }`}>
                      {usernameStatus === 'available' && `✓ @${editUsername} is available`}
                      {usernameStatus === 'taken' && `✗ @${editUsername} is already taken`}
                      {usernameStatus === 'invalid' && '✗ Invalid characters'}
                      {usernameStatus === 'checking' && 'Checking...'}
                    </p>
                  )}
                </div>

                {/* Display Name */}
                <div>
                  <Label htmlFor="settings-displayname" className="text-muted-foreground text-xs uppercase tracking-wide">
                    Display Name
                  </Label>
                  <Input
                    id="settings-displayname"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="mt-1.5 bg-muted/30 border-border"
                    placeholder="Your Name"
                    maxLength={50}
                  />
                </div>

                <Button
                  onClick={saveProfile}
                  disabled={savingProfile || usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'checking'}
                  className="w-full racing-gradient text-white"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </div>
          )}

          {/* Preferences */}
          <div className="glass-card p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Settings className="w-5 h-5 text-primary" />
              <h2 className="text-lg">Preferences</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Timezone</p>
                  <p className="text-sm text-muted-foreground">Select how session times are displayed</p>
                </div>
                <Select value={timezone} onValueChange={(val: Record<string, unknown>) => setTimezone(val)}>
                  <SelectTrigger className="w-[180px] bg-background/50 border-border/50">
                    <SelectValue placeholder="Select Timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONE_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Time Format</p>
                  <p className="text-sm text-muted-foreground">12-hour or 24-hour clock</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={timeFormat === '24h' ? 'default' : 'outline'}
                    onClick={() => setTimeFormat('24h')}
                    size="sm"
                    className="w-16"
                  >
                    24h
                  </Button>
                  <Button
                    variant={timeFormat === '12h' ? 'default' : 'outline'}
                    onClick={() => setTimeFormat('12h')}
                    size="sm"
                    className="w-16"
                  >
                    12h
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Preferences */}
          <div className="glass-card p-6 mb-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Privacy Preferences</h2>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Marketing Communications</p>
                <p className="text-xs text-muted-foreground">
                  Receive updates about new features and WEC season content. You can unsubscribe at any time.
                </p>
              </div>
              <Switch
                checked={marketingConsent}
                onCheckedChange={handleMarketingConsentChange}
                aria-label="Marketing communications toggle"
              />
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              To exercise your data rights, contact us at{' '}
              <a href="mailto:privacy@wecpitwall.com" className="text-primary hover:underline">
                privacy@wecpitwall.com
              </a>{' '}
              or via this Settings page.
            </p>
          </div>

          {/* Theme */}
          <div className="glass-card p-6 mb-6">
            <h3 className="text-lg font-bold mb-4">Theme</h3>
            <div className="flex gap-3">
              <Button
                variant={theme === 'dark' ? 'default' : 'outline'}
                onClick={() => setTheme('dark')}
                className="flex-1"
              >
                Dark
              </Button>
              <Button
                variant={theme === 'light' ? 'default' : 'outline'}
                onClick={() => setTheme('light')}
                className="flex-1"
              >
                Light
              </Button>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="glass-card p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Bell className="w-5 h-5 text-primary" />
              <h2 className="text-lg">Notifications</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Race Start Alerts</p>
                  <p className="text-sm text-muted-foreground">Get notified before races begin</p>
                </div>
                <Switch
                  checked={notifications.raceStartAlerts}
                  onCheckedChange={(v) => updateNotificationSetting('raceStartAlerts', v)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Favorite Team Alerts</p>
                  <p className="text-sm text-muted-foreground">Updates about your favorite teams</p>
                </div>
                <Switch
                  checked={notifications.favoriteTeamAlerts}
                  onCheckedChange={(v) => updateNotificationSetting('favoriteTeamAlerts', v)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Push Notifications</p>
                  <p className="text-sm text-muted-foreground">Enable browser push notifications</p>
                </div>
                <Switch
                  checked={notifications.pushNotifications}
                  onCheckedChange={(v) => updateNotificationSetting('pushNotifications', v)}
                />
              </div>
            </div>
          </div>

          {/* Favorites Link */}
          <Link to="/favorites" className="glass-card p-6 flex items-center justify-between hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">Favorite Teams & Drivers</p>
                <p className="text-sm text-muted-foreground">Manage your favorites</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>

          {/* Danger Zone */}
          <div className="glass-card p-6 mt-6 border-destructive/20">
            <h3 className="text-lg font-bold text-destructive mb-2">Danger Zone</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Once you delete your account, there is no going back. Please be certain.
            </p>
            <div className="flex gap-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete Account</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Account</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete your account and all associated data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={isDeleting}
                      onClick={async (e) => {
                        e.preventDefault();
                        setIsDeleting(true);

                        if (!supabase) {
                          setIsDeleting(false);
                          toast.error('Failed to delete account. Please contact support.');
                          return;
                        }

                        try {
                          const { error } = await supabase.functions.invoke('delete-user');
                          if (error) {
                            setIsDeleting(false);
                            toast.error('Failed to delete account. Please contact support.');
                            return;
                          }
                          await signOut();
                          toast.success('Account deleted successfully.');
                          navigate('/');
                        } catch (err) {
                          setIsDeleting(false);
                          toast.error('Failed to delete account. Please contact support.');
                        }
                      }}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {isDeleting ? 'Deleting...' : 'Delete Forever'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button variant="outline" onClick={async () => {
                await signOut();
                navigate('/');
              }}>
                Sign Out
              </Button>
            </div>
          </div>

        </motion.div>
      </main>
    </div>
  );
};

export default SettingsPage;
