import type {
  Certificate,
  CertificateValidity,
  CourtEntity,
  PendingRequest,
  PendingStatus,
  ReferralChannel,
  RenewalRecord,
} from '../types';
import { COURTS, COURT_META } from '../data/seedData';

export const REFERENCE_DATE_DEFAULT = () => new Date();

/**
 * Formats an ISO date (YYYY-MM-DD) into DD/MM/YYYY.
 * Passes through strings already formatted as DD/MM/YYYY.
 */
export function formatDateDMY(input?: string | null): string {
  if (!input) return '—';
  const trimmed = String(input).trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const slashYmd = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(trimmed);
  if (slashYmd) {
    return `${slashYmd[3]}/${slashYmd[2]}/${slashYmd[1]}`;
  }
  return trimmed;
}

/**
 * Normalizes DD/MM/YYYY or YYYY/MM/DD to YYYY-MM-DD for date inputs and calculations.
 */
export function toISODate(input?: string | null): string {
  if (!input) return '';
  const trimmed = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const ymdSlash = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(trimmed);
  if (ymdSlash) return `${ymdSlash[1]}-${ymdSlash[2]}-${ymdSlash[3]}`;
  return trimmed;
}

/**
 * Preserves leading zero on Moroccan mobile/landline numbers (06/07/05).
 */
export function normalizeMoroccanPhone(raw?: string | number | null): string {
  if (raw === undefined || raw === null) return '';
  const digits = String(raw).replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+212')) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith('212') && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }
  if (/^[567]\d{8}$/.test(digits)) {
    return `0${digits}`;
  }
  return digits;
}

/**
 * Adds exact calendar months to an ISO YYYY-MM-DD date string.
 */
export function addMonthsISO(isoDate: string, months: number): string {
  const normalized = toISODate(isoDate);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);
  if (!match) return normalized;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  const mm = String(targetMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

export function getTodayISO(referenceDate: Date = new Date()): string {
  const yyyy = referenceDate.getFullYear();
  const mm = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const dd = String(referenceDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getDaysRemaining(
  isoDate: string,
  referenceDate: Date = new Date()
): number {
  const normalized = toISODate(isoDate);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);
  if (!match) return 0;
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export function getCertificateValidityStatus(
  expirationDate: string,
  referenceDate: Date = new Date(),
  warningDays: number = 60
): CertificateValidity {
  const days = getDaysRemaining(expirationDate, referenceDate);
  if (days < 0) return 'expired';
  if (days <= warningDays) return 'expiring_soon';
  return 'valid';
}

export function getCinExpiryAlert(
  cinExpiryDate: string,
  referenceDate: Date = new Date(),
  warningMonths: number = 6
): { isExpiring: boolean; isExpired: boolean; daysRemaining: number } {
  if (!cinExpiryDate) {
    return { isExpiring: false, isExpired: false, daysRemaining: 9999 };
  }
  const daysRemaining = getDaysRemaining(cinExpiryDate, referenceDate);
  const thresholdDays = Math.round(warningMonths * 30.5);
  return {
    isExpired: daysRemaining < 0,
    isExpiring: daysRemaining >= 0 && daysRemaining <= thresholdDays,
    daysRemaining,
  };
}

export interface DashboardStats {
  totalCertificates: number;
  validCertificates: number;
  expiringSoonCertificates: number;
  expiredCertificates: number;
  pendingTotal: number;
  pendingActive: number;
  pendingByStatus: Record<PendingStatus, number>;
  cinAlertCount: number;
  byCourt: Array<{
    court: CourtEntity;
    shortAr: string;
    total: number;
    valid: number;
    expiringSoon: number;
    expired: number;
  }>;
}

export function computeDashboardStats(
  certificates: Certificate[],
  pendingRequests: PendingRequest[],
  referenceDate: Date = new Date(),
  warningDays: number = 60,
  cinWarningMonths: number = 6,
  expiredArchive: Certificate[] = []
): DashboardStats {
  let validCertificates = 0;
  let expiringSoonCertificates = 0;
  let expiredCertificates = expiredArchive.length;

  const courtMap = new Map<
    CourtEntity,
    { total: number; valid: number; expiringSoon: number; expired: number }
  >();
  for (const c of COURTS) {
    courtMap.set(c, { total: 0, valid: 0, expiringSoon: 0, expired: 0 });
  }

  for (const cert of certificates) {
    const status = getCertificateValidityStatus(cert.expirationDate, referenceDate, warningDays);
    if (status === 'valid') validCertificates++;
    else if (status === 'expiring_soon') expiringSoonCertificates++;
    else expiredCertificates++;

    const bucket = courtMap.get(cert.court as CourtEntity);
    if (bucket) {
      bucket.total++;
      if (status === 'valid') bucket.valid++;
      else if (status === 'expiring_soon') bucket.expiringSoon++;
      else bucket.expired++;
    }
  }

  const pendingByStatus: Record<PendingStatus, number> = {
    draft: 0,
    ready: 0,
    referred: 0,
    in_production: 0,
    migrated: 0,
  };

  let cinAlertCount = 0;
  for (const req of pendingRequests) {
    pendingByStatus[req.status] = (pendingByStatus[req.status] || 0) + 1;
    if (req.status !== 'migrated') {
      const alert = getCinExpiryAlert(req.cinExpiryDate, referenceDate, cinWarningMonths);
      if (alert.isExpired || alert.isExpiring) cinAlertCount++;
    }
  }

  const pendingActive = pendingRequests.filter((r) => r.status !== 'migrated').length;

  return {
    totalCertificates: certificates.length,
    validCertificates,
    expiringSoonCertificates,
    expiredCertificates,
    pendingTotal: pendingRequests.length,
    pendingActive,
    pendingByStatus,
    cinAlertCount,
    byCourt: COURTS.map((court) => ({
      court,
      shortAr: COURT_META[court].shortAr,
      ...courtMap.get(court)!,
    })),
  };
}

export function migrateRequestToCertificate(
  request: PendingRequest,
  productionDate: string,
  tokenSerial: string,
  notes?: string
): Certificate {
  const prodIso = toISODate(productionDate) || getTodayISO();
  const expIso = addMonthsISO(prodIso, 24);
  const meta = COURT_META[request.court] ?? COURT_META['محكمة الاستئناف بسطات'];

  return {
    id: `CERT-MIG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fullNameAr: request.fullNameAr,
    nomFr: request.nomFr,
    prenomFr: request.prenomFr,
    gender: request.gender,
    birthDate: request.birthDate,
    cinExpiry: request.cinExpiryDate,
    address: request.address,
    cin: request.cin.trim().toUpperCase(),
    email: request.email.trim(),
    phone: normalizeMoroccanPhone(request.phone),
    roleAr: request.roleAr,
    qualiteFr: request.qualiteFr,
    court: request.court,
    entityTypeFr: request.entityTypeFr || meta.entityTypeFr,
    ville: request.ville || meta.ville,
    ressort: request.ressort || meta.ressort,
    productionDate: prodIso,
    expirationDate: expIso,
    tokenSerial: tokenSerial.trim(),
    pvRemiseDate: prodIso,
    notes:
      notes?.trim() ||
      `مُرحّلة من طلب رقم ${request.dispatchRef} بتاريخ ${formatDateDMY(request.dispatchDate)}.`,
    inOfficialActiveCanevas: true,
    sourceRequestId: request.id,
  };
}

export function renewCertificateWithAudit(
  certificate: Certificate,
  params: {
    newProductionDate: string;
    newExpirationDate?: string;
    newTokenSerial: string;
    performedBy: string;
    reason: string;
    referralChannel: ReferralChannel;
    receiptRef: string;
  }
): { updatedCertificate: Certificate; auditRecord: RenewalRecord } {
  const newProd = toISODate(params.newProductionDate) || getTodayISO();
  const newExp = params.newExpirationDate
    ? toISODate(params.newExpirationDate)
    : addMonthsISO(newProd, 24);

  const auditRecord: RenewalRecord = {
    id: `REN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    certificateId: certificate.id,
    holderNameAr: certificate.fullNameAr,
    cin: certificate.cin,
    court: certificate.court,
    previousProductionDate: certificate.productionDate,
    previousExpirationDate: certificate.expirationDate,
    previousTokenSerial: certificate.tokenSerial,
    newProductionDate: newProd,
    newExpirationDate: newExp,
    newTokenSerial: params.newTokenSerial.trim() || certificate.tokenSerial,
    renewedAt: getTodayISO(),
    performedBy: params.performedBy.trim() || 'اسماعين يعقوبي — المفوض بالاعتماد بسطات',
    reason: params.reason.trim() || 'تجديد الشهادة عند انتهاء الصلاحية',
    referralChannel: params.referralChannel,
    receiptRef: params.receiptRef.trim() || '—',
  };

  const updatedCertificate: Certificate = {
    ...certificate,
    productionDate: newProd,
    expirationDate: newExp,
    tokenSerial: auditRecord.newTokenSerial,
    pvRemiseDate: newProd,
    notes: `${certificate.notes ? `${certificate.notes} | ` : ''}تجديد بتاريخ ${formatDateDMY(newProd)} (مرجع: ${auditRecord.receiptRef})`,
  };

  return { updatedCertificate, auditRecord };
}

/**
 * Maps arbitrary court text from a legacy HTML file to one of the 5 canonical Settat courts.
 */
export function resolveCourtEntity(rawCourt?: string): CourtEntity {
  const text = (rawCourt || '').trim();
  if (text.includes('المديرية') || text.toLowerCase().includes('sous-direction')) {
    return 'المديرية الإقليمية للعدل بسطات';
  }
  if (text.includes('الاستئناف') || text.toLowerCase().includes('appel')) {
    return 'محكمة الاستئناف بسطات';
  }
  if (text.includes('برشيد') || text.toLowerCase().includes('berrechid')) {
    return 'المحكمة الابتدائية ببرشيد';
  }
  if (text.includes('ابن أحمد') || text.includes('ابن حمد') || text.toLowerCase().includes('ben ahmed')) {
    return 'المحكمة الابتدائية بابن حمد';
  }
  return 'المحكمة الابتدائية بسطات';
}

/**
 * Extracts a JS array literal assigned to a named const/let/var from a legacy HTML script.
 */
function extractNamedArrayLiteral(source: string, varName: string): unknown[] | null {
  const regex = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=\\s*\\[`, 'm');
  const match = regex.exec(source);
  if (!match) return null;

  const startIdx = match.index + match[0].length - 1;
  let depth = 0;
  let inString: '"' | "'" | '`' | null = null;
  let escaped = false;

  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        const arrayText = source.slice(startIdx, i + 1);
        // Safe JSON conversion attempt first, then relaxed key-quote parsing
        try {
          return JSON.parse(arrayText) as unknown[];
        } catch {
          const jsonified = arrayText
            .replace(/\/\/[^\n]*/g, '')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/([{,]\s*)([A-Za-z_$][\w$]*)(\s*:)/g, '$1"$2"$3')
            .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, inner: string) =>
              JSON.stringify(inner.replace(/\\'/g, "'"))
            )
            .replace(/,\s*([}\]])/g, '$1');
          try {
            return JSON.parse(jsonified) as unknown[];
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

/**
 * Parses INITIAL_CERTIFICATES and INITIAL_PENDING_REQUESTS from a legacy
 * E-Sign_Justice_Settat_2026.html file so users can import their exact records in 1 click.
 */
export function parseLegacyHtmlData(htmlContent: string): {
  certificates: Certificate[];
  pendingRequests: PendingRequest[];
} {
  const rawCerts = extractNamedArrayLiteral(htmlContent, 'INITIAL_CERTIFICATES') || [];
  const rawPending = extractNamedArrayLiteral(htmlContent, 'INITIAL_PENDING_REQUESTS') || [];

  const certificates: Certificate[] = rawCerts
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const court = resolveCourtEntity(
        String(item.court || item.entity || item.tribunal || item.entite || '')
      );
      const meta = COURT_META[court];
      const nomFr = String(item.nomFr || item.nom || item.lastName || '').trim();
      const prenomFr = String(item.prenomFr || item.prenom || item.firstName || '').trim();
      const fullNameAr =
        String(item.fullNameAr || item.nameAr || item.nomAr || item.name || '').trim() ||
        `${prenomFr} ${nomFr}`.trim();
      const productionDate = toISODate(
        String(item.productionDate || item.dateProduction || item.startDate || '')
      );
      const expirationDate =
        toISODate(String(item.expirationDate || item.dateExpiration || item.endDate || '')) ||
        (productionDate ? addMonthsISO(productionDate, 24) : '');

      return {
        id: String(item.id || `CERT-IMP-${idx + 1}`),
        fullNameAr,
        nomFr: nomFr || fullNameAr,
        prenomFr: prenomFr || '',
        cin: String(item.cin || item.CIN || '').trim().toUpperCase(),
        email: String(item.email || item.adresseElectronique || '').trim(),
        phone: normalizeMoroccanPhone(
          String(item.phone || item.tel || item.telephone || '')
        ),
        roleAr: String(item.roleAr || item.qualiteAr || item.qualite || item.role || 'موظف قضائي'),
        qualiteFr: String(item.qualiteFr || item.qualite || item.roleFr || 'Fonctionnaire'),
        court,
        entityTypeFr: String(item.entityTypeFr || item.typeEntite || meta.entityTypeFr),
        ville: String(item.ville || meta.ville),
        ressort: String(item.ressort || meta.ressort),
        productionDate: productionDate || getTodayISO(),
        expirationDate: expirationDate || addMonthsISO(getTodayISO(), 24),
        tokenSerial: String(item.tokenSerial || item.serial || ''),
        pvRemiseDate: toISODate(String(item.pvRemiseDate || productionDate || '')),
        notes: String(item.notes || item.remarques || ''),
        inOfficialActiveCanevas: true,
      };
    });

  const pendingRequests: PendingRequest[] = rawPending
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const court = resolveCourtEntity(
        String(item.court || item.entity || item.tribunal || 'محكمة الاستئناف بسطات')
      );
      const meta = COURT_META[court];
      const nomFr = String(item.nomFr || item.nom || '').trim();
      const prenomFr = String(item.prenomFr || item.prenom || '').trim();
      const fullNameAr =
        String(item.fullNameAr || item.nameAr || item.name || '').trim() ||
        `${prenomFr} ${nomFr}`.trim();

      const rawStatus = String(item.status || 'draft').toLowerCase();
      let status: PendingStatus = 'draft';
      if (rawStatus.includes('ready') || rawStatus.includes('جاهز')) status = 'ready';
      else if (rawStatus.includes('refer') || rawStatus.includes('محال')) status = 'referred';
      else if (rawStatus.includes('prod') || rawStatus.includes('إنتاج')) status = 'in_production';
      else if (rawStatus.includes('migrat') || rawStatus.includes('مرحل')) status = 'migrated';

      return {
        id: String(item.id || `REQ-IMP-${idx + 1}`),
        fullNameAr,
        nomFr: nomFr || fullNameAr,
        prenomFr: prenomFr || '',
        cin: String(item.cin || item.CIN || '').trim().toUpperCase(),
        cinExpiryDate: toISODate(
          String(item.cinExpiryDate || item.cinExpiry || item.dateExpirationCin || '')
        ),
        email: String(item.email || item.adresseElectronique || '').trim(),
        phone: normalizeMoroccanPhone(String(item.phone || item.tel || '')),
        roleAr: String(item.roleAr || item.qualiteAr || item.qualite || 'موظف قضائي'),
        qualiteFr: String(item.qualiteFr || item.qualite || 'Fonctionnaire'),
        court,
        entityTypeFr: String(item.entityTypeFr || meta.entityTypeFr),
        ville: String(item.ville || meta.ville),
        ressort: String(item.ressort || meta.ressort),
        dispatchRef: String(item.dispatchRef || item.bordereau || '26/662'),
        dispatchDate: toISODate(String(item.dispatchDate || '2026-12-21')) || '2026-12-21',
        registeredDate: toISODate(String(item.registeredDate || '2026-12-23')) || '2026-12-23',
        status,
        auditNotes: String(item.auditNotes || item.notes || item.remarques || ''),
      };
    });

  return { certificates, pendingRequests };
}
