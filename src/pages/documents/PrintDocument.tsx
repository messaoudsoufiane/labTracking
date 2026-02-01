import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TraceNotice } from '@/components/common/TraceNotice';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { Printer, FileText, AlertTriangle, CheckCircle, Loader2, Download, Eye } from 'lucide-react';
import { documentsApi, impressionsApi, myHistoryApi } from '@/services/api';
import { DocumentModel, ImpressionLog } from '@/types/api';
import { toast } from 'sonner';

export default function PrintDocument() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const documentId = searchParams.get('documentId') || '';
  const registrationNumber = searchParams.get('registrationNumber') || '';
  const reprintReason = searchParams.get('reprintReason') || '';
  const reprintComment = searchParams.get('reprintComment') || '';
  
  const [doc, setDoc] = useState<DocumentModel | null>(null);
  const [isLoadingDocument, setIsLoadingDocument] = useState(true);
  const [printCount, setPrintCount] = useState(0);
  const [maxPrints] = useState(25);
  const [showPrintConfirm, setShowPrintConfirm] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printSuccess, setPrintSuccess] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [recent, setRecent] = useState<ImpressionLog[]>([]);
  const [isLoadingRecent, setIsLoadingRecent] = useState(false);

  const isReprint = !!reprintReason;

  // Charger les infos du document
  useEffect(() => {
    const loadDocument = async () => {
      if (!documentId) {
        navigate('/user/workspace');
        return;
      }
      
      try {
        setIsLoadingDocument(true);
        const d = await documentsApi.get(documentId);
        setDoc(d);
      } catch (error) {
        console.error('Erreur lors du chargement du document:', error);
        toast.error('Erreur lors du chargement du document');
        navigate('/user/workspace');
      } finally {
        setIsLoadingDocument(false);
      }
    };
    loadDocument();
  }, [documentId, navigate]);

  const handlePrintClick = () => {
    setShowPrintConfirm(true);
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    
    try {
      const result = await impressionsApi.print({
        modele_id: documentId,
        numero_enregistrement: registrationNumber,
        motif_reimpression: reprintReason || undefined,
        commentaire: reprintComment || undefined,
      });

      if (result.success) {
        setPrintCount(prev => prev + 1);
        setPrintSuccess(true);
        const blob = result.data;
        if (blob) {
          const fileName = `${doc?.nomDocument || 'document'}_${registrationNumber}_${new Date().toISOString().slice(0,10)}.pdf`;
          const url = window.URL.createObjectURL(blob);
          setPdfUrl(url);
          const a = window.document.createElement('a');
          a.href = url;
          a.download = fileName;
          window.document.body.appendChild(a);
          a.click();
          a.remove();
        }
        await loadRecent();
        toast.success(isReprint ? 'Réimpression effectuée' : 'PDF généré avec succès', {
          description: 'Visualisez le PDF dans l\'onglet « Voir le PDF », puis imprimez si besoin.',
        });
      } else {
        toast.error('Erreur lors de l\'impression', {
          description: result.error || 'Vérifiez que le serveur API tourne (port 8081) et que MySQL/Puppeteer sont configurés.',
        });
      }
    } catch (error) {
      console.error('Erreur lors de l\'impression:', error);
      const msg = error instanceof Error ? error.message : 'Erreur réseau ou serveur. Vérifiez que le serveur tourne sur http://localhost:8081';
      toast.error('Erreur lors de l\'impression', { description: msg });
    } finally {
      setIsPrinting(false);
      setShowPrintConfirm(false);
    }
  };

  const loadRecent = async () => {
    setIsLoadingRecent(true);
    try {
      const res = await myHistoryApi.list(0, 5);
      setRecent(res.content);
    } catch {
      setRecent([]);
    } finally {
      setIsLoadingRecent(false);
    }
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const previewImpression = async (impressionId: string) => {
    try {
      const blob = await myHistoryApi.previewPdf(impressionId);
      const url = window.URL.createObjectURL(blob);
      setPdfUrl(url);
      toast.success('Aperçu chargé', { description: 'PDF prêt dans l’onglet « Voir le PDF ».' });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Impossible de charger le PDF';
      toast.error('Erreur de prévisualisation', { description: msg });
    }
  };

  const downloadImpression = async (impressionId: string, filename: string) => {
    try {
      const blob = await myHistoryApi.previewPdf(impressionId);
      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = filename;
      window.document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Téléchargement impossible';
      toast.error('Erreur de téléchargement', { description: msg });
    }
  };

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        window.URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  const handleSystemPrint = async () => {
    if (!pdfUrl) return;
    const log = await impressionsApi.logPrint({
      modele_id: documentId,
      numero_enregistrement: registrationNumber || undefined,
      motif_reimpression: reprintReason || undefined,
      commentaire: reprintComment || undefined,
    });
    if (!log.success) {
      toast.error('Impression refusée', { description: log.error });
      return;
    }
    const iframe = window.document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = pdfUrl;
    window.document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          iframe.remove();
        }, 500);
      }
    };
  };

  if (isLoadingDocument) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <PageHeader 
        title="Impression du document"
        description={`Document: ${doc?.nomDocument || ''} — N° ${registrationNumber}`}
        showBack
        backTo="/user/workspace"
      />

      <div className="space-y-4">
        <TraceNotice
          type="info"
          message="1. Générez le PDF et visualisez-le dans l'onglet « Voir le PDF ». 2. Puis allez dans l'onglet « Imprimer » pour lancer l'impression sur l'imprimante."
        />

        <Tabs defaultValue="voir-pdf" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="voir-pdf" className="gap-2">
              <Eye className="w-4 h-4" />
              Voir le PDF
            </TabsTrigger>
            <TabsTrigger value="imprimer" className="gap-2">
              <Printer className="w-4 h-4" />
              Imprimer
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voir-pdf" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Aperçu du PDF généré
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Le PDF est enregistré dans la table des documents générés. Visualisez-le ici avant d'imprimer.
                </p>
              </CardHeader>
              <CardContent>
                {pdfUrl ? (
                  <div className="bg-white border rounded-md overflow-hidden min-h-[500px]">
                    <embed src={pdfUrl} type="application/pdf" className="w-full h-[700px]" title="Aperçu PDF" />
                  </div>
                ) : (
                  <div className="bg-muted/30 border rounded-md p-8 min-h-[500px] flex flex-col items-center justify-center text-center">
                    <FileText className="w-16 h-16 mb-4 text-primary opacity-50" />
                    <p className="font-medium text-lg">{doc?.nomDocument}</p>
                    <p className="text-sm text-muted-foreground mt-1">Modèle : {doc?.modele}</p>
                    <p className="text-sm text-muted-foreground">N° Enregistrement : {registrationNumber}</p>
                    {isReprint && (
                      <div className="mt-4 p-3 bg-warning/10 rounded-md text-center">
                        <p className="text-sm text-warning font-medium">Réimpression</p>
                        <p className="text-xs text-muted-foreground">Motif : {reprintReason}</p>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mt-6 mb-4">
                      Générez le PDF pour le visualiser ici, puis imprimez depuis l'onglet « Imprimer ».
                    </p>
                    <Button
                      onClick={handlePrintClick}
                      disabled={printCount >= maxPrints || isPrinting}
                      size="lg"
                      className="gap-2"
                    >
                      {isPrinting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Génération en cours...
                        </>
                      ) : (
                        <>
                          <FileText className="w-5 h-5" />
                          Générer le PDF pour prévisualiser
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="imprimer" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Printer className="w-5 h-5" />
                  Imprimer le document
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Après avoir visualisé le PDF dans l'onglet « Voir le PDF », lancez l'impression ici.
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {!pdfUrl && (
                  <div className="p-4 rounded-lg bg-muted/50 border text-sm text-muted-foreground">
                    Générez d'abord le PDF dans l'onglet « Voir le PDF » pour activer l'impression.
                  </div>
                )}

                <div className="text-center py-4">
                  <div className="print-counter mx-auto">
                    <span className="text-primary">IMPRESSION</span>
                    <span className="text-2xl font-bold">
                      {String(printCount + 1).padStart(2, '0')} / {maxPrints}
                    </span>
                  </div>
                  {printCount > 0 && (
                    <p className="text-sm text-warning mt-2 flex items-center justify-center gap-1">
                      <AlertTriangle className="w-4 h-4" />
                      Réimpression
                    </p>
                  )}
                </div>

                {printSuccess && (
                  <div className="flex items-center gap-3 p-4 rounded-lg bg-success/10 border border-success/20">
                    <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                    <div>
                      <p className="font-medium">PDF généré et enregistré</p>
                      <p className="text-sm text-muted-foreground">
                        Le document est stocké dans la table des PDF générés. Vous pouvez l'imprimer ci-dessous.
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleSystemPrint}
                  disabled={!pdfUrl}
                  className="w-full h-12 text-base gap-2"
                >
                  <Printer className="w-5 h-5" />
                  Imprimer sur l'imprimante
                </Button>

                <Button
                  onClick={() => {
                    if (!pdfUrl) return;
                    const a = window.document.createElement('a');
                    a.href = pdfUrl;
                    a.download = `${doc?.nomDocument || 'document'}_${registrationNumber}_${new Date().toISOString().slice(0,10)}.pdf`;
                    window.document.body.appendChild(a);
                    a.click();
                    a.remove();
                  }}
                  disabled={!pdfUrl}
                  className="w-full gap-2"
                  variant="secondary"
                >
                  <Download className="w-4 h-4" />
                  Télécharger le PDF
                </Button>

                <div className="pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => navigate('/user/workspace')}
                    className="w-full"
                  >
                    Retour à l'espace de travail
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Dernières générations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingRecent ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : recent.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                Aucun PDF généré récemment.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left py-2 px-2">Date/Heure</th>
                      <th className="text-left py-2 px-2">Document</th>
                      <th className="text-left py-2 px-2">Modèle</th>
                      <th className="text-left py-2 px-2">N° Enreg.</th>
                      <th className="text-center py-2 px-2">Impr. #</th>
                      <th className="text-right py-2 px-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map(item => (
                      <tr key={item.id} className="border-t">
                        <td className="py-2 px-2 font-mono">{new Date(item.dateHeure).toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                        <td className="py-2 px-2">{item.documentNom}</td>
                        <td className="py-2 px-2">{item.modele}</td>
                        <td className="py-2 px-2 font-mono">{item.numeroEnregistrement}</td>
                        <td className="py-2 px-2 text-center">{item.numeroImpression}</td>
                        <td className="py-2 px-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => previewImpression(item.id)} className="gap-2">
                              <Eye className="w-4 h-4" />
                              Voir
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() => downloadImpression(item.id, `${item.documentNom}_${item.numeroEnregistrement}_${new Date(item.dateHeure).toISOString().slice(0,10)}.pdf`)}
                              className="gap-2"
                            >
                              <Download className="w-4 h-4" />
                              Télécharger
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de confirmation première impression */}
      <ConfirmationModal
        open={showPrintConfirm}
        onOpenChange={setShowPrintConfirm}
        title="Confirmer l'impression"
        description="Cette action va imprimer le document et sera enregistrée dans le journal d'audit. Voulez-vous continuer ?"
        confirmLabel="Générer le PDF"
        onConfirm={handlePrint}
        isLoading={isPrinting}
      />
    </MainLayout>
  );
}
