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
import { useTimezone, TIMEZONE_OPTIONS, useTimeFormat, type TimezonePreference } from '@/hooks/useTimezone';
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


type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'unchanged';

const SignInRequiredCard = () => (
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

interface AccountSectionProps {
  email?: string;
  editUsername: string;
  editDisplayName: string;
  usernameStatus: UsernameStatus;
  savingProfile: boolean;
  onUsernameChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSaveProfile: () => void;
}

const AccountSection = ({
  email,
  editUsername,
  editDisplayName,
  usernameStatus,
  savingProfile,
  onUsernameChange,
  onDisplayNameChange,
  onSaveProfile,
}: AccountSectionProps) => {
  const statusColorClass =
    usernameStatus === 'available'
      ? 'text-green-500'
      : usernameStatus === 'taken' || usernameStatus === 'invalid'
        ? 'text-destructive'
        : 'text-muted-foreground';

  const statusText =
    usernameStatus === 'available'
      ? `✓ @${editUsername} is available`
      : usernameStatus === 'taken'
        ? `✗ @${editUsername} is already taken`
        : usernameStatus === 'invalid'
          ? '✗ Invalid characters'
          : usernameStatus === 'checking'
            ? 'Checking...'
            : null;

  return (
    <div className="glass-card p-6 mb-6">
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
        <User className="w-5 h-5 text-primary" />
        Account
      </h3>

      <div className="space-y-4">
        {/* Email — read only */}
        <div>
          <Label className="text-muted-foreground text-xs uppercase tracking-wide">Email</Label>
          <p className="text-foreground mt-1 text-sm">{email}</p>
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
              onChange={(e) => onUsernameChange(e.target.value)}
              className="pl-7 bg-muted/30 border-border"
              placeholder="yourname"
              maxLength={20}
              autoCapitalize="none"
              autoCorrect="off"
            />
          </div>
          {editUsername.length >= 3 && usernameStatus !== 'unchanged' && statusText && (
            <p className={`text-xs mt-1 ${statusColorClass}`}>
              {statusText}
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
            onChange={(e) => onDisplayNameChange(e.target.value)}
            className="mt-1.5 bg-muted/30 border-border"
            placeholder="Your Name"
            maxLength={50}
          />
        </div>

        <Button
          onClick={onSaveProfile}
          disabled={savingProfile || usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'checking'}
          className="w-full racing-gradient text-white"
        >
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </Button>
      </div>
    </div>
  );
};

interface DangerZoneSectionProps {
  isDeleting: boolean;
  onDeleteAccount: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSignOut: () => void;
}

const DangerZoneSection = ({ isDeleting, onDeleteAccount, onSignOut }: DangerZoneSectionProps) => (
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
              onClick={onDeleteAccount}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete Forever'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Button variant="outline" onClick={onSignOut}>
        Sign Out
      </Button>
    </div>
  </div>
);

interface PreferencesSectionProps {
  timezone: TimezonePreference;
  onTimezoneChange: (val: TimezonePreference) => void;
  timeFormat: '12h' | '24h';
  onTimeFormatChange: (val: '12h' | '24h') => void;
  theme: string | undefined;
  onThemeChange: (val: string) => void;
}

const PreferencesSection = ({
  timezone,
  onTimezoneChange,
  timeFormat,
  onTimeFormatChange,
  theme,
  onThemeChange,
}: PreferencesSectionProps) => (
  <>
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
          <Select
            value={timezone}
            onValueChange={(val) => {
              const matched = TIMEZONE_OPTIONS.find(opt => opt.value === val);
              if (matched) onTimezoneChange(matched.value);
            }}
          >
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
              onClick={() => onTimeFormatChange('24h')}
              size="sm"
              className="w-16"
            >
              24h
            </Button>
            <Button
              variant={timeFormat === '12h' ? 'default' : 'outline'}
              onClick={() => onTimeFormatChange('12h')}
              size="sm"
              className="w-16"
            >
              12h
            </Button>
          </div>
        </div>
      </div>
    </div>

    {/* Theme */}
    <div className="glass-card p-6 mb-6">
      <h3 className="text-lg font-bold mb-4">Theme</h3>
      <div className="flex gap-3">
        <Button
          variant={theme === 'dark' ? 'default' : 'outline'}
          onClick={() => onThemeChange('dark')}
          className="flex-1"
        >
          Dark
        </Button>
        <Button
          variant={theme === 'light' ? 'default' : 'outline'}
          onClick={() => onThemeChange('light')}
          className="flex-1"
        >
          Light
        </Button>
      </div>
    </div>
  </>
);

const SettingsPage = () => {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const { timezone, setTimezone } = useTimezone();
  const [draftUsername, setDraftUsername] = useState<string | null>(null);
  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [savingProfile, setSavingProfile] = useState(false);
  const usernameCheckTimer = useRef<NodeJS.Timeout | null>(null);
  const { timeFormat, setTimeFormat } = useTimeFormat();
  const { theme, setTheme } = useTheme();
  const [notifications, setNotifications] = useState({
    raceStartAlerts: true,
    favoriteTeamAlerts: true,
    pushNotifications: false,
  });
  const [draftMarketingConsent, setDraftMarketingConsent] = useState<boolean | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const editUsername = draftUsername ?? profile?.username ?? '';
  const editDisplayName = draftDisplayName ?? profile?.display_name ?? '';
  const marketingConsent = draftMarketingConsent ?? profile?.marketing_emails ?? true;

  useEffect(() => {
    if (!user || !supabase) return;
    let cancelled = false;

    const loadNotificationSettings = async () => {
      const { data } = await supabase
        .from('notification_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (!cancelled && data) {
        setNotifications({
          raceStartAlerts: data.race_start_alerts,
          favoriteTeamAlerts: data.favorite_team_alerts,
          pushNotifications: data.push_notifications,
        });
      }
    };

    loadNotificationSettings();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleMarketingConsentChange = async (checked: boolean) => {
    if (!user) return;
    if (!supabase) {
      toast.error('Supabase is not configured');
      return;
    }
    setDraftMarketingConsent(checked);
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ marketing_emails: checked })
      .eq('user_id', user.id);
    if (profileError) {
      console.error('Failed to update marketing consent:', profileError);
      setDraftMarketingConsent(!checked); // revert on error
      toast.error('Failed to update privacy preferences');
    } else {
      toast.success('Privacy preferences updated');
      await refreshProfile();
      setDraftMarketingConsent(null);
    }
  };

  const handleUsernameEdit = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setDraftUsername(cleaned);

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

    setUsernameStatus('checking');
    if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);
    usernameCheckTimer.current = setTimeout(async () => {
      if (!supabase) {
        setUsernameStatus('idle');
        return;
      }
      const { data } = await supabase.rpc('is_username_available', { uname: cleaned });
      setUsernameStatus(data ? 'available' : 'taken');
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
      .eq('user_id', user.id);

    if (profileError) {
      toast.error('Failed to save profile');
    } else {
      toast.success('Profile updated');
      await refreshProfile();
      setDraftUsername(null);
      setDraftDisplayName(null);
      setUsernameStatus('idle');
    }
    setSavingProfile(false);
  };

  const updateNotificationSetting = async (key: string, value: boolean) => {
    if (!user) {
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
      .eq('user_id', user.id);

    if (error) {
      toast.error('Failed to update setting');
    } else {
      setNotifications(prev => ({ ...prev, [key]: value }));
      toast.success('Setting updated');
    }
  };

  const handleDeleteAccount = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to delete your account.');
      return;
    }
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
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (!user) {
    return <SignInRequiredCard />;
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
          <AccountSection
            email={user.email}
            editUsername={editUsername}
            editDisplayName={editDisplayName}
            usernameStatus={usernameStatus}
            savingProfile={savingProfile}
            onUsernameChange={handleUsernameEdit}
            onDisplayNameChange={setDraftDisplayName}
            onSaveProfile={saveProfile}
          />

          {/* Preferences & Theme */}
          <PreferencesSection
            timezone={timezone}
            onTimezoneChange={setTimezone}
            timeFormat={timeFormat}
            onTimeFormatChange={setTimeFormat}
            theme={theme}
            onThemeChange={setTheme}
          />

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
          {user && (
            <DangerZoneSection
              isDeleting={isDeleting}
              onDeleteAccount={handleDeleteAccount}
              onSignOut={handleSignOut}
            />
          )}

        </motion.div>
      </main>
    </div>
  );
};

export default SettingsPage;
