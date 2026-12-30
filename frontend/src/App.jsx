import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layouts/AppLayout';
import AuthLayout from './components/layouts/AuthLayout';
import PublicLayout from './components/layouts/PublicLayout';
import SmartLayout from './components/layouts/SmartLayout';
import { AuthProvider } from './context/AuthContext';
import Applications from './pages/Applications';
import Dashboard from './pages/Dashboard';
import Forbidden from './pages/Forbidden';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import OfferDetail from './pages/OfferDetail';
import Offers from './pages/Offers';
import Profile from './pages/Profile';
import Register from './pages/Register';
import CandidateDetail from './pages/company/CandidateDetail';
import Candidates from './pages/company/Candidates';
import CompanyOffers from './pages/company/CompanyOffers';
import CompanyOverview from './pages/company/CompanyOverview';
import CompanyProfile from './pages/company/CompanyProfile';
import EditOffer from './pages/company/EditOffer';
import PublishOffer from './pages/company/PublishOffer';

// Root application configuring AuthProvider, layouts, and role-based routes.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <PublicLayout>
                <Home />
              </PublicLayout>
            }
          />
          <Route
            path="/offers"
            element={
              <SmartLayout>
                <Offers />
              </SmartLayout>
            }
          />
          <Route
            path="/offers/:id"
            element={
              <SmartLayout>
                <OfferDetail />
              </SmartLayout>
            }
          />
          <Route
            path="/login"
            element={
              <AuthLayout>
                <Login />
              </AuthLayout>
            }
          />
          <Route
            path="/register"
            element={
              <AuthLayout>
                <Register />
              </AuthLayout>
            }
          />
          <Route
            path="/forbidden"
            element={
              <PublicLayout>
                <Forbidden />
              </PublicLayout>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <AppLayout>
                  <Dashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/applications"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <AppLayout>
                  <Applications />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <AppLayout>
                  <Profile />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/company"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <CompanyOverview />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/offers"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <CompanyOffers />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/offers/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <EditOffer />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/candidates"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <Candidates />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/candidates/:applicationId"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <CandidateDetail />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/publish"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <PublishOffer />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/profile"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <CompanyProfile />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <PublicLayout>
                <NotFound />
              </PublicLayout>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
