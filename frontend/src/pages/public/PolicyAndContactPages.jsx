import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { supportSchema } from '../../utils/validation';
import { supportService } from '../../services/notificationService';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';
import { useToast } from '../../hooks/useToast';

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Privacy Notice</h1>
      <Card className="space-y-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        <p>
          {BRAND_CONFIG.appName} is designed around student control and data minimization. You are
          only asked for basic account and academic details needed to organize your application
          checklist.
        </p>
        <p>
          Sensitive identifiers such as Aadhaar numbers are masked in the user interface. Do not
          upload sensitive documents unless you are actively using a document check feature.
        </p>
        <p>
          In this frontend MVP demonstration, mock data is stored locally in your browser so you
          can evaluate workflows without transmitting real student records.
        </p>
      </Card>
      <DisclaimerBanner />
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Terms of Use</h1>
      <Card className="space-y-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        <p>
          {BRAND_CONFIG.appName} provides preliminary document checking, formatting guidance, and
          checklist tracking to help students prepare applications.
        </p>
        <p>
          By using this platform, you acknowledge that all verification outputs are advisory only.
          Students remain responsible for reviewing original documents and submitting accurate
          records on official scholarship portals.
        </p>
      </Card>
      <DisclaimerBanner />
    </div>
  );
}

export function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Official Disclaimer</h1>
      <Card className="space-y-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        <p className="font-medium text-[var(--color-text-main)]">{BRAND_CONFIG.disclaimerFull}</p>
        <p>
          Document checks performed by this tool do not verify legal authenticity with issuing
          government departments. Always verify requirements on the official scholarship portal or
          with your college scholarship cell.
        </p>
      </Card>
    </div>
  );
}

export function ContactPage() {
  const toast = useToast();
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(supportSchema),
    defaultValues: { name: '', email: '', category: 'general', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await supportService.submitRequest(values);
      setSubmittedTicket(res.data);
      toast.success('Your inquiry has been submitted.');
      reset();
    } catch (err) {
      toast.error(err.message || 'Unable to submit message.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Contact Support</h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          Have a question about document checklists or using {BRAND_CONFIG.appName}? Send us a
          message or write to {BRAND_CONFIG.supportEmail}.
        </p>
      </div>

      <Card>
        {submittedTicket ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--color-success)]" />
            <h2 className="text-lg font-semibold text-[var(--color-text-main)]">
              Message Received ({submittedTicket.id})
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Thank you for contacting us. This demo submission has been recorded.
            </p>
            <Button variant="outline" onClick={() => setSubmittedTicket(null)}>
              Send Another Message
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full Name"
              required
              placeholder="Enter your name"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email Address"
              type="email"
              required
              placeholder="student@example.edu"
              error={errors.email?.message}
              {...register('email')}
            />
            <Select
              label="Topic"
              required
              options={[
                { value: 'general', label: 'General Question' },
                { value: 'checklist', label: 'Checklist Requirements' },
                { value: 'upload', label: 'Document Upload Issue' },
                { value: 'feedback', label: 'Feedback & Suggestions' },
              ]}
              error={errors.category?.message}
              {...register('category')}
            />
            <div>
              <label
                htmlFor="contact-message"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-main)]"
              >
                Message <span className="text-[var(--color-error)]">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                placeholder="Describe how we can help..."
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-blue)] focus:outline-none"
                {...register('message')}
              />
              {errors.message && (
                <p className="mt-1 text-xs font-medium text-[var(--color-error)]">
                  {errors.message.message}
                </p>
              )}
            </div>
            <Button type="submit" isLoading={isSubmitting}>
              Submit Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

