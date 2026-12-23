import { useState, type FormEvent } from 'react';
import { Printer, X } from 'lucide-react';
import type { Certificate, CourtEntity, DirectorateSettings } from '../types';
import { COURTS, COURT_META } from '../data/seedData';
import {
  addMonthsISO,
  formatDateDMY,
  getTodayISO,
  normalizeMoroccanPhone,
} from '../utils/domain';

interface CertificateFormModalProps {
  isOpen: boolean;
  editingCertificate: Certificate | null;
  onClose: () => void;
  onSave: (certificate: Certificate, isEdit: boolean) => void;
}

export function CertificateFormModal({
  isOpen,
  editingCertificate,
  onClose,
  onSave,
}: CertificateFormModalProps) {
  const isCanonicalCourt = (value?: string): value is CourtEntity =>
    Boolean(value && (COURTS as string[]).includes(value));
  const initialCourt: CourtEntity = isCanonicalCourt(editingCertificate?.court)
    ? editingCertificate.court
    : 'المحكمة الابتدائية بسطات';
  const today = getTodayISO();

  const [fullNameAr, setFullNameAr] = useState(editingCertificate?.fullNameAr || '');
  const [nomFr, setNomFr] = useState(editingCertificate?.nomFr || '');
  const [prenomFr, setPrenomFr] = useState(editingCertificate?.prenomFr || '');
  const [cin, setCin] = useState(editingCertificate?.cin || '');
  const [phone, setPhone] = useState(editingCertificate?.phone || '');
  const [email, setEmail] = useState(editingCertificate?.email || '');
  const [roleAr, setRoleAr] = useState(editingCertificate?.roleAr || '');
  const [qualiteFr, setQualiteFr] = useState(editingCertificate?.qualiteFr || '');
  const [court, setCourt] = useState<CourtEntity>(initialCourt);
  const [productionDate, setProductionDate] = useState(
    editingCertificate?.productionDate || today
  );
  const [expirationDate, setExpirationDate] = useState(
    editingCertificate?.expirationDate || addMonthsISO(today, 24)
  );
  const [tokenSerial, setTokenSerial] = useState(editingCertificate?.tokenSerial || '');
  const [pvRemiseDate, setPvRemiseDate] = useState(
    editingCertificate?.pvRemiseDate || today
  );
  const [notes, setNotes] = useState(editingCertificate?.notes || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleProductionChange = (val: string) => {
    setProductionDate(val);
    if (val) {
      setExpirationDate(addMonthsISO(val, 24));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullNameAr.trim() || !cin.trim() || !phone.trim() || !email.trim()) {
      setError('يرجى تعبئة الحقول الإلزامية: الاسم الكامل، رقم البطاقة الوطنية، الهاتف، والبريد الإلكتروني.');
      return;
    }

    const meta = COURT_META[court];
    const cleanPhone = normalizeMoroccanPhone(phone);
    const cert: Certificate = {
      id: editingCertificate?.id || `CERT-${Date.now()}`,
      fullNameAr: fullNameAr.trim(),
      nomFr: nomFr.trim().toUpperCase() || fullNameAr.trim(),
      prenomFr: prenomFr.trim(),
      gender: editingCertificate?.gender,
      birthDate: editingCertificate?.birthDate,
      cinExpiry: editingCertificate?.cinExpiry,
      address: editingCertificate?.address,
      cin: cin.trim().toUpperCase(),
      phone: cleanPhone,
      email: email.trim(),
      roleAr: roleAr.trim() || 'موظف قضائي',
      qualiteFr: qualiteFr.trim() || 'Fonctionnaire',
      court,
      entityTypeFr: meta.entityTypeFr,
      ville: meta.ville,
      ressort: meta.ressort,
      productionDate,
      expirationDate,
      tokenSerial: tokenSerial.trim(),
      pvRemiseDate: pvRemiseDate || '',
      notes: notes.trim(),
      inOfficialActiveCanevas: editingCertificate?.inOfficialActiveCanevas ?? true,
      source: editingCertificate?.source,
      sourceRequestId: editingCertificate?.sourceRequestId,
    };

    onSave(cert, Boolean(editingCertificate));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-form-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="cert-form-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingCertificate ? 'تعديل بيانات شهادة التوقيع الإلكتروني' : 'إضافة شهادة توقيع إلكتروني جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النموذج"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[78vh] overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الاسم الكامل (بالعربية) *
              </label>
              <input
                type="text"
                required
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                placeholder="مثال: عبد الله السعدي"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nom (النسب بالفرنسية)
              </label>
              <input
                type="text"
                dir="ltr"
                value={nomFr}
                onChange={(e) => setNomFr(e.target.value)}
                placeholder="EL SAADI"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Prénom (الاسم بالفرنسية)
              </label>
              <input
                type="text"
                dir="ltr"
                value={prenomFr}
                onChange={(e) => setPrenomFr(e.target.value)}
                placeholder="Abdellah"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رقم البطاقة الوطنية (CIN) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={cin}
                onChange={(e) => setCin(e.target.value)}
                placeholder="W312456"
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm uppercase text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رقم الهاتف (06 / 07) *
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0661234567"
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                البريد الإلكتروني المهني *
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@justice.gov.ma"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الصفة / المهمة (عربية)
              </label>
              <input
                type="text"
                value={roleAr}
                onChange={(e) => setRoleAr(e.target.value)}
                placeholder="منتدب قضائي إقليمي"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Qualité (بالفرنسية للكانفا)
              </label>
              <input
                type="text"
                dir="ltr"
                value={qualiteFr}
                onChange={(e) => setQualiteFr(e.target.value)}
                placeholder="Délégué Judiciaire"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                المحكمة / المصلحة
              </label>
              <select
                value={court}
                onChange={(e) => setCourt(e.target.value as CourtEntity)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {COURTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الإنتاج (DATE DE PRODUCTION)
              </label>
              <input
                type="date"
                value={productionDate}
                onChange={(e) => handleProductionChange(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الانتهاء (+24 شهراً تلقائياً)
              </label>
              <input
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الرقم التسلسلي للمفتاح (Token Serial)
              </label>
              <input
                type="text"
                dir="ltr"
                value={tokenSerial}
                onChange={(e) => setTokenSerial(e.target.value)}
                placeholder="اختياري — الرقم التسلسلي للمفتاح"
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ محضر التسليم (PV Remise)
              </label>
              <input
                type="date"
                value={pvRemiseDate}
                onChange={(e) => setPvRemiseDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ملاحظات إدارية
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظات إضافية حول تسليم أو استعمال الشهادة..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              {editingCertificate ? 'حفظ التعديلات' : 'حفظ الشهادة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CertificateDetailModalProps {
  certificate: Certificate | null;
  initialTab?: 'details' | 'pv';
  settings: DirectorateSettings;
  onClose: () => void;
  onEdit: (cert: Certificate) => void;
}

export function CertificateDetailModal({
  certificate,
  initialTab = 'details',
  settings,
  onClose,
  onEdit,
}: CertificateDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'pv'>(initialTab);

  if (!certificate) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-detail-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 print:max-h-none print:max-w-none print:border-none print:shadow-none">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="cert-detail-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {certificate.fullNameAr}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {certificate.roleAr} · {certificate.court}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  activeTab === 'details'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                البطاقة التفصيلية
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('pv')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  activeTab === 'pv'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                محضر التسليم (PV Remise BeS)
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق البطاقة"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 print:overflow-visible print:p-0">
          {activeTab === 'details' ? (
            <div className="space-y-5">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">الاسم بالفرنسية</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.prenomFr} {certificate.nomFr}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">رقم البطاقة الوطنية (CIN)</dt>
                  <dd className="font-mono-tabular mt-1 text-sm font-bold text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.cin}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">رقم الهاتف المهني</dt>
                  <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.phone}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">البريد الإلكتروني المهني</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.email}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">تاريخ الإنتاج</dt>
                  <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatDateDMY(certificate.productionDate)}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">تاريخ الانتهاء</dt>
                  <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatDateDMY(certificate.expirationDate)}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">الرقم التسلسلي للمفتاح</dt>
                  <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.tokenSerial || '—'}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">المدينة / الدائرة القضائية</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100" dir="ltr">
                    {certificate.ville} / Ressort {certificate.ressort} ({certificate.entityTypeFr})
                  </dd>
                </div>
                {certificate.birthDate && (
                  <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">تاريخ الازدياد</dt>
                    <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatDateDMY(certificate.birthDate)}
                    </dd>
                  </div>
                )}
                {certificate.cinExpiry && (
                  <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">صلاحية البطاقة الوطنية</dt>
                    <dd className="font-mono-tabular mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatDateDMY(certificate.cinExpiry)}
                    </dd>
                  </div>
                )}
                {certificate.address && (
                  <div className="border-b border-slate-100 pb-3 dark:border-slate-800 sm:col-span-2">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">العنوان (البطاقة الوطنية)</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100" dir="ltr">
                      {certificate.address}
                    </dd>
                  </div>
                )}
              </dl>

              {certificate.notes && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  <div className="mb-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                    ملاحظات إدارية
                  </div>
                  {certificate.notes}
                </div>
              )}
            </div>
          ) : (
            /* Official PV Remise BeS Sheet */
            <div className="print-sheet mx-auto border border-slate-300 bg-white p-6 text-black sm:p-8 print:border-none print:p-0">
              <div className="mb-6 flex items-start justify-between border-b-2 border-black pb-4 text-xs">
                <div className="text-right font-bold leading-6">
                  <div>المملكة المغربية</div>
                  <div>وزارة العدل</div>
                  <div>{settings.directorateNameAr}</div>
                </div>
                <div className="text-left leading-6" dir="ltr">
                  <div className="font-bold">Royaume du Maroc</div>
                  <div>Ministère de la Justice</div>
                  <div>Settat, le {formatDateDMY(getTodayISO())}</div>
                </div>
              </div>

              <div className="mb-6 text-center">
                <h3 className="text-lg font-extrabold">محضر تسليم شهادة ومفتاح التوقيع الإلكتروني</h3>
                <div className="mt-1 text-xs font-semibold" dir="ltr">
                  PROCÈS-VERBAL DE REMISE DU CERTIFICAT ÉLECTRONIQUE (PV REMISE BeS)
                </div>
              </div>

              <p className="mb-5 text-sm leading-7">
                أشهد أنا الموقع أسفله، بصفتي المستفيد(ة) من شهادة التوقيع الإلكتروني الممنوحة في إطار
                تحديث الإدارة القضائية بوزارة العدل، أنني تسلمت بصفة شخصية من لدن مصالح{' '}
                <strong>{settings.directorateNameAr}</strong> مفتاح التوقيع الإلكتروني (Token USB)
                مرفقاً بظرف القن السري المغلق، وفق البيانات المضمنة أسفله:
              </p>

              <table className="mb-6 w-full border-collapse text-right text-xs">
                <tbody>
                  <tr>
                    <th className="w-1/3 border border-black bg-slate-100 px-3 py-2 font-bold">
                      الاسم الكامل للمستفيد
                    </th>
                    <td className="border border-black px-3 py-2 font-semibold">
                      {certificate.fullNameAr} ({certificate.prenomFr} {certificate.nomFr})
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-slate-100 px-3 py-2 font-bold">
                      رقم البطاقة الوطنية (CIN)
                    </th>
                    <td className="font-mono-tabular border border-black px-3 py-2">
                      {certificate.cin}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-slate-100 px-3 py-2 font-bold">
                      الصفة ومقر العمل
                    </th>
                    <td className="border border-black px-3 py-2">
                      {certificate.roleAr} — {certificate.court}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-slate-100 px-3 py-2 font-bold">
                      البريد الإلكتروني والهاتف
                    </th>
                    <td className="font-mono-tabular border border-black px-3 py-2">
                      {certificate.email} / {certificate.phone}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-slate-100 px-3 py-2 font-bold">
                      الرقم التسلسلي للمفتاح (Token)
                    </th>
                    <td className="font-mono-tabular border border-black px-3 py-2">
                      {certificate.tokenSerial || '—'}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-slate-100 px-3 py-2 font-bold">
                      مدة صلاحية الشهادة
                    </th>
                    <td className="font-mono-tabular border border-black px-3 py-2">
                      من {formatDateDMY(certificate.productionDate)} إلى{' '}
                      {formatDateDMY(certificate.expirationDate)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="mb-8 text-xs leading-6">
                ويلتزم المستفيد بالمحافظة التامة على سرية القن الشخصي (Code PIN) وعدم تفويت المفتاح
                لأية جهة أخرى، وإشعار المفوض بالاعتماد بالمديرية الإقليمية للعدل بسطات فوراً في حالة
                الضياع أو التلف أو الاشتباه في الاستعمال غير المشروع بغرض الإلغاء الفوري للشهادة.
              </p>

              <div className="grid grid-cols-2 gap-8 pt-4 text-center text-xs">
                <div>
                  <div className="font-bold">توقيع المستفيد(ة)</div>
                  <div className="mt-1 text-[11px]">(مشفوعاً بعبارة «تسلمت المفتاح والظرف المغلق»)</div>
                  <div className="mt-14 border-t border-dotted border-black pt-1">
                    {certificate.fullNameAr}
                  </div>
                </div>
                <div>
                  <div className="font-bold">توقيع وختم المفوض بالاعتماد</div>
                  <div className="mt-1 text-[11px]">{settings.directorateNameAr}</div>
                  <div className="mt-14 border-t border-dotted border-black pt-1">
                    {settings.mcName}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="no-print flex items-center justify-between border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(certificate);
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            تعديل البيانات
          </button>
          <div className="flex items-center gap-2">
            {activeTab === 'pv' && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <Printer className="h-4 w-4" />
                <span>طباعة محضر التسليم A4</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
