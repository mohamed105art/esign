import { useState, type FormEvent } from 'react';
import { History, RefreshCw, X } from 'lucide-react';
import type {
  Certificate,
  DirectorateSettings,
  ReferralChannel,
  RenewalRecord,
} from '../types';
import { REFERRAL_CHANNEL_LABELS } from '../data/seedData';
import {
  addMonthsISO,
  formatDateDMY,
  getCertificateValidityStatus,
  getDaysRemaining,
  getTodayISO,
} from '../utils/domain';

interface RenewalsViewProps {
  certificates: Certificate[];
  expiredCertificates: Certificate[];
  renewals: RenewalRecord[];
  settings: DirectorateSettings;
  preselectedCertificate: Certificate | null;
  onClearPreselected: () => void;
  onExecuteRenewal: (
    cert: Certificate,
    params: {
      newProductionDate: string;
      newExpirationDate: string;
      newTokenSerial: string;
      performedBy: string;
      reason: string;
      referralChannel: ReferralChannel;
      receiptRef: string;
    }
  ) => void;
}

export function RenewalsView({
  certificates,
  expiredCertificates,
  renewals,
  settings,
  preselectedCertificate,
  onClearPreselected,
  onExecuteRenewal,
}: RenewalsViewProps) {
  const [activeTarget, setActiveTarget] = useState<Certificate | null>(
    preselectedCertificate
  );
  const [showAllCerts, setShowAllCerts] = useState(false);

  const modalCert = activeTarget || preselectedCertificate;

  const dueCertificates = [
    ...certificates.map((cert) => ({
      cert,
      isArchived: false,
      status: getCertificateValidityStatus(
        cert.expirationDate,
        new Date(),
        settings.expiryWarningDays
      ),
      days: getDaysRemaining(cert.expirationDate),
    })),
    ...expiredCertificates.map((cert) => ({
      cert,
      isArchived: true,
      status: 'expired' as const,
      days: getDaysRemaining(cert.expirationDate),
    })),
  ]
    .filter((item) => showAllCerts || item.status !== 'valid')
    .sort((a, b) => a.days - b.days);

  const closeModal = () => {
    setActiveTarget(null);
    onClearPreselected();
  };

  return (
    <div className="space-y-6" data-testid="renewals-view">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            مسطرة التجديد والأرشيف التاريخي (Audit Trail)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            تجديد شواهد التوقيع الإلكتروني مع الاحتفاظ الكامل بالتواريخ والأرقام التسلسلية السابقة في سجل التتبع
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllCerts((v) => !v)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {showAllCerts
            ? 'عرض الشواهد المستحقة للتجديد فقط'
            : `عرض جميع الشواهد (${certificates.length})`}
        </button>
      </div>

      {/* Certificates Eligible for Renewal */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {showAllCerts
              ? 'جميع الشواهد القابلة للتجديد'
              : `الشواهد المنتهية أو القريبة من الانتهاء (≤ ${settings.expiryWarningDays} يوماً)`}
          </h2>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {dueCertificates.length} شهادة
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {dueCertificates.map(({ cert, isArchived, status, days }) => (
            <div
              key={cert.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {cert.fullNameAr}
                  {isArchived && (
                    <span className="mr-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      (مؤرشفة خارج الكانفا الساري)
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{cert.court}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">CIN: {cert.cin}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    الانتهاء الحالي: {formatDateDMY(cert.expirationDate)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      status === 'expired'
                        ? 'font-bold text-red-700 dark:text-red-400'
                        : status === 'expiring_soon'
                          ? 'font-bold text-amber-700 dark:text-amber-400'
                          : 'font-bold text-emerald-700 dark:text-emerald-400'
                    }
                  >
                    {status === 'expired'
                      ? `منتهية منذ ${Math.abs(days)} يوماً`
                      : status === 'expiring_soon'
                        ? `متبقي ${days} يوماً`
                        : 'صالحة'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTarget(cert)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>تنفيذ التجديد</span>
              </button>
            </div>
          ))}
          {dueCertificates.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              لا توجد شواهد منتهية أو قريبة الانتهاء حالياً.
            </div>
          )}
        </div>
      </section>

      {/* Immutable Audit Trail History */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              الأرشيف التاريخي لعمليات التجديد ({renewals.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            سجل تتبع محفوظ غير قابل للمسح عند التجديد
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3 font-bold">المستفيد و CIN</th>
                <th className="px-4 py-3 font-bold">الشهادة السابقة (محفوظة)</th>
                <th className="px-4 py-3 font-bold">الشهادة الجديدة</th>
                <th className="px-4 py-3 font-bold">الوسيلة والمرجع</th>
                <th className="px-4 py-3 font-bold">تاريخ وسبب التجديد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {renewals.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {rec.holderNameAr}
                    </div>
                    <div className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {rec.cin} · {rec.court}
                    </div>
                  </td>
                  <td className="font-mono-tabular px-4 py-3 text-slate-600 dark:text-slate-400">
                    <div>
                      {formatDateDMY(rec.previousProductionDate)} ←{' '}
                      {formatDateDMY(rec.previousExpirationDate)}
                    </div>
                    <div className="text-[11px]">{rec.previousTokenSerial || '—'}</div>
                  </td>
                  <td className="font-mono-tabular px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-400">
                    <div>
                      {formatDateDMY(rec.newProductionDate)} ←{' '}
                      {formatDateDMY(rec.newExpirationDate)}
                    </div>
                    <div className="text-[11px]">{rec.newTokenSerial || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    <div>{REFERRAL_CHANNEL_LABELS[rec.referralChannel]}</div>
                    <div className="font-mono-tabular text-[11px] text-slate-500">
                      مرجع: {rec.receiptRef}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    <div className="font-mono-tabular font-semibold">
                      {formatDateDMY(rec.renewedAt)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {rec.reason}
                    </div>
                  </td>
                </tr>
              ))}
              {renewals.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    لم تُسجل بعد أي عملية تجديد في السجل التاريخي. ستُحفظ كل عملية تجديد تلقائياً هنا.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalCert && (
        <RenewalDialog
          key={modalCert.id}
          certificate={modalCert}
          defaultPerformer={settings.mcName}
          onClose={closeModal}
          onSubmit={(params) => {
            onExecuteRenewal(modalCert, params);
            closeModal();
          }}
        />
      )}
    </div>
  );
}

function RenewalDialog({
  certificate,
  defaultPerformer,
  onClose,
  onSubmit,
}: {
  certificate: Certificate;
  defaultPerformer: string;
  onClose: () => void;
  onSubmit: (params: {
    newProductionDate: string;
    newExpirationDate: string;
    newTokenSerial: string;
    performedBy: string;
    reason: string;
    referralChannel: ReferralChannel;
    receiptRef: string;
  }) => void;
}) {
  const today = getTodayISO();
  const [newProductionDate, setNewProductionDate] = useState(today);
  const [newExpirationDate, setNewExpirationDate] = useState(addMonthsISO(today, 24));
  const [newTokenSerial, setNewTokenSerial] = useState(certificate.tokenSerial || '');
  const [referralChannel, setReferralChannel] =
    useState<ReferralChannel>('barid_portal');
  const [receiptRef, setReceiptRef] = useState('');
  const [reason, setReason] = useState('انتهاء الصلاحية القانونية (24 شهراً)');
  const [performedBy, setPerformedBy] = useState(defaultPerformer);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      newProductionDate,
      newExpirationDate,
      newTokenSerial,
      performedBy,
      reason,
      referralChannel,
      receiptRef,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="renewal-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="renewal-modal-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            تجديد شهادة التوقيع الإلكتروني (مع حفظ السجل القديم)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التجديد"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {certificate.fullNameAr}
            </div>
            <div className="font-mono-tabular mt-1 text-slate-600 dark:text-slate-400">
              السجل السابق المحفوظ: {formatDateDMY(certificate.productionDate)} ←{' '}
              {formatDateDMY(certificate.expirationDate)}
              {certificate.tokenSerial ? ` · ${certificate.tokenSerial}` : ''}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الإنتاج الجديد *
              </label>
              <input
                type="date"
                required
                value={newProductionDate}
                onChange={(e) => {
                  setNewProductionDate(e.target.value);
                  if (e.target.value) {
                    setNewExpirationDate(addMonthsISO(e.target.value, 24));
                  }
                }}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                تاريخ الانتهاء الجديد (+24 شهراً) *
              </label>
              <input
                type="date"
                required
                value={newExpirationDate}
                onChange={(e) => setNewExpirationDate(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الرقم التسلسلي الجديد للمفتاح
              </label>
              <input
                type="text"
                dir="ltr"
                value={newTokenSerial}
                onChange={(e) => setNewTokenSerial(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                مرجع وصل التجديد
              </label>
              <input
                type="text"
                dir="ltr"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                وسيلة الإحالة / التجديد
              </label>
              <select
                value={referralChannel}
                onChange={(e) => setReferralChannel(e.target.value as ReferralChannel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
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
                المشرف على العملية
              </label>
              <input
                type="text"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                سبب التجديد
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <RefreshCw className="h-4 w-4" />
              <span>تأكيد التجديد وأرشفة القديم</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
