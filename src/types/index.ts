export type CourtEntity =
  | 'المديرية الإقليمية للعدل بسطات'
  | 'محكمة الاستئناف بسطات'
  | 'المحكمة الابتدائية بسطات'
  | 'المحكمة الابتدائية ببرشيد'
  | 'المحكمة الابتدائية بابن حمد';

export type CertificateValidity = 'valid' | 'expiring_soon' | 'expired';

export type PendingStatus =
  | 'draft'
  | 'ready'
  | 'referred'
  | 'in_production'
  | 'migrated';

export type ReferralChannel =
  | 'barid_portal'
  | 'barid_agency'
  | 'official_email'
  | 'admin_mail';

export type NavSection =
  | 'dashboard'
  | 'certificates'
  | 'pending'
  | 'renewals'
  | 'mc-hub'
  | 'documents'
  | 'settings';

export interface Certificate {
  id: string;
  fullNameAr: string;
  nomFr: string;
  prenomFr: string;
  gender?: 'M' | 'F';
  birthDate?: string; // YYYY-MM-DD
  cinExpiry?: string; // YYYY-MM-DD
  address?: string;
  cin: string;
  email: string;
  phone: string;
  roleAr: string;
  qualiteFr: string;
  court: CourtEntity | string;
  entityTypeFr: string; // DPJ | CA | TPI
  ville: string;
  ressort: string;
  productionDate: string; // YYYY-MM-DD or ''
  expirationDate: string; // YYYY-MM-DD
  tokenSerial: string;
  pvRemiseDate: string; // YYYY-MM-DD or ''
  notes: string;
  inOfficialActiveCanevas?: boolean;
  source?: string;
  sourceRequestId?: string;
}

export interface PendingRequest {
  id: string;
  fullNameAr: string;
  nomFr: string;
  prenomFr: string;
  gender?: 'M' | 'F';
  cin: string;
  birthDate?: string; // YYYY-MM-DD
  cinExpiryDate: string; // YYYY-MM-DD
  address?: string;
  email: string;
  phone: string;
  roleAr: string;
  qualiteFr: string;
  court: CourtEntity;
  entityTypeFr: string;
  ville: string;
  ressort: string;
  dispatchRef: string;
  dispatchDate: string; // YYYY-MM-DD
  registeredDate: string; // YYYY-MM-DD
  status: PendingStatus;
  referralChannel?: ReferralChannel;
  referralDate?: string; // YYYY-MM-DD
  receiptRef?: string;
  auditNotes: string;
  migratedCertificateId?: string;
}

export interface RenewalRecord {
  id: string;
  certificateId: string;
  holderNameAr: string;
  cin: string;
  court: CourtEntity | string;
  previousProductionDate: string;
  previousExpirationDate: string;
  previousTokenSerial: string;
  newProductionDate: string;
  newExpirationDate: string;
  newTokenSerial: string;
  renewedAt: string;
  performedBy: string;
  reason: string;
  referralChannel: ReferralChannel;
  receiptRef: string;
}

export interface DirectorateSettings {
  directorateNameAr: string;
  directorateNameFr: string;
  mcName: string;
  mcTitle: string;
  mcEmail: string;
  mcPhone: string;
  expiryWarningDays: number;
  cinWarningMonths: number;
  theme: 'light' | 'dark';
}

export interface AppDatabase {
  version: number;
  updatedAt: string;
  certificates: Certificate[];
  expiredCertificates: Certificate[];
  pendingRequests: PendingRequest[];
  renewals: RenewalRecord[];
  settings: DirectorateSettings;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
  undoLabel?: string;
  onUndo?: () => void;
}
