import { useEffect, useMemo, useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TraceNotice } from '@/components/common/TraceNotice';
import { Search, Calendar, FileText, Filter, Download, ScrollText } from 'lucide-react';
import { PrintRecord } from '@/types/document';
import { toast } from 'sonner';
import { logsImpressionsApi } from '@/services/api';
import type { ImpressionLog } from '@/types/api';

const mapApiToPrintRecord = (log: ImpressionLog): PrintRecord => ({
  id: log.id,
  documentId: log.documentId,
  documentName: log.documentNom,
  templateName: log.modele,
  userId: log.utilisateurId,
  userName: log.utilisateurNom,
  printNumber: log.numeroImpression,
  printedAt: log.dateHeure,
  reason: log.motif,
  comment: log.commentaire,
  registrationNumber: log.numeroEnregistrement,
});

export default function GlobalHistory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [templateFilter, setTemplateFilter] = useState('all');
  const [records, setRecords] = useState<PrintRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await logsImpressionsApi.list(
          0,
          200,
          {
            dateDebut: dateFrom || undefined,
            dateFin: dateTo || undefined,
            utilisateur: userFilter !== 'all' ? userFilter : undefined,
            modele: templateFilter !== 'all' ? templateFilter : undefined,
          }
        );
        setRecords(res.content.map(mapApiToPrintRecord));
      } catch (e: any) {
        toast.error('Chargement échoué', { description: e.message || 'Impossible de charger l’historique' });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [dateFrom, dateTo, userFilter, templateFilter]);

  const uniqueUsers = useMemo(
    () => Array.from(new Set(records.map(r => r.userName))).sort(),
    [records]
  );
  const uniqueTemplates = useMemo(
    () => Array.from(new Set(records.map(r => r.templateName))).sort(),
    [records]
  );

  const filteredHistory = records.filter(record => {
    const matchesSearch = 
      record.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.registrationNumber.toLowerCase().includes(searchTerm.toLowerCase());
    
    const recordDate = new Date(record.printedAt);
    const matchesDateFrom = !dateFrom || recordDate >= new Date(dateFrom);
    const matchesDateTo = !dateTo || recordDate <= new Date(dateTo + 'T23:59:59');
    const matchesUser = userFilter === 'all' || record.userName === userFilter;
    const matchesTemplate = templateFilter === 'all' || record.templateName === templateFilter;
    
    return matchesSearch && matchesDateFrom && matchesDateTo && matchesUser && matchesTemplate;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setDateFrom('');
    setDateTo('');
    setUserFilter('all');
    setTemplateFilter('all');
  };

  const handleExportCSV = async () => {
    try {
      const blob = await logsImpressionsApi.export({
        dateDebut: dateFrom || undefined,
        dateFin: dateTo || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `historique_impressions_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Export lancé', {
        description: 'Le fichier CSV a été généré.',
      });
    } catch (e: any) {
      toast.error('Export échoué', { description: e.message || 'Impossible d’exporter l’historique' });
    }
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Historique global des impressions"
        description="Consulter l'ensemble des impressions du système"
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
          type="info"
          message="Cet historique contient l'ensemble des impressions effectuées par tous les utilisateurs. Données en lecture seule."
        />

        {/* Filtres */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtres avancés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="form-field lg:col-span-2">
                <Label className="form-label">Recherche</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Document, utilisateur, référence..."
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Utilisateur</Label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    {uniqueUsers.map(user => (
                      <SelectItem key={user} value={user}>{user}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Modèle</Label>
                <Select value={templateFilter} onValueChange={setTemplateFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    {uniqueTemplates.map(template => (
                      <SelectItem key={template} value={template}>{template}</SelectItem>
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
                Réinitialiser les filtres
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tableau */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ScrollText className="w-4 h-4" />
                Résultats
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                    {isLoading ? 'Chargement…' : `${filteredHistory.length} enregistrement(s)`}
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
                    <TableHead>Document</TableHead>
                    <TableHead>Modèle</TableHead>
                    <TableHead>Motif</TableHead>
                    <TableHead>N° Enregistrement</TableHead>
                    <TableHead className="text-center">Impression</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHistory.map(record => (
                    <TableRow key={record.id}>
                      <TableCell className="font-mono text-sm">
                        {formatDate(record.printedAt)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {record.userName}
                      </TableCell>
                      <TableCell>
                        {record.documentName}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-secondary text-secondary-foreground text-xs font-medium">
                          {record.templateName}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">
                        {record.reason || '—'}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {record.registrationNumber}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                          record.printNumber > 1 
                            ? 'bg-warning/10 text-warning' 
                            : 'bg-success/10 text-success'
                        }`}>
                          {record.printNumber}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
