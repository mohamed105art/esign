import { useMemo, useState } from 'react';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  Certificate,
  CertificateValidity,
  CourtEntity,
  DirectorateSettings,
} from '../types';
import { COURTS } from '../data/seedData';
import {
  formatDateDMY,
  getCertificateValidityStatus,
  getDaysRemaining,
} from '../utils/domain';
import { CertificateDetailModal } from './CertificateModals';

interface CertificatesViewProps {
  certificates: Certificate[];
  expiredCertificates: Certificate[];
  settings: DirectorateSettings;
  courtFilter: CourtEntity | 'all';
  validityFilter: CertificateValidity | 'all';
  onCourtFilterChange: (court: CourtEntity | 'all') => void;
  onValidityFilterChange: (validity: CertificateValidity | 'all') => void;
  onAddNew: () => void;
  onEdit: (cert: Certificate) => void;
  onDeleteRequest: (cert: Certificate) => void;
  onRenewRequest: (cert: Certificate) => void;
  onOpenExport: () => void;
  onOpenPrint: () => void;
}

export function CertificatesView({
  certificates,
  expiredCertificates,
  settings,
  courtFilter,
  validityFilter,
  onCourtFilterChange,
  onValidityFilterChange,
  onAddNew,
  onEdit,
  onDeleteRequest,
  onRenewRequest,
  onOpenExport,
  onOpenPrint,
}: CertificatesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [detailModalState, setDetailModalState] = useState<{
    cert: Certificate | null;
    tab: 'details' | 'pv';
  }>({ cert: null, tab: 'details' });

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sourceList =
      validityFilter === 'expired'
        ? [...certificates, ...expiredCertificates]
        : certificates;

    return sourceList.filter((cert) => {
      if (courtFilter !== 'all' && cert.court !== courtFilter) return false;
      const status = getCertificateValidityStatus(
        cert.expirationDate,
        new Date(),
        settings.expiryWarningDays
      );
      if (validityFilter !== 'all' && status !== validityFilter) return false;

      if (!q) return true;
      return (
        cert.fullNameAr.toLowerCase().includes(q) ||
        cert.nomFr.toLowerCase().includes(q) ||
        cert.prenomFr.toLowerCase().includes(q) ||
        cert.cin.toLowerCase().includes(q) ||
        cert.phone.includes(q) ||
        cert.email.toLowerCase().includes(q) ||
        cert.roleAr.toLowerCase().includes(q) ||
        cert.tokenSerial.toLowerCase().includes(q)
      );
    });
  }, [
    certificates,
    expiredCertificates,
    courtFilter,
    validityFilter,
    searchQuery,
    settings.expiryWarningDays,
  ]);

  const renderValidityLabel = (expirationDate: string) => {
    const status = getCertificateValidityStatus(
      expirationDate,
      new Date(),
      settings.expiryWarningDays
    );
    const days = getDaysRemaining(expirationDate);

    if (status === 'expired') {
      return (
        <span className="text-xs font-bold text-red-700 dark:text-red-400">
          منتهية ({Math.abs(days)} ي)
        </span>
      );
    }
    if (status === 'expiring_soon') {
      return (
        <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
          قريبة الانتهاء ({days} ي)
        </span>
      );
    }
    return (
      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
        صالحة
      </span>
    );
  };

  return (
    <div className="space-y-5" data-testid="certificates-view">
      {/* Header — Zero Dashboard KPI cards here */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            سجل شواهد التوقيع الإلكتروني
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {validityFilter === 'expired'
              ? `عرض ${filteredCertificates.length} شهادة منتهية (منها ${expiredCertificates.length} مؤرشفة خارج الكانفا الساري)`
              : `عرض ${filteredCertificates.length} من أصل ${certificates.length} شهادة سارية معتمدة بالكانفا الرسمي`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة شهادة</span>
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={onOpenPrint}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة A4</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث فوري بالاسم، رقم البطاقة CIN، الهاتف، البريد، أو الرقم التسلسلي..."
            aria-label="بحث في سجل الشواهد"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-10 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <select
            aria-label="تصفية حسب المحكمة"
            value={courtFilter}
            onChange={(e) => onCourtFilterChange(e.target.value as CourtEntity | 'all')}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:w-auto"
          >
            <option value="all">جميع المحاكم والمصالح</option>
            {COURTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div
            className="flex w-full items-center justify-between gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 sm:w-auto sm:justify-start"
            role="group"
            aria-label="تصفية حسب حالة الصلاحية"
          >
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'valid', label: 'صالحة' },
                { id: 'expiring_soon', label: 'قريبة الانتهاء' },
                { id: 'expired', label: 'منتهية' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onValidityFilterChange(opt.id)}
                className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:flex-none ${
                  validityFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop High-Density Table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3">الموظف والصفة</th>
                <th className="px-4 py-3">الجهة القضائية</th>
                <th className="px-4 py-3">CIN / الهاتف</th>
                <th className="px-4 py-3">الإنتاج ← الانتهاء</th>
                <th className="px-4 py-3">الصلاحية</th>
                <th className="px-4 py-3 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredCertificates.map((cert) => (
                <tr
                  key={cert.id}
                  className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {cert.fullNameAr}
                      {cert.inOfficialActiveCanevas === false && (
                        <span className="mr-2 text-[11px] font-medium text-red-700 dark:text-red-400">
                          (خارج الكانفا الساري)
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {cert.roleAr}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {cert.court}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono-tabular text-xs font-bold text-slate-900 dark:text-slate-100">
                      {cert.cin}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                      {cert.phone}
                    </div>
                  </td>
                  <td className="font-mono-tabular px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                    <div>{formatDateDMY(cert.productionDate)}</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatDateDMY(cert.expirationDate)}
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {renderValidityLabel(cert.expirationDate)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailModalState({ cert, tab: 'details' })}
                        aria-label={`عرض تفاصيل ${cert.fullNameAr}`}
                        title="البطاقة التفصيلية"
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailModalState({ cert, tab: 'pv' })}
                        aria-label={`محضر التسليم ${cert.fullNameAr}`}
                        title="محضر التسليم (PV Remise BeS)"
                        className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRenewRequest(cert)}
                        aria-label={`تجديد شهادة ${cert.fullNameAr}`}
                        title="تجديد الشهادة"
                        className="rounded-md p-1.5 text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(cert)}
                        aria-label={`تعديل شهادة ${cert.fullNameAr}`}
                        title="تعديل"
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRequest(cert)}
                        aria-label={`حذف شهادة ${cert.fullNameAr}`}
                        title="حذف"
                        className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCertificates.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    لا توجد شواهد مطابقة لمعايير البحث والتصفية المحددة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Responsive Cards (Zero Horizontal Scroll) */}
      <div className="space-y-3 md:hidden">
        {filteredCertificates.map((cert) => (
          <article
            key={cert.id}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {cert.fullNameAr}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {cert.roleAr} · {cert.court}
                </p>
              </div>
              {renderValidityLabel(cert.expirationDate)}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div>
                <span className="text-slate-400">CIN: </span>
                <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                  {cert.cin}
                </span>
              </div>
              <div>
                <span className="text-slate-400">الهاتف: </span>
                <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200" dir="ltr">
                  {cert.phone}
                </span>
              </div>
              <div>
                <span className="text-slate-400">الإنتاج: </span>
                <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                  {formatDateDMY(cert.productionDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">الانتهاء: </span>
                <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateDMY(cert.expirationDate)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDetailModalState({ cert, tab: 'details' })}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                التفاصيل
              </button>
              <button
                type="button"
                onClick={() => setDetailModalState({ cert, tab: 'pv' })}
                className="flex-1 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
              >
                محضر التسليم
              </button>
              <button
                type="button"
                onClick={() => onEdit(cert)}
                aria-label={`تعديل شهادة ${cert.fullNameAr}`}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteRequest(cert)}
                aria-label={`حذف شهادة ${cert.fullNameAr}`}
                className="rounded-lg border border-red-200 p-2 text-red-600 dark:border-red-900 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}

        {filteredCertificates.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            لا توجد شواهد مطابقة لمعايير البحث والتصفية المحددة.
          </div>
        )}
      </div>

      {/* Employee Details & PV Remise BeS Modal */}
      {detailModalState.cert && (
        <CertificateDetailModal
          key={`${detailModalState.cert.id}-${detailModalState.tab}`}
          certificate={detailModalState.cert}
          initialTab={detailModalState.tab}
          settings={settings}
          onClose={() => setDetailModalState({ cert: null, tab: 'details' })}
          onEdit={onEdit}
        />
      )}
    </div>
  );
}
