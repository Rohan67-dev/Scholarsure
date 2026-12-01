import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  FileWarning,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  FileText,
  Clock,
  GitCompareArrows,
  ListChecks,
  FolderOpen,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  COMMON_PROBLEMS,
  HOW_IT_WORKS_STEPS,
  PLATFORM_FEATURES,
  SUPPORTED_DOCUMENTS,
  FAQ_ITEMS,
} from '../../data/publicContent';

const PROBLEM_ICONS = [GitCompareArrows, FileWarning, Clock, AlertTriangle, ListChecks];
const FEATURE_ICONS = [
  ListChecks,
  FolderOpen,
  CheckCircle2,
  GitCompareArrows,
  FileWarning,
  Clock,
  Sparkles,
];

export function LandingPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6">
            <Badge tone="info" className="mb-4">
              Preliminary Document Assistant for Maharashtra Students
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--color-primary-navy)] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Prepare Your Documents. Apply With Confidence.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg">
              Check your scholarship documents, identify missing information, and catch common
              errors before submitting your application.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/register">
                <Button size="lg" className="w-full sm:w-auto" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Check My Documents
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Learn How It Works
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-[var(--color-text-muted)]">
              Independent student support tool. Provides preliminary checks only — not an official
              government portal.
            </p>
          </div>

          {/* Clean Structured Workspace Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4 sm:p-5 shadow-[var(--shadow-sm)]">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <div>
                  <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                    Sample Readiness Preview
                  </p>
                  <p className="text-sm font-semibold text-[var(--color-primary-navy)]">
                    Educational Scholarship (2026–27)
                  </p>
                </div>
                <Badge tone="warning">1 Item Needs Attention</Badge>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    name: 'Caste Certificate',
                    detail: 'Readability & fields checked',
                    tone: 'success',
                    status: 'Passed',
                  },
                  {
                    name: 'Income Certificate',
                    detail: 'Potential surname spelling variation ("Patill" vs "Patil")',
                    tone: 'warning',
                    status: 'Needs Attention',
                  },
                  {
                    name: 'SSC Marksheet (10th)',
                    detail: 'Uploaded — ready for comparison',
                    tone: 'info',
                    status: 'Uploaded',
                  },
                  {
                    name: 'Admission Receipt',
                    detail: 'Required for current academic year',
                    tone: 'error',
                    status: 'Missing',
                  },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--color-text-main)]">{row.name}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{row.detail}</p>
                    </div>
                    <Badge tone={row.tone}>{row.status}</Badge>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-primary-light)] px-3.5 py-2.5 text-xs text-[var(--color-primary-navy)]">
                <span>Checklist readiness — not official eligibility or approval.</span>
                <span className="font-semibold">4 / 5 Uploaded</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)] sm:text-3xl">
            Small Document Errors Can Create Big Problems.
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[var(--color-text-secondary)]">
            Catching avoidable issues early saves students from application delays, repeated visits,
            and last-minute corrections.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMMON_PROBLEMS.map((problem, idx) => {
            const Icon = PROBLEM_ICONS[idx % PROBLEM_ICONS.length];
            return (
              <div
                key={problem.id}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-xs)]"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning-light)] text-[var(--color-warning)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-main)]">
                  {problem.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {problem.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="border-y border-[var(--color-border)] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-primary-navy)] sm:text-3xl">
                How It Works
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
                Four straightforward steps to review your document readiness.
              </p>
            </div>
            <Link to="/how-it-works" className="text-sm font-medium text-[var(--color-primary-blue)] hover:underline">
              View detailed workflow
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-5"
              >
                <span className="inline-block rounded-[var(--radius-sm)] bg-[var(--color-primary-navy)] px-2.5 py-1 text-xs font-bold text-white">
                  Step {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-[var(--color-text-main)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[var(--color-primary-navy)] sm:text-3xl">
              Built for Organized Application Preparation
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
              Practical tools to check, compare, and track the documents required for your scheme.
            </p>
          </div>
          <Link to="/features" className="text-sm font-medium text-[var(--color-primary-blue)] hover:underline">
            Explore all features
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feature, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
            return (
              <div
                key={feature.id}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-main)]">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Documents Section */}
      <section className="border-y border-[var(--color-border)] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[var(--color-primary-navy)] sm:text-3xl">
              Supported Documents
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
              Document requirements depend on the specific scholarship or educational application you
              select.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SUPPORTED_DOCUMENTS.map((doc) => (
              <div
                key={doc.name}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4"
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--color-primary-blue)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--color-text-main)]">{doc.name}</h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  {doc.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Transparency Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-lg)] border border-[#bdd6f4] bg-[var(--color-primary-light)]/50 p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary-navy)]">
                <ShieldCheck className="h-5 w-5 text-[var(--color-primary-blue)]" aria-hidden="true" />
                <span>Privacy &amp; Transparency Notice</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--color-primary-navy)] sm:text-2xl">
                You Stay in Control of Your Documents
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--color-text-main)]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                  <span>Students remain in control and can replace or delete documents anytime.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                  <span>Documents should only be uploaded when needed for checking a requirement.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                  <span>This platform is not an official government portal or MahaDBT service.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                  <span>All checks are preliminary assistance only and do not guarantee approval.</span>
                </li>
              </ul>
            </div>

            <div className="shrink-0 lg:self-center">
              <Link to="/register">
                <Button size="lg">Start Preparing Now</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-[var(--color-border)] bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)] sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            Clear answers about what MahaSahayak does and how preliminary checks work.
          </p>

          <div className="mt-6 divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.question} className="bg-white first:rounded-t-[var(--radius-lg)] last:rounded-b-[var(--radius-lg)]">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-medium text-[var(--color-text-main)] hover:bg-[var(--color-bg-main)] cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--color-text-secondary)] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--color-border)] bg-[var(--color-bg-main)]/50 px-5 py-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

