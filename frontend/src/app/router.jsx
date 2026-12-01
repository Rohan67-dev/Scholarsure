import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Loader } from '../components/common/Loader';

import { PublicLayout } from '../components/layout/PublicLayout';
import { AuthLayout } from '../components/layout/AuthLayout';
import { DashboardLayout } from '../components/layout/DashboardLayout';

import { LandingPage } from '../pages/public/LandingPage';
import {
  HowItWorksPage,
  FeaturesPage,
  SupportedDocumentsPage,
  FaqPage,
} from '../pages/public/PublicInfoPages';
import {
  PrivacyPolicyPage,
  TermsPage,
  DisclaimerPage,
  ContactPage,
} from '../pages/public/PolicyAndContactPages';

import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { VerifyOtpPage } from '../pages/auth/VerifyOtpPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';

import { OnboardingPage } from '../pages/onboarding/OnboardingPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { MyDocumentsPage } from '../pages/documents/MyDocumentsPage';
import { DocumentUploadPage } from '../pages/documents/DocumentUploadPage';
import { DocumentDetailsPage } from '../pages/documents/DocumentDetailsPage';
import { VerificationReportPage } from '../pages/verification/VerificationReportPage';
import { CrossDocumentComparisonPage } from '../pages/verification/CrossDocumentComparisonPage';
import { ChecklistPage } from '../pages/checklist/ChecklistPage';
import { ApplicationsPage } from '../pages/applications/ApplicationsPage';
import { NewApplicationPage } from '../pages/applications/NewApplicationPage';
import { ApplicationDetailsPage } from '../pages/applications/ApplicationDetailsPage';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { SettingsPage } from '../pages/profile/SettingsPage';
import { HelpSupportPage } from '../pages/support/HelpSupportPage';
import { NotFoundPage } from '../pages/NotFoundPage';

function ProtectedRoute({ requireOnboarding = true }) {
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const user = useAuthStore((s) => s.user);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg-main)]">
        <Loader label="Restoring session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireOnboarding && user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

function GuestOnlyRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const user = useAuthStore((s) => s.user);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg-main)]">
        <Loader label="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={user && !user.onboardingCompleted ? '/onboarding' : '/dashboard'}
        replace
      />
    );
  }

  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/documents-supported" element={<SupportedDocumentsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Auth Pages */}
        <Route element={<AuthLayout />}>
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Onboarding */}
        <Route element={<ProtectedRoute requireOnboarding={false} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>

        {/* Authenticated Dashboard Workspace */}
        <Route element={<ProtectedRoute requireOnboarding />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/applications/new" element={<NewApplicationPage />} />
            <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
            <Route path="/documents" element={<MyDocumentsPage />} />
            <Route path="/documents/upload" element={<DocumentUploadPage />} />
            <Route path="/documents/:id" element={<DocumentDetailsPage />} />
            <Route path="/documents/:id/report" element={<VerificationReportPage />} />
            <Route path="/verification" element={<CrossDocumentComparisonPage />} />
            <Route path="/checklist" element={<ChecklistPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpSupportPage />} />
            <Route path="/support" element={<HelpSupportPage />} />
          </Route>
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

