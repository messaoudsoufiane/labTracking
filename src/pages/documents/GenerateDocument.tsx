import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TraceNotice } from '@/components/common/TraceNotice';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { FileText, Eye, Printer, CheckCircle } from 'lucide-react';
import { DocumentTemplate } from '@/types/document';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

// Mock templates
const MOCK_TEMPLATES: DocumentTemplate[] = [
  {
    id: '1',
    name: 'Certificat de conformité',
    code: 'CERT-CONF',
    description: 'Certificat attestant la conformité d\'un produit aux normes en vigueur',
    maxPrints: 25,
    isActive: true,
    fields: [
      { id: 'subtitle', name: 'subtitle', label: 'Sous-titre du document', type: 'text', required: false, maxLength: 100 },
      { id: 'product_ref', name: 'product_ref', label: 'Référence du produit', type: 'text', required: true, maxLength: 50 },
      { id: 'batch_number', name: 'batch_number', label: 'Numéro de lot', type: 'text', required: true, maxLength: 30 },
      { id: 'reason', name: 'reason', label: 'Motif de génération', type: 'textarea', required: true, maxLength: 500 },
    ],
  },
  {
    id: '2',
    name: 'Rapport d\'analyse',
    code: 'RAP-ANA',
    description: 'Rapport détaillé des résultats d\'analyse effectuée',
    maxPrints: 10,
    isActive: true,
    fields: [
      { id: 'subtitle', name: 'subtitle', label: 'Sous-titre du document', type: 'text', required: false, maxLength: 100 },
      { id: 'analysis_type', name: 'analysis_type', label: 'Type d\'analyse', type: 'select', required: true, options: ['Chimique', 'Microbiologique', 'Physico-chimique'] },
      { id: 'sample_ref', name: 'sample_ref', label: 'Référence échantillon', type: 'text', required: true, maxLength: 50 },
      { id: 'reason', name: 'reason', label: 'Motif de génération', type: 'textarea', required: true, maxLength: 500 },
    ],
  },
  {
    id: '3',
    name: 'Attestation de contrôle',
    code: 'ATT-CTRL',
    description: 'Attestation de contrôle qualité réalisé',
    maxPrints: 15,
    isActive: true,
    fields: [
      { id: 'control_date', name: 'control_date', label: 'Date du contrôle', type: 'date', required: true },
      { id: 'controller', name: 'controller', label: 'Contrôleur', type: 'text', required: true, maxLength: 100 },
      { id: 'reason', name: 'reason', label: 'Motif de génération', type: 'textarea', required: true, maxLength: 500 },
    ],
  },
];

export default function GenerateDocument() {
  const navigate = useNavigate();
  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleTemplateSelect = (templateId: string) => {
    const template = MOCK_TEMPLATES.find(t => t.id === templateId);
    setSelectedTemplate(template || null);
    setFormData({});
    setErrors({});
    setIsPreviewMode(false);
  };

  const handleFieldChange = (fieldName: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) {
      setErrors(prev => {
        const { [fieldName]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const validateForm = (): boolean => {
    if (!selectedTemplate) return false;

    const newErrors: Record<string, string> = {};

    selectedTemplate.fields.forEach(field => {
      const value = formData[field.name]?.trim() || '';
      
      if (field.required && !value) {
        newErrors[field.name] = 'Ce champ est obligatoire';
      } else if (field.maxLength && value.length > field.maxLength) {
        newErrors[field.name] = `Maximum ${field.maxLength} caractères`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isFormValid = (): boolean => {
    if (!selectedTemplate) return false;
    
    return selectedTemplate.fields.every(field => {
      if (!field.required) return true;
      const value = formData[field.name]?.trim() || '';
      return value.length > 0;
    });
  };

  const handlePreview = () => {
    if (validateForm()) {
      setIsPreviewMode(true);
    }
  };

  const handleGenerate = () => {
    if (validateForm()) {
      setShowConfirmation(true);
    }
  };

  const confirmGeneration = async () => {
    setIsGenerating(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsGenerating(false);
    setShowConfirmation(false);
    
    toast.success('Document généré avec succès', {
      description: 'Le document a été créé et est prêt pour impression.',
    });
    
    // In real app, would navigate to print page with document ID
    navigate('/documents/print/mock-doc-id');
  };

  return (
    <MainLayout>
      <PageHeader 
        title="Générer un document"
        description="Créer un nouveau document officiel à partir d'un modèle contrôlé"
        showBack
        backTo="/dashboard"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sélection du modèle et formulaire */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Sélection du modèle
              </CardTitle>
              <CardDescription>
                Choisissez le modèle documentaire à utiliser
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select onValueChange={handleTemplateSelect}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionnez un modèle de document..." />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_TEMPLATES.map(template => (
                    <SelectItem key={template.id} value={template.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{template.name}</span>
                        <span className="text-xs text-muted-foreground">{template.code}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedTemplate && (
                <div className="mt-4 p-4 bg-muted/50 rounded-md">
                  <p className="text-sm text-muted-foreground">
                    {selectedTemplate.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Nombre maximum d'impressions autorisées : {selectedTemplate.maxPrints}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedTemplate && (
            <Card>
              <CardHeader>
                <CardTitle>Informations du document</CardTitle>
                <CardDescription>
                  Renseignez les champs requis pour générer le document
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedTemplate.fields.map(field => (
                  <div key={field.id} className="form-field">
                    <Label 
                      htmlFor={field.id} 
                      className={field.required ? 'form-label form-label-required' : 'form-label'}
                    >
                      {field.label}
                    </Label>
                    
                    {field.type === 'textarea' ? (
                      <Textarea
                        id={field.id}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        placeholder={field.placeholder}
                        maxLength={field.maxLength}
                        className={errors[field.name] ? 'border-destructive' : ''}
                        rows={4}
                      />
                    ) : field.type === 'select' ? (
                      <Select 
                        value={formData[field.name] || ''} 
                        onValueChange={(value) => handleFieldChange(field.name, value)}
                      >
                        <SelectTrigger className={errors[field.name] ? 'border-destructive' : ''}>
                          <SelectValue placeholder="Sélectionnez..." />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options?.map(option => (
                            <SelectItem key={option} value={option}>{option}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={field.id}
                        type={field.type}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        placeholder={field.placeholder}
                        maxLength={field.maxLength}
                        className={errors[field.name] ? 'border-destructive' : ''}
                      />
                    )}
                    
                    {errors[field.name] && (
                      <p className="form-error">{errors[field.name]}</p>
                    )}
                    
                    {field.maxLength && (
                      <p className="text-xs text-muted-foreground text-right">
                        {(formData[field.name]?.length || 0)} / {field.maxLength}
                      </p>
                    )}
                  </div>
                ))}

                <div className="flex gap-3 pt-4">
                  <Button
                    variant="secondary"
                    onClick={handlePreview}
                    disabled={!isFormValid()}
                    className="gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Aperçu
                  </Button>
                  <Button
                    onClick={handleGenerate}
                    disabled={!isFormValid()}
                    className="gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    Générer le document
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Panneau latéral */}
        <div className="space-y-6">
          <TraceNotice 
            type="warning"
            message="La génération de ce document sera enregistrée et tracée."
          />

          {isPreviewMode && selectedTemplate && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  Aperçu du document
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-white border rounded-md p-4 min-h-[300px] text-sm space-y-4">
                  <div className="text-center border-b pb-4">
                    <p className="font-bold text-lg">{selectedTemplate.name}</p>
                    {formData.subtitle && (
                      <p className="text-muted-foreground">{formData.subtitle}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    {selectedTemplate.fields.map(field => {
                      if (field.name === 'subtitle') return null;
                      const value = formData[field.name];
                      if (!value) return null;
                      
                      return (
                        <div key={field.id} className="flex justify-between">
                          <span className="text-muted-foreground">{field.label} :</span>
                          <span className="font-medium text-right max-w-[60%]">{value}</span>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="pt-4 border-t text-xs text-muted-foreground">
                    <p>Document généré le : {new Date().toLocaleDateString('fr-FR')}</p>
                    <p>Référence : [À générer]</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        title="Confirmer la génération"
        description="Vous êtes sur le point de générer un document officiel. Cette action sera enregistrée dans le journal d'audit. Voulez-vous continuer ?"
        confirmLabel="Générer le document"
        onConfirm={confirmGeneration}
        variant="default"
        isLoading={isGenerating}
      />
    </MainLayout>
  );
}
