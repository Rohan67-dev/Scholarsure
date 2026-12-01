import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, Smartphone } from 'lucide-react';
import { loginSchema, indianMobileRegex } from '../../utils/validation';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { API_CONFIG } from '../../config/brand';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const login = useAuthStore((s) => s.login);
  const demoLogin = useAuthStore((s) => s.demoLogin);
  const setPendingAuth = useAuthStore((s) => s.setPendingAuth);

  const [showPassword, setShowPassword] = useState(false);
  const [loginMode, setLoginMode] = useState('password'); // 'password' | 'otp'
  const [otpIdentifier, setOtpIdentifier] = useState('');
  const [otpError, setOtpError] = useState('');
  const [formError, setFormError] = useState('');
  const [isOtpSending, setIsOtpSending] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const redirectAfterAuth = (user) => {
    if (user && !user.onboardingCompleted) {
      navigate('/onboarding', { replace: true });
    } else {
      navigate(from, { replace: true });
    }
  };

  const onSubmitPassword = async (values) => {
    setFormError('');
    try {
      const res = await login(values);
      toast.success('Signed in successfully.');
      redirectAfterAuth(res.data.user);
    } catch (err) {
      setFormError(err.message || 'Unable to sign in. Please check your credentials.');
    }
  };

  const onSubmitOtpRequest = async (e) => {
    e.preventDefault();
    setOtpError('');
    const trimmed = otpIdentifier.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const isPhone = indianMobileRegex.test(trimmed);

    if (!isEmail && !isPhone) {
      setOtpError('Enter a valid email address or 10-digit Indian mobile number.');
      return;
    }

    setIsOtpSending(true);
    try {
      await authService.resendOtp({ identifier: trimmed });
      setPendingAuth({ identifier: trimmed, purpose: 'login' });
      toast.info('Verification code sent.');
      navigate('/verify-otp');
    } catch (err) {
      setOtpError(err.message || 'Unable to send OTP.');
    } finally {
      setIsOtpSending(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);
    setFormError('');
    try {
      const res = await demoLogin();
      toast.success('Signed in with demo student profile (Aarav Patil).');
      redirectAfterAuth(res.data.user);
    } catch (err) {
      setFormError(err.message || 'Demo sign-in failed.');
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
          Sign in to your account
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Access your scholarship checklists and document verification reports.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mb-5 grid grid-cols-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-1">
        <button
          type="button"
          onClick={() => {
            setLoginMode('password');
            setFormError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] py-2 text-xs font-medium transition-colors cursor-pointer ${
            loginMode === 'password'
              ? 'bg-white text-[var(--color-primary-navy)] shadow-xs'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)]'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Password Login
        </button>
        <button
          type="button"
          onClick={() => {
            setLoginMode('otp');
            setFormError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] py-2 text-xs font-medium transition-colors cursor-pointer ${
            loginMode === 'otp'
              ? 'bg-white text-[var(--color-primary-navy)] shadow-xs'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)]'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          OTP Login
        </button>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-[#f3bdb7] bg-[var(--color-error-light)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-error)]"
        >
          {formError}
        </div>
      )}

      {loginMode === 'password' ? (
        <form onSubmit={handleSubmit(onSubmitPassword)} className="space-y-4" noValidate>
          <Input
            label="Email address or mobile number"
            required
            autoComplete="username"
            placeholder="aarav@example.edu or 9876543210"
            error={errors.identifier?.message}
            {...register('identifier')}
          />

          <Input
            label="Password"
            required
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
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

          <div className="flex items-center justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Login
          </Button>
        </form>
      ) : (
        <form onSubmit={onSubmitOtpRequest} className="space-y-4" noValidate>
          <Input
            label="Email address or mobile number"
            required
            value={otpIdentifier}
            onChange={(e) => setOtpIdentifier(e.target.value)}
            placeholder="Enter registered email or 10-digit mobile"
            error={otpError}
          />
          <Button type="submit" className="w-full" isLoading={isOtpSending}>
            Send Verification OTP
          </Button>
        </form>
      )}

      {API_CONFIG.useMockApi && (
        <div className="mt-5 border-t border-[var(--color-border)] pt-4">
          <Button
            variant="secondary"
            className="w-full"
            onClick={handleDemoLogin}
            isLoading={isDemoLoading}
          >
            Continue as Demo Student (Aarav Patil)
          </Button>
          <p className="mt-1.5 text-center text-[11px] text-[var(--color-text-muted)]">
            Loads sample Maharashtra student data for previewing workflows.
          </p>
        </div>
      )}

      <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
        New student?{' '}
        <Link to="/register" className="font-semibold text-[var(--color-primary-blue)] hover:underline">
          Create an account
        </Link>
      </p>
    </Card>
  );
}

