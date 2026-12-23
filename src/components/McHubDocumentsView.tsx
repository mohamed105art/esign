import { useState } from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Mail,
  Phone,
  Printer,
  Shield,
  Square,
} from 'lucide-react';
import type { DirectorateSettings, PendingRequest } from '../types';
import { formatDateDMY, getTodayISO } from '../utils/domain';
import type { ExportTemplateId } from '../utils/excelExport';

interface McHubViewProps {
  settings: DirectorateSettings;
}

const MC_AUDIT_CHECKLIST = [
  {
    id: 'chk-1',
    title: 'مطابقة البطاقة الوطنية للتعريف الإلكترونية (CNIE)',
    detail: 'التحقق من سريان صلاحية البطاقة لمدة لا تقل عن 6 أشهر ومطابقة الاسم اللاتيني حرفياً.',
  },
  {
    id: 'chk-2',
    title: 'التأكد من صحة البريد الإلكتروني المعتمد للتواصل',
    detail: 'يجب أن يكون البريد مفعلاً وخالياً من الأخطاء الإملائية لتلقي إشعارات الشهادة ورمز التفعيل.',
  },
  {
    id: 'chk-3',
    title: 'توثيق رقم الهاتف المحمول المغربي (06 / 07)',
    detail: 'حفظ الرقم بصيغة نصية مع الصفر البادئ لاستقبال رسائل OTP من مصلحة بريد المغرب.',
  },
  {
    id: 'chk-4',
    title: 'تأشير استمارة الطلب وورقة الإرسال الإدارية',
    detail: 'التحقق من توقيع المستفيد وتأشير المسؤول القضائي أو الإداري المباشر قبل الإحالة.',
  },
  {
    id: 'chk-5',
    title: 'توقيع محضر التسليم (PV Remise BeS) عند الاستلام',
    detail: 'لا يُسلم مفتاح التوقيع USB إلا بحضور المعني بالأمر وتوقيع محضر التسليم وأرشفته.',
  },
];

export function McHubView({ settings }: McHubViewProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(['chk-1', 'chk-2']);

  const toggle = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6" data-testid="mchub-view">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          فضاء المفوض بالاعتماد (MC Hub)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          مرجعية التدقيق الإداري، شروط قبول ملفات الشواهد الرقمية، ودليل التنسيق مع بريد المغرب
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Pre-Submission Audit Checklist */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                قائمة التحقق الإلزامية قبل الإحالة على بريد المغرب
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">
              {checkedIds.length} / {MC_AUDIT_CHECKLIST.length}
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {MC_AUDIT_CHECKLIST.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(item.id)}
                  className={`flex w-full items-start gap-3 rounded-lg border p-3.5 text-right transition-colors ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/70 dark:bg-emerald-950/25'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.detail}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* MC Identity & Escalation Card */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
              <Shield className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                بيانات المفوض بالاعتماد الإقليمي
              </h2>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">الجهة المشرفة</dt>
                <dd className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                  {settings.directorateNameAr}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">المسؤول المفوض (MC)</dt>
                <dd className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                  {settings.mcName}
                </dd>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span dir="ltr">{settings.mcEmail}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-mono-tabular" dir="ltr">
                  {settings.mcPhone}
                </span>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              مسطرة الإلغاء الاستعجالي (Révocation)
            </h3>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-400">
              في حالة ضياع المفتاح الإلكتروني (Token USB) أو انتقال الموظف خارج الدائرة القضائية أو
              توقف مهامه، يتعين تحرير طلب إلغاء فوري وإحالته على خلية الدعم المركزي بمديرية التحديث
              ومصالح بريد المغرب داخل أجل لا يتعدى 24 ساعة.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

interface DocumentsViewProps {
  settings: DirectorateSettings;
  pendingRequests: PendingRequest[];
  onOpenExport: (template: ExportTemplateId) => void;
  onOpenPrint: (mode: 'certificates' | 'pending') => void;
}

export function DocumentsView({
  settings,
  pendingRequests,
  onOpenExport,
  onOpenPrint,
}: DocumentsViewProps) {
  const [previewDoc, setPreviewDoc] = useState<'bordereau' | null>(null);
  const readyRequests = pendingRequests.filter((r) => r.status !== 'migrated');

  return (
    <div className="space-y-6" data-testid="documents-view">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          الوثائق الرسمية والنماذج الإدارية
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          توليد المطبوعات الرسمية القابلة للطباعة A4 وملفات Excel المعتمدة لدى وزارة العدل
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                الكانفا الرسمي للوزارة (Canevas Officiel FR)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                ملف Excel بـ 12 عموداً بالفرنسية بالترتيب الحرفي المطلوب من الإدارة المركزية مع خيار
                دمج الطلبات التي في طور الإنتاج.
              </p>
            </div>
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onOpenExport('ministry_canvas')}
              className="rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              فتح نافذة التصدير (12 عموداً)
            </button>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                ورقة إرسال الطلبات إلى مصلحة بريد المغرب
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                نموذج ورقة إرسال رسمية بالأبيض والأسود تتضمن الطلبات المسجلة ({readyRequests.length}{' '}
                طلباً) جاهزة للتأشير والطباعة A4.
              </p>
            </div>
            <FileText className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-400" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewDoc(previewDoc === 'bordereau' ? null : 'bordereau')}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {previewDoc === 'bordereau' ? 'إخفاء المعاينة' : 'معاينة وطباعة ورقة الإرسال'}
            </button>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                لائحة الشواهد الفعالة للطباعة A4 / PDF
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                إصدار جدول إداري نقي بالأبيض والأسود مع اختيار الأعمدة المطلوبة وترويسة وزارة العدل.
              </p>
            </div>
            <Printer className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-400" />
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onOpenPrint('certificates')}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              إعداد الطباعة A4
            </button>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تصدير سجل الطلبات الجديدة (Excel)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                ملف Excel منظم يشمل حالة كل طلب ووسيلة الإحالة ومرجع الوصل وتاريخ صلاحية البطاقة الوطنية.
              </p>
            </div>
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onOpenExport('pending_requests')}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              تصدير لائحة الطلبات
            </button>
          </div>
        </article>
      </div>

      {/* Inline Official Bordereau d'Envoi A4 Preview */}
      {previewDoc === 'bordereau' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 print:border-none print:p-0">
          <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              معاينة ورقة الإرسال الرسمية (A4)
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة الورقة الآن</span>
            </button>
          </div>

          <div className="print-sheet mx-auto max-w-[210mm] border border-slate-300 bg-white p-6 text-black sm:p-8 print:border-none print:p-0">
            <div className="mb-6 flex items-start justify-between border-b-2 border-black pb-4 text-xs">
              <div className="font-bold leading-6">
                <div>المملكة المغربية</div>
                <div>وزارة العدل</div>
                <div>{settings.directorateNameAr}</div>
              </div>
              <div className="text-left leading-6" dir="ltr">
                <div className="font-bold">Settat, le {formatDateDMY(getTodayISO())}</div>
                <div>Bordereau d&apos;envoi — Barid Al-Maghrib</div>
              </div>
            </div>

            <div className="mb-5 text-center">
              <h3 className="text-base font-extrabold">ورقة إرسال ملفات طلبات شواهد التوقيع الإلكتروني</h3>
              <p className="mt-1 text-xs">
                موجهة إلى السيد(ة) المسؤول(ة) عن مصلحة التوقيع الإلكتروني ببريد المغرب
              </p>
            </div>

            <table className="w-full border-collapse text-right text-xs">
              <thead>
                <tr>
                  <th className="border border-black bg-slate-100 px-2 py-2">ر.ت</th>
                  <th className="border border-black bg-slate-100 px-2 py-2">الاسم الكامل</th>
                  <th className="border border-black bg-slate-100 px-2 py-2">CIN</th>
                  <th className="border border-black bg-slate-100 px-2 py-2">الصفة والمحكمة</th>
                  <th className="border border-black bg-slate-100 px-2 py-2">الهاتف</th>
                  <th className="border border-black bg-slate-100 px-2 py-2">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {readyRequests.map((req, idx) => (
                  <tr key={req.id}>
                    <td className="border border-black px-2 py-1.5 tabular-nums">{idx + 1}</td>
                    <td className="border border-black px-2 py-1.5 font-semibold">
                      {req.fullNameAr}
                    </td>
                    <td className="font-mono-tabular border border-black px-2 py-1.5">{req.cin}</td>
                    <td className="border border-black px-2 py-1.5">
                      {req.roleAr} — {req.court}
                    </td>
                    <td className="font-mono-tabular border border-black px-2 py-1.5" dir="ltr">
                      {req.phone}
                    </td>
                    <td className="border border-black px-2 py-1.5">ورقة {req.dispatchRef}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-8 flex items-end justify-between text-xs">
              <div>العدد الإجمالي للملفات المرفقة: {readyRequests.length} ملفات</div>
              <div className="text-center">
                <div className="font-bold">إمضاء وختم المدير الإقليمي / المفوض بالاعتماد</div>
                <div className="mt-10">{settings.mcName}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
