import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, FileWarning, HelpCircle, UploadCloud, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { supportSchema } from '../../utils/validation';
import { supportService } from '../../services/notificationService';
import { FAQ_ITEMS } from '../../data/publicContent';
import { Card, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export function HelpSupportPage() {
  const user = useAuthStore((s) => s.user);
  const toast = useToast();
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(supportSchema),
    defaultValues: {
      name: user?.fullName || '',
      email: user?.email || '',
      category: 'document_check',
      message: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const res = await supportService.submitRequest(values);
      setSubmittedTicket(res.data);
      toast.success('Support request submitted.');
      reset({ ...values, message: '' });
    } catch (err) {
      toast.error(err.message || 'Unable to submit support request.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">Help &amp; Support</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Guides for scanning documents, understanding preliminary checks, and reaching support.
        </p>
      </div>

      {/* Guides */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
            <UploadCloud className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-[var(--color-text-main)]">
            Uploading Documents Guide
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            <li>• Use PDF, JPG, JPEG, or PNG files under 5 MB.</li>
            <li>• Place documents flat in bright, even light without shadows.</li>
            <li>• Include all four corners and every page of multi-page certificates.</li>
          </ul>
        </Card>

        <Card>
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-[var(--color-text-main)]">
            How Preliminary Checks Work
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Preliminary checks review scan readability, expected fields, certificate dates, and
            name consistency across your uploaded files. They assist your review and do not certify
            official authenticity.
          </p>
        </Card>

        <Card>
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning-light)] text-[var(--color-warning)]">
            <FileWarning className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-[var(--color-text-main)]">
            Common Document Issues
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            <li>• Initials vs full middle name differences across SSC &amp; Income certificates.</li>
            <li>• Outdated financial-year Income or Non-Creamy Layer certificates.</li>
            <li>• Missing current-year fee receipts.</li>
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* FAQs */}
        <Card className="lg:col-span-6">
          <CardHeader
            title="Frequently Asked Questions"
            action={<HelpCircle className="h-4 w-4 text-[var(--color-text-muted)]" />}
          />
          <div className="divide-y divide-[var(--color-border)]">
            {FAQ_ITEMS.map((faq) => (
              <div key={faq.question} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-[var(--color-text-main)]">
                  {faq.question}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Contact Support Form */}
        <Card className="lg:col-span-6">
          <CardHeader
            title="Contact Support"
            subtitle="Report a problem or ask a question about your checklist."
          />

          {submittedTicket ? (
            <div className="rounded-[var(--radius-md)] border border-[#b9e2c9] bg-[var(--color-success-light)]/60 p-5 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--color-success)]" />
              <h4 className="text-base font-semibold text-[var(--color-text-main)]">
                Support Request Recorded ({submittedTicket.id})
              </h4>
              <p className="text-xs text-[var(--color-text-secondary)]">
                We received your support message. In mock mode, this confirms the validated form
                submission workflow.
              </p>
              <Button size="sm" variant="outline" onClick={() => setSubmittedTicket(null)}>
                Send Another Request
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <Input
                label="Name"
                required
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Email"
                type="email"
                required
                error={errors.email?.message}
                {...register('email')}
              />
              <Select
                label="Category"
                required
                options={[
                  { value: 'document_check', label: 'Document Check / Report Question' },
                  { value: 'upload_error', label: 'File Upload Issue' },
                  { value: 'checklist', label: 'Scholarship Checklist Help' },
                  { value: 'account', label: 'Account & Profile' },
                ]}
                error={errors.category?.message}
                {...register('category')}
              />
              <div>
                <label
                  htmlFor="support-message"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-main)]"
                >
                  Message <span className="text-[var(--color-error)]">*</span>
                </label>
                <textarea
                  id="support-message"
                  rows={4}
                  placeholder="Describe your question or issue..."
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-blue)] focus:outline-none"
                  {...register('message')}
                />
                {errors.message && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
                    {errors.message.message}
                  </p>
                )}
              </div>
              <Button type="submit" isLoading={isSubmitting}>
                Submit Support Request
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

