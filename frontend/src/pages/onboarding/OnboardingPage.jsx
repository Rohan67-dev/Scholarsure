import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useApplicationStore } from '../../store/applicationStore';
import { ACADEMIC_YEARS, SCHOLARSHIP_TEMPLATES } from '../../utils/constants';
import { indianMobileRegex } from '../../utils/validation';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';
import { useToast } from '../../hooks/useToast';

const STEPS = [
  'Personal Info',
  'Education',
  'Application',
  'Preferences',
  'Complete',
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const createApplication = useApplicationStore((s) => s.createApplication);
  const applications = useApplicationStore((s) => s.applications);

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    dateOfBirth: user?.dateOfBirth || '',
    mobile: user?.mobile || '',
    email: user?.email || '',
    college: user?.college || '',
    university: user?.university || '',
    course: user?.course || '',
    currentAcademicYear: user?.currentAcademicYear || 'First Year (FE)',
    admissionType: user?.admissionType || '',
    selectedTemplateId: SCHOLARSHIP_TEMPLATES[0].id,
    scholarshipAcademicYear: user?.scholarshipAcademicYear || '2026–27',
    preferredScholarship: user?.preferredScholarship || '',
    statusUpdates: user?.preferences?.statusUpdates ?? true,
    checklistUpdates: user?.preferences?.checklistUpdates ?? true,
    expiryReminders: user?.preferences?.expiryReminders ?? true,
  });

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateCurrentStep = () => {
    const nextErrors = {};
    if (step === 0) {
      if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.';
      if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        nextErrors.email = 'Enter a valid email address.';
      }
      if (!indianMobileRegex.test(form.mobile.trim())) {
        nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number.';
      }
    } else if (step === 1) {
      if (!form.college.trim()) nextErrors.college = 'College name is required.';
      if (!form.university.trim()) nextErrors.university = 'University name is required.';
      if (!form.course.trim()) nextErrors.course = 'Course is required.';
      if (!form.currentAcademicYear) nextErrors.currentAcademicYear = 'Select academic year.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveAndNext = async () => {
    if (!validateCurrentStep()) return;

    setIsSaving(true);
    try {
      const selectedTemplate = SCHOLARSHIP_TEMPLATES.find(
        (t) => t.id === form.selectedTemplateId
      );

      await updateProfile({
        fullName: form.fullName.trim(),
        dateOfBirth: form.dateOfBirth,
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        college: form.college.trim(),
        university: form.university.trim(),
        course: form.course.trim(),
        currentAcademicYear: form.currentAcademicYear,
        admissionType: form.admissionType,
        preferredScholarship:
          form.preferredScholarship.trim() || selectedTemplate?.name || '',
        scholarshipAcademicYear: form.scholarshipAcademicYear,
        preferences: {
          statusUpdates: form.statusUpdates,
          checklistUpdates: form.checklistUpdates,
          expiryReminders: form.expiryReminders,
        },
        onboardingCompleted: step >= 3,
      });

      if (step === 2 && applications.length === 0 && selectedTemplate) {
        await createApplication({
          templateId: selectedTemplate.id,
          name: form.preferredScholarship.trim() || selectedTemplate.name,
          schemeType: selectedTemplate.type,
          academicYear: form.scholarshipAcademicYear,
        });
      }

      if (step < STEPS.length - 1) {
        setStep((prev) => prev + 1);
      }
    } catch (err) {
      toast.error(err.message || 'Unable to save progress.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkipOptional = () => {
    if (step === 2 || step === 3) {
      setStep((prev) => prev + 1);
    }
  };

  const handleFinish = async () => {
    await updateProfile({ onboardingCompleted: true });
    toast.success('Profile setup complete.');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-main)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo showTagline />
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>

        {/* Stepper */}
        <nav aria-label="Onboarding progress">
          <ol className="grid grid-cols-5 gap-2">
            {STEPS.map((label, idx) => {
              const isDone = idx < step;
              const isCurrent = idx === step;
              return (
                <li key={label} className="flex flex-col gap-1.5">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      isDone
                        ? 'bg-[var(--color-success)]'
                        : isCurrent
                        ? 'bg-[var(--color-primary-blue)]'
                        : 'bg-[var(--color-border)]'
                    }`}
                  />
                  <span
                    className={`hidden sm:block text-[11px] font-medium ${
                      isCurrent
                        ? 'text-[var(--color-primary-navy)]'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        <Card className="p-6 sm:p-7">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-primary-navy)]">
                  Personal Information
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Confirm your basic contact details. Sensitive identity numbers are not required.
                </p>
              </div>
              <Input
                label="Full Name"
                required
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                error={errors.fullName}
              />
              <Input
                label="Date of Birth (Optional)"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => updateField('dateOfBirth', e.target.value)}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Mobile Number"
                  required
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  error={errors.mobile}
                />
                <Input
                  label="Email Address"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  error={errors.email}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-primary-navy)]">
                  Education Information
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Tell us about your current college and course in Maharashtra.
                </p>
              </div>
              <Input
                label="College / Institute Name"
                required
                placeholder="e.g., Example Engineering College"
                value={form.college}
                onChange={(e) => updateField('college', e.target.value)}
                error={errors.college}
              />
              <Input
                label="University / Board"
                required
                placeholder="e.g., Savitribai Phule Pune University"
                value={form.university}
                onChange={(e) => updateField('university', e.target.value)}
                error={errors.university}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Course / Program"
                  required
                  placeholder="e.g., B.E. Computer Engineering"
                  value={form.course}
                  onChange={(e) => updateField('course', e.target.value)}
                  error={errors.course}
                />
                <Select
                  label="Current Academic Year"
                  required
                  value={form.currentAcademicYear}
                  onChange={(e) => updateField('currentAcademicYear', e.target.value)}
                  error={errors.currentAcademicYear}
                  options={[
                    { value: 'First Year (FE)', label: 'First Year' },
                    { value: 'Second Year (SE)', label: 'Second Year' },
                    { value: 'Third Year (TE)', label: 'Third Year' },
                    { value: 'Final Year (BE)', label: 'Final Year' },
                    { value: 'Postgraduate', label: 'Postgraduate' },
                  ]}
                />
              </div>
              <Select
                label="Admission Type (Optional)"
                value={form.admissionType}
                onChange={(e) => updateField('admissionType', e.target.value)}
                placeholder="Select admission type (optional)"
                options={[
                  { value: 'CAP Round', label: 'CAP Round / Centralized Admission' },
                  { value: 'Institute Level', label: 'Institute Level' },
                  { value: 'Direct Second Year', label: 'Direct Second Year (DSE)' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-primary-navy)]">
                  Application Information
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Select a scholarship or fee scheme to prepare your initial document checklist.
                </p>
              </div>
              <Select
                label="Scholarship / Application Category"
                value={form.selectedTemplateId}
                onChange={(e) => updateField('selectedTemplateId', e.target.value)}
                options={SCHOLARSHIP_TEMPLATES.map((t) => ({
                  value: t.id,
                  label: `${t.type} — ${t.name}`,
                }))}
              />
              <Select
                label="Target Academic Year"
                value={form.scholarshipAcademicYear}
                onChange={(e) => updateField('scholarshipAcademicYear', e.target.value)}
                options={ACADEMIC_YEARS.map((y) => ({ value: y, label: y }))}
              />
              <Input
                label="Specific Scholarship Name (Optional)"
                placeholder="Leave blank to use selected template name"
                value={form.preferredScholarship}
                onChange={(e) => updateField('preferredScholarship', e.target.value)}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-primary-navy)]">
                  Notification Preferences
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Choose which helpful reminders you would like to see in your workspace.
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    key: 'statusUpdates',
                    title: 'Document status updates',
                    desc: 'Notify me when preliminary document checks finish or find an issue.',
                  },
                  {
                    key: 'checklistUpdates',
                    title: 'Checklist progress reminders',
                    desc: 'Remind me about missing requirements for active applications.',
                  },
                  {
                    key: 'expiryReminders',
                    title: 'Certificate expiry alerts',
                    desc: 'Notify me when time-limited certificates approach expiry.',
                  },
                ].map((pref) => (
                  <label
                    key={pref.key}
                    className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form[pref.key]}
                      onChange={(e) => updateField(pref.key, e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-primary-blue)]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[var(--color-text-main)]">
                        {pref.title}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{pref.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-primary-light)]/60 p-3 text-xs text-[var(--color-primary-navy)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary-blue)]" />
                <span>
                  You never need to upload Aadhaar, bank, or caste documents until you want to
                  run a preliminary check on them.
                </span>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="py-4 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-success-light)] text-[var(--color-success)]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-bold text-[var(--color-primary-navy)]">
                You Are Ready to Begin
              </h1>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
                Your profile is saved, {form.fullName || 'Student'}. Head to your dashboard to
                upload documents, review your checklist, and inspect preliminary reports.
              </p>
              <div className="pt-2">
                <Button size="lg" onClick={handleFinish}>
                  Go to Dashboard
                </Button>
              </div>
            </div>
          )}

          {step < 4 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-5">
              <div>
                {step > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => setStep((prev) => prev - 1)}
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                  >
                    Previous
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {(step === 2 || step === 3) && (
                  <Button variant="text" onClick={handleSkipOptional}>
                    Skip for now
                  </Button>
                )}
                <Button
                  onClick={handleSaveAndNext}
                  isLoading={isSaving}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Save &amp; Continue
                </Button>
              </div>
            </div>
          )}
        </Card>

        <DisclaimerBanner compact />
      </div>
    </div>
  );
}

