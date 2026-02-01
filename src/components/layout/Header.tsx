import { useAuth } from '@/contexts/AuthContext';
import { LogOut, User, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Header() {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="institutional-header flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/20 rounded-md flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Système de Gestion Documentaire
            </h1>
            <p className="text-xs text-primary-foreground/70">
              Agence Marocaine du Médicament et des Produits de Santé
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-md">
          <User className="w-4 h-4" />
          <div className="text-sm">
            <span className="font-medium">{user.fullName}</span>
            <span className="text-primary-foreground/70 ml-2">
              ({user.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'})
            </span>
          </div>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground gap-2"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </Button>
      </div>
    </header>
  );
}
