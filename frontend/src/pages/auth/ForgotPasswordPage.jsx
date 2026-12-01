import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '../../utils/validation';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const setPendingAuth = useAuthStore((s) => s.setPendingAuth);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: '' },
  });

  const onSubmit = async (values) => {
    setFormError('');
    try {
      await authService.forgotPassword(values);
      setPendingAuth({ identifier: values.identifier, purpose: 'forgot-password' });
      toast.info('Verification code sent.');
      navigate('/verify-otp');
    } catch (err) {
      setFormError(err.message || 'Unable to process request.');
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
          Reset your password
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Enter your registered email address or mobile number to receive a verification OTP.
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
          label="Registered Email or Mobile Number"
          required
          placeholder="student@example.edu or 9876543210"
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Send Verification Code
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-[var(--color-primary-blue)] hover:underline">
          Back to Login
        </Link>
      </p>
    </Card>
  );
}

