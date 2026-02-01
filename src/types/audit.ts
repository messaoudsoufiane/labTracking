export type AuditEventType = 
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILURE'
  | 'LOGOUT'
  | 'PASSWORD_CHANGE'
  | 'PASSWORD_RESET'
  | 'ACCOUNT_LOCKED'
  | 'ACCOUNT_ACTIVATED'
  | 'ACCOUNT_DEACTIVATED'
  | 'DOCUMENT_GENERATED'
  | 'DOCUMENT_PRINTED'
  | 'DOCUMENT_REPRINTED'
  | 'SESSION_EXPIRED';

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  eventType: AuditEventType;
  timestamp: string;
  ipAddress?: string;
  details?: string;
}

export interface ConnectionLog {
  id: string;
  userId: string;
  userName: string;
  eventType: 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'LOGOUT' | 'SESSION_EXPIRED';
  timestamp: string;
  ipAddress?: string;
}
