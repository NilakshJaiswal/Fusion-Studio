import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '@/contexts/AuthContext';
import AuthShell from '@/components/auth/AuthShell';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const Signup = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password', '');

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await signup({ name: values.name, email: values.email, password: values.password });
      toast.success('Account created — 1,200 free credits added');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Sign up failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with 1,200 free credits — no card required."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-brand-400 hover:text-brand-300">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Full name" placeholder="Ada Lovelace" error={errors.name}
          register={register('name', { required: 'Name is required', maxLength: { value: 60, message: 'Name is too long' } })} />
        <Field label="Email" type="email" placeholder="you@example.com" error={errors.email}
          register={register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } })} />
        <Field label="Password" type="password" placeholder="At least 8 characters" error={errors.password}
          register={register('password', { required: 'Password is required', minLength: { value: 8, message: 'Must be at least 8 characters' }, pattern: { value: /\d/, message: 'Must contain at least one number' } })} />
        <Field label="Confirm password" type="password" placeholder="Re-enter your password" error={errors.confirmPassword}
          register={register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === password || 'Passwords do not match' })} />

        <Button type="submit" loading={submitting} className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
};

export default Signup;
