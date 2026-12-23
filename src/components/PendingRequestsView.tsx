import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftCircle,
  CheckSquare,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Search,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  DirectorateSettings,
  PendingRequest,
  PendingStatus,
  ReferralChannel,
} from '../types';
import { PENDING_STATUS_LABELS, REFERRAL_CHANNEL_LABELS } from '../data/seedData';
import { formatDateDMY, getCinExpiryAlert } from '../utils/domain';
import { BulkReferralModal, MigrateRequestModal } from './PendingModals';

interface PendingRequestsViewProps {
  requests: PendingRequest[];
  settings: DirectorateSettings;
  onAddNew: () => void;
  onEdit: (req: PendingRequest) => void;
  onDeleteRequest: (req: PendingRequest) => void;
  onStatusChange: (id: string, status: PendingStatus) => void;
  onChannelChange: (id: string, channel: ReferralChannel) => void;
  onBulkRefer: (
    ids: string[],
    params: {
      channel: ReferralChannel;
      referralDate: string;
      receiptRef: string;
      targetStatus: 'referred' | 'in_production';
    }
  ) => void;
  onMigrate: (params: {
    request: PendingRequest;
    productionDate: string;
    tokenSerial: string;
    notes: string;
  }) => void;
  onOpenExport: () => void;
  onOpenPrint: () => void;
}

export function PendingRequestsView({
  requests,
  settings,
  onAddNew,
  onEdit,
  onDeleteRequest,
  onStatusChange,
  onChannelChange,
  onBulkRefer,
  onMigrate,
  onOpenExport,
  onOpenPrint,
}: PendingRequestsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PendingStatus | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [migratingReq, setMigratingReq] = useState<PendingRequest | null>(null);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.fullNameAr.toLowerCase().includes(q) ||
        req.nomFr.toLowerCase().includes(q) ||
        req.prenomFr.toLowerCase().includes(q) ||
        req.cin.toLowerCase().includes(q) ||
        req.dispatchRef.toLowerCase().includes(q) ||
        req.phone.includes(q) ||
        req.auditNotes.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, searchQuery]);

  const selectableFilteredIds = filteredRequests
    .filter((r) => r.status !== 'migrated')
    .map((r) => r.id);

  const allVisibleSelected =
    selectableFilteredIds.length > 0 &&
    selectableFilteredIds.every((id) => selectedIds.includes(id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !selectableFilteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...selectableFilteredIds])));
    }
  };

  const renderStatusText = (status: PendingStatus) => {
    switch (status) {
      case 'draft':
        return 'text-slate-700 dark:text-slate-300';
      case 'ready':
        return 'text-sky-700 dark:text-sky-400';
      case 'referred':
        return 'text-indigo-700 dark:text-indigo-400';
      case 'in_production':
        return 'text-amber-700 dark:text-amber-400';
      case 'migrated':
        return 'text-emerald-700 dark:text-emerald-400';
    }
  };

  return (
    <div className="space-y-5" data-testid="pending-view">
      {/* Header — Zero Dashboard KPI cards here */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            الطلبات الجديدة قبل الإحالة على بريد المغرب
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            متابعة مسطرة الإعداد والمراجعة والإحالة الجماعية والترحيل التلقائي ({filteredRequests.length} من {requests.length} طلباً)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            <span>تسجيل طلب جديد</span>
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

      {/* Filter Toolbar + Bulk Referral Bar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، CIN، رقم ورقة الإرسال (26/662)، أو ملاحظات التدقيق..."
              aria-label="بحث في الطلبات الجديدة"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-10 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="تصفية حسب حالة الطلب"
          >
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              الكل
            </button>
            {(Object.keys(PENDING_STATUS_LABELS) as PendingStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {PENDING_STATUS_LABELS[st].ar}
              </button>
            ))}
          </div>
        </div>

        {/* Contextual Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 dark:border-emerald-800/80 dark:bg-emerald-950/40">
            <div className="text-sm font-semibold text-emerald-950 dark:text-emerald-100 tabular-nums">
              تم تحديد {selectedIds.length} طلبات للتنفيذ الجماعي
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                إلغاء التحديد
              </button>
              <button
                type="button"
                onClick={() => setIsBulkOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <Send className="h-3.5 w-3.5" />
                <span>إحالة جماعية على بريد المغرب</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="w-10 px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label="تحديد الكل للإحالة الجماعية"
                    className="inline-flex items-center justify-center text-slate-500 hover:text-emerald-700 dark:text-slate-400"
                  >
                    {allVisibleSelected ? (
                      <CheckSquare className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3">الموظف والجهة</th>
                <th className="px-3 py-3">البطاقة الوطنية وصلاحيتها</th>
                <th className="px-3 py-3">ورقة الإرسال</th>
                <th className="px-3 py-3">المرحلة / الحالة</th>
                <th className="px-3 py-3">وسيلة الإحالة والوصل</th>
                <th className="px-3 py-3 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredRequests.map((req) => {
                const cinAlert = getCinExpiryAlert(
                  req.cinExpiryDate,
                  new Date(),
                  settings.cinWarningMonths
                );
                const isSelected = selectedIds.includes(req.id);
                const isMigrated = req.status === 'migrated';

                return (
                  <tr
                    key={req.id}
                    className={`transition-colors ${
                      cinAlert.isExpiring || cinAlert.isExpired
                        ? 'bg-amber-50/45 hover:bg-amber-50/80 dark:bg-amber-950/15 dark:hover:bg-amber-950/25'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        disabled={isMigrated}
                        checked={isSelected}
                        onChange={() => toggleSelect(req.id)}
                        aria-label={`تحديد طلب ${req.fullNameAr}`}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 disabled:opacity-40"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {req.fullNameAr}
                        </span>
                        <span dir="ltr" className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {req.prenomFr} {req.nomFr}
                        </span>
                        {req.gender && (
                          <span className="font-mono-tabular text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            · {req.gender}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {req.roleAr} · {req.court}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span dir="ltr">{req.email}</span>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-mono-tabular">{req.phone}</span>
                      </div>
                      {req.address && (
                        <div dir="ltr" className="mt-0.5 text-right text-[11px] text-slate-500 dark:text-slate-400">
                          {req.address}
                        </div>
                      )}
                      {req.auditNotes && (
                        <div className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {req.auditNotes}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-mono-tabular text-xs font-bold text-slate-900 dark:text-slate-100">
                        {req.cin}
                      </div>
                      {req.birthDate && (
                        <div className="font-mono-tabular mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          ازدياد: {formatDateDMY(req.birthDate)}
                        </div>
                      )}
                      <div className="font-mono-tabular mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                        صلاحية: {formatDateDMY(req.cinExpiryDate)}
                      </div>
                      {(cinAlert.isExpiring || cinAlert.isExpired) && !isMigrated && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {cinAlert.isExpired
                              ? 'بطاقة منتهية الصلاحية'
                              : `تنبيه صلاحية ≤ ${settings.cinWarningMonths} أشهر (${cinAlert.daysRemaining} ي)`}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs tabular-nums">
                      <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        رقم {req.dispatchRef}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {formatDateDMY(req.dispatchDate)}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`تغيير حالة طلب ${req.fullNameAr}`}
                        disabled={isMigrated}
                        value={req.status}
                        onChange={(e) =>
                          onStatusChange(req.id, e.target.value as PendingStatus)
                        }
                        className={`rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-bold focus:border-emerald-700 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 ${renderStatusText(req.status)}`}
                      >
                        {(Object.keys(PENDING_STATUS_LABELS) as PendingStatus[]).map(
                          (st) => (
                            <option
                              key={st}
                              value={st}
                              disabled={st === 'migrated' && req.status !== 'migrated'}
                            >
                              {PENDING_STATUS_LABELS[st].ar}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <select
                        aria-label={`وسيلة إحالة طلب ${req.fullNameAr}`}
                        disabled={isMigrated}
                        value={req.referralChannel || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            onChannelChange(req.id, e.target.value as ReferralChannel);
                          }
                        }}
                        className="w-44 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-700 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                      >
                        <option value="">غير محددة بعد</option>
                        {(
                          Object.keys(REFERRAL_CHANNEL_LABELS) as ReferralChannel[]
                        ).map((ch) => (
                          <option key={ch} value={ch}>
                            {REFERRAL_CHANNEL_LABELS[ch]}
                          </option>
                        ))}
                      </select>
                      {(req.receiptRef || req.referralDate) && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {req.receiptRef && (
                            <span className="inline-flex items-center gap-1">
                              <span>وصل:</span>
                              <span dir="ltr" className="font-mono-tabular">
                                {req.receiptRef}
                              </span>
                            </span>
                          )}
                          {req.referralDate && (
                            <span className="font-mono-tabular">
                              · {formatDateDMY(req.referralDate)}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {!isMigrated && (
                          <button
                            type="button"
                            onClick={() => setMigratingReq(req)}
                            aria-label={`ترحيل طلب ${req.fullNameAr} إلى سجل الشواهد`}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                          >
                            <ArrowLeftCircle className="h-3.5 w-3.5" />
                            <span>ترحيل للسجل</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(req)}
                          aria-label={`تعديل طلب ${req.fullNameAr}`}
                          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(req)}
                          aria-label={`حذف طلب ${req.fullNameAr}`}
                          className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    لا توجد طلبات مطابقة للبحث الحالي.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filteredRequests.map((req) => {
          const cinAlert = getCinExpiryAlert(
            req.cinExpiryDate,
            new Date(),
            settings.cinWarningMonths
          );
          const isMigrated = req.status === 'migrated';
          return (
            <article
              key={req.id}
              className={`rounded-xl border p-4 ${
                cinAlert.isExpiring || cinAlert.isExpired
                  ? 'border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    disabled={isMigrated}
                    checked={selectedIds.includes(req.id)}
                    onChange={() => toggleSelect(req.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {req.fullNameAr}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {req.roleAr} · ورقة الإرسال {req.dispatchRef}
                    </p>
                  </div>
                </label>
                <span className={`text-xs font-bold ${renderStatusText(req.status)}`}>
                  {PENDING_STATUS_LABELS[req.status].ar}
                </span>
              </div>

              {(cinAlert.isExpiring || cinAlert.isExpired) && !isMigrated && (
                <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    تنبيه البطاقة الوطنية ({req.cin}): تنتهي بتاريخ{' '}
                    {formatDateDMY(req.cinExpiryDate)}
                  </span>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div>
                  <span className="text-slate-400">CIN: </span>
                  <span className="font-mono-tabular font-semibold">{req.cin}</span>
                </div>
                <div>
                  <span className="text-slate-400">الهاتف: </span>
                  <span className="font-mono-tabular font-semibold" dir="ltr">
                    {req.phone}
                  </span>
                </div>
                {req.birthDate && (
                  <div>
                    <span className="text-slate-400">الازدياد: </span>
                    <span className="font-mono-tabular">{formatDateDMY(req.birthDate)}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400">صلاحية CIN: </span>
                  <span className="font-mono-tabular">{formatDateDMY(req.cinExpiryDate)}</span>
                </div>
                <div className="col-span-2 truncate">
                  <span className="text-slate-400">البريد: </span>
                  <span dir="ltr" className="font-medium text-slate-700 dark:text-slate-300">
                    {req.email}
                  </span>
                </div>
                {req.address && (
                  <div className="col-span-2 text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
                    {req.address}
                  </div>
                )}
                {req.auditNotes && (
                  <div className="col-span-2 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    {req.auditNotes}
                  </div>
                )}
                <div className="col-span-2">
                  <span className="text-slate-400">الإحالة: </span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {req.referralChannel
                      ? REFERRAL_CHANNEL_LABELS[req.referralChannel]
                      : 'غير محددة بعد'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {!isMigrated && (
                  <button
                    type="button"
                    onClick={() => setMigratingReq(req)}
                    className="flex-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    ترحيل إلى سجل الشواهد
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(req)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRequest(req)}
                  aria-label={`حذف طلب ${req.fullNameAr}`}
                  className="rounded-lg border border-red-200 p-2 text-red-600 dark:border-red-900 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bulk Referral Modal */}
      <BulkReferralModal
        isOpen={isBulkOpen}
        selectedCount={selectedIds.length}
        onClose={() => setIsBulkOpen(false)}
        onConfirm={(params) => {
          onBulkRefer(selectedIds, params);
          setSelectedIds([]);
        }}
      />

      {/* Migrate to Active Certificates Modal */}
      <MigrateRequestModal
        key={migratingReq?.id || 'none'}
        request={migratingReq}
        onClose={() => setMigratingReq(null)}
        onConfirm={onMigrate}
      />
    </div>
  );
}
