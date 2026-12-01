import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

const OTP_LENGTH = 6;

export function VerifyOtpPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const pendingAuth = useAuthStore((s) => s.pendingAuth);
  const verifyOtp = useAuthStore((s) => s.verifyOtp);

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const inputsRef = useRef([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleChange = (index, value) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      setError('');
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, OTP_LENGTH).split('');
      const next = Array(OTP_LENGTH).fill('');
      pasted.forEach((char, i) => {
        next[i] = char;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
      inputsRef.current[focusIdx]?.focus();
      setError('');
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setError('');
    if (index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pastedText) return;
    const next = Array(OTP_LENGTH).fill('');
    pastedText.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setError('');
    const focusIdx = Math.min(pastedText.length, OTP_LENGTH - 1);
    inputsRef.current[focusIdx]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits of the verification code.');
      return;
    }

    setIsVerifying(true);
    setError('');
    setIsExpired(false);

    try {
      const res = await verifyOtp(code);
      toast.success('OTP verified successfully.');
      if (pendingAuth?.purpose === 'forgot-password') {
        navigate('/reset-password', { replace: true });
      } else if (res?.data?.user && !res.data.user.onboardingCompleted) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      if (err.status === 410) {
        setIsExpired(true);
      }
      setError(err.message || 'Invalid verification code.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setError('');
    setIsExpired(false);
    try {
      await authService.resendOtp({ identifier: pendingAuth?.identifier || '' });
      setDigits(Array(OTP_LENGTH).fill(''));
      setSecondsLeft(45);
      toast.info('A new verification code has been sent.');
      inputsRef.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Unable to resend OTP.');
    } finally {
      setIsResending(false);
    }
  };

  const changeRoute =
    pendingAuth?.purpose === 'forgot-password'
      ? '/forgot-password'
      : pendingAuth?.purpose === 'login'
      ? '/login'
      : '/register';

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
          Verify your OTP
        </h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
          Enter the 6-digit verification code sent to{' '}
          <span className="font-medium text-[var(--color-text-main)]">
            {pendingAuth?.identifier || 'your registered contact'}
          </span>
          .
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-[#f3bdb7] bg-[var(--color-error-light)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-error)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-5">
        <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={handlePaste}>
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              value={digit}
              aria-label={`OTP digit ${index + 1}`}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={`h-12 w-10 sm:w-12 rounded-[var(--radius-md)] border text-center text-lg font-semibold text-[var(--color-text-main)] focus:border-[var(--color-primary-blue)] focus:outline-none ${
                error
                  ? 'border-[var(--color-error)] bg-[var(--color-error-light)]/20'
                  : 'border-[var(--color-border-strong)] bg-white'
              }`}
            />
          ))}
        </div>

        <Button
          type="submit"
          className="w-full"
          isLoading={isVerifying}
          disabled={isExpired}
        >
          Verify Code
        </Button>
      </form>

      <div className="mt-5 flex flex-col items-center gap-2 text-xs text-[var(--color-text-secondary)]">
        {secondsLeft > 0 ? (
          <p>
            Resend available in <span className="font-semibold">{secondsLeft}s</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="font-semibold text-[var(--color-primary-blue)] hover:underline cursor-pointer disabled:opacity-50"
          >
            {isResending ? 'Sending...' : 'Resend OTP'}
          </button>
        )}

        <Link to={changeRoute} className="font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary-blue)]">
          Change email / mobile number
        </Link>
      </div>
    </Card>
  );
}

