import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function UserDashboard() {
  const navigate = useNavigate();

  // Redirige automatiquement vers l'interface utilisateur consolidée
  useEffect(() => {
    navigate('/user/workspace', { replace: true });
  }, [navigate]);

  return null;
}
