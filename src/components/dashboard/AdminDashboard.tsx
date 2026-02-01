import { useNavigate } from 'react-router-dom';
import { Users, ScrollText, Activity, RotateCcw, Shield, TrendingUp, Upload, ClipboardList, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TraceNotice } from '@/components/common/TraceNotice';

interface AdminActionProps {
  title: string;
  description: string;
  icon: React.ElementType;
  onClick: () => void;
  stats?: string;
}

function AdminAction({ title, description, icon: Icon, onClick, stats }: AdminActionProps) {
  return (
    <Card 
      className="cursor-pointer transition-all hover:shadow-md hover:border-primary/20"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-6 h-6 text-primary" />
          </div>
          {stats && (
            <span className="text-2xl font-bold text-primary">{stats}</span>
          )}
        </div>
        <CardTitle className="text-lg mt-3">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="secondary" className="w-full">
          Accéder
        </Button>
      </CardContent>
    </Card>
  );
}

export function AdminDashboard() {
  const navigate = useNavigate();

  const systemStats = {
    activeUsers: 12,
    todayPrints: 47,
    todayConnections: 28,
    documentsCount: 15,
    pendingAlerts: 0,
  };

  return (
    <div className="space-y-6">
      <TraceNotice 
        type="security"
        message="Vous êtes connecté en tant qu'administrateur. Toutes les actions administratives sont journalisées."
      />

      {/* Statistiques rapides */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{systemStats.activeUsers}</p>
                <p className="text-xs text-muted-foreground">Utilisateurs actifs</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <ScrollText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{systemStats.todayPrints}</p>
                <p className="text-xs text-muted-foreground">Impressions aujourd'hui</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{systemStats.todayConnections}</p>
                <p className="text-xs text-muted-foreground">Connexions aujourd'hui</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{systemStats.pendingAlerts}</p>
                <p className="text-xs text-muted-foreground">Alertes en attente</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions administratives */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Actions administratives</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AdminAction
            title="Gestion des documents"
            description="Upload et gestion des modèles DOCX"
            icon={Upload}
            onClick={() => navigate('/admin/documents')}
            stats={systemStats.documentsCount.toString()}
          />
          <AdminAction
            title="Gestion des utilisateurs"
            description="Gérer les comptes, activer/désactiver, réinitialiser les mots de passe"
            icon={Users}
            onClick={() => navigate('/admin/users')}
            stats={systemStats.activeUsers.toString()}
          />
          <AdminAction
            title="Historique impressions"
            description="Consulter l'ensemble des impressions du système"
            icon={ScrollText}
            onClick={() => navigate('/admin/history')}
          />
          <AdminAction
            title="Journal des actions"
            description="Audit complet des actions du système"
            icon={ClipboardList}
            onClick={() => navigate('/admin/actions')}
          />
          <AdminAction
            title="Journal des connexions"
            description="Audit des accès au système"
            icon={Activity}
            onClick={() => navigate('/admin/connections')}
          />
          <AdminAction
            title="Réinitialisation système"
            description="Opérations de maintenance avancées"
            icon={RotateCcw}
            onClick={() => navigate('/admin/reset')}
          />
        </div>
      </div>

      {/* Activité récente du système */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-muted-foreground" />
            <CardTitle className="text-lg">Événements système récents</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { event: 'Connexion réussie', user: 'Jean Dupont', time: 'Il y a 5 min', type: 'success' },
              { event: 'Document imprimé', user: 'Marie Martin', time: 'Il y a 12 min', type: 'info' },
              { event: 'Échec de connexion', user: 'Inconnu', time: 'Il y a 25 min', type: 'warning' },
              { event: 'Mot de passe réinitialisé', user: 'Pierre Durand', time: 'Il y a 1h', type: 'info' },
            ].map((event, index) => (
              <div 
                key={index}
                className="flex items-center justify-between py-3 border-b border-border last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    event.type === 'success' ? 'bg-success' :
                    event.type === 'warning' ? 'bg-warning' :
                    'bg-info'
                  }`} />
                  <div>
                    <p className="font-medium text-sm">{event.event}</p>
                    <p className="text-sm text-muted-foreground">{event.user}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">{event.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
