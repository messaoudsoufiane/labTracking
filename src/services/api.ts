// Service API pour la communication avec le backend Spring Boot
// Ce fichier définit les appels REST sécurisés

import { 
  LoginRequest, 
  LoginResponse, 
  DocumentModel, 
  ImpressionRequest,
  ActionLog,
  ImpressionLog,
  Utilisateur,
  ConnexionLog,
  PaginatedResponse,
  ApiResponse
} from '@/types/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// Récupère le token JWT stocké
const getAuthToken = (): string | null => {
  return sessionStorage.getItem('auth_token');
};

// Headers avec authentification
const getAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
};

// Gestion des erreurs API
const handleApiError = async (response: Response): Promise<never> => {
  const error = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
  throw new Error(error.message || `Erreur ${response.status}`);
};

// ===== AUTHENTIFICATION =====

export const authApi = {
  login: async (credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    
    if (!response.ok) {
      return { success: false, error: 'Identifiants incorrects' };
    }
    
    const data = await response.json();
    sessionStorage.setItem('auth_token', data.token);
    return { success: true, data };
  },
  
  logout: async (): Promise<void> => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
    } finally {
      sessionStorage.removeItem('auth_token');
    }
  },
};

// ===== DOCUMENTS (Admin uniquement) =====

export const documentsApi = {
  list: async (page = 0, size = 20, modele?: string): Promise<PaginatedResponse<DocumentModel>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (modele) params.append('modele', modele);
    
    const response = await fetch(`${API_BASE_URL}/documents?${params}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  available: async (page = 0, size = 20, nom?: string): Promise<PaginatedResponse<DocumentModel>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (nom) params.append('nom', nom);
    const response = await fetch(`${API_BASE_URL}/documents/disponibles?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  searchByName: async (nom: string, size = 10): Promise<PaginatedResponse<DocumentModel>> => {
    const params = new URLSearchParams({ page: '0', size: String(size), nom });
    const response = await fetch(`${API_BASE_URL}/documents?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  upload: async (formData: FormData): Promise<ApiResponse<DocumentModel>> => {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/documents`, {
      method: 'POST',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return { success: false, error: error.message || 'Erreur lors de l\'upload' };
    }
    
    const data = await response.json();
    return { success: true, data };
  },
  
  delete: async (id: string): Promise<ApiResponse<void>> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      return { success: false, error: 'Erreur lors de la suppression' };
    }
    
    return { success: true };
  },
  
  download: async (id: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}/download`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.blob();
  },
  
  get: async (id: string): Promise<DocumentModel> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};

// ===== IMPRESSIONS =====

export const impressionsApi = {
  print: async (request: ImpressionRequest): Promise<ApiResponse<Blob>> => {
    const response = await fetch(`${API_BASE_URL}/impressions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return { success: false, error: error.message || 'Erreur lors de l\'impression' };
    }
    
    const blob = await response.blob();
    return { success: true, data: blob };
  },
  
  checkReprint: async (modeleId: string, numeroEnregistrement: string): Promise<boolean> => {
    const response = await fetch(
      `${API_BASE_URL}/impressions/check?modele_id=${modeleId}&numero_enregistrement=${encodeURIComponent(numeroEnregistrement)}`,
      { headers: getAuthHeaders() }
    );
    
    if (!response.ok) return false;
    const data = await response.json();
    return data.isReprint;
  },
};

// ===== LOGS D'ACTIONS (Admin uniquement) =====

export const logsActionsApi = {
  list: async (
    page = 0, 
    size = 50, 
    filters?: { dateDebut?: string; dateFin?: string; utilisateur?: string; action?: string }
  ): Promise<PaginatedResponse<ActionLog>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filters?.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters?.dateFin) params.append('dateFin', filters.dateFin);
    if (filters?.utilisateur) params.append('utilisateur', filters.utilisateur);
    if (filters?.action) params.append('action', filters.action);
    
    const response = await fetch(`${API_BASE_URL}/logs/actions?${params}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};

// ===== LOGS D'IMPRESSIONS (Admin uniquement) =====

export const logsImpressionsApi = {
  list: async (
    page = 0,
    size = 50,
    filters?: { dateDebut?: string; dateFin?: string; utilisateur?: string; modele?: string }
  ): Promise<PaginatedResponse<ImpressionLog>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filters?.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters?.dateFin) params.append('dateFin', filters.dateFin);
    if (filters?.utilisateur) params.append('utilisateur', filters.utilisateur);
    if (filters?.modele) params.append('modele', filters.modele);
    
    const response = await fetch(`${API_BASE_URL}/logs/impressions?${params}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  export: async (filters?: { dateDebut?: string; dateFin?: string }): Promise<Blob> => {
    const params = new URLSearchParams();
    if (filters?.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters?.dateFin) params.append('dateFin', filters.dateFin);
    
    const response = await fetch(`${API_BASE_URL}/logs/impressions/export?${params}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.blob();
  },
};

// ===== HISTORIQUE PERSONNEL =====
export const myHistoryApi = {
  list: async (
    page = 0,
    size = 20,
    filters?: { search?: string; dateDebut?: string; dateFin?: string }
  ): Promise<PaginatedResponse<ImpressionLog>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filters?.search) params.append('search', filters.search);
    if (filters?.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters?.dateFin) params.append('dateFin', filters.dateFin);
    const response = await fetch(`${API_BASE_URL}/me/historique?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  metrics: async (): Promise<{ totalImpressions: number; totalReimpressions: number; lastPrintAt: string | null }> => {
    const response = await fetch(`${API_BASE_URL}/me/historique/metrics`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  previewPdf: async (impressionId: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/impressions/${impressionId}/pdf`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) await handleApiError(response);
    return response.blob();
  },
};

// ===== UTILISATEURS (Admin uniquement) =====

export const utilisateursApi = {
  list: async (page = 0, size = 20): Promise<PaginatedResponse<Utilisateur>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs?page=${page}&size=${size}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
  
  create: async (utilisateur: Omit<Utilisateur, 'id' | 'dateCreation' | 'derniereConnexion'> & { motDePasse: string }): Promise<ApiResponse<Utilisateur>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(utilisateur),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return { success: false, error: error.message || 'Erreur lors de la création' };
    }
    
    const data = await response.json();
    return { success: true, data };
  },
  
  update: async (id: string, updates: Partial<Utilisateur>): Promise<ApiResponse<Utilisateur>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    
    if (!response.ok) {
      return { success: false, error: 'Erreur lors de la mise à jour' };
    }
    
    const data = await response.json();
    return { success: true, data };
  },
  
  toggleActive: async (id: string, actif: boolean): Promise<ApiResponse<void>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs/${id}/statut`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ actif }),
    });
    
    if (!response.ok) {
      return { success: false, error: 'Erreur lors du changement de statut' };
    }
    
    return { success: true };
  },
  
  resetPassword: async (id: string): Promise<ApiResponse<{ tempPassword: string }>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs/${id}/reset-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      return { success: false, error: 'Erreur lors de la réinitialisation' };
    }
    
    const data = await response.json();
    return { success: true, data };
  },
  
  getHistory: async (id: string, page = 0, size = 20): Promise<PaginatedResponse<ImpressionLog>> => {
    const response = await fetch(`${API_BASE_URL}/utilisateurs/${id}/historique?page=${page}&size=${size}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};

// ===== CONNEXIONS (Admin uniquement) =====

export const connexionsApi = {
  list: async (page = 0, size = 50): Promise<PaginatedResponse<ConnexionLog>> => {
    const response = await fetch(`${API_BASE_URL}/connexions?page=${page}&size=${size}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};
