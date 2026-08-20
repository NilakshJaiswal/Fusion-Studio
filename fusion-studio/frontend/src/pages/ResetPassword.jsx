import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '@/contexts/AuthContext';
import api, { tokenStore } from '@/services/api';
import AuthShell from '@/components/auth/AuthShell';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { patchUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password', '');

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, {
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      if (data.accessToken) tokenStore.set(data.accessToken);
      if (data.user) patchUser(data.user);
      toast.success('Password reset — you are now signed in');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset link is invalid or expired');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you haven't used before."
      footer={<Link to="/login" className="font-medium text-brand-400 hover:text-brand-300">Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="New password" type="password" placeholder="At least 8 characters" error={errors.password}
          register={register('password', { required: 'Password is required', minLength: { value: 8, message: 'Must be at least 8 characters' }, pattern: { value: /\d/, message: 'Must contain at least one number' } })} />
        <Field label="Confirm new password" type="password" placeholder="Re-enter your password" error={errors.confirmPassword}
          register={register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === password || 'Passwords do not match' })} />
        <Button type="submit" loading={submitting} className="w-full">Reset password</Button>
      </form>
    </AuthShell>
  );
};

export default ResetPassword;
