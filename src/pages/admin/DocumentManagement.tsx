import { useState, useRef, useEffect, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TraceNotice } from '@/components/common/TraceNotice';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { 
  Upload, 
  FileText, 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  Plus,
  File,
  CheckCircle,
  AlertTriangle,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { documentsApi } from '@/services/api';
import { DocumentModel } from '@/types/api';

const MODELES = [
  'Test d\'Apparence - Particules Visibles',
  'Analyse Physico-Chimique',
  'Certificat de Conformité',
  'Fiche de Libération de Lot',
  'Rapport de Contrôle Qualité',
];

export default function DocumentManagement() {
  const [documents, setDocuments] = useState<DocumentModel[]>([]);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [modeleFilter, setModeleFilter] = useState('all');
  
  // Upload modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadNom, setUploadNom] = useState('');
  const [uploadModele, setUploadModele] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Delete confirmation
  const [deleteDoc, setDeleteDoc] = useState<DocumentModel | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoadingList(true);
        const res = await documentsApi.list(0, 100);
        setDocuments(res.content || []);
      } catch {
        toast.error('Erreur lors du chargement des documents');
      } finally {
        setIsLoadingList(false);
      }
    };
    load();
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

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const matchesSearch = doc.nomDocument.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesModele = modeleFilter === 'all' || doc.modele === modeleFilter;
      return matchesSearch && matchesModele;
    });
  }, [documents, searchTerm, modeleFilter]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    
    if (!file) return;
    
    // Validation extension
    if (!file.name.toLowerCase().endsWith('.docx')) {
      setUploadError('Seuls les fichiers .docx sont autorisés');
      return;
    }
    
    // Validation taille (10 Mo max)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('La taille maximale autorisée est de 10 Mo');
      return;
    }
    
    setUploadFile(file);
    if (!uploadNom) {
      setUploadNom(file.name.replace('.docx', ''));
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadNom || !uploadModele) return;
    
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append('fichier', uploadFile);
      form.append('nom_document', uploadNom);
      form.append('modele', uploadModele);
      const result = await documentsApi.upload(form);
      if (result.success && result.data) {
        setDocuments(prev => [result.data as DocumentModel, ...prev]);
        setShowUploadModal(false);
        resetUploadForm();
        toast.success('Document uploadé', {
          description: `Le document "${uploadNom}" a été ajouté avec succès.`,
        });
      } else {
        toast.error('Erreur lors de l’upload', { description: result.error });
      }
    } catch {
      toast.error('Erreur lors de l’upload');
    } finally {
      setIsUploading(false);
    }
  };

  const resetUploadForm = () => {
    setUploadFile(null);
    setUploadNom('');
    setUploadModele('');
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteDoc) return;
    
    setIsDeleting(true);
    try {
      const result = await documentsApi.delete(deleteDoc.id);
      if (result.success) {
        setDocuments(prev => prev.filter(d => d.id !== deleteDoc.id));
        toast.success('Document supprimé', {
          description: `Le document a été supprimé.`,
        });
      } else {
        toast.error('Erreur lors de la suppression', { description: result.error });
      }
    } catch {
      toast.error('Erreur lors de la suppression');
    } finally {
      setIsDeleting(false);
      setDeleteDoc(null);
    }
  };

  const handleDownload = (doc: DocumentModel) => {
    (async () => {
      try {
        const blob = await documentsApi.download(doc.id);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.nomDocument}.docx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } catch {
        toast.error('Erreur lors du téléchargement');
      }
    })();
  };

  const canUpload = uploadFile && uploadNom.trim() && uploadModele;

  return (
    <MainLayout>
      <PageHeader 
        title="Gestion des documents"
        description="Upload et gestion des modèles de documents DOCX"
        showBack
        backTo="/dashboard"
        actions={
          <Button onClick={() => setShowUploadModal(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Nouveau document
          </Button>
        }
      />

      <div className="space-y-6">
        <TraceNotice 
          type="security"
          message="Toutes les opérations sur les documents sont enregistrées dans le journal d'audit. Seuls les fichiers DOCX de moins de 10 Mo sont acceptés."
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="form-field md:col-span-2">
                <Label className="form-label">Recherche</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Nom du document..."
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="form-field">
                <Label className="form-label">Modèle</Label>
                <Select value={modeleFilter} onValueChange={setModeleFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les modèles</SelectItem>
                    {MODELES.map(modele => (
                      <SelectItem key={modele} value={modele}>{modele}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Liste des documents */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Documents disponibles
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                {isLoadingList ? 'Chargement...' : `${filteredDocuments.length} document(s)`}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom du document</TableHead>
                    <TableHead>Modèle</TableHead>
                    <TableHead>Taille</TableHead>
                    <TableHead>Date d'ajout</TableHead>
                    <TableHead>Créé par</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map(doc => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <File className="w-4 h-4 text-primary" />
                          <span className="font-medium">{doc.nomDocument}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-secondary text-secondary-foreground text-xs font-medium">
                          {doc.modele}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatFileSize(doc.tailleFichier)}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {formatDate(doc.dateCreation)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {doc.creePar}
                      </TableCell>
                      <TableCell>
                        <StatusBadge 
                          status={doc.actif ? 'active' : 'inactive'}
                          label={doc.actif ? 'Actif' : 'Inactif'}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => handleDownload(doc)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            onClick={() => setDeleteDoc(doc)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal d'upload */}
      <Dialog open={showUploadModal} onOpenChange={(open) => {
        setShowUploadModal(open);
        if (!open) resetUploadForm();
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" />
              Ajouter un nouveau document
            </DialogTitle>
            <DialogDescription>
              Uploadez un fichier DOCX pour l'ajouter comme modèle de document.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Zone de drop */}
            <div 
              className={cn(
                "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                uploadFile 
                  ? "border-success bg-success/5" 
                  : "border-border hover:border-primary/50"
              )}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {uploadFile ? (
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle className="w-8 h-8 text-success" />
                  <div className="text-left">
                    <p className="font-medium">{uploadFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatFileSize(uploadFile.size)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      setUploadFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium">Cliquez pour sélectionner un fichier</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Fichiers .docx uniquement (max 10 Mo)
                  </p>
                </>
              )}
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 text-destructive text-sm">
                <AlertTriangle className="w-4 h-4" />
                {uploadError}
              </div>
            )}

            {/* Nom du document */}
            <div className="form-field">
              <Label className="form-label form-label-required">
                Nom du document
              </Label>
              <Input
                value={uploadNom}
                onChange={(e) => setUploadNom(e.target.value)}
                placeholder="Ex: Bulletin d'analyse microbiologique v2.1"
              />
            </div>

            {/* Modèle */}
            <div className="form-field">
              <Label className="form-label form-label-required">
                Modèle associé
              </Label>
              <Select value={uploadModele} onValueChange={setUploadModele}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un modèle..." />
                </SelectTrigger>
                <SelectContent>
                  {MODELES.map(modele => (
                    <SelectItem key={modele} value={modele}>{modele}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <TraceNotice 
              type="info"
              message="L'ajout de ce document sera enregistré dans le journal d'audit avec votre identifiant."
            />
          </div>

          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setShowUploadModal(false);
                resetUploadForm();
              }}
              disabled={isUploading}
            >
              Annuler
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!canUpload || isUploading}
              className="gap-2"
            >
              {isUploading ? (
                <>
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Upload en cours...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Uploader le document
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation de suppression */}
      {deleteDoc && (
        <ConfirmationModal
          open={!!deleteDoc}
          onOpenChange={() => setDeleteDoc(null)}
          title="Supprimer le document"
          description={`Êtes-vous sûr de vouloir supprimer le document "${deleteDoc.nomDocument}" ? Cette action sera enregistrée dans le journal d'audit.`}
          confirmLabel="Supprimer"
          onConfirm={handleDelete}
          variant="danger"
          isLoading={isDeleting}
        />
      )}
    </MainLayout>
  );
}
