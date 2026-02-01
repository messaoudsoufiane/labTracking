// Types pour les endpoints API REST

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// Authentification
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    fullName: string;
    role: 'ADMIN' | 'UTILISATEUR';
    email: string;
  };
  expiresAt: string;
}

// Documents
export interface DocumentModel {
  id: string;
  nomDocument: string;
  modele: string;
  description?: string;
  fichier?: File;
  dateCreation: string;
  dateModification: string;
  tailleFichier: number;
  creePar: string;
  actif: boolean;
}

export interface DocumentUploadRequest {
  nom_document: string;
  modele: string;
  fichier: File;
}

// Impressions
export interface ImpressionRequest {
  modele_id: string;
  numero_enregistrement: string;
  motif_reimpression?: string;
  commentaire?: string;
}

export interface ImpressionResponse {
  id: string;
  documentGenere: Blob;
  numeroImpression: number;
  signature: string;
  dateImpression: string;
}

// Logs d'actions
export type ActionType = 
  | 'CONNEXION'
  | 'DECONNEXION'
  | 'UPLOAD_DOCUMENT'
  | 'SUPPRESSION_DOCUMENT'
  | 'IMPRESSION'
  | 'REIMPRESSION'
  | 'CREATION_UTILISATEUR'
  | 'MODIFICATION_UTILISATEUR'
  | 'DESACTIVATION_UTILISATEUR'
  | 'RESET_MOT_DE_PASSE';

export interface ActionLog {
  id: string;
  utilisateurId: string;
  utilisateurNom: string;
  action: ActionType;
  details?: string;
  adresseIp: string;
  dateHeure: string;
}

// Logs d'impressions
export interface ImpressionLog {
  id: string;
  utilisateurId: string;
  utilisateurNom: string;
  documentId: string;
  documentNom: string;
  modele: string;
  numeroEnregistrement: string;
  numeroImpression: number;
  motif?: string;
  commentaire?: string;
  dateHeure: string;
}

// Utilisateurs
export interface Utilisateur {
  id: string;
  nom: string;
  email: string;
  username: string;
  role: 'ADMIN' | 'UTILISATEUR';
  actif: boolean;
  dateCreation: string;
  derniereConnexion?: string;
}

export interface CreateUtilisateurRequest {
  nom: string;
  email: string;
  username: string;
  role: 'ADMIN' | 'UTILISATEUR';
  motDePasse: string;
}

// Connexions
export interface ConnexionLog {
  id: string;
  utilisateurId?: string;
  utilisateurNom: string;
  adresseIp: string;
  dateHeure: string;
  succes: boolean;
  motifEchec?: string;
}
