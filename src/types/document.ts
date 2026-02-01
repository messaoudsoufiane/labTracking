export interface DocumentTemplate {
  id: string;
  name: string;
  code: string;
  description: string;
  fields: TemplateField[];
  maxPrints: number;
  isActive: boolean;
}

export interface TemplateField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'select' | 'number';
  required: boolean;
  placeholder?: string;
  options?: string[];
  maxLength?: number;
}

export interface GeneratedDocument {
  id: string;
  templateId: string;
  templateName: string;
  userId: string;
  userName: string;
  registrationNumber: string;
  createdAt: string;
  formData: Record<string, string>;
  printCount: number;
  maxPrints: number;
  lastPrintedAt?: string;
}

export interface PrintRecord {
  id: string;
  documentId: string;
  documentName: string;
  templateName: string;
  userId: string;
  userName: string;
  printNumber: number;
  printedAt: string;
  reason?: string;
  comment?: string;
  registrationNumber: string;
}

export interface ReprintReason {
  id: string;
  label: string;
  requiresComment: boolean;
}

export const REPRINT_REASONS: ReprintReason[] = [
  { id: 'damaged', label: 'Document endommagé', requiresComment: false },
  { id: 'lost', label: 'Document perdu', requiresComment: true },
  { id: 'correction', label: 'Correction nécessaire', requiresComment: true },
  { id: 'quality', label: 'Qualité d\'impression insuffisante', requiresComment: false },
  { id: 'other', label: 'Autre motif', requiresComment: true },
];
