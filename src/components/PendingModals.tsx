import { useState, type FormEvent } from 'react';
import { Send, ShieldCheck, X } from 'lucide-react';
import type {
  CourtEntity,
  PendingRequest,
  PendingStatus,
  ReferralChannel,
} from '../types';
import {
  COURTS,
  COURT_META,
  PENDING_STATUS_LABELS,
  REFERRAL_CHANNEL_LABELS,
} from '../data/seedData';
import {
  addMonthsISO,
  formatDateDMY,
  getTodayISO,
  normalizeMoroccanPhone,
} from '../utils/domain';

interface PendingFormModalProps {
  isOpen: boolean;
  editingRequest: PendingRequest | null;
  onClose: () => void;
  onSave: (req: PendingRequest, isEdit: boolean) => void;
}

export function PendingFormModal({
  isOpen,
  editingRequest,
  onClose,
  onSave,
}: PendingFormModalProps) {
  const today = getTodayISO();
  const [fullNameAr, setFullNameAr] = useState(editingRequest?.fullNameAr || '');
  const [nomFr, setNomFr] = useState(editingRequest?.nomFr || '');
  const [prenomFr, setPrenomFr] = useState(editingRequest?.prenomFr || '');
  const [gender, setGender] = useState<'M' | 'F'>(editingRequest?.gender || 'M');
  const [cin, setCin] = useState(editingRequest?.cin || '');
  const [birthDate, setBirthDate] = useState(editingRequest?.birthDate || '');
  const [cinExpiryDate, setCinExpiryDate] = useState(
    editingRequest?.cinExpiryDate || ''
  );
  const [address, setAddress] = useState(editingRequest?.address || '');
  const [phone, setPhone] = useState(editingRequest?.phone || '');
  const [email, setEmail] = useState(editingRequest?.email || '');
  const [roleAr, setRoleAr] = useState(editingRequest?.roleAr || '');
  const [qualiteFr, setQualiteFr] = useState(editingRequest?.qualiteFr || '');
  const [court, setCourt] = useState<CourtEntity>(
    editingRequest?.court || 'محكمة الاستئناف بسطات'
  );
  const [dispatchRef, setDispatchRef] = useState(
    editingRequest?.dispatchRef || '26/662'
  );
  const [dispatchDate, setDispatchDate] = useState(
    editingRequest?.dispatchDate || today
  );
  const [status, setStatus] = useState<PendingStatus>(
    editingRequest?.status || 'draft'
  );
  const [referralChannel, setReferralChannel] = useState<ReferralChannel | ''>(
    editingRequest?.referralChannel || ''
  );
  const [referralDate, setReferralDate] = useState(
    editingRequest?.referralDate || ''
  );
  const [receiptRef, setReceiptRef] = useState(editingRequest?.receiptRef || '');
  const [auditNotes, setAuditNotes] = useState(editingRequest?.auditNotes || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullNameAr.trim() || !cin.trim() || !phone.trim() || !email.trim()) {
      setError('يرجى إدخال الاسم الكامل، رقم البطاقة الوطنية، رقم الهاتف، والبريد الإلكتروني.');
      return;
    }

    const meta = COURT_META[court];
    const payload: PendingRequest = {
      id: editingRequest?.id || `REQ-${Date.now()}`,
      fullNameAr: fullNameAr.trim(),
      nomFr: nomFr.trim().toUpperCase() || fullNameAr.trim(),
      prenomFr: prenomFr.trim().toUpperCase(),
      gender,
      cin: cin.trim().toUpperCase(),
      birthDate: birthDate || undefined,
      cinExpiryDate,
      address: address.trim() || undefined,
      phone: normalizeMoroccanPhone(phone),
      email: email.trim(),
      roleAr: roleAr.trim() || 'موظف قضائي',
      qualiteFr: qualiteFr.trim() || 'Fonctionnaire',
      court,
      entityTypeFr: meta.entityTypeFr,
      ville: meta.ville,
      ressort: meta.ressort,
      dispatchRef: dispatchRef.trim() || '—',
      dispatchDate: dispatchDate || today,
      registeredDate: editingRequest?.registeredDate || today,
      status,
      referralChannel: referralChannel || undefined,
      referralDate: referralDate || undefined,
      receiptRef: receiptRef.trim() || undefined,
      auditNotes: auditNotes.trim(),
      migratedCertificateId: editingRequest?.migratedCertificateId,
    };

    onSave(payload, Boolean(editingRequest));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pending-form-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="pending-form-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingRequest ? 'تعديل طلب شهادة جديد' : 'تسجيل طلب شهادة جديد قبل الإحالة'}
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
                الاسم الكامل (عربية) *
              </label>
              <input
                type="text"
                required
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nom
              </label>
              <input
                type="text"
                dir="ltr"
                value={nomFr}
                onChange={(e) => setNomFr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Prénom
              </label>
              <input
                type="text"
                dir="ltr"
                value={prenomFr}
                onChange={(e) => setPrenomFr(e.target.value)}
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
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm uppercase text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ انتهاء صلاحية البطاقة الوطنية
              </label>
              <input
                type="date"
                value={cinExpiryDate}
                onChange={(e) => setCinExpiryDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الازدياد
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الجنس
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'M' | 'F')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="M">M (ذكر)</option>
                <option value="F">F (أنثى)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                العنوان (مطابق للبطاقة الوطنية)
              </label>
              <input
                type="text"
                dir="ltr"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="LOTISSEMENT ... SETTAT"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رقم الهاتف (06/07) *
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                البريد الإلكتروني الرسمي *
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الصفة / المهمة
              </label>
              <input
                type="text"
                value={roleAr}
                onChange={(e) => setRoleAr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Qualité (بالفرنسية)
              </label>
              <input
                type="text"
                dir="ltr"
                value={qualiteFr}
                onChange={(e) => setQualiteFr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الجهة القضائية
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
                حالة الطلب في المسطرة
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PendingStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {(Object.keys(PENDING_STATUS_LABELS) as PendingStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {PENDING_STATUS_LABELS[st].ar}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رقم ورقة الإرسال
              </label>
              <input
                type="text"
                value={dispatchRef}
                onChange={(e) => setDispatchRef(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ ورقة الإرسال
              </label>
              <input
                type="date"
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                وسيلة الإحالة على بريد المغرب
              </label>
              <select
                value={referralChannel}
                onChange={(e) =>
                  setReferralChannel(e.target.value as ReferralChannel | '')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">لم تُحدد بعد</option>
                {(Object.keys(REFERRAL_CHANNEL_LABELS) as ReferralChannel[]).map(
                  (ch) => (
                    <option key={ch} value={ch}>
                      {REFERRAL_CHANNEL_LABELS[ch]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                مرجع وصل الإحالة
              </label>
              <input
                type="text"
                dir="ltr"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                placeholder="BES-ENV-2026-..."
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الإحالة على بريد المغرب
              </label>
              <input
                type="date"
                value={referralDate}
                onChange={(e) => setReferralDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ملاحظات التدقيق والمراجعة
              </label>
              <textarea
                rows={2}
                value={auditNotes}
                onChange={(e) => setAuditNotes(e.target.value)}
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
              {editingRequest ? 'حفظ التعديلات' : 'تسجيل الطلب'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface BulkReferralModalProps {
  isOpen: boolean;
  selectedCount: number;
  onClose: () => void;
  onConfirm: (params: {
    channel: ReferralChannel;
    referralDate: string;
    receiptRef: string;
    targetStatus: 'referred' | 'in_production';
  }) => void;
}

export function BulkReferralModal({
  isOpen,
  selectedCount,
  onClose,
  onConfirm,
}: BulkReferralModalProps) {
  const [channel, setChannel] = useState<ReferralChannel>('barid_portal');
  const [referralDate, setReferralDate] = useState(getTodayISO());
  const [receiptRef, setReceiptRef] = useState(`BES-LOT-${new Date().getFullYear()}-01`);
  const [targetStatus, setTargetStatus] = useState<'referred' | 'in_production'>('referred');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm({
      channel,
      referralDate,
      receiptRef: receiptRef.trim() || '—',
      targetStatus,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-ref-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Send className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h2
              id="bulk-ref-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              إحالة جماعية على مصلحة بريد المغرب ({selectedCount} طلبات)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الإحالة الجماعية"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              وسيلة الإحالة على مصلحة بريد المغرب *
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ReferralChannel)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {(Object.keys(REFERRAL_CHANNEL_LABELS) as ReferralChannel[]).map((ch) => (
                <option key={ch} value={ch}>
                  {REFERRAL_CHANNEL_LABELS[ch]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الإحالة *
              </label>
              <input
                type="date"
                required
                value={referralDate}
                onChange={(e) => setReferralDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                مرجع وصل الإحالة / الإيداع *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              المرحلة المستهدفة
            </label>
            <select
              value={targetStatus}
              onChange={(e) =>
                setTargetStatus(e.target.value as 'referred' | 'in_production')
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="referred">محال على بريد المغرب</option>
              <option value="in_production">في طور الإنتاج (En cours de production)</option>
            </select>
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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Send className="h-4 w-4" />
              <span>تأكيد الإحالة الجماعية</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MigrateRequestModalProps {
  request: PendingRequest | null;
  onClose: () => void;
  onConfirm: (params: {
    request: PendingRequest;
    productionDate: string;
    tokenSerial: string;
    notes: string;
  }) => void;
}

export function MigrateRequestModal({
  request,
  onClose,
  onConfirm,
}: MigrateRequestModalProps) {
  const today = getTodayISO();
  const [productionDate, setProductionDate] = useState(today);
  const [tokenSerial, setTokenSerial] = useState('');
  const [notes, setNotes] = useState(
    request ? `مُرحّل من ورقة الإرسال ${request.dispatchRef}` : ''
  );

  if (!request) return null;

  const computedExpiry = addMonthsISO(productionDate, 24);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm({
      request,
      productionDate,
      tokenSerial,
      notes,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="migrate-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h2
              id="migrate-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              ترحيل الطلب إلى سجل الشواهد الفعالة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الترحيل"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/50">
            <div className="font-bold text-slate-900 dark:text-slate-100">
              {request.fullNameAr}
            </div>
            <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              CIN: {request.cin} · {request.court} · {request.phone}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ إنتاج الشهادة *
              </label>
              <input
                type="date"
                required
                value={productionDate}
                onChange={(e) => setProductionDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الانتهاء التلقائي (+24 شهراً)
              </label>
              <div className="font-mono-tabular rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-sm font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                {formatDateDMY(computedExpiry)}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              الرقم التسلسلي للمفتاح الإلكتروني (Token Serial)
            </label>
            <input
              type="text"
              dir="ltr"
              value={tokenSerial}
              onChange={(e) => setTokenSerial(e.target.value)}
              placeholder="اختياري — الرقم التسلسلي للمفتاح USB"
              className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              ملاحظات الترحيل
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>ترحيل وتفعيل (+24 شهراً)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
