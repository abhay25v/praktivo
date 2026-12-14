import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { LoadingState } from '@/components/ui/loading-state';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

// Public Pages
import { LandingPage } from '@/pages/public/LandingPage';
import { InternshipsPage } from '@/pages/public/InternshipsPage';
import { InternshipDetailPage } from '@/pages/public/InternshipDetailPage';
import { VerifyCertificatePage } from '@/pages/public/VerifyCertificatePage';
import { PricingPage } from '@/pages/public/PricingPage';
import { BecomeMentorPage } from '@/pages/public/BecomeMentorPage';
import { AboutPage, ContactPage, PrivacyPolicyPage, TermsPage } from '@/pages/public/StaticPages';

// Auth Pages
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
} from '@/pages/auth/AuthPages';

// Lazy-loaded Portal Pages for optimal bundle splitting
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const StudentProfilePage = lazy(() =>
  import('@/pages/student/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage }))
);
const StudentApplicationsPage = lazy(() =>
  import('@/pages/student/StudentApplicationsPage').then((m) => ({
    default: m.StudentApplicationsPage,
  }))
);
const StudentInternshipsPage = lazy(() =>
  import('@/pages/student/StudentInternshipsPage').then((m) => ({
    default: m.StudentInternshipsPage,
  }))
);
const InternshipWorkspacePage = lazy(() =>
  import('@/pages/student/InternshipWorkspacePage').then((m) => ({
    default: m.InternshipWorkspacePage,
  }))
);
const StudentCertificatesPage = lazy(() =>
  import('@/pages/student/StudentCertificatesPage').then((m) => ({
    default: m.StudentCertificatesPage,
  }))
);

const MentorDashboardPage = lazy(() =>
  import('@/pages/mentor/MentorDashboardPage').then((m) => ({ default: m.MentorDashboardPage }))
);
const MentorReviewsPage = lazy(() =>
  import('@/pages/mentor/MentorReviewsPage').then((m) => ({ default: m.MentorReviewsPage }))
);
const MentorStudentsPage = lazy(() =>
  import('@/pages/mentor/MentorStudentsPage').then((m) => ({ default: m.MentorStudentsPage }))
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminInternshipsPage = lazy(() =>
  import('@/pages/admin/AdminInternshipsPage').then((m) => ({ default: m.AdminInternshipsPage }))
);
const AdminApplicationsPage = lazy(() =>
  import('@/pages/admin/AdminApplicationsPage').then((m) => ({
    default: m.AdminApplicationsPage,
  }))
);
const AdminMentorsPage = lazy(() =>
  import('@/pages/admin/AdminMentorsPage').then((m) => ({ default: m.AdminMentorsPage }))
);
const AdminCompletionsPage = lazy(() =>
  import('@/pages/admin/AdminCompletionsPage').then((m) => ({ default: m.AdminCompletionsPage }))
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminContentPage = lazy(() =>
  import('@/pages/admin/AdminContentPage').then((m) => ({ default: m.AdminContentPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('@/pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingState label="Loading page..." />}>
              <Routes>
                {/* Public Routes */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/internships" element={<InternshipsPage />} />
                  <Route path="/internships/:slug" element={<InternshipDetailPage />} />
                  <Route path="/verify" element={<VerifyCertificatePage />} />
                  <Route path="/verify/:verificationId" element={<VerifyCertificatePage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/become-mentor" element={<BecomeMentorPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/auth/login" element={<LoginPage />} />
                  <Route path="/auth/register" element={<RegisterPage />} />
                  <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
                </Route>

                {/* Student Portal */}
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute allowedRoles={['student', 'admin']}>
                      <DashboardLayout role="student" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<StudentDashboardPage />} />
                  <Route path="profile" element={<StudentProfilePage />} />
                  <Route path="applications" element={<StudentApplicationsPage />} />
                  <Route path="internships" element={<StudentInternshipsPage />} />
                  <Route path="workspace/:enrollmentId" element={<InternshipWorkspacePage />} />
                  <Route path="certificates" element={<StudentCertificatesPage />} />
                </Route>

                {/* Mentor Portal */}
                <Route
                  path="/mentor"
                  element={
                    <ProtectedRoute allowedRoles={['mentor', 'admin']}>
                      <DashboardLayout role="mentor" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<MentorDashboardPage />} />
                  <Route path="reviews" element={<MentorReviewsPage />} />
                  <Route path="students" element={<MentorStudentsPage />} />
                </Route>

                {/* Admin Portal */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <DashboardLayout role="admin" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="internships" element={<AdminInternshipsPage />} />
                  <Route path="applications" element={<AdminApplicationsPage />} />
                  <Route path="mentors" element={<AdminMentorsPage />} />
                  <Route path="completions" element={<AdminCompletionsPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="content" element={<AdminContentPage />} />
                  <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <Toaster position="top-right" richColors closeButton />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
