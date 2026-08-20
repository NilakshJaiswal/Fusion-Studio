import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '@/contexts/AuthContext';
import AuthShell from '@/components/auth/AuthShell';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const from = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await login(values);
      toast.success('Welcome back');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to your studio."
      footer={<>Don't have an account? <Link to="/signup" className="font-medium text-brand-400 hover:text-brand-300">Create one</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Email" type="email" placeholder="you@example.com" error={errors.email}
          register={register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } })} />
        <Field label="Password" type="password" placeholder="********" error={errors.password}
          register={register('password', { required: 'Password is required' })} />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-slate-400">
            <input type="checkbox" {...register('rememberMe')} className="h-4 w-4 rounded border-white/10 bg-surface-800 text-brand-500 focus:ring-brand-500/40" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm text-brand-400 hover:text-brand-300">Forgot password?</Link>
        </div>

        <Button type="submit" loading={submitting} className="w-full">Sign in</Button>
      </form>
    </AuthShell>
  );
};

export default Login;
