import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { HOW_IT_WORKS_STEPS, PLATFORM_FEATURES, SUPPORTED_DOCUMENTS, FAQ_ITEMS } from '../../data/publicContent';
import { Button } from '../../components/common/Button';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">How MahaSahayak Works</h1>
        <p className="mt-2 text-base text-[var(--color-text-secondary)]">
          Follow four practical steps to organize and review your documents before applying.
        </p>
      </div>

      <div className="space-y-4">
        {HOW_IT_WORKS_STEPS.map((item) => (
          <div
            key={item.step}
            className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-6 sm:flex-row sm:items-start"
          >
            <div className="inline-flex h-10 w-16 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-navy)] text-sm font-bold text-white">
              Step {item.step}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text-main)]">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      <DisclaimerBanner />

      <div className="flex flex-wrap gap-3">
        <Link to="/register">
          <Button rightIcon={<ArrowRight className="h-4 w-4" />}>Check My Documents</Button>
        </Link>
        <Link to="/documents-supported">
          <Button variant="outline">View Supported Documents</Button>
        </Link>
      </div>
    </div>
  );
}

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Platform Features</h1>
        <p className="mt-2 text-base text-[var(--color-text-secondary)]">
          Designed specifically to help Maharashtra students prevent avoidable document issues.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PLATFORM_FEATURES.map((f) => (
          <div
            key={f.id}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text-main)]">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {f.description}
            </p>
          </div>
        ))}
      </div>

      <DisclaimerBanner />
    </div>
  );
}

export function SupportedDocumentsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">Supported Documents</h1>
        <p className="mt-2 text-base text-[var(--color-text-secondary)]">
          Document requirements vary depending on the scholarship or educational scheme selected.
          Only upload documents needed for your checklist.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {SUPPORTED_DOCUMENTS.map((doc) => (
          <div
            key={doc.name}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text-main)]">{doc.name}</h2>
            <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">{doc.note}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link to="/register">
          <Button>Create Account to Upload</Button>
        </Link>
        <Link to="/faq">
          <Button variant="outline">Read FAQs</Button>
        </Link>
      </div>
    </div>
  );
}

export function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-primary-navy)]">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-base text-[var(--color-text-secondary)]">
          Answers to common questions about MahaSahayak, document checks, and privacy.
        </p>
      </div>

      <div className="space-y-4">
        {FAQ_ITEMS.map((item) => (
          <div
            key={item.question}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text-main)]">{item.question}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {item.answer}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

