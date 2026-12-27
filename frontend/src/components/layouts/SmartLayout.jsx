import { useAuth } from '../../context/AuthContext';
import AppLayout from './AppLayout';
import PublicLayout from './PublicLayout';

// Adaptive layout rendering AppLayout when logged in and PublicLayout otherwise.
export default function SmartLayout({ children }) {
  const { user } = useAuth();

  if (user) {
    return <AppLayout>{children}</AppLayout>;
  }

  return <PublicLayout>{children}</PublicLayout>;
}
