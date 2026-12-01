import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ACADEMIC_YEARS, SCHOLARSHIP_TEMPLATES } from '../../utils/constants';
import { useApplicationStore } from '../../store/applicationStore';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

const WIZARD_STEPS = [
  'Application Type',
  'Select Scheme',
  'Academic Year',
  'Review Requirements',
  'Create Application',
];

export function NewApplicationPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const createApplication = useApplicationStore((s) => s.createApplication);

  const [step, setStep] = useState(0);
  const [selectedType, setSelectedType] = useState(SCHOLARSHIP_TEMPLATES[0].type);
  const [selectedTemplateId, setSelectedTemplateId] = useState(SCHOLARSHIP_TEMPLATES[0].id);
  const [customName, setCustomName] = useState('');
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0]);
  const [notes, setNotes] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const selectedTemplate =
    SCHOLARSHIP_TEMPLATES.find((t) => t.id === selectedTemplateId) || SCHOLARSHIP_TEMPLATES[0];

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    const matching = SCHOLARSHIP_TEMPLATES.find((t) => t.type === type);
    if (matching) setSelectedTemplateId(matching.id);
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const created = await createApplication({
        templateId: selectedTemplate.id,
        name: customName.trim() || selectedTemplate.name,
        schemeType: selectedTemplate.type,
        academicYear,
        notes: notes.trim(),
      });
      toast.success('Application created.');
      navigate(`/applications/${created.id}`);
    } catch (err) {
      toast.error(err.message || 'Unable to create application.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Applications', to: '/applications' },
          { label: 'New Application' },
        ]}
      />

      <div>
        <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">
          Create New Application Checklist
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Step {step + 1} of {WIZARD_STEPS.length}: {WIZARD_STEPS[step]}
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-5 gap-2" aria-hidden="true">
        {WIZARD_STEPS.map((label, idx) => (
          <div
            key={label}
            className={`h-2 rounded-full ${
              idx < step
                ? 'bg-[var(--color-success)]'
                : idx === step
                ? 'bg-[var(--color-primary-blue)]'
                : 'bg-[var(--color-border)]'
            }`}
          />
        ))}
      </div>

      <Card className="space-y-5">
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)]">
              1. Select Application Type
            </h3>
            <div className="space-y-2.5">
              {SCHOLARSHIP_TEMPLATES.map((tpl) => (
                <label
                  key={tpl.id}
                  className={`flex items-start gap-3 rounded-[var(--radius-md)] border p-4 cursor-pointer ${
                    selectedType === tpl.type
                      ? 'border-[var(--color-primary-blue)] bg-[var(--color-primary-light)]/50'
                      : 'border-[var(--color-border)] bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="applicationType"
                    checked={selectedType === tpl.type}
                    onChange={() => handleTypeSelect(tpl.type)}
                    className="mt-1 accent-[var(--color-primary-blue)]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-main)]">
                      {tpl.type}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{tpl.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)]">
              2. Select Scholarship or Scheme
            </h3>
            <Select
              label="Scheme Template"
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              options={SCHOLARSHIP_TEMPLATES.map((t) => ({
                value: t.id,
                label: t.name,
              }))}
            />
            <Input
              label="Custom Application Label (Optional)"
              placeholder={selectedTemplate.name}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              helperText="Give this checklist a recognizable name if you are preparing multiple applications."
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)]">
              3. Select Academic Year
            </h3>
            <Select
              label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              options={ACADEMIC_YEARS.map((y) => ({ value: y, label: y }))}
            />
            <div>
              <label
                htmlFor="app-notes"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-main)]"
              >
                Preparation Notes (Optional)
              </label>
              <textarea
                id="app-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Need to collect updated fee receipt from college office."
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-blue)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)]">
              4. Review Template Requirements
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              These checklist items will be initialized for{' '}
              <span className="font-semibold">{customName.trim() || selectedTemplate.name}</span>.
              Any matching documents already in your library will link automatically.
            </p>
            <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
              {selectedTemplate.requirements.map((req) => (
                <li key={req.id} className="p-3.5">
                  <p className="text-sm font-medium text-[var(--color-text-main)]">
                    {req.name}{' '}
                    {!req.required && (
                      <span className="text-xs text-[var(--color-text-muted)]">(Optional)</span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">{req.description}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-[var(--color-primary-navy)]">
              <CheckCircle2 className="h-5 w-5 text-[var(--color-success)]" />
              <h3 className="text-lg font-semibold">5. Confirm &amp; Create Application</h3>
            </div>
            <dl className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Application Name</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {customName.trim() || selectedTemplate.name}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Category</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {selectedTemplate.type}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Academic Year</dt>
                <dd className="font-medium text-[var(--color-text-main)]">{academicYear}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Requirements</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {selectedTemplate.requirements.length} checklist items
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Note: Creating an application here prepares your personal document checklist only. It
              does not submit to MahaDBT or any government portal.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
          <div className="flex items-center gap-2">
            <Link to="/applications">
              <Button variant="text">Cancel</Button>
            </Link>
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => setStep((prev) => prev - 1)}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Back
              </Button>
            )}
          </div>

          <div>
            {step < WIZARD_STEPS.length - 1 ? (
              <Button
                onClick={() => setStep((prev) => prev + 1)}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Next
              </Button>
            ) : (
              <Button onClick={handleCreate} isLoading={isCreating}>
                Save &amp; Create Application
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

