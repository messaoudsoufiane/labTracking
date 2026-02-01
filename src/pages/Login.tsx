import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Eye, EyeOff, AlertTriangle, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingAttempts = 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password.trim()) {
      setError('Veuillez renseigner tous les champs.');
      return;
    }

    const success = await login({ username, password });
    
    if (success) {
      navigate('/dashboard');
    } else {
      setError('Identifiants incorrects.');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* En-tête institutionnel */}
      <header className="institutional-header">
        <div className="container mx-auto flex items-center gap-3">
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
      </header>

      {/* Formulaire de connexion */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="content-card animate-slide-in">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-2xl font-semibold text-foreground">
                Authentification
              </h2>
            </div>

            {error && (
              <div className="system-alert system-alert-warning mb-6 animate-fade-in">
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="form-field">
                <Label htmlFor="username" className="form-label">
                  Identifiant
                </Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Saisissez votre identifiant"
                  disabled={isLoading}
                  className="form-input"
                  autoComplete="username"
                  autoFocus
                />
              </div>

              <div className="form-field">
                <Label htmlFor="password" className="form-label">
                  Mot de passe
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Saisissez votre mot de passe"
                    disabled={isLoading}
                    className="form-input pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className={cn(
                  "w-full h-11 text-base font-medium",
                  "bg-primary text-primary-foreground hover:bg-primary/90"
                )}
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                    Connexion en cours...
                  </>
                ) : (
                  'Se connecter'
                )}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-xs text-center text-muted-foreground">
                En cas de problème d'accès, veuillez contacter l'administrateur système.
              </p>
            </div>
          </div>

          {/* Informations de test */}
          <div className="mt-6 p-4 bg-muted/50 rounded-md border border-border">
            <p className="text-xs text-muted-foreground text-center mb-2">
              <strong>Comptes de démonstration :</strong>
            </p>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• Admin : <code className="bg-muted px-1 py-0.5 rounded">admin1</code> / <code className="bg-muted px-1 py-0.5 rounded">admin123</code></p>
            </div>
          </div>
        </div>
      </main>

      {/* Pied de page */}
      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border">
        <p>© 2026 Agence Marocaine du Médicament et des Produits de Santé — Tous droits réservés</p>
      </footer>
    </div>
  );
}
