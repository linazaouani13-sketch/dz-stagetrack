import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import Forbidden from './pages/Forbidden';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import PlaceholderPage from './pages/PlaceholderPage';
import Register from './pages/Register';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/offers"
              element={<PlaceholderPage title="Opportunités" />}
            />
            <Route
              path="/offers/:id"
              element={<PlaceholderPage title="Détail de l'offre" />}
            />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forbidden" element={<Forbidden />} />

            <Route
              path="/applications"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <PlaceholderPage title="Mes candidatures" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <PlaceholderPage title="Mon profil" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/company"
              element={
                <ProtectedRoute allowedRoles={['COMPANY']}>
                  <PlaceholderPage title="Espace entreprise" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/offers"
              element={
                <ProtectedRoute allowedRoles={['COMPANY']}>
                  <PlaceholderPage title="Mes offres" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/candidates"
              element={
                <ProtectedRoute allowedRoles={['COMPANY']}>
                  <PlaceholderPage title="Candidatures" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/publish"
              element={
                <ProtectedRoute allowedRoles={['COMPANY']}>
                  <PlaceholderPage title="Publier une offre" />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
