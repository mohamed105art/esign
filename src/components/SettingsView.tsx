import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Database,
  Download,
  FileCode2,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Upload,
} from 'lucide-react';
import type { AppDatabase, DirectorateSettings } from '../types';
import { downloadJsonBackup } from '../utils/storage';
import { parseLegacyHtmlData } from '../utils/domain';

interface SettingsViewProps {
  db: AppDatabase;
  storageEngine: 'indexeddb' | 'localstorage';
  onSaveSettings: (settings: DirectorateSettings) => void;
  onImportJsonBackup: (raw: Partial<AppDatabase>) => void;
  onImportLegacyHtml: (parsed: {
    certificates: AppDatabase['certificates'];
    pendingRequests: AppDatabase['pendingRequests'];
  }) => void;
  onResetRequest: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function SettingsView({
  db,
  storageEngine,
  onSaveSettings,
  onImportJsonBackup,
  onImportLegacyHtml,
  onResetRequest,
  onNotify,
}: SettingsViewProps) {
  const [form, setForm] = useState<DirectorateSettings>(db.settings);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const htmlInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  const handleJsonUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Partial<AppDatabase>;
        if (!Array.isArray(parsed.certificates) && !Array.isArray(parsed.pendingRequests)) {
          onNotify('error', 'ملف غير صالح', 'تأكد من اختيار ملف نسخة احتياطية JSON صحيح.');
          return;
        }
        onImportJsonBackup(parsed);
      } catch {
        onNotify('error', 'خطأ في قراءة الملف', 'تعذر تحليل ملف JSON المختار.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleHtmlUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const parsed = parseLegacyHtmlData(content);
      if (parsed.certificates.length === 0 && parsed.pendingRequests.length === 0) {
        onNotify(
          'error',
          'لم يتم العثور على البيانات',
          'تأكد أن الملف يحتوي على مصفوفتي INITIAL_CERTIFICATES أو INITIAL_PENDING_REQUESTS.'
        );
        return;
      }
      onImportLegacyHtml(parsed);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-6" data-testid="settings-view">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          مركز البيانات والإعدادات
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          قاعدة بيانات محلية 100% داخل المتصفح (Offline-First) مع النسخ الاحتياطي والاستعادة وإعدادات المديرية
        </p>
      </div>

      {/* Backup, Restore & Legacy HTML Import */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                النسخ الاحتياطي واستعادة قاعدة البيانات المحلية
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                محرك التخزين النشط: {storageEngine === 'indexeddb' ? 'IndexedDB (مع مزامنة LocalStorage)' : 'LocalStorage'} ·{' '}
                {db.certificates.length} شهادة سارية · {db.expiredCertificates.length} منتهية مؤرشفة ·{' '}
                {db.pendingRequests.length} طلباً · {db.renewals.length} تجديدات
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تصدير نسخة احتياطية (JSON)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              تحميل ملف شامل يضم الشواهد الفعالة والطلبات الجديدة وأرشيف التجديدات والإعدادات.
            </p>
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(db);
                onNotify('success', 'تم تنزيل النسخة الاحتياطية بنجاح');
              }}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Download className="h-4 w-4" />
              <span>تصدير JSON شامل</span>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              استعادة نسخة احتياطية (JSON)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              استرجاع فوري لكامل السجلات والإعدادات من ملف نسخة احتياطية محفوظ سابقاً.
            </p>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleJsonUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" />
              <span>استيراد ملف JSON</span>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              استيراد مباشر من ملف HTML السابق
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              استخراج حرفي لمصفوفتي INITIAL_CERTIFICATES و INITIAL_PENDING_REQUESTS من ملف
              E-Sign_Justice_Settat_2026.html.
            </p>
            <input
              ref={htmlInputRef}
              type="file"
              accept=".html,.htm,text/html"
              onChange={handleHtmlUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => htmlInputRef.current?.click()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileCode2 className="h-4 w-4" />
              <span>استيراد ملف HTML السابق</span>
            </button>
          </div>
        </div>
      </section>

      {/* Directorate Settings Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            إعدادات المديرية الإقليمية والتنبيهات والمظهر
          </h2>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                const updated = { ...form, theme: 'light' as const };
                setForm(updated);
                onSaveSettings(updated);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                form.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>فاتح</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const updated = { ...form, theme: 'dark' as const };
                setForm(updated);
                onSaveSettings(updated);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                form.theme === 'dark'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>داكن</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              اسم المديرية الإقليمية (للترويسات الرسمية)
            </label>
            <input
              type="text"
              value={form.directorateNameAr}
              onChange={(e) => setForm({ ...form, directorateNameAr: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              اسم المفوض بالاعتماد (Mandataire)
            </label>
            <input
              type="text"
              value={form.mcName}
              onChange={(e) => setForm({ ...form, mcName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              البريد الإلكتروني للمديرية
            </label>
            <input
              type="email"
              dir="ltr"
              value={form.mcEmail}
              onChange={(e) => setForm({ ...form, mcEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              هاتف المديرية الإقليمية
            </label>
            <input
              type="tel"
              dir="ltr"
              value={form.mcPhone}
              onChange={(e) => setForm({ ...form, mcPhone: e.target.value })}
              className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              عتبة التنبيه لقرب انتهاء الشهادة (بالأيام)
            </label>
            <input
              type="number"
              min={15}
              max={180}
              value={form.expiryWarningDays}
              onChange={(e) =>
                setForm({ ...form, expiryWarningDays: Number(e.target.value) || 60 })
              }
              className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              عتبة التنبيه لصلاحية البطاقة الوطنية (بالأشهر)
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={form.cinWarningMonths}
              onChange={(e) =>
                setForm({ ...form, cinWarningMonths: Number(e.target.value) || 6 })
              }
              className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onResetRequest}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <RotateCcw className="h-4 w-4" />
            <span>استعادة البيانات الافتراضية المعتمدة</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <Save className="h-4 w-4" />
            <span>حفظ الإعدادات</span>
          </button>
        </div>
      </form>
    </div>
  );
}
