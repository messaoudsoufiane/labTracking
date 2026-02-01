import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TraceNotice } from '@/components/common/TraceNotice';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { RotateCcw, Database, Users, FileText, AlertTriangle, Shield } from 'lucide-react';
import { toast } from 'sonner';

interface ResetOption {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  danger: boolean;
}

const resetOptions: ResetOption[] = [
  {
    id: 'print-counters',
    title: 'Réinitialiser les compteurs d\'impression',
    description: 'Remet à zéro tous les compteurs d\'impression des documents. Les historiques sont conservés.',
    icon: FileText,
    danger: false,
  },
  {
    id: 'session-cache',
    title: 'Vider le cache des sessions',
    description: 'Invalide toutes les sessions actives. Les utilisateurs devront se reconnecter.',
    icon: Users,
    danger: false,
  },
  {
    id: 'temp-data',
    title: 'Nettoyer les données temporaires',
    description: 'Supprime les fichiers temporaires et les documents en cours de génération non finalisés.',
    icon: Database,
    danger: false,
  },
];

export default function SystemReset() {
  const [confirmReset, setConfirmReset] = useState<ResetOption | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleReset = async () => {
    if (!confirmReset) return;

    setIsProcessing(true);
    
    // Simulate reset operation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsProcessing(false);
    setConfirmReset(null);
    
    toast.success('Opération effectuée', {
      description: `${confirmReset.title} a été effectuée avec succès.`,
    });
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Réinitialisation système"
        description="Opérations de maintenance avancées"
        showBack
        backTo="/dashboard"
      />

      <div className="space-y-6 max-w-3xl">
        <TraceNotice 
          type="warning"
          message="Ces opérations sont irréversibles. Toutes les actions de réinitialisation sont journalisées dans le système d'audit."
        />

        <div className="grid gap-4">
          {resetOptions.map(option => {
            const Icon = option.icon;
            return (
              <Card key={option.id}>
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      option.danger ? 'bg-destructive/10' : 'bg-primary/10'
                    }`}>
                      <Icon className={`w-6 h-6 ${
                        option.danger ? 'text-destructive' : 'text-primary'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{option.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {option.description}
                      </CardDescription>
                    </div>
                    <Button 
                      variant={option.danger ? 'destructive' : 'secondary'}
                      onClick={() => setConfirmReset(option)}
                      className="gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Exécuter
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* Avertissement */}
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-6 h-6 text-warning" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Rappel de sécurité</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Les opérations de réinitialisation sont des actions sensibles qui impactent le fonctionnement du système.
                  Assurez-vous d'avoir les autorisations nécessaires et de comprendre les conséquences avant d'exécuter ces opérations.
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  En cas de doute, contactez le support technique avant de procéder.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {confirmReset && (
        <ConfirmationModal
          open={!!confirmReset}
          onOpenChange={() => setConfirmReset(null)}
          title={`Confirmer : ${confirmReset.title}`}
          description={`Vous êtes sur le point d'exécuter cette opération de maintenance. Cette action sera enregistrée dans le journal d'audit. Voulez-vous continuer ?`}
          confirmLabel="Confirmer l'opération"
          onConfirm={handleReset}
          variant={confirmReset.danger ? 'danger' : 'warning'}
          isLoading={isProcessing}
        />
      )}
    </MainLayout>
  );
}
