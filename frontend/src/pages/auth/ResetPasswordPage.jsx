import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { resetPasswordSchema } from '../../utils/validation';
import { authService } from '../../services/authService';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { useToast } from '../../hooks/useToast';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setFormError('');
    try {
      await authService.resetPassword({ password: values.password });
      setIsDone(true);
      toast.success('Password updated successfully.');
    } catch (err) {
      setFormError(err.message || 'Unable to update password.');
    }
  };

  if (isDone) {
    return (
      <Card className="p-6 sm:p-7 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-11 w-11 text-[var(--color-success)]" />
        <h1 className="text-xl font-bold text-[var(--color-primary-navy)]">
          Password Updated
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Your password has been reset. You can now sign in with your new credentials.
        </p>
        <Button className="w-full" onClick={() => navigate('/login')}>
          Continue to Login
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
          Set a new password
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Choose a strong password for your student account.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-[#f3bdb7] bg-[var(--color-error-light)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-error)]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="New Password"
          type={showPassword ? 'text' : 'password'}
          required
          placeholder="Enter new password"
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register('password')}
        />

        <PasswordStrengthMeter password={passwordValue} />

        <Input
          label="Confirm New Password"
          type={showPassword ? 'text' : 'password'}
          required
          placeholder="Re-enter new password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Update Password
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
        <Link to="/login" className="font-semibold text-[var(--color-primary-blue)] hover:underline">
          Back to Login
        </Link>
      </p>
    </Card>
  );
}

