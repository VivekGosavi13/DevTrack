import { useState } from 'react';
import { KeyRound, LogOut, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';

import PageHeading from '../components/common/PageHeading.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/format.js';
import * as authService from '../services/auth.service.js';

export default function Settings() {
  const { user, updateUser, logout } = useAuth();

  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const updateProfileField = (field) => (event) => {
    setProfile((current) => ({ ...current, [field]: event.target.value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    const next = {};
    if (!profile.name.trim()) next.name = 'Name is required';
    else if (profile.name.trim().length < 2) next.name = 'Use at least 2 characters';
    if (!profile.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) next.email = 'Enter a valid email address';
    setProfileErrors(next);
    if (Object.keys(next).length) return;

    setSavingProfile(true);
    try {
      const result = await authService.updateProfile({ name: profile.name.trim(), email: profile.email.trim() });
      updateUser(result.user);
      toast.success('Profile updated');
    } catch (error) {
      if (error.fieldErrors?.length) {
        setProfileErrors(Object.fromEntries(error.fieldErrors.map((item) => [item.field, item.message])));
      }
      toast.error(error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePasswordField = (field) => (event) => {
    setPasswords((current) => ({ ...current, [field]: event.target.value }));
    setPasswordErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    const next = {};
    if (!passwords.currentPassword) next.currentPassword = 'Current password is required';
    if (!passwords.newPassword) next.newPassword = 'New password is required';
    else if (passwords.newPassword.length < 8) next.newPassword = 'Password must be at least 8 characters';
    if (!passwords.confirmNewPassword) next.confirmNewPassword = 'Please confirm the new password';
    else if (passwords.newPassword !== passwords.confirmNewPassword) next.confirmNewPassword = 'Passwords do not match';
    setPasswordErrors(next);
    if (Object.keys(next).length) return;

    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      toast.success('Password updated');
    } catch (error) {
      if (error.fieldErrors?.length) {
        setPasswordErrors(Object.fromEntries(error.fieldErrors.map((item) => [item.field, item.message])));
      }
      toast.error(error.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeading title="Settings" subtitle="Your profile, password and account details." />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <User className="h-4 w-4 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Profile</h2>
          </div>

          <form onSubmit={submitProfile} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" value={profile.name} onChange={updateProfileField('name')} error={profileErrors.name} required />
              <Input label="Email" type="email" value={profile.email} onChange={updateProfileField('email')} error={profileErrors.email} required />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" loading={savingProfile}>
                Save profile
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setProfile({ name: user?.name || '', email: user?.email || '' });
                  setProfileErrors({});
                }}
              >
                Reset
              </Button>
            </div>
          </form>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Account</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-2xs uppercase tracking-wide text-muted">Member since</dt>
              <dd className="text-ink">{formatDate(user?.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-2xs uppercase tracking-wide text-muted">Email</dt>
              <dd className="break-all text-ink">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-2xs uppercase tracking-wide text-muted">Session</dt>
              <dd className="text-ink">Signed in with an HttpOnly cookie</dd>
            </div>
          </dl>
          <Button variant="secondary" icon={LogOut} className="mt-4 w-full justify-center" onClick={logout}>
            Sign out
          </Button>
        </section>

        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Change password</h2>
          </div>

          <form onSubmit={submitPassword} className="space-y-4" noValidate>
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={updatePasswordField('currentPassword')}
              error={passwordErrors.currentPassword}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New password"
                type="password"
                autoComplete="new-password"
                value={passwords.newPassword}
                onChange={updatePasswordField('newPassword')}
                error={passwordErrors.newPassword}
                hint="At least 8 characters"
                required
              />
              <Input
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                value={passwords.confirmNewPassword}
                onChange={updatePasswordField('confirmNewPassword')}
                error={passwordErrors.confirmNewPassword}
                required
              />
            </div>
            <Button type="submit" loading={savingPassword}>
              Update password
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
