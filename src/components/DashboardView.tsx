import {
  AlertTriangle,
  ArrowUpLeft,
  Building2,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileSpreadsheet,
  Inbox,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  Certificate,
  CertificateValidity,
  CourtEntity,
  DirectorateSettings,
  NavSection,
  PendingRequest,
} from '../types';
import {
  computeDashboardStats,
  formatDateDMY,
  getCertificateValidityStatus,
  getCinExpiryAlert,
  getDaysRemaining,
} from '../utils/domain';
import type { ExportTemplateId } from '../utils/excelExport';

interface DashboardViewProps {
  certificates: Certificate[];
  expiredCertificates: Certificate[];
  pendingRequests: PendingRequest[];
  settings: DirectorateSettings;
  onNavigate: (
    section: NavSection,
    opts?: { courtFilter?: CourtEntity | 'all'; validityFilter?: CertificateValidity | 'all' }
  ) => void;
  onOpenNewCertificate: () => void;
  onOpenNewPending: () => void;
  onOpenExport: (template: ExportTemplateId) => void;
  onOpenPrint: (mode: 'certificates' | 'pending') => void;
}

export function DashboardView({
  certificates,
  expiredCertificates,
  pendingRequests,
  settings,
  onNavigate,
  onOpenNewCertificate,
  onOpenNewPending,
  onOpenExport,
  onOpenPrint,
}: DashboardViewProps) {
  const stats = computeDashboardStats(
    certificates,
    pendingRequests,
    new Date(),
    settings.expiryWarningDays,
    settings.cinWarningMonths,
    expiredCertificates
  );

  const urgentCertificates = [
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
      status: 'expired' as CertificateValidity,
      days: getDaysRemaining(cert.expirationDate),
    })),
  ]
    .filter((item) => item.status !== 'valid')
    .sort((a, b) => a.days - b.days);

  const cinAlerts = pendingRequests
    .filter((r) => r.status !== 'migrated')
    .map((req) => ({
      req,
      alert: getCinExpiryAlert(req.cinExpiryDate, new Date(), settings.cinWarningMonths),
    }))
    .filter((item) => item.alert.isExpired || item.alert.isExpiring);

  const maxCourtCount = Math.max(...stats.byCourt.map((c) => c.total), 1);

  return (
    <div className="space-y-6" data-testid="dashboard-view">
      {/* Page Title & Quick Access Strip */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            لوحة القيادة الإقليمية
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            الوضعية المحينة لشواهد التوقيع الإلكتروني وطلبات الاعتماد بالدائرة القضائية لسطات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenNewCertificate}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة شهادة</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewPending}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>طلب جديد</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenExport('ministry_canvas')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPrint('certificates')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة A4</span>
          </button>
        </div>
      </div>

      {/* Regional KPI Cards — Strictly Exclusive to Dashboard */}
      <section
        aria-label="المؤشرات الإقليمية للشواهد والطلبات"
        data-testid="dashboard-kpis"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <button
          type="button"
          onClick={() => onNavigate('certificates', { courtFilter: 'all', validityFilter: 'all' })}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>إجمالي الشواهد</span>
            <ShieldCheck className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {stats.totalCertificates}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>الدائرة القضائية بسطات</span>
            <ArrowUpLeft className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate('certificates', { courtFilter: 'all', validityFilter: 'valid' })
          }
          className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <span>الشواهد الصالحة</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-emerald-800 tabular-nums dark:text-emerald-400">
            {stats.validCertificates}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {stats.totalCertificates > 0
                ? `${Math.round((stats.validCertificates / stats.totalCertificates) * 100)}% من الإجمالي`
                : '0%'}
            </span>
            <ArrowUpLeft className="h-3.5 w-3.5 opacity-60" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate('certificates', { courtFilter: 'all', validityFilter: 'expiring_soon' })
          }
          className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700 dark:text-amber-400">
            <span>قريبة الانتهاء (≤ {settings.expiryWarningDays} يوماً)</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-amber-700 tabular-nums dark:text-amber-400">
            {stats.expiringSoonCertificates}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>تستوجب تهييء التجديد</span>
            <ArrowUpLeft className="h-3.5 w-3.5 opacity-60" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate('certificates', { courtFilter: 'all', validityFilter: 'expired' })
          }
          className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-red-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-red-800"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-red-700 dark:text-red-400">
            <span>شواهد منتهية</span>
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-red-700 tabular-nums dark:text-red-400">
            {stats.expiredCertificates}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {expiredCertificates.length > 0 &&
              stats.expiredCertificates === expiredCertificates.length
                ? 'مؤرشفة خارج الكانفا الساري'
                : 'مطلوب تجديد فوري'}
            </span>
            <ArrowUpLeft className="h-3.5 w-3.5 opacity-60" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pending')}
          className="group rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 text-right transition-colors hover:border-emerald-400 dark:border-emerald-900/70 dark:bg-emerald-950/25 dark:hover:border-emerald-700"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900 dark:text-emerald-300">
            <span>الطلبات الجديدة قبل الإحالة</span>
            <Inbox className="h-4 w-4" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-emerald-900 tabular-nums dark:text-emerald-200">
            {stats.pendingActive}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-emerald-800/80 dark:text-emerald-300/80 tabular-nums">
            <span>
              في الإنتاج: {stats.pendingByStatus.in_production} · جاهزة:{' '}
              {stats.pendingByStatus.ready}
            </span>
            <ArrowUpLeft className="h-3.5 w-3.5 opacity-70" />
          </div>
        </button>
      </section>

      {/* Main 2-Column Operational Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Distribution by Court (7 cols) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                توزيع الشواهد حسب المحاكم والمصالح القضائية
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                اضغط على أي جهة قضائية لاستعراض شواهدها المعتمدة
              </p>
            </div>
            <Building2 className="h-5 w-5 text-slate-400" />
          </div>

          <div className="mt-5 space-y-4">
            {stats.byCourt.map((item) => {
              const widthPct = Math.max((item.total / maxCourtCount) * 100, 6);
              return (
                <button
                  key={item.court}
                  type="button"
                  onClick={() =>
                    onNavigate('certificates', {
                      courtFilter: item.court,
                      validityFilter: 'all',
                    })
                  }
                  className="block w-full rounded-lg p-2.5 text-right transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.court}
                    </span>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {item.total} شهادة
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        صالحة {item.valid}
                      </span>
                      {item.expiringSoon > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400">
                            قريبة {item.expiringSoon}
                          </span>
                        </>
                      )}
                      {item.expired > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-700 dark:text-red-400">
                            منتهية {item.expired}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-700 transition-all dark:bg-emerald-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Priority Alerts & Tasks (5 cols) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                المهام ذات الأولوية وتنبيهات التدقيق
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                متابعة التجديدات العاجلة وصلاحية البطائق الوطنية
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {cinAlerts.map(({ req, alert }) => (
              <div key={req.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    تنبيه صلاحية البطاقة الوطنية — {req.fullNameAr}
                  </div>
                  <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-400 tabular-nums">
                    CIN: {req.cin} · تنتهي بتاريخ {formatDateDMY(req.cinExpiryDate)} (
                    {alert.isExpired
                      ? 'منتهية'
                      : `متبقي ${alert.daysRemaining} يوماً`}
                    )
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('pending')}
                  className="shrink-0 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  مراجعة
                </button>
              </div>
            ))}

            {urgentCertificates.slice(0, 5).map(({ cert, isArchived, status, days }) => (
              <div key={cert.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {cert.fullNameAr}
                    {isArchived && (
                      <span className="mr-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        (خارج الكانفا الساري)
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {cert.court} · انتهاء: {formatDateDMY(cert.expirationDate)} ·{' '}
                    <span
                      className={`whitespace-nowrap ${
                        status === 'expired'
                          ? 'font-semibold text-red-700 dark:text-red-400'
                          : 'font-semibold text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {status === 'expired'
                        ? `منتهية منذ ${Math.abs(days)} يوماً`
                        : `متبقي ${days} يوماً`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('renewals')}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>تجديد</span>
                </button>
              </div>
            ))}

            {cinAlerts.length === 0 && urgentCertificates.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                جميع الشواهد والبطائق الوطنية في وضعية سليمة حالياً.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
