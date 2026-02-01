import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TraceNotice } from '@/components/common/TraceNotice';
import { Search, Calendar, FileText, Filter, Download, BarChart3 } from 'lucide-react';
import { ImpressionLog } from '@/types/api';
import { myHistoryApi } from '@/services/api';

const PAGE_SIZE = 20;

export default function PersonalHistory() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState<ImpressionLog[]>([]);
  const [metrics, setMetrics] = useState<{ totalImpressions: number; totalReimpressions: number; lastPrintAt: string | null } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await myHistoryApi.list(page, PAGE_SIZE, {
          search: searchTerm.trim() || undefined,
          dateDebut: dateFrom || undefined,
          dateFin: dateTo || undefined,
        });
        setHistory(res.content || []);
        setTotal(res.totalElements || 0);
      } finally {
        setIsLoading(false);
      }
    };
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [searchTerm, dateFrom, dateTo, page]);
  
  useEffect(() => {
    (async () => {
      try {
        const m = await myHistoryApi.metrics();
        setMetrics(m);
      } catch (e) {
        console.error('Erreur lors du chargement des indicateurs', e);
      }
    })();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const displayHistory = useMemo(() => history, [history]);

  const clearFilters = () => {
    setSearchTerm('');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Historique personnel"
        description="Consultez l'historique de vos impressions"
        showBack
        backTo="/dashboard"
      />

      <div className="space-y-6">
        <TraceNotice 
          type="info"
          message="Cet historique ne contient que vos impressions personnelles. Les données sont en lecture seule."
        />
        <TraceNotice 
          type="info"
          message="Les PDF générés intègrent un pied de page de traçabilité sur toutes les pages (signature, date, N° enregistrement, N° impression et pagination)."
        />

        {/* Filtres */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtres
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="form-field">
                <Label className="form-label">Recherche</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Document, modèle, référence..."
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Date de début</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Date de fin</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="flex items-end">
                <Button variant="secondary" onClick={clearFilters} className="w-full">
                  Réinitialiser
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Indicateurs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Indicateurs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground">Total impressions</p>
                <p className="text-xl font-semibold">{metrics?.totalImpressions ?? 0}</p>
              </div>
              <div className="p-4 border rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground">Total réimpressions</p>
                <p className="text-xl font-semibold">{metrics?.totalReimpressions ?? 0}</p>
              </div>
              <div className="p-4 border rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground">Dernière impression</p>
                <p className="text-sm font-medium">
                  {metrics?.lastPrintAt ? new Date(metrics.lastPrintAt).toLocaleString('fr-FR') : '—'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tableau d'historique */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Historique des impressions
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                {isLoading ? 'Chargement...' : `${total} résultat(s)`}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {displayHistory.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date et heure</TableHead>
                      <TableHead>Document</TableHead>
                      <TableHead>Modèle</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Motif</TableHead>
                      <TableHead>N° Enregistrement</TableHead>
                      <TableHead className="text-center">N° Impression</TableHead>
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayHistory.map(record => (
                      <TableRow key={record.id}>
                        <TableCell className="font-mono text-sm">
                          {formatDate(record.dateHeure)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {record.documentNom}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-secondary text-secondary-foreground text-xs font-medium">
                            {record.modele}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {record.numeroImpression > 1 ? 'Réimpression' : 'Impression initiale'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {record.motif || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {record.numeroEnregistrement}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                            record.numeroImpression > 1 
                              ? 'bg-warning/10 text-warning' 
                              : 'bg-success/10 text-success'
                          }`}>
                            {record.numeroImpression}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2"
                            onClick={async () => {
                              try {
                                const blob = await myHistoryApi.previewPdf(record.id);
                                const url = window.URL.createObjectURL(blob);
                                const a = window.document.createElement('a');
                                a.href = url;
                                a.download = `${record.documentNom}_${record.numeroEnregistrement}.pdf`;
                                window.document.body.appendChild(a);
                                a.click();
                                a.remove();
                                window.URL.revokeObjectURL(url);
                              } catch (e) {
                                console.error('Erreur lors du téléchargement du PDF', e);
                              }
                            }}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">Aucune impression trouvée</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Modifiez vos critères de recherche
                </p>
                <div className="mt-4">
                  <Button onClick={() => navigate('/user/workspace')}>
                    Générer une impression
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
