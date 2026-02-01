import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { History, Key, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { useState } from 'react';

export function SecondaryActionsZone() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Actions secondaires</CardTitle>
          <CardDescription>
            Consultez votre historique, gérez votre compte ou déconnectez-vous
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            variant="secondary"
            onClick={() => navigate('/history/personal')}
            className="w-full justify-start gap-3 h-12"
          >
            <History className="w-5 h-5" />
            <div className="text-left">
              <p className="font-medium">Historique personnel</p>
              <p className="text-xs text-muted-foreground">Consultez vos impressions (lecture seule)</p>
            </div>
          </Button>

          <Button
            variant="secondary"
            onClick={() => navigate('/settings/password')}
            className="w-full justify-start gap-3 h-12"
          >
            <Key className="w-5 h-5" />
            <div className="text-left">
              <p className="font-medium">Changer le mot de passe</p>
              <p className="text-xs text-muted-foreground">Modifier votre mot de passe personnel</p>
            </div>
          </Button>

          <div className="pt-2 border-t">
            <Button
              variant="ghost"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full justify-start gap-3 h-12 text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="w-5 h-5" />
              <div className="text-left">
                <p className="font-medium">Déconnexion</p>
                <p className="text-xs opacity-70">Terminer votre session</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmationModal
        open={showLogoutConfirm}
        onOpenChange={setShowLogoutConfirm}
        title="Confirmer la déconnexion"
        description="Êtes-vous sûr de vouloir vous déconnecter ? Votre session sera terminée."
        confirmLabel="Se déconnecter"
        onConfirm={handleLogout}
        variant="warning"
      />
    </>
  );
}
