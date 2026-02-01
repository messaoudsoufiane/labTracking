import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TraceNotice } from '@/components/common/TraceNotice';
import { Printer, FileText, AlertTriangle, Check, Loader2, User, Hash, FileDigit } from 'lucide-react';
import { DocumentModel } from '@/types/api';
import { documentsApi, impressionsApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Motifs d'impression/réimpression prédéfinis
const PRINT_REASONS = [
  { id: 'initial_analysis', label: 'Analyse initiale' },
  { id: 'reanalysis', label: 'Réanalyse' },
  { id: 'correction', label: 'Correction d\'erreur' },
  { id: 'control_request', label: 'Demande de contrôle' },
  { id: 'quality_check', label: 'Contrôle qualité' },
  { id: 'other', label: 'Autre' },
];

export function DocumentPrintZone() {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [documents, setDocuments] = useState<DocumentModel[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>('');
  const [searchName, setSearchName] = useState('');
  const [nameSuggestions, setNameSuggestions] = useState<DocumentModel[]>([]);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [printReason, setPrintReason] = useState('');
  const [isCheckingReprint, setIsCheckingReprint] = useState(false);
  const [isReprint, setIsReprint] = useState(false);
  
  // Modal de motif (pour première impression et réimpression)
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printComment, setPrintComment] = useState('');

  useEffect(() => {
    const loadDocuments = async () => {
      try {
        setIsLoadingDocuments(true);
        const response = await documentsApi.available(0, 50);
        setDocuments(response.content || []);
      } catch (error) {
        console.error('Erreur lors du chargement des documents:', error);
        toast.error('Erreur lors du chargement des documents');
      } finally {
        setIsLoadingDocuments(false);
      }
    };
    loadDocuments();
  }, []);

  const selectedDocument = useMemo(() => 
    documents.find(d => d.id === selectedDocumentId),
    [documents, selectedDocumentId]
  );

  // Validation du numéro d'enregistrement (non vide)
  const isValidRegistration = useMemo(() => 
    registrationNumber.trim().length > 0,
    [registrationNumber]
  );

  // Vérification si réimpression quand le numéro change
  useEffect(() => {
    const checkReprint = async () => {
      if (!selectedDocumentId || !isValidRegistration) {
        setIsReprint(false);
        return;
      }
      
      setIsCheckingReprint(true);
      try {
        const result = await impressionsApi.checkReprint(selectedDocumentId, registrationNumber.trim());
        setIsReprint(result);
      } catch (error) {
        console.error('Erreur lors de la vérification:', error);
        setIsReprint(false);
      } finally {
        setIsCheckingReprint(false);
      }
    };

    const debounce = setTimeout(checkReprint, 500);
    return () => clearTimeout(debounce);
  }, [selectedDocumentId, registrationNumber, isValidRegistration]);

  // Peut imprimer ?
  const canPrint = selectedDocumentId && isValidRegistration && !isCheckingReprint;

  // Validation du formulaire de motif
  const canSubmitPrint = printReason.trim().length > 0;

  const handlePrintClick = () => {
    if (!canPrint) return;
    // Toujours afficher la modale pour saisir le motif
    setShowPrintModal(true);
  };

  const navigateToPrint = (reason: string, comment?: string) => {
    const params = new URLSearchParams({
      documentId: selectedDocumentId,
      registrationNumber: registrationNumber.trim(),
      reprintReason: reason,
    });
    
    if (isReprint) {
      params.append('isReprint', 'true');
    }
    if (comment) {
      params.append('reprintComment', comment);
    }

    navigate(`/documents/print?${params.toString()}`);
  };

  const handleSearch = async () => {
    const q = searchName.trim();
    if (!q) {
      toast.error('Veuillez saisir le nom du document');
      return;
    }
    try {
      setIsLoadingDocuments(true);
      const response = await documentsApi.available(0, 10, q);
      const found = response.content || [];
      setDocuments(found);
      setNameSuggestions(found);
      if (found.length === 1) {
        setSelectedDocumentId(found[0].id);
      } else {
        setSelectedDocumentId('');
      }
      if (found.length === 0) {
        toast.error('Aucun document trouvé pour ce nom');
      }
    } catch (e) {
      toast.error('Erreur lors de la recherche du document');
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  const handleTestConnection = async () => {
    try {
      setIsLoadingDocuments(true);
      const response = await documentsApi.available(0, 5);
      const count = (response.content || []).length;
      toast.success(`Connexion API OK — ${count} document(s) visible(s)`);
      if (count > 0) {
        setDocuments(response.content || []);
        setNameSuggestions(response.content || []);
      }
    } catch {
      toast.error('Connexion API échouée — vérifiez le serveur et le token');
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  useEffect(() => {
    const q = searchName.trim();
    if (q.length < 2) {
      setNameSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const response = await documentsApi.searchByName(q, 10);
        setNameSuggestions(response.content || []);
      } catch {
        setNameSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchName]);

  const chooseSuggestion = (doc: DocumentModel) => {
    setSearchName(doc.nomDocument);
    setSelectedDocumentId(doc.id);
    setDocuments([doc]);
    setNameSuggestions([]);
  };

  const handlePrintConfirm = () => {
    const reasonLabel = PRINT_REASONS.find(r => r.id === printReason)?.label || printReason;
    setShowPrintModal(false);
    navigateToPrint(reasonLabel, printComment);
  };

  const getValidationStatus = () => {
    if (!registrationNumber) return null;
    if (!isValidRegistration) return 'invalid';
    if (isReprint) return 'reprint';
    return 'valid';
  };

  const validationStatus = getValidationStatus();

  return (
    <Card className="shadow-md">
      <CardHeader className="border-b bg-muted/30">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Printer className="w-5 h-5 text-primary" />
          Espace de travail — Génération de document tracé
        </CardTitle>
        <CardDescription>
          1. Choisir un document DOCX · 2. Saisir le numéro d'enregistrement · 3. Générer le PDF (signature et traçabilité dans le pied de page)
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {/* Recherche et sélection du document */}
        <div className="form-field">
          <Label className="form-label form-label-required">
            Nom du document
          </Label>
          <div className="flex gap-2">
            <Input
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Ex: Certificat de conformité"
              className="h-12"
            />
            <Button onClick={handleSearch} className="h-12">
              Rechercher
            </Button>
            <Button variant="secondary" onClick={handleTestConnection} className="h-12">
              Tester connexion
            </Button>
          </div>
          {nameSuggestions.length > 0 && (
            <div className="mt-2 border rounded-md bg-muted/30">
              {nameSuggestions.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => chooseSuggestion(s)}
                  className="w-full text-left px-3 py-2 hover:bg-muted flex items-center gap-2"
                >
                  <FileText className="w-4 h-4 text-primary" />
                  <span className="font-medium">{s.nomDocument}</span>
                  <span className="text-muted-foreground text-xs ml-2">({s.modele})</span>
                </button>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            Recherche par nom exact ou partiel
          </p>
        </div>

        {/* Sélection du document DOCX */}
        <div className="form-field">
          <Label className="form-label form-label-required">
            1. Document DOCX
          </Label>
          {isLoadingDocuments ? (
            <div className="h-12 flex items-center justify-center border rounded-md bg-muted/50">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">Chargement des documents...</span>
            </div>
          ) : documents.length === 0 ? (
            <div className="h-12 flex items-center justify-center border rounded-md bg-muted/50">
              <span className="text-sm text-muted-foreground">Aucun document trouvé. Lancez une recherche par nom.</span>
            </div>
          ) : (
            <Select value={selectedDocumentId} onValueChange={setSelectedDocumentId}>
              <SelectTrigger className="w-full h-12">
                <SelectValue placeholder="Sélectionnez un document..." />
              </SelectTrigger>
              <SelectContent>
                {documents.map(doc => (
                  <SelectItem key={doc.id} value={doc.id}>
                    <div className="flex items-center gap-3 py-1">
                      <FileText className="w-4 h-4 text-primary" />
                      <div>
                        <span className="font-medium">{doc.nomDocument}</span>
                        <span className="text-muted-foreground ml-2 text-sm">({doc.modele})</span>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {selectedDocument && (
            <p className="text-sm text-muted-foreground mt-2">
              Modèle : {selectedDocument.modele} — Créé le {new Date(selectedDocument.dateCreation).toLocaleDateString('fr-FR')}
            </p>
          )}
        </div>

        {/* Numéro d'enregistrement */}
        <div className="form-field">
          <Label className="form-label form-label-required">
            2. Numéro d'enregistrement
          </Label>
          <div className="relative">
            <Input
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="Saisissez le numéro d'enregistrement"
              className={cn(
                "h-12 pr-12 text-base",
                validationStatus === 'valid' && "border-success focus-visible:ring-success",
                validationStatus === 'reprint' && "border-warning focus-visible:ring-warning"
              )}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {isCheckingReprint && (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              )}
              {!isCheckingReprint && validationStatus === 'valid' && (
                <Check className="w-5 h-5 text-success" />
              )}
              {!isCheckingReprint && validationStatus === 'reprint' && (
                <AlertTriangle className="w-5 h-5 text-warning" />
              )}
            </div>
          </div>
          
          {/* Messages de validation */}
          {validationStatus === 'valid' && !isCheckingReprint && (
            <p className="text-sm text-success mt-2 flex items-center gap-1">
              <Check className="w-4 h-4" />
              Première impression pour ce numéro
            </p>
          )}
          {validationStatus === 'reprint' && !isCheckingReprint && (
            <p className="text-sm text-warning mt-2 flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" />
              Ce numéro existe déjà — Réimpression
            </p>
          )}
        </div>

        {/* Récapitulatif des données de traçabilité (nom, n° enregistrement, n° impression) */}
        {selectedDocumentId && isValidRegistration && user && (
          <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
            <p className="text-sm font-medium text-foreground">Données de traçabilité générées</p>
            <div className="grid gap-2 text-sm">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Utilisateur :</span>
                <span className="font-medium">{user.fullName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Numéro d'enregistrement :</span>
                <span className="font-medium">{registrationNumber.trim()}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileDigit className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Numéro d'impression :</span>
                <span className="font-medium text-muted-foreground">Attribué à la génération du PDF</span>
              </div>
            </div>
          </div>
        )}

        {/* Alerte de traçabilité */}
        <TraceNotice 
          type="security"
          message="Toute impression est automatiquement enregistrée dans les journaux de traçabilité. Cette action est irréversible."
        />
        <TraceNotice 
          type="info"
          message="Le document DOCX est converti en PDF avec une signature de traçabilité dans le pied de page de traçabilité sur toutes les pages (signature utilisateur, date, numéro d’enregistrement, numéro d’impression et pagination)."
        />

        {/* Bouton d'accès à l'impression */}
        <Button
          onClick={handlePrintClick}
          disabled={!canPrint}
          size="lg"
          className="w-full h-14 text-base gap-3"
        >
          <Printer className="w-5 h-5" />
          Générer le PDF
        </Button>

        {!canPrint && (
          <p className="text-center text-sm text-muted-foreground">
            1. Choisissez un document DOCX · 2. Saisissez le numéro d'enregistrement · puis générez le PDF
          </p>
        )}
      </CardContent>

      {/* Modal de motif d'impression */}
      <Dialog open={showPrintModal} onOpenChange={setShowPrintModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center",
                isReprint ? "bg-warning/10" : "bg-primary/10"
              )}>
                {isReprint ? (
                  <AlertTriangle className="w-6 h-6 text-warning" />
                ) : (
                  <Printer className="w-6 h-6 text-primary" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg">
                  {isReprint ? 'Réimpression' : 'Impression'}
                </DialogTitle>
                <DialogDescription>
                  {isReprint 
                    ? 'Ce numéro a déjà été imprimé. Veuillez justifier cette réimpression.'
                    : 'Veuillez indiquer le motif de cette impression.'
                  }
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted rounded-md space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">Document DOCX :</p>
                <p className="font-medium text-sm">{selectedDocument?.nomDocument}</p>
              </div>
              {user && (
                <div>
                  <p className="text-xs text-muted-foreground">Utilisateur :</p>
                  <p className="font-medium text-sm">{user.fullName}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Numéro d'enregistrement :</p>
                <p className="font-medium">{registrationNumber}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Numéro d'impression :</p>
                <p className="font-medium text-sm text-muted-foreground">Attribué à la génération</p>
              </div>
            </div>

            <div className="form-field">
              <Label className="form-label form-label-required">
                {isReprint ? 'Motif de réimpression' : 'Motif d\'impression'}
              </Label>
              <Select value={printReason} onValueChange={setPrintReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un motif..." />
                </SelectTrigger>
                <SelectContent>
                  {PRINT_REASONS.map(reason => (
                    <SelectItem key={reason.id} value={reason.id}>
                      {reason.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="form-field">
              <Label className="form-label">
                Commentaire {isReprint && <span className="text-destructive">*</span>}
              </Label>
              <Textarea
                value={printComment}
                onChange={(e) => setPrintComment(e.target.value)}
                placeholder={isReprint 
                  ? "Veuillez détailler le motif de cette réimpression..." 
                  : "Commentaire optionnel..."
                }
                rows={3}
                className="resize-none"
              />
              {isReprint && printComment.trim().length === 0 && (
                <p className="text-sm text-destructive mt-1">
                  Un commentaire est obligatoire pour les réimpressions
                </p>
              )}
            </div>

            <TraceNotice 
              type="warning"
              message={isReprint 
                ? "Cette réimpression et son motif seront enregistrés dans le journal d'audit."
                : "Cette impression sera enregistrée dans le journal d'audit."
              }
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowPrintModal(false);
                setPrintReason('');
                setPrintComment('');
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handlePrintConfirm}
              disabled={!canSubmitPrint || (isReprint && printComment.trim().length === 0)}
              className="gap-2"
            >
              <Printer className="w-4 h-4" />
              Confirmer et imprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
