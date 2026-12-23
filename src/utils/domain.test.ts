import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CERTIFICATES,
  INITIAL_EXPIRED_CERTIFICATES,
  INITIAL_PENDING_REQUESTS,
  INITIAL_RENEWALS,
} from '../data/seedData';
import {
  addMonthsISO,
  computeDashboardStats,
  formatDateDMY,
  getCertificateValidityStatus,
  getCinExpiryAlert,
  migrateRequestToCertificate,
  normalizeMoroccanPhone,
  parseLegacyHtmlData,
  renewCertificateWithAudit,
} from './domain';
import {
  buildMinistryCanvasRows,
  createWorksheetFromColumns,
  MINISTRY_CANVAS_COLUMNS,
} from './excelExport';

test('seed data preserves exact authentic counts (26 active, 2 archived expired, 9 pending, 0 synthetic renewals)', () => {
  assert.equal(INITIAL_CERTIFICATES.length, 26);
  assert.equal(INITIAL_EXPIRED_CERTIFICATES.length, 2);
  assert.equal(INITIAL_PENDING_REQUESTS.length, 9);
  assert.equal(INITIAL_RENEWALS.length, 0);

  // Verify exact first, appeal court, and last authentic certificate CINs
  assert.equal(INITIAL_CERTIFICATES[0].cin, 'VA25325');
  assert.equal(INITIAL_CERTIFICATES[0].nomFr, 'YAKOUBI');
  assert.equal(INITIAL_CERTIFICATES[1].cin, 'EE443155');
  assert.equal(INITIAL_CERTIFICATES[2].cin, 'F310500');
  assert.equal(INITIAL_CERTIFICATES[25].cin, 'WB49829');

  // Verify zero synthetic token serials on authentic seed data
  assert.equal(
    INITIAL_CERTIFICATES.every((c) => c.tokenSerial === ''),
    true
  );

  // Verify exact 2 archived expired certificates
  assert.deepEqual(
    INITIAL_EXPIRED_CERTIFICATES.map((c) => c.cin),
    ['JF26899', 'WA76401']
  );

  const stats = computeDashboardStats(
    INITIAL_CERTIFICATES,
    INITIAL_PENDING_REQUESTS,
    new Date('2026-12-23T12:00:00Z'),
    60,
    6,
    INITIAL_EXPIRED_CERTIFICATES
  );

  assert.equal(stats.totalCertificates, 26);
  assert.equal(stats.validCertificates, 26);
  assert.equal(stats.expiredCertificates, 2);

  const byCourtMap = new Map(stats.byCourt.map((item) => [item.court, item.total]));
  assert.equal(byCourtMap.get('المديرية الإقليمية للعدل بسطات'), 2);
  assert.equal(byCourtMap.get('محكمة الاستئناف بسطات'), 1);
  assert.equal(byCourtMap.get('المحكمة الابتدائية بسطات'), 11);
  assert.equal(byCourtMap.get('المحكمة الابتدائية ببرشيد'), 7);
  assert.equal(byCourtMap.get('المحكمة الابتدائية بابن حمد'), 5);
});

test('Moroccan phone normalization preserves leading zero for 06/07 numbers', () => {
  assert.equal(normalizeMoroccanPhone('0667641298'), '0667641298');
  assert.equal(normalizeMoroccanPhone(667641298), '0667641298');
  assert.equal(normalizeMoroccanPhone('+212 774 66 46 77'), '0774664677');
  assert.equal(normalizeMoroccanPhone('212661508010'), '0661508010');
});

test('date formatting and +24 month validity calculations work accurately', () => {
  assert.equal(formatDateDMY('2026-12-23'), '23/12/2026');
  assert.equal(formatDateDMY('2027-02-23'), '23/02/2027');
  assert.equal(addMonthsISO('2026-12-23', 24), '2028-12-23');
  assert.equal(addMonthsISO('2024-02-29', 24), '2026-02-28');
});

test('validity classification and Rachid Jarlamane CIN expiry alert (<= 6 months)', () => {
  const refDate = new Date('2026-12-23T12:00:00Z');
  assert.equal(getCertificateValidityStatus('2026-07-09', refDate, 60), 'expired');
  assert.equal(getCertificateValidityStatus('2027-01-20', refDate, 60), 'expiring_soon');
  assert.equal(getCertificateValidityStatus('2027-11-19', refDate, 60), 'valid');

  assert.deepEqual(
    INITIAL_PENDING_REQUESTS.map((r) => r.cin),
    [
      'WB53838',
      'W166912',
      'W401423',
      'W414041',
      'UA61149',
      'W119916',
      'W238481',
      'W269415',
      'H253077',
    ]
  );

  const rachid = INITIAL_PENDING_REQUESTS.find((r) => r.cin === 'W166912');
  assert.ok(rachid, 'Rachid Jarlamane request must exist');
  assert.equal(rachid.fullNameAr, 'رشيد جرلمان');
  assert.equal(rachid.nomFr, 'JARLAMANE');
  assert.equal(formatDateDMY(rachid.cinExpiryDate), '23/02/2027');
  const alert = getCinExpiryAlert(rachid.cinExpiryDate, refDate, 6);
  assert.equal(alert.isExpiring, true);
  assert.equal(alert.isExpired, false);
});

test('pending request migration creates active certificate with +24 months validity', () => {
  const req = INITIAL_PENDING_REQUESTS[0];
  const cert = migrateRequestToCertificate(req, '2026-12-23', '');
  assert.equal(cert.cin, req.cin);
  assert.equal(cert.phone, normalizeMoroccanPhone(req.phone));
  assert.equal(cert.productionDate, '2026-12-23');
  assert.equal(cert.expirationDate, '2028-12-23');
  assert.equal(cert.tokenSerial, '');
  assert.equal(cert.sourceRequestId, req.id);
});

test('certificate renewal preserves audit trail without losing previous dates/token', () => {
  const original = INITIAL_EXPIRED_CERTIFICATES[0];
  const { updatedCertificate, auditRecord } = renewCertificateWithAudit(original, {
    newProductionDate: '2026-12-23',
    newTokenSerial: '',
    performedBy: 'اسماعين يعقوبي',
    reason: 'تجديد الشهادة المنتهية',
    referralChannel: 'barid_portal',
    receiptRef: 'REC-2026-01',
  });

  assert.equal(auditRecord.previousExpirationDate, original.expirationDate);
  assert.equal(auditRecord.previousTokenSerial, original.tokenSerial);
  assert.equal(updatedCertificate.productionDate, '2026-12-23');
  assert.equal(updatedCertificate.expirationDate, '2028-12-23');
});

test('French Ministry Canvas preserves exact 12 columns, DPJ/CA/TPI types, excludes archived records, and forces text type for Tel', () => {
  assert.deepEqual(
    MINISTRY_CANVAS_COLUMNS.map((c) => c.label),
    [
      'N°',
      'Nom',
      'Prénom',
      'CIN',
      'Adresse Electronique',
      'Tel',
      'Qualité',
      "Type de l'entité",
      'Ville',
      'Ressort',
      'DATE DE PRODUCTION',
      "DATE D'EXPIRATION",
    ]
  );

  const mergedRows = buildMinistryCanvasRows(
    [...INITIAL_CERTIFICATES, ...INITIAL_EXPIRED_CERTIFICATES],
    INITIAL_PENDING_REQUESTS,
    true
  );
  // Archived expired certificates have inOfficialActiveCanevas: false and must NOT appear
  assert.equal(mergedRows.length, 26);
  assert.equal(mergedRows[0].nom, 'YAKOUBI');
  assert.equal(mergedRows[0].entityType, 'DPJ');
  assert.equal(mergedRows[2].entityType, 'CA');
  assert.equal(mergedRows[3].entityType, 'TPI');
  assert.equal(mergedRows[25].nom, 'BOUZIANE');

  const ws = createWorksheetFromColumns(mergedRows, MINISTRY_CANVAS_COLUMNS, false);
  // Row 2 (F2) is the Tel column (column index 5 -> F)
  const telCell = ws['F2'];
  assert.equal(telCell.t, 's');
  assert.equal(telCell.v, '0667641298');
});

test('legacy HTML parser extracts INITIAL_CERTIFICATES and INITIAL_PENDING_REQUESTS cleanly', () => {
  const mockHtml = `
    <script>
      const INITIAL_CERTIFICATES = [
        { fullNameAr: 'خديجة بوزيان', nomFr: 'BOUZIANE', prenomFr: 'Khadija', cin: 'WB49829', email: 'khaddijabouziane@gmail.com', phone: '0666247048', court: 'ابتدائية ابن حمد', productionDate: '2026-04-30', expirationDate: '2028-04-30' }
      ];
      const INITIAL_PENDING_REQUESTS = [
        { fullNameAr: 'رشيد جرلمان', nomFr: 'JARLAMANE', prenomFr: 'Rachid', cin: 'W166912', cinExpiryDate: '23/02/2027', phone: '663189457', status: 'draft' }
      ];
    </script>
  `;
  const parsed = parseLegacyHtmlData(mockHtml);
  assert.equal(parsed.certificates.length, 1);
  assert.equal(parsed.certificates[0].court, 'المحكمة الابتدائية بابن حمد');
  assert.equal(parsed.certificates[0].tokenSerial, '');
  assert.equal(parsed.pendingRequests.length, 1);
  assert.equal(parsed.pendingRequests[0].cinExpiryDate, '2027-02-23');
  assert.equal(parsed.pendingRequests[0].phone, '0663189457');
});

