import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Camera, Lock } from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const Profile = () => {
  const { user, patchUser } = useAuth();
  const fileRef = useRef(null);

  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const profileForm = useForm({
    defaultValues: { name: user?.name || '', company: user?.company || '', email: user?.email || '' },
  });

  const passwordForm = useForm();
  const newPassword = passwordForm.watch('newPassword', '');

  const pickAvatar = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return toast.error('Avatar must be JPG, PNG, or WEBP.');
    }
    if (file.size > 10 * 1024 * 1024) {
      return toast.error('Avatar must be under 10MB.');
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const onSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      const form = new FormData();
      form.append('name', values.name);
      form.append('company', values.company || '');
      form.append('email', values.email);
      if (avatarFile) form.append('avatar', avatarFile);

      const { data } = await api.patch('/profile', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      patchUser(data.user);
      setAvatarFile(null);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (values) => {
    setSavingPassword(true);
    try {
      await api.patch('/profile/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      passwordForm.reset();
      toast.success('Password changed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (user?.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-400">Manage your account details and password.</p>
      </div>

      <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
        <div className="mb-6 flex items-center gap-4">
          <div className="relative">
            {avatarPreview ? (
              <img src={avatarPreview} alt="" className="h-20 w-20 rounded-2xl object-cover" />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-xl font-semibold text-white">{initials}</div>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-surface-800 text-slate-200 hover:bg-surface-700" aria-label="Change photo">
              <Camera size={15} />
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickAvatar} />
          </div>
          <div>
            <p className="font-medium text-white">{user?.name}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <p className="mt-1 text-xs text-slate-600">JPG, PNG or WEBP · max 10MB</p>
          </div>
        </div>

        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
          <Field label="Full name" error={profileForm.formState.errors.name}
            register={profileForm.register('name', { required: 'Name is required', maxLength: { value: 60, message: 'Name is too long' } })} />
          <Field label="Company" placeholder="Optional" error={profileForm.formState.errors.company}
            register={profileForm.register('company', { maxLength: { value: 100, message: 'Company name is too long' } })} />
          <Field label="Email" type="email" error={profileForm.formState.errors.email}
            register={profileForm.register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } })} />
          <div className="flex justify-end"><Button type="submit" loading={savingProfile}>Save changes</Button></div>
        </form>
      </div>

      <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
        <div className="mb-4 flex items-center gap-2">
          <Lock size={16} className="text-brand-400" />
          <h2 className="text-sm font-semibold text-white">Change password</h2>
        </div>
        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
          <Field label="Current password" type="password" error={passwordForm.formState.errors.currentPassword}
            register={passwordForm.register('currentPassword', { required: 'Current password is required' })} />
          <Field label="New password" type="password" error={passwordForm.formState.errors.newPassword}
            register={passwordForm.register('newPassword', { required: 'New password is required', minLength: { value: 8, message: 'Must be at least 8 characters' }, pattern: { value: /\d/, message: 'Must contain at least one number' } })} />
          <Field label="Confirm new password" type="password" error={passwordForm.formState.errors.confirmPassword}
            register={passwordForm.register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === newPassword || 'Passwords do not match' })} />
          <div className="flex justify-end"><Button type="submit" variant="secondary" loading={savingPassword}>Update password</Button></div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
