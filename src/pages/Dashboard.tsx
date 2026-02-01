import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { UserDashboard } from '@/components/dashboard/UserDashboard';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';

  return (
    <MainLayout>
      <PageHeader 
        title={`Bienvenue, ${user.fullName}`}
        description={isAdmin 
          ? "Tableau de bord administrateur — Gestion du système et audit"
          : "Tableau de bord utilisateur — Génération et impression de documents"
        }
      />
      
      {isAdmin ? <AdminDashboard /> : <UserDashboard />}
    </MainLayout>
  );
}
