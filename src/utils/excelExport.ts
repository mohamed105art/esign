import * as XLSX from 'xlsx';
import type { Certificate, PendingRequest } from '../types';
import { PENDING_STATUS_LABELS, REFERRAL_CHANNEL_LABELS } from '../data/seedData';
import {
  formatDateDMY,
  getCertificateValidityStatus,
  normalizeMoroccanPhone,
} from './domain';

export type ExportTemplateId =
  | 'active_certificates'
  | 'pending_requests'
  | 'ministry_canvas';

export interface ColumnDefinition<T> {
  key: string;
  label: string;
  width: number;
  isTextForce?: boolean;
  getValue: (row: T, index: number) => string;
}

export const ACTIVE_CERTIFICATE_COLUMNS: ColumnDefinition<Certificate>[] = [
  { key: 'index', label: 'ر.ت', width: 6, getValue: (_, i) => String(i + 1) },
  { key: 'fullNameAr', label: 'الاسم الكامل (عربية)', width: 26, getValue: (c) => c.fullNameAr },
  { key: 'nomFr', label: 'Nom', width: 18, getValue: (c) => c.nomFr },
  { key: 'prenomFr', label: 'Prénom', width: 18, getValue: (c) => c.prenomFr },
  { key: 'cin', label: 'رقم البطاقة الوطنية (CIN)', width: 15, isTextForce: true, getValue: (c) => c.cin },
  { key: 'roleAr', label: 'الصفة / المهمة', width: 28, getValue: (c) => c.roleAr },
  { key: 'court', label: 'المحكمة / المصلحة', width: 28, getValue: (c) => c.court },
  {
    key: 'phone',
    label: 'رقم الهاتف',
    width: 15,
    isTextForce: true,
    getValue: (c) => normalizeMoroccanPhone(c.phone),
  },
  { key: 'email', label: 'البريد الإلكتروني المهني', width: 28, getValue: (c) => c.email },
  {
    key: 'productionDate',
    label: 'تاريخ الإنتاج',
    width: 14,
    isTextForce: true,
    getValue: (c) => formatDateDMY(c.productionDate),
  },
  {
    key: 'expirationDate',
    label: 'تاريخ الانتهاء',
    width: 14,
    isTextForce: true,
    getValue: (c) => formatDateDMY(c.expirationDate),
  },
  {
    key: 'validity',
    label: 'وضعية الصلاحية',
    width: 16,
    getValue: (c) => {
      const s = getCertificateValidityStatus(c.expirationDate);
      if (s === 'expired') return 'منتهية الصلاحية';
      if (s === 'expiring_soon') return 'قريبة الانتهاء';
      return 'صالحة';
    },
  },
  {
    key: 'tokenSerial',
    label: 'الرقم التسلسلي للمفتاح',
    width: 20,
    isTextForce: true,
    getValue: (c) => c.tokenSerial || '—',
  },
  { key: 'notes', label: 'ملاحظات', width: 32, getValue: (c) => c.notes || '' },
];

export const PENDING_REQUEST_COLUMNS: ColumnDefinition<PendingRequest>[] = [
  { key: 'index', label: 'ر.ت', width: 6, getValue: (_, i) => String(i + 1) },
  { key: 'prenomFr', label: 'الاسم الشخصي (Prénom)', width: 16, getValue: (r) => r.prenomFr },
  { key: 'nomFr', label: 'الاسم العائلي (Nom)', width: 18, getValue: (r) => r.nomFr },
  { key: 'fullNameAr', label: 'الاسم الكامل (بالعربية)', width: 24, getValue: (r) => r.fullNameAr },
  { key: 'gender', label: 'الجنس', width: 8, getValue: (r) => r.gender || '—' },
  { key: 'cin', label: 'رقم البطاقة (CIN)', width: 14, isTextForce: true, getValue: (r) => r.cin },
  {
    key: 'birthDate',
    label: 'تاريخ الازدياد',
    width: 14,
    isTextForce: true,
    getValue: (r) => formatDateDMY(r.birthDate),
  },
  {
    key: 'cinExpiryDate',
    label: 'صلاحية البطاقة',
    width: 14,
    isTextForce: true,
    getValue: (r) => formatDateDMY(r.cinExpiryDate),
  },
  { key: 'address', label: 'العنوان (مطابق للبطاقة الوطنية)', width: 38, getValue: (r) => r.address || '—' },
  { key: 'roleAr', label: 'الإطار', width: 28, getValue: (r) => r.roleAr },
  { key: 'email', label: 'البريد الإلكتروني', width: 28, getValue: (r) => r.email },
  {
    key: 'phone',
    label: 'رقم الهاتف',
    width: 15,
    isTextForce: true,
    getValue: (r) => normalizeMoroccanPhone(r.phone),
  },
  { key: 'court', label: 'الجهة القضائية', width: 24, getValue: (r) => r.court },
  { key: 'dispatchRef', label: 'رقم ورقة الإرسال', width: 14, isTextForce: true, getValue: (r) => r.dispatchRef },
  {
    key: 'status',
    label: 'حالة الطلب',
    width: 24,
    getValue: (r) => PENDING_STATUS_LABELS[r.status].ar,
  },
  {
    key: 'referralChannel',
    label: 'وسيلة الإحالة على بريد المغرب',
    width: 28,
    getValue: (r) => (r.referralChannel ? REFERRAL_CHANNEL_LABELS[r.referralChannel] : 'غير محدد بعد'),
  },
  {
    key: 'referralDate',
    label: 'تاريخ الإحالة',
    width: 14,
    isTextForce: true,
    getValue: (r) => formatDateDMY(r.referralDate),
  },
  { key: 'receiptRef', label: 'مرجع الوصل', width: 20, isTextForce: true, getValue: (r) => r.receiptRef || '—' },
  { key: 'auditNotes', label: 'ملاحظات التدقيق', width: 38, getValue: (r) => r.auditNotes || '' },
];

export interface MinistryCanvasRow {
  nom: string;
  prenom: string;
  cin: string;
  email: string;
  tel: string;
  qualite: string;
  entityType: string;
  ville: string;
  ressort: string;
  dateProduction: string;
  dateExpiration: string;
}

/**
 * Exact 12 columns required by the Moroccan Ministry of Justice French Canvas:
 * N°, Nom, Prénom, CIN, Adresse Electronique, Tel, Qualité,
 * Type de l'entité, Ville, Ressort, DATE DE PRODUCTION, DATE D'EXPIRATION
 */
export const MINISTRY_CANVAS_COLUMNS: ColumnDefinition<MinistryCanvasRow>[] = [
  { key: 'N°', label: 'N°', width: 6, getValue: (_, i) => String(i + 1) },
  { key: 'Nom', label: 'Nom', width: 20, getValue: (r) => r.nom },
  { key: 'Prénom', label: 'Prénom', width: 20, getValue: (r) => r.prenom },
  { key: 'CIN', label: 'CIN', width: 14, isTextForce: true, getValue: (r) => r.cin },
  {
    key: 'Adresse Electronique',
    label: 'Adresse Electronique',
    width: 30,
    getValue: (r) => r.email,
  },
  {
    key: 'Tel',
    label: 'Tel',
    width: 15,
    isTextForce: true,
    getValue: (r) => normalizeMoroccanPhone(r.tel),
  },
  { key: 'Qualité', label: 'Qualité', width: 28, getValue: (r) => r.qualite },
  {
    key: "Type de l'entité",
    label: "Type de l'entité",
    width: 28,
    getValue: (r) => r.entityType,
  },
  { key: 'Ville', label: 'Ville', width: 14, getValue: (r) => r.ville },
  { key: 'Ressort', label: 'Ressort', width: 14, getValue: (r) => r.ressort },
  {
    key: 'DATE DE PRODUCTION',
    label: 'DATE DE PRODUCTION',
    width: 22,
    isTextForce: true,
    getValue: (r) => r.dateProduction,
  },
  {
    key: "DATE D'EXPIRATION",
    label: "DATE D'EXPIRATION",
    width: 22,
    isTextForce: true,
    getValue: (r) => r.dateExpiration,
  },
];

export function buildMinistryCanvasRows(
  certificates: Certificate[],
  pendingRequests: PendingRequest[],
  includeInProduction: boolean
): MinistryCanvasRow[] {
  const certRows: MinistryCanvasRow[] = certificates
    .filter((c) => c.inOfficialActiveCanevas !== false)
    .map((c) => ({
      nom: c.nomFr,
      prenom: c.prenomFr,
      cin: c.cin,
      email: c.email,
      tel: normalizeMoroccanPhone(c.phone),
      qualite: c.qualiteFr,
      entityType: c.entityTypeFr,
      ville: c.ville,
      ressort: c.ressort,
      dateProduction: formatDateDMY(c.productionDate),
      dateExpiration: formatDateDMY(c.expirationDate),
    }));

  if (!includeInProduction) return certRows;

  const prodRows: MinistryCanvasRow[] = pendingRequests
    .filter((r) => r.status === 'in_production')
    .map((r) => ({
      nom: r.nomFr,
      prenom: r.prenomFr,
      cin: r.cin,
      email: r.email,
      tel: normalizeMoroccanPhone(r.phone),
      qualite: r.qualiteFr,
      entityType: r.entityTypeFr,
      ville: r.ville,
      ressort: r.ressort,
      dateProduction: 'En cours de production',
      dateExpiration: 'En cours de production',
    }));

  return [...certRows, ...prodRows];
}

export function createWorksheetFromColumns<T>(
  rows: T[],
  columns: ColumnDefinition<T>[],
  rtlSheet: boolean
): XLSX.WorkSheet {
  const header = columns.map((col) => col.label);
  const matrix: string[][] = [
    header,
    ...rows.map((row, idx) => columns.map((col) => col.getValue(row, idx))),
  ];

  const ws = XLSX.utils.aoa_to_sheet(matrix);

  // Enforce string cell formatting ('@') on all data cells where leading zero or DD/MM/YYYY must never be coerced
  for (let r = 1; r <= rows.length; r++) {
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      if (col.isTextForce) {
        const cellAddr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[cellAddr];
        if (cell) {
          cell.t = 's';
          cell.v = String(cell.v ?? '');
          cell.z = '@';
        }
      }
    }
  }

  ws['!cols'] = columns.map((col) => ({ wch: col.width }));
  if (rtlSheet) {
    ws['!views'] = [{ rightToLeft: true }];
  }

  return ws;
}

export function exportToExcelWorkbook<T>(params: {
  rows: T[];
  columns: ColumnDefinition<T>[];
  sheetName: string;
  fileName: string;
  rtlSheet?: boolean;
}): void {
  const wb = XLSX.utils.book_new();
  const ws = createWorksheetFromColumns(
    params.rows,
    params.columns,
    Boolean(params.rtlSheet)
  );
  XLSX.utils.book_append_sheet(wb, ws, params.sheetName.slice(0, 31));
  XLSX.writeFile(wb, params.fileName);
}
