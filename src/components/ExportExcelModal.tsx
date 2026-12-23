import { useMemo, useState } from 'react';
import { CheckSquare, Download, FileSpreadsheet, Square, X } from 'lucide-react';
import type { Certificate, PendingRequest } from '../types';
import {
  ACTIVE_CERTIFICATE_COLUMNS,
  buildMinistryCanvasRows,
  exportToExcelWorkbook,
  MINISTRY_CANVAS_COLUMNS,
  PENDING_REQUEST_COLUMNS,
  type ExportTemplateId,
} from '../utils/excelExport';

interface ExportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificates: Certificate[];
  pendingRequests: PendingRequest[];
  initialTemplate?: ExportTemplateId;
  onExported: (message: string) => void;
}

export function ExportExcelModal({
  isOpen,
  onClose,
  certificates,
  pendingRequests,
  initialTemplate = 'active_certificates',
  onExported,
}: ExportExcelModalProps) {
  const [template, setTemplate] = useState<ExportTemplateId>(initialTemplate);
  const [includeInProduction, setIncludeInProduction] = useState<boolean>(true);
  const [selectedCertKeys, setSelectedCertKeys] = useState<string[]>(
    ACTIVE_CERTIFICATE_COLUMNS.map((c) => c.key)
  );
  const [selectedPendingKeys, setSelectedPendingKeys] = useState<string[]>(
    PENDING_REQUEST_COLUMNS.map((c) => c.key)
  );
  const [selectedCanvasKeys, setSelectedCanvasKeys] = useState<string[]>(
    MINISTRY_CANVAS_COLUMNS.map((c) => c.key)
  );

  const inProductionCount = useMemo(
    () => pendingRequests.filter((r) => r.status === 'in_production').length,
    [pendingRequests]
  );

  if (!isOpen) return null;

  const currentColumns =
    template === 'active_certificates'
      ? ACTIVE_CERTIFICATE_COLUMNS
      : template === 'pending_requests'
        ? PENDING_REQUEST_COLUMNS
        : MINISTRY_CANVAS_COLUMNS;

  const currentSelected =
    template === 'active_certificates'
      ? selectedCertKeys
      : template === 'pending_requests'
        ? selectedPendingKeys
        : selectedCanvasKeys;

  const setCurrentSelected = (keys: string[]) => {
    if (template === 'active_certificates') setSelectedCertKeys(keys);
    else if (template === 'pending_requests') setSelectedPendingKeys(keys);
    else setSelectedCanvasKeys(keys);
  };

  const toggleKey = (key: string) => {
    if (currentSelected.includes(key)) {
      setCurrentSelected(currentSelected.filter((k) => k !== key));
    } else {
      setCurrentSelected([...currentSelected, key]);
    }
  };

  const selectAll = () => setCurrentSelected(currentColumns.map((c) => c.key));
  const clearAll = () => setCurrentSelected([]);

  const handleExport = () => {
    if (currentSelected.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 10);

    if (template === 'active_certificates') {
      const cols = ACTIVE_CERTIFICATE_COLUMNS.filter((c) =>
        selectedCertKeys.includes(c.key)
      );
      exportToExcelWorkbook({
        rows: certificates,
        columns: cols,
        sheetName: 'الشواهد الفعالة',
        fileName: `ESign_Justice_Settat_Certificates_${stamp}.xlsx`,
        rtlSheet: true,
      });
      onExported(`تم تصدير ${certificates.length} شهادة فعالة بنجاح بصيغة Excel.`);
    } else if (template === 'pending_requests') {
      const cols = PENDING_REQUEST_COLUMNS.filter((c) =>
        selectedPendingKeys.includes(c.key)
      );
      exportToExcelWorkbook({
        rows: pendingRequests,
        columns: cols,
        sheetName: 'الطلبات الجديدة',
        fileName: `ESign_Justice_Settat_PendingRequests_${stamp}.xlsx`,
        rtlSheet: true,
      });
      onExported(`تم تصدير ${pendingRequests.length} طلباً جديداً بنجاح بصيغة Excel.`);
    } else {
      const cols = MINISTRY_CANVAS_COLUMNS.filter((c) =>
        selectedCanvasKeys.includes(c.key)
      );
      const rows = buildMinistryCanvasRows(
        certificates,
        pendingRequests,
        includeInProduction
      );
      exportToExcelWorkbook({
        rows,
        columns: cols,
        sheetName: 'Canevas_Ministere_Settat',
        fileName: `Canevas_Officiel_Ministere_Justice_Settat_${stamp}.xlsx`,
        rtlSheet: false,
      });
      onExported(`تم تصدير الكانفا الرسمي للوزارة (${rows.length} سجلاً) بنجاح.`);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excel-modal-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="excel-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                تصدير احترافي إلى Excel (.xlsx)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                حفظ تلقائي للصفر البادئ في الهواتف (06/07) وتنسيق التواريخ DD/MM/YYYY
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التصدير"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-5">
          {/* 3 Ready Templates */}
          <div>
            <p className="mb-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
              1. اختر قالب التصدير الجاهز
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                aria-pressed={template === 'active_certificates'}
                onClick={() => setTemplate('active_certificates')}
                className={`rounded-lg border p-3.5 text-right transition-colors duration-75 ${
                  template === 'active_certificates'
                    ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-700/30 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="text-sm font-bold">سجل الشواهد الفعالة</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {certificates.length} شهادة معتمدة بالدائرة
                </div>
              </button>

              <button
                type="button"
                aria-pressed={template === 'pending_requests'}
                onClick={() => setTemplate('pending_requests')}
                className={`rounded-lg border p-3.5 text-right transition-colors duration-75 ${
                  template === 'pending_requests'
                    ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-700/30 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="text-sm font-bold">لائحة الطلبات الجديدة</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {pendingRequests.length} طلباً (شاملة الإحالة والحالة)
                </div>
              </button>

              <button
                type="button"
                aria-pressed={template === 'ministry_canvas'}
                onClick={() => setTemplate('ministry_canvas')}
                className={`rounded-lg border p-3.5 text-right transition-colors duration-75 ${
                  template === 'ministry_canvas'
                    ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-700/30 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="text-sm font-bold">الكانفا الرسمي للوزارة (FR)</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  12 عموداً بالترتيب الرسمي
                </div>
              </button>
            </div>
          </div>

          {template === 'ministry_canvas' && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={includeInProduction}
                  onChange={(e) => setIncludeInProduction(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <div className="text-sm">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    دمج الطلبات التي في طور الإنتاج (En cours de production)
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    سيتم إدراج {certificates.length} شهادة فعالة
                    {includeInProduction
                      ? ` + ${inProductionCount} طلباً في طور الإنتاج (المجموع: ${certificates.length + inProductionCount})`
                      : ' فقط'}
                    .
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* Column selector */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                2. اختيار الأعمدة المطلوبة ({currentSelected.length} / {currentColumns.length})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  تحديد الكل
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  إلغاء الكل
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {currentColumns.map((col) => {
                const checked = currentSelected.includes(col.key);
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => toggleKey(col.key)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-right text-xs font-medium transition-colors ${
                      checked
                        ? 'border-emerald-600/50 bg-emerald-50/50 text-emerald-950 dark:border-emerald-500/50 dark:bg-emerald-950/30 dark:text-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span
                      dir={template === 'ministry_canvas' ? 'ltr' : 'rtl'}
                      className="truncate"
                    >
                      {col.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            يتم توليد ملف .xlsx محلياً بالكامل داخل المتصفح
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={currentSelected.length === 0}
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Download className="h-4 w-4" />
              <span>تحميل ملف Excel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
