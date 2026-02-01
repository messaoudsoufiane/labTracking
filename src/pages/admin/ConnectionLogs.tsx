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
import { Search, Calendar, Activity, Filter, Download } from 'lucide-react';
import { ConnectionLog } from '@/types/audit';
import { connexionsApi } from '@/services/api';
import type { ConnexionLog } from '@/types/api';
import { toast } from 'sonner';

const mapApiToUi = (log: ConnexionLog): ConnectionLog => ({
  id: log.id,
  userId: log.utilisateurId || 'unknown',
  userName: log.utilisateurNom,
  eventType: log.succes ? 'LOGIN_SUCCESS' : 'LOGIN_FAILURE',
  timestamp: log.dateHeure,
  ipAddress: log.adresseIp,
});

const eventTypeLabels: Record<string, { label: string; status: 'success' | 'error' | 'warning' | 'inactive' }> = {
  LOGIN_SUCCESS: { label: 'Connexion réussie', status: 'success' },
  LOGIN_FAILURE: { label: 'Échec de connexion', status: 'error' },
  LOGOUT: { label: 'Déconnexion', status: 'inactive' },
  SESSION_EXPIRED: { label: 'Session expirée', status: 'warning' },
};

export default function ConnectionLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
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
        const res = await connexionsApi.list(0, 200);
        setLogs(res.content.map(mapApiToUi));
      } catch (e: any) {
        toast.error('Chargement échoué', { description: e.message || 'Impossible de charger les connexions' });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.ipAddress?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const logDate = new Date(log.timestamp);
    const matchesDateFrom = !dateFrom || logDate >= new Date(dateFrom);
    const matchesDateTo = !dateTo || logDate <= new Date(dateTo + 'T23:59:59');
    const matchesEvent = eventFilter === 'all' || log.eventType === eventFilter;
    
    return matchesSearch && matchesDateFrom && matchesDateTo && matchesEvent;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setDateFrom('');
    setDateTo('');
    setEventFilter('all');
  };

  const handleExportCSV = () => {
    const headers = ['Date/Heure', 'Utilisateur', 'Type d\'événement', 'Adresse IP'];
    const rows = filteredLogs.map(log => [
      formatDate(log.timestamp),
      log.userName,
      eventTypeLabels[log.eventType]?.label || log.eventType,
      log.ipAddress || '',
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `journal_connexions_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    toast.success('Export réussi', {
      description: `${filteredLogs.length} événement(s) exporté(s).`,
    });
  };

  // Statistics
  const stats = {
    total: filteredLogs.length,
    success: filteredLogs.filter(l => l.eventType === 'LOGIN_SUCCESS').length,
    failures: filteredLogs.filter(l => l.eventType === 'LOGIN_FAILURE').length,
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Journal des connexions"
        description="Audit de sécurité des accès au système"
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
          message="Ce journal enregistre tous les événements d'authentification du système. Données en lecture seule."
        />

        {/* Statistiques */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-foreground">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total événements</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-success">{stats.success}</p>
                <p className="text-sm text-muted-foreground">Connexions réussies</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-destructive">{stats.failures}</p>
                <p className="text-sm text-muted-foreground">Échecs de connexion</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtres */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtres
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
                    placeholder="Utilisateur, adresse IP..."
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Type d'événement</Label>
                <Select value={eventFilter} onValueChange={setEventFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    <SelectItem value="LOGIN_SUCCESS">Connexion réussie</SelectItem>
                    <SelectItem value="LOGIN_FAILURE">Échec de connexion</SelectItem>
                    <SelectItem value="LOGOUT">Déconnexion</SelectItem>
                    <SelectItem value="SESSION_EXPIRED">Session expirée</SelectItem>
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

        {/* Tableau */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Événements de connexion
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                {isLoading ? 'Chargement…' : `${filteredLogs.length} événement(s)`}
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
                    <TableHead>Type d'événement</TableHead>
                    <TableHead>Adresse IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map(log => {
                    const eventConfig = eventTypeLabels[log.eventType];
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-sm">
                          {formatDate(log.timestamp)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {log.userName}
                        </TableCell>
                        <TableCell>
                          <StatusBadge 
                            status={eventConfig?.status || 'inactive'}
                            label={eventConfig?.label || log.eventType}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-sm text-muted-foreground">
                          {log.ipAddress || '—'}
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
