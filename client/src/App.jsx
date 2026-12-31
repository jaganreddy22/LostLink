import React, { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

// Pages are loaded on demand so the initial bundle stays small.
// Each page is a named export, so the module is mapped onto the default export
// that React.lazy expects.
const LandingPage = React.lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const RegisterPage = React.lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const LoginPage = React.lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = React.lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ReportLostPage = React.lazy(() =>
  import('./pages/ReportLostPage').then((m) => ({ default: m.ReportLostPage }))
);
const ReportFoundPage = React.lazy(() =>
  import('./pages/ReportFoundPage').then((m) => ({ default: m.ReportFoundPage }))
);
const EditReportPage = React.lazy(() =>
  import('./pages/EditReportPage').then((m) => ({ default: m.EditReportPage }))
);
const BrowseItemsPage = React.lazy(() =>
  import('./pages/BrowseItemsPage').then((m) => ({ default: m.BrowseItemsPage }))
);
const ItemDetailsPage = React.lazy(() =>
  import('./pages/ItemDetailsPage').then((m) => ({ default: m.ItemDetailsPage }))
);
const MyReportsPage = React.lazy(() =>
  import('./pages/MyReportsPage').then((m) => ({ default: m.MyReportsPage }))
);
const MyClaimsPage = React.lazy(() =>
  import('./pages/MyClaimsPage').then((m) => ({ default: m.MyClaimsPage }))
);
const AdminDashboardPage = React.lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const NotFoundPage = React.lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const Loading = () => <div>Loading...</div>;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Layout>
            <Suspense fallback={<Loading />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/browse" element={<BrowseItemsPage />} />
                <Route path="/items/:id" element={<ItemDetailsPage />} />

                {/* Authenticated User Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/report-lost"
                  element={
                    <ProtectedRoute>
                      <ReportLostPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/report-found"
                  element={
                    <ProtectedRoute>
                      <ReportFoundPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports/:id/edit"
                  element={
                    <ProtectedRoute>
                      <EditReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-reports"
                  element={
                    <ProtectedRoute>
                      <MyReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-claims"
                  element={
                    <ProtectedRoute>
                      <MyClaimsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Route */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '14px',
                background: '#0f172a',
                color: '#f8fafc',
                fontSize: '13px',
                fontWeight: 500,
              },
            }}
          />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
