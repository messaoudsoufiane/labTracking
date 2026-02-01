import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TraceNotice } from '@/components/common/TraceNotice';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { useAuth } from '@/contexts/AuthContext';
import { Key, Eye, EyeOff, CheckCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export default function ChangePassword() {
  const { changePassword } = useAuth();
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRequirements = [
    { label: 'Au moins 8 caractères', test: (p: string) => p.length >= 8 },
    { label: 'Au moins une majuscule', test: (p: string) => /[A-Z]/.test(p) },
    { label: 'Au moins une minuscule', test: (p: string) => /[a-z]/.test(p) },
    { label: 'Au moins un chiffre', test: (p: string) => /[0-9]/.test(p) },
    { label: 'Au moins un caractère spécial', test: (p: string) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
  ];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!currentPassword) {
      newErrors.currentPassword = 'Le mot de passe actuel est requis';
    }

    if (!newPassword) {
      newErrors.newPassword = 'Le nouveau mot de passe est requis';
    } else {
      const failedRequirements = passwordRequirements.filter(req => !req.test(newPassword));
      if (failedRequirements.length > 0) {
        newErrors.newPassword = 'Le mot de passe ne respecte pas tous les critères';
      }
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'La confirmation est requise';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }

    if (newPassword === currentPassword) {
      newErrors.newPassword = 'Le nouveau mot de passe doit être différent de l\'actuel';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setShowConfirmation(true);
    }
  };

  const handleConfirm = async () => {
    setIsSubmitting(true);
    
    const success = await changePassword(currentPassword, newPassword);
    
    setIsSubmitting(false);
    setShowConfirmation(false);
    
    if (success) {
      toast.success('Mot de passe modifié', {
        description: 'Votre mot de passe a été mis à jour avec succès.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      toast.error('Erreur', {
        description: 'Le mot de passe actuel est incorrect.',
      });
      setErrors({ currentPassword: 'Mot de passe incorrect' });
    }
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Changer mon mot de passe"
        description="Modifier votre mot de passe de connexion"
        showBack
        backTo="/dashboard"
      />

      <div className="max-w-xl">
        <TraceNotice 
          type="security"
          message="Le changement de mot de passe sera enregistré dans le journal de sécurité."
          className="mb-6"
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5" />
              Modification du mot de passe
            </CardTitle>
            <CardDescription>
              Choisissez un mot de passe sécurisé respectant les critères ci-dessous
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="form-field">
                <Label htmlFor="currentPassword" className="form-label form-label-required">
                  Mot de passe actuel
                </Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showPasswords.current ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`pr-10 ${errors.currentPassword ? 'border-destructive' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => togglePasswordVisibility('current')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.currentPassword && (
                  <p className="form-error">{errors.currentPassword}</p>
                )}
              </div>

              <div className="form-field">
                <Label htmlFor="newPassword" className="form-label form-label-required">
                  Nouveau mot de passe
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPasswords.new ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`pr-10 ${errors.newPassword ? 'border-destructive' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => togglePasswordVisibility('new')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="form-error">{errors.newPassword}</p>
                )}
                
                {/* Critères de mot de passe */}
                <div className="mt-3 space-y-1">
                  {passwordRequirements.map((req, index) => {
                    const isValid = newPassword && req.test(newPassword);
                    return (
                      <div 
                        key={index}
                        className={`flex items-center gap-2 text-xs ${
                          isValid ? 'text-success' : 'text-muted-foreground'
                        }`}
                      >
                        {isValid ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : (
                          <div className="w-3 h-3 rounded-full border border-current" />
                        )}
                        {req.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="form-field">
                <Label htmlFor="confirmPassword" className="form-label form-label-required">
                  Confirmer le nouveau mot de passe
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`pr-10 ${errors.confirmPassword ? 'border-destructive' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => togglePasswordVisibility('confirm')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="form-error">{errors.confirmPassword}</p>
                )}
              </div>

              <Button type="submit" className="w-full">
                Modifier le mot de passe
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <ConfirmationModal
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        title="Confirmer le changement"
        description="Vous êtes sur le point de modifier votre mot de passe. Vous devrez utiliser ce nouveau mot de passe lors de votre prochaine connexion."
        confirmLabel="Confirmer"
        onConfirm={handleConfirm}
        isLoading={isSubmitting}
      />
    </MainLayout>
  );
}
