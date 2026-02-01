import { User, Shield, Clock, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface UserSessionHeaderProps {
  className?: string;
}

export function UserSessionHeader({ className }: UserSessionHeaderProps) {
  const { user } = useAuth();
  const isOnline = navigator.onLine;

  if (!user) return null;

  return (
    <div className={cn(
      "bg-card border rounded-lg p-4 shadow-sm",
      className
    )}>
      <div className="flex items-center justify-between flex-wrap gap-4">
        {/* Informations utilisateur */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">{user.fullName}</h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-3.5 h-3.5" />
              <span>Rôle : Utilisateur</span>
            </div>
          </div>
        </div>

        {/* État de la session */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-md">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div className="text-sm">
              <span className="text-muted-foreground">Session active depuis </span>
              <span className="font-medium text-foreground">
                {user.lastLogin 
                  ? new Date(user.lastLogin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                  : new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                }
              </span>
            </div>
          </div>

          <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-md",
            isOnline ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {isOnline ? (
              <>
                <Wifi className="w-4 h-4" />
                <span className="text-sm font-medium">Connecté</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span className="text-sm font-medium">Hors ligne</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
