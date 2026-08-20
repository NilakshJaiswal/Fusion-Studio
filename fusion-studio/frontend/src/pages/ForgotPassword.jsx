import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { MailCheck } from 'lucide-react';
import api from '@/services/api';
import AuthShell from '@/components/auth/AuthShell';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const ForgotPassword = () => {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, getValues, formState: { errors } } = useForm();

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: values.email });
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle={`If an account exists for ${getValues('email')}, we've sent a link to reset your password.`}
        footer={<Link to="/login" className="font-medium text-brand-400 hover:text-brand-300">Back to sign in</Link>}
      >
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/5 bg-surface-800/40 px-6 py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-500/15 text-brand-400"><MailCheck size={22} /></span>
          <p className="text-sm text-slate-400">
            The link expires in 15 minutes. Didn't get it? Check spam, or{' '}
            <button onClick={() => setSent(false)} className="font-medium text-brand-400 hover:text-brand-300">try again</button>.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link."
      footer={<Link to="/login" className="font-medium text-brand-400 hover:text-brand-300">Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Email" type="email" placeholder="you@example.com" error={errors.email}
          register={register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } })} />
        <Button type="submit" loading={submitting} className="w-full">Send reset link</Button>
      </form>
    </AuthShell>
  );
};

export default ForgotPassword;
