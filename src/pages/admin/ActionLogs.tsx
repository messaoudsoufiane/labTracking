import { useEffect, useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TraceNotice } from '@/components/common/TraceNotice';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Search, Filter, Download, Activity, FileText, Upload, UserPlus, UserMinus, Key, LogIn, LogOut, Printer } from 'lucide-react';
import { ActionType, type ActionLog } from '@/types/api';
import { logsActionsApi } from '@/services/api';
import { toast } from 'sonner';

const pageSize = 200;

const ACTION_CONFIG: Record<ActionType, { label: string; icon: React.ElementType; status: 'success' | 'warning' | 'error' | 'inactive' | 'active' }> = {
  'CONNEXION': { label: 'Connexion', icon: LogIn, status: 'success' },
  'DECONNEXION': { label: 'Déconnexion', icon: LogOut, status: 'inactive' },
  'UPLOAD_DOCUMENT': { label: 'Upload document', icon: Upload, status: 'active' },
  'SUPPRESSION_DOCUMENT': { label: 'Suppression document', icon: FileText, status: 'error' },
  'IMPRESSION': { label: 'Impression', icon: Printer, status: 'success' },
  'REIMPRESSION': { label: 'Réimpression', icon: Printer, status: 'warning' },
  'CREATION_UTILISATEUR': { label: 'Création utilisateur', icon: UserPlus, status: 'success' },
  'MODIFICATION_UTILISATEUR': { label: 'Modification utilisateur', icon: UserPlus, status: 'active' },
  'DESACTIVATION_UTILISATEUR': { label: 'Désactivation utilisateur', icon: UserMinus, status: 'warning' },
  'RESET_MOT_DE_PASSE': { label: 'Réinit. mot de passe', icon: Key, status: 'active' },
};

export default function ActionLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await logsActionsApi.list(
          0,
          pageSize,
          {
            dateDebut: dateFrom || undefined,
            dateFin: dateTo || undefined,
            utilisateur: searchTerm || undefined,
            action: actionFilter !== 'all' ? actionFilter : undefined,
          }
        );
        setLogs(res.content);
      } catch (e: any) {
        toast.error('Chargement échoué', { description: e.message || 'Impossible de charger le journal' });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [dateFrom, dateTo, actionFilter, searchTerm]);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.utilisateurNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
      log.adresseIp.includes(searchTerm);
    
    const logDate = new Date(log.dateHeure);
    const matchesDateFrom = !dateFrom || logDate >= new Date(dateFrom);
    const matchesDateTo = !dateTo || logDate <= new Date(dateTo + 'T23:59:59');
    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    
    return matchesSearch && matchesDateFrom && matchesDateTo && matchesAction;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setDateFrom('');
    setDateTo('');
    setActionFilter('all');
  };

  const handleExportCSV = () => {
    const headers = ['Date/Heure', 'Utilisateur', 'Action', 'Détails', 'Adresse IP'];
    const rows = filteredLogs.map(log => [
      formatDate(log.dateHeure),
      log.utilisateurNom,
      ACTION_CONFIG[log.action]?.label || log.action,
      log.details || '',
      log.adresseIp,
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `journal_actions_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    toast.success('Export réussi', {
      description: `${filteredLogs.length} action(s) exportée(s).`,
    });
  };

  // Statistiques par type d'action
  const stats = Object.entries(ACTION_CONFIG).reduce((acc, [key]) => {
    acc[key as ActionType] = filteredLogs.filter(l => l.action === key).length;
    return acc;
  }, {} as Record<ActionType, number>);

  return (
    <MainLayout>
      <PageHeader 
        title="Journal des actions"
        description="Audit complet des actions du système"
        showBack
        backTo="/dashboard"
        actions={
          <Button onClick={handleExportCSV} variant="secondary" className="gap-2">
            <Download className="w-4 h-4" />
            Exporter CSV
          </Button>
        }
      />

      <div className="space-y-6">
        <TraceNotice 
          type="security"
          message="Ce journal est immuable et ne peut être modifié. Toutes les actions sensibles du système y sont enregistrées pour audit."
        />

        {/* Statistiques rapides */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-foreground">{filteredLogs.length}</p>
                <p className="text-sm text-muted-foreground">Total actions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-success">{stats.CONNEXION || 0}</p>
                <p className="text-sm text-muted-foreground">Connexions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">{stats.IMPRESSION || 0}</p>
                <p className="text-sm text-muted-foreground">Impressions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-warning">{stats.REIMPRESSION || 0}</p>
                <p className="text-sm text-muted-foreground">Réimpressions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-info">{stats.UPLOAD_DOCUMENT || 0}</p>
                <p className="text-sm text-muted-foreground">Uploads</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtres */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtres avancés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="form-field md:col-span-2">
                <Label className="form-label">Recherche</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Utilisateur, détails, IP..."
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Type d'action</Label>
                <Select value={actionFilter} onValueChange={setActionFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les actions</SelectItem>
                    {Object.entries(ACTION_CONFIG).map(([key, config]) => (
                      <SelectItem key={key} value={key}>{config.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Date début</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              
              <div className="form-field">
                <Label className="form-label">Date fin</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </div>
            
            <div className="flex justify-end mt-4">
              <Button variant="ghost" onClick={clearFilters} size="sm">
                Réinitialiser
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tableau des actions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Journal des actions
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                {isLoading ? 'Chargement…' : `${filteredLogs.length} action(s)`}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date/Heure</TableHead>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Détails</TableHead>
                    <TableHead>Adresse IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map(log => {
                    const actionConfig = ACTION_CONFIG[log.action];
                    const Icon = actionConfig?.icon || Activity;
                    
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-sm">
                          {formatDate(log.dateHeure)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {log.utilisateurNom}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-muted-foreground" />
                            <StatusBadge 
                              status={actionConfig?.status || 'inactive'}
                              label={actionConfig?.label || log.action}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground max-w-[300px] truncate">
                          {log.details || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-muted-foreground">
                          {log.adresseIp}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
