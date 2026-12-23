import { useState } from 'react';
import { CheckSquare, Printer, Square, X } from 'lucide-react';
import type { Certificate, DirectorateSettings, PendingRequest } from '../types';
import {
  ACTIVE_CERTIFICATE_COLUMNS,
  PENDING_REQUEST_COLUMNS,
} from '../utils/excelExport';
import { formatDateDMY, getTodayISO } from '../utils/domain';

interface PrintA4ModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'certificates' | 'pending';
  certificates: Certificate[];
  pendingRequests: PendingRequest[];
  settings: DirectorateSettings;
}

export function PrintA4Modal({
  isOpen,
  onClose,
  mode: initialMode,
  certificates,
  pendingRequests,
  settings,
}: PrintA4ModalProps) {
  const [mode, setMode] = useState<'certificates' | 'pending'>(initialMode);
  const [certKeys, setCertKeys] = useState<string[]>([
    'index',
    'fullNameAr',
    'cin',
    'roleAr',
    'court',
    'phone',
    'productionDate',
    'expirationDate',
  ]);
  const [pendingKeys, setPendingKeys] = useState<string[]>([
    'index',
    'fullNameAr',
    'cin',
    'cinExpiryDate',
    'roleAr',
    'dispatchRef',
    'status',
    'referralChannel',
  ]);

  if (!isOpen) return null;

  const isCert = mode === 'certificates';
  const allCols = isCert ? ACTIVE_CERTIFICATE_COLUMNS : PENDING_REQUEST_COLUMNS;
  const selectedKeys = isCert ? certKeys : pendingKeys;
  const setSelectedKeys = isCert ? setCertKeys : setPendingKeys;

  const activeCols = allCols.filter((c) => selectedKeys.includes(c.key));
  const toggleKey = (key: string) => {
    setSelectedKeys(
      selectedKeys.includes(key)
        ? selectedKeys.filter((k) => k !== key)
        : [...selectedKeys, key]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 print:max-h-none print:max-w-none print:border-none print:shadow-none">
        {/* Controls Header (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="print-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              معاينة وطباعة وثيقة A4 رسمية (PDF)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              جدول إداري نقي بالأبيض والأسود مع ترويسة وزارة العدل — اختر الأعمدة قبل الطباعة
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode('certificates')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isCert
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                سجل الشواهد ({certificates.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('pending')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !isCert
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الطلبات الجديدة ({pendingRequests.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة الطباعة"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Column Picker (hidden on print) */}
        <div className="no-print border-b border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>الأعمدة المدرجة في جدول الطباعة ({activeCols.length})</span>
            <button
              type="button"
              onClick={() => setSelectedKeys(allCols.map((c) => c.key))}
              className="text-emerald-700 hover:underline dark:text-emerald-400"
            >
              تحديد جميع الأعمدة
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allCols.map((col) => {
              const checked = selectedKeys.includes(col.key);
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleKey(col.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    checked
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Square className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{col.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pure B&W Official A4 Sheet Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 dark:bg-slate-950 print:overflow-visible print:bg-white print:p-0">
          <div className="print-sheet mx-auto max-w-[210mm] border border-slate-300 bg-white p-6 text-black shadow-sm sm:p-8 print:max-w-none print:border-none print:p-0 print:shadow-none">
            {/* Official Administrative Header */}
            <div className="mb-6 flex items-start justify-between border-b-2 border-black pb-4">
              <div className="text-right text-xs leading-6 font-bold">
                <div>المملكة المغربية</div>
                <div>وزارة العدل</div>
                <div>{settings.directorateNameAr}</div>
              </div>
              <div className="text-center">
                <div className="text-base font-extrabold tracking-tight">
                  {isCert
                    ? 'لائحة شواهد التوقيع الإلكتروني المعتمدة'
                    : 'لائحة طلبات شواهد التوقيع الإلكتروني قبل الإحالة'}
                </div>
                <div className="mt-1 text-xs font-medium">
                  الدائرة القضائية لمحكمة الاستئناف بسطات
                </div>
              </div>
              <div className="text-left text-xs leading-6" dir="ltr">
                <div className="font-bold">Royaume du Maroc</div>
                <div>Ministère de la Justice</div>
                <div>Date : {formatDateDMY(getTodayISO())}</div>
              </div>
            </div>

            {/* Clean B&W Official Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-xs">
                <thead>
                  <tr>
                    {activeCols.map((col) => (
                      <th
                        key={col.key}
                        className="border border-black bg-slate-100 px-2 py-2 font-bold text-black"
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isCert
                    ? certificates.map((cert, idx) => (
                        <tr key={cert.id}>
                          {activeCols.map((col) => (
                            <td
                              key={col.key}
                              className="border border-black px-2 py-1.5 text-black tabular-nums"
                            >
                              {
                                (
                                  col as (typeof ACTIVE_CERTIFICATE_COLUMNS)[number]
                                ).getValue(cert, idx)
                              }
                            </td>
                          ))}
                        </tr>
                      ))
                    : pendingRequests.map((req, idx) => (
                        <tr key={req.id}>
                          {activeCols.map((col) => (
                            <td
                              key={col.key}
                              className="border border-black px-2 py-1.5 text-black tabular-nums"
                            >
                              {
                                (
                                  col as (typeof PENDING_REQUEST_COLUMNS)[number]
                                ).getValue(req, idx)
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            {/* Official Signature Footer */}
            <div className="mt-8 flex items-end justify-between border-t border-black pt-4 text-xs">
              <div>
                <div className="font-bold">إجمالي السجلات المدرجة:</div>
                <div className="mt-1 tabular-nums">
                  {isCert ? certificates.length : pendingRequests.length} سجلاً
                </div>
              </div>
              <div className="text-center">
                <div className="font-bold">توقيع وختم المفوض بالاعتماد</div>
                <div className="mt-1">{settings.mcName}</div>
                <div className="mt-8 text-[11px]">حرر بسطات في: {formatDateDMY(getTodayISO())}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions (hidden on print) */}
        <div className="no-print flex items-center justify-between border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            يمكنك اختيار «حفظ كملف PDF» من نافذة الطباعة مباشرة
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              إغلاق
            </button>
            <button
              type="button"
              disabled={activeCols.length === 0}
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة A4 / حفظ PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
