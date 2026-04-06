import { useAuth } from '@/contexts/AuthContext';

export function useIsSchoolRole() {
  const { user } = useAuth();
  return user?.role === 'headmaster' || user?.role === 'teacher';
}

export function useIsBeoRole() {
  const { user } = useAuth();
  return user?.role === 'beo';
}

export function useSchoolId() {
  const { user } = useAuth();
  return (user?.role === 'headmaster' || user?.role === 'teacher') ? (user?.school || null) : null;
}

export function useBeoTaluk() {
  const { user } = useAuth();
  return user?.role === 'beo' ? (user?.selectedTaluk || null) : null;
}
