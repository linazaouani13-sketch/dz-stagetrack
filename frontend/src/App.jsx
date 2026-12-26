import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layouts/AppLayout';
import AuthLayout from './components/layouts/AuthLayout';
import PublicLayout from './components/layouts/PublicLayout';
import SmartLayout from './components/layouts/SmartLayout';
import { AuthProvider } from './context/AuthContext';
import Forbidden from './pages/Forbidden';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import PlaceholderPage from './pages/PlaceholderPage';
import Register from './pages/Register';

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
                <PlaceholderPage
                  eyebrow="OPPORTUNITÉS"
                  title="Offres de stage et PFE"
                />
              </SmartLayout>
            }
          />
          <Route
            path="/offers/:id"
            element={
              <SmartLayout>
                <PlaceholderPage
                  eyebrow="OPPORTUNITÉS"
                  title="Détail de l'offre"
                />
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
            path="/applications"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ÉTUDIANT"
                    title="Mes candidatures"
                  />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ÉTUDIANT"
                    title="Mon profil"
                  />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/company"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ENTREPRISE"
                    title="Espace entreprise"
                  />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/offers"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ENTREPRISE"
                    title="Mes offres"
                  />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/candidates"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ENTREPRISE"
                    title="Candidatures"
                  />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/company/publish"
            element={
              <ProtectedRoute allowedRoles={['COMPANY']}>
                <AppLayout>
                  <PlaceholderPage
                    eyebrow="ESPACE ENTREPRISE"
                    title="Publier une offre"
                  />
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
