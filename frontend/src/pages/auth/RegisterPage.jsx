import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { registerSchema } from '../../utils/validation';
import { useAuthStore } from '../../store/authStore';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { useToast } from '../../hooks/useToast';

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const registerUser = useAuthStore((s) => s.register);

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      mobile: '',
      password: '',
      confirmPassword: '',
      consent: false,
    },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setFormError('');
    try {
      await registerUser({
        fullName: values.fullName,
        email: values.email,
        mobile: values.mobile,
        password: values.password,
      });
      toast.success('Registration started. Please verify your OTP.');
      navigate('/verify-otp');
    } catch (err) {
      setFormError(err.message || 'Unable to register right now.');
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
          Create your student account
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Only basic details are needed to get started. Sensitive document numbers are not required.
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
          label="Full Name"
          required
          placeholder="e.g., Aarav Patil"
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <Input
          label="Email Address"
          type="email"
          required
          placeholder="student@example.edu"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Mobile Number"
          type="tel"
          required
          maxLength={10}
          placeholder="10-digit mobile number"
          helperText="Used for verification code in demo and reminders."
          error={errors.mobile?.message}
          {...register('mobile')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          placeholder="Create a strong password"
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
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          required
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <div>
          <label className="flex items-start gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary-blue)]"
              {...register('consent')}
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="font-medium text-[var(--color-primary-blue)] hover:underline">
                Terms of Use
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-medium text-[var(--color-primary-blue)] hover:underline">
                Privacy Notice
              </Link>
              , and understand this is a preliminary assistance tool.
            </span>
          </label>
          {errors.consent && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {errors.consent.message}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Register &amp; Continue
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[var(--color-primary-blue)] hover:underline">
          Login
        </Link>
      </p>
    </Card>
  );
}

