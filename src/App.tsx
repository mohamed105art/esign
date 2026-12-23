import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Database,
  FileSpreadsheet,
  FileText,
  Inbox,
  LayoutDashboard,
  Menu,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type {
  AppDatabase,
  Certificate,
  CertificateValidity,
  CourtEntity,
  DirectorateSettings,
  NavSection,
  PendingRequest,
  PendingStatus,
  ReferralChannel,
  ToastMessage,
} from './types';
import {
  createInitialDatabase,
  loadDatabase,
  normalizeLoadedDatabase,
  saveDatabase,
} from './utils/storage';
import {
  migrateRequestToCertificate,
  renewCertificateWithAudit,
} from './utils/domain';
import type { ExportTemplateId } from './utils/excelExport';
import { BrandLogo } from './components/BrandLogo';
import { DashboardView } from './components/DashboardView';
import { CertificatesView } from './components/CertificatesView';
import { CertificateFormModal } from './components/CertificateModals';
import { PendingRequestsView } from './components/PendingRequestsView';
import { PendingFormModal } from './components/PendingModals';
import { RenewalsView } from './components/RenewalsView';
import { DocumentsView, McHubView } from './components/McHubDocumentsView';
import { SettingsView } from './components/SettingsView';
import { ExportExcelModal } from './components/ExportExcelModal';
import { PrintA4Modal } from './components/PrintA4Modal';
import { ConfirmModal, ToastContainer } from './components/ToastContainer';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'لوحة القيادة', shortLabel: 'الرئيسية', icon: LayoutDashboard },
  { id: 'certificates', label: 'سجل الشواهد', shortLabel: 'الشواهد', icon: Award },
  { id: 'pending', label: 'الطلبات الجديدة', shortLabel: 'الطلبات', icon: Inbox },
  { id: 'renewals', label: 'مسطرة التجديد', shortLabel: 'التجديد', icon: RefreshCw },
  { id: 'mc-hub', label: 'فضاء المفوض MC', shortLabel: 'المفوض', icon: ShieldCheck },
  { id: 'documents', label: 'الوثائق الرسمية', shortLabel: 'الوثائق', icon: FileText },
  { id: 'settings', label: 'مركز البيانات والإعدادات', shortLabel: 'الإعدادات', icon: Database },
];

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => createInitialDatabase());
  const [storageEngine, setStorageEngine] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [isLoaded, setIsLoaded] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Cross-view filters
  const [courtFilter, setCourtFilter] = useState<CourtEntity | 'all'>('all');
  const [validityFilter, setValidityFilter] = useState<CertificateValidity | 'all'>('all');

  // Modals
  const [certFormState, setCertFormState] = useState<{
    open: boolean;
    editing: Certificate | null;
  }>({ open: false, editing: null });

  const [pendingFormState, setPendingFormState] = useState<{
    open: boolean;
    editing: PendingRequest | null;
  }>({ open: false, editing: null });

  const [renewalTarget, setRenewalTarget] = useState<Certificate | null>(null);

  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    template: ExportTemplateId;
  }>({ open: false, template: 'active_certificates' });

  const [printModalState, setPrintModalState] = useState<{
    open: boolean;
    mode: 'certificates' | 'pending';
  }>({ open: false, mode: 'certificates' });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'تأكيد',
    onConfirm: () => {},
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted database on mount
  useEffect(() => {
    let active = true;
    loadDatabase().then(({ data, engine }) => {
      if (!active) return;
      setDb(data);
      setStorageEngine(engine);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (db.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [db.settings.theme]);

  // Persist every update cleanly
  const updateDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next).then((engine) => setStorageEngine(engine));
      return next;
    });
  }, []);

  const toggleTheme = () => {
    updateDb((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleNavigate = (
    section: NavSection,
    opts?: { courtFilter?: CourtEntity | 'all'; validityFilter?: CertificateValidity | 'all' }
  ) => {
    if (opts?.courtFilter !== undefined) setCourtFilter(opts.courtFilter);
    if (opts?.validityFilter !== undefined) setValidityFilter(opts.validityFilter);
    setActiveSection(section);
    setMobileDrawerOpen(false);
  };

  // Certificates CRUD
  const handleSaveCertificate = (cert: Certificate, isEdit: boolean) => {
    updateDb((prev) => {
      if (isEdit) {
        const inExpired = prev.expiredCertificates.some((c) => c.id === cert.id);
        if (inExpired) {
          return {
            ...prev,
            expiredCertificates: prev.expiredCertificates.map((c) =>
              c.id === cert.id ? cert : c
            ),
          };
        }
        return {
          ...prev,
          certificates: prev.certificates.map((c) => (c.id === cert.id ? cert : c)),
        };
      }
      return {
        ...prev,
        certificates: [cert, ...prev.certificates],
      };
    });
    pushToast({
      type: 'success',
      title: isEdit ? 'تم تحديث بيانات الشهادة' : 'تمت إضافة الشهادة بنجاح',
      description: `${cert.fullNameAr} (${cert.cin})`,
    });
  };

  const handleRequestDeleteCertificate = (cert: Certificate) => {
    setConfirmState({
      open: true,
      title: 'حذف شهادة من السجل',
      message: `هل أنت متأكد من حذف شهادة «${cert.fullNameAr}» (${cert.cin})؟ يمكنك التراجع مباشرة بعد الحذف.`,
      confirmLabel: 'حذف الشهادة',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const wasExpiredArchive = db.expiredCertificates.some((c) => c.id === cert.id);
        updateDb((prev) => ({
          ...prev,
          certificates: prev.certificates.filter((c) => c.id !== cert.id),
          expiredCertificates: prev.expiredCertificates.filter((c) => c.id !== cert.id),
        }));
        pushToast({
          type: 'warning',
          title: 'تم حذف الشهادة',
          description: cert.fullNameAr,
          undoLabel: 'تراجع عن الحذف',
          onUndo: () => {
            updateDb((prev) =>
              wasExpiredArchive
                ? { ...prev, expiredCertificates: [cert, ...prev.expiredCertificates] }
                : { ...prev, certificates: [cert, ...prev.certificates] }
            );
          },
        });
      },
    });
  };

  // Pending Requests CRUD & Workflow
  const handleSavePending = (req: PendingRequest, isEdit: boolean) => {
    updateDb((prev) => ({
      ...prev,
      pendingRequests: isEdit
        ? prev.pendingRequests.map((r) => (r.id === req.id ? req : r))
        : [req, ...prev.pendingRequests],
    }));
    pushToast({
      type: 'success',
      title: isEdit ? 'تم تحديث الطلب' : 'تم تسجيل الطلب الجديد',
      description: `${req.fullNameAr} — ورقة الإرسال ${req.dispatchRef}`,
    });
  };

  const handleRequestDeletePending = (req: PendingRequest) => {
    setConfirmState({
      open: true,
      title: 'حذف طلب شهادة',
      message: `هل تؤكد حذف طلب «${req.fullNameAr}» (${req.cin})؟ يمكنك التراجع فور التنفيذ.`,
      confirmLabel: 'حذف الطلب',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        updateDb((prev) => ({
          ...prev,
          pendingRequests: prev.pendingRequests.filter((r) => r.id !== req.id),
        }));
        pushToast({
          type: 'warning',
          title: 'تم حذف الطلب',
          description: req.fullNameAr,
          undoLabel: 'تراجع عن الحذف',
          onUndo: () => {
            updateDb((prev) => ({
              ...prev,
              pendingRequests: [req, ...prev.pendingRequests],
            }));
          },
        });
      },
    });
  };

  const handlePendingStatusChange = (id: string, status: PendingStatus) => {
    updateDb((prev) => ({
      ...prev,
      pendingRequests: prev.pendingRequests.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    }));
  };

  const handlePendingChannelChange = (id: string, channel: ReferralChannel) => {
    updateDb((prev) => ({
      ...prev,
      pendingRequests: prev.pendingRequests.map((r) =>
        r.id === id ? { ...r, referralChannel: channel } : r
      ),
    }));
  };

  const handleBulkRefer = (
    ids: string[],
    params: {
      channel: ReferralChannel;
      referralDate: string;
      receiptRef: string;
      targetStatus: 'referred' | 'in_production';
    }
  ) => {
    updateDb((prev) => ({
      ...prev,
      pendingRequests: prev.pendingRequests.map((r) =>
        ids.includes(r.id)
          ? {
              ...r,
              status: params.targetStatus,
              referralChannel: params.channel,
              referralDate: params.referralDate,
              receiptRef: params.receiptRef,
            }
          : r
      ),
    }));
    pushToast({
      type: 'success',
      title: `تمت الإحالة الجماعية لـ ${ids.length} طلبات`,
      description: `مرجع الوصل: ${params.receiptRef}`,
    });
  };

  const handleMigrateRequest = (params: {
    request: PendingRequest;
    productionDate: string;
    tokenSerial: string;
    notes: string;
  }) => {
    const newCert = migrateRequestToCertificate(
      params.request,
      params.productionDate,
      params.tokenSerial,
      params.notes
    );
    updateDb((prev) => ({
      ...prev,
      certificates: [newCert, ...prev.certificates],
      pendingRequests: prev.pendingRequests.map((r) =>
        r.id === params.request.id
          ? { ...r, status: 'migrated', migratedCertificateId: newCert.id }
          : r
      ),
    }));
    pushToast({
      type: 'success',
      title: 'تم ترحيل الطلب إلى سجل الشواهد الفعالة',
      description: `${newCert.fullNameAr} — صالحة لمدة 24 شهراً تلقائياً.`,
    });
  };

  // Renewal with Audit Trail
  const handleExecuteRenewal = (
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
  ) => {
    const { updatedCertificate, auditRecord } = renewCertificateWithAudit(cert, params);
    updateDb((prev) => {
      const wasInExpired = prev.expiredCertificates.some((c) => c.id === cert.id);
      if (wasInExpired) {
        const promoted: Certificate = {
          ...updatedCertificate,
          inOfficialActiveCanevas: true,
        };
        return {
          ...prev,
          certificates: [promoted, ...prev.certificates],
          expiredCertificates: prev.expiredCertificates.filter((c) => c.id !== cert.id),
          renewals: [auditRecord, ...prev.renewals],
        };
      }
      return {
        ...prev,
        certificates: prev.certificates.map((c) =>
          c.id === cert.id ? updatedCertificate : c
        ),
        renewals: [auditRecord, ...prev.renewals],
      };
    });
    pushToast({
      type: 'success',
      title: 'تم تجديد الشهادة وأرشفة السجل القديم',
      description: `${cert.fullNameAr} — صالحة إلى ${updatedCertificate.expirationDate}`,
    });
  };

  // Settings & Data Management
  const handleSaveSettings = (nextSettings: DirectorateSettings) => {
    updateDb((prev) => ({ ...prev, settings: nextSettings }));
    pushToast({
      type: 'success',
      title: 'تم حفظ إعدادات المديرية',
    });
  };

  const handleImportJsonBackup = (raw: Partial<AppDatabase>) => {
    const normalized = normalizeLoadedDatabase(raw);
    updateDb(() => normalized);
    pushToast({
      type: 'success',
      title: 'تمت استعادة النسخة الاحتياطية بنجاح',
      description: `${normalized.certificates.length} شهادة و ${normalized.pendingRequests.length} طلباً.`,
    });
  };

  const handleImportLegacyHtml = (parsed: {
    certificates: Certificate[];
    pendingRequests: PendingRequest[];
  }) => {
    updateDb((prev) => ({
      ...prev,
      certificates:
        parsed.certificates.length > 0 ? parsed.certificates : prev.certificates,
      pendingRequests:
        parsed.pendingRequests.length > 0
          ? parsed.pendingRequests
          : prev.pendingRequests,
    }));
    pushToast({
      type: 'success',
      title: 'تم استيراد بيانات الملف السابق بنجاح',
      description: `تم استخراج ${parsed.certificates.length} شهادة و ${parsed.pendingRequests.length} طلباً.`,
    });
  };

  const handleResetDatabase = () => {
    setConfirmState({
      open: true,
      title: 'استعادة البيانات الافتراضية المعتمدة',
      message:
        'سيؤدي هذا الإجراء إلى استعادة السجلات الرسمية المعتمدة (26 شهادة سارية، وشهادتان منتهيتان مؤرشفتان، و9 طلبات جديدة) وإلغاء التعديلات المحلية غير المنسوخة احتياطياً.',
      confirmLabel: 'استعادة الافتراضي',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const fresh = createInitialDatabase();
        updateDb(() => fresh);
        pushToast({
          type: 'info',
          title: 'تمت استعادة البيانات الافتراضية المعتمدة',
        });
      },
    });
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) || NAV_ITEMS[0];
  const pendingActiveCount = db.pendingRequests.filter(
    (r) => r.status !== 'migrated'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 right-0 z-30 hidden flex-col border-l border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 lg:flex ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
        aria-label="القائمة الرئيسية"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex min-w-0 items-center gap-3 text-right"
          >
            <BrandLogo className="h-9 w-9 shrink-0" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  E-Sign Justice
                </div>
                <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  المديرية الإقليمية للعدل بسطات
                </div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {sidebarCollapsed ? (
              <PanelRightOpen className="h-4 w-4" />
            ) : (
              <PanelRightClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-800 text-white dark:bg-emerald-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                } ${sidebarCollapsed ? 'justify-center px-0' : 'justify-between'}`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.id === 'pending' && pendingActiveCount > 0 && (
                  <span
                    className={`font-mono-tabular text-xs font-bold ${
                      active ? 'text-emerald-100' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {pendingActiveCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-slate-200 p-4 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="font-bold text-slate-700 dark:text-slate-300">
              المملكة المغربية · وزارة العدل
            </div>
            <div>الدائرة القضائية لمحكمة الاستئناف بسطات</div>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="قائمة التنقل المحمولة"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BrandLogo className="h-8 w-8" />
                <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  E-Sign Justice
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="إغلاق القائمة"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? 'bg-emerald-800 text-white dark:bg-emerald-700'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'pending' && pendingActiveCount > 0 && (
                      <span className="font-mono-tabular text-xs font-bold">
                        {pendingActiveCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Layout Shell */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pr-20' : 'lg:pr-68'
        }`}
      >
        {/* Top Bar (Single Row, Clean 3-Zone Header) */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:h-16">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="فتح قائمة الأقسام"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="truncate font-display font-bold text-slate-900 dark:text-white">
                E-Sign Justice — المديرية الإقليمية للعدل بسطات
              </span>
              <span className="hidden text-slate-300 dark:text-slate-700 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden truncate text-slate-600 dark:text-slate-400 sm:inline">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                db.settings.theme === 'dark'
                  ? 'التبديل إلى الوضع الفاتح'
                  : 'التبديل إلى الوضع الداكن'
              }
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {db.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                setExportModalState({
                  open: true,
                  template:
                    activeSection === 'pending'
                      ? 'pending_requests'
                      : 'active_certificates',
                })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="hidden sm:inline">تصدير Excel</span>
            </button>
          </div>
        </header>

        {/* Active Viewport Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-20 sm:px-6 lg:pb-8">
          {!isLoaded ? (
            <div className="space-y-4">
              <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  certificates={db.certificates}
                  expiredCertificates={db.expiredCertificates}
                  pendingRequests={db.pendingRequests}
                  settings={db.settings}
                  onNavigate={handleNavigate}
                  onOpenNewCertificate={() =>
                    setCertFormState({ open: true, editing: null })
                  }
                  onOpenNewPending={() =>
                    setPendingFormState({ open: true, editing: null })
                  }
                  onOpenExport={(template) =>
                    setExportModalState({ open: true, template })
                  }
                  onOpenPrint={(mode) => setPrintModalState({ open: true, mode })}
                />
              )}

              {activeSection === 'certificates' && (
                <CertificatesView
                  certificates={db.certificates}
                  expiredCertificates={db.expiredCertificates}
                  settings={db.settings}
                  courtFilter={courtFilter}
                  validityFilter={validityFilter}
                  onCourtFilterChange={setCourtFilter}
                  onValidityFilterChange={setValidityFilter}
                  onAddNew={() => setCertFormState({ open: true, editing: null })}
                  onEdit={(cert) => setCertFormState({ open: true, editing: cert })}
                  onDeleteRequest={handleRequestDeleteCertificate}
                  onRenewRequest={(cert) => {
                    setRenewalTarget(cert);
                    setActiveSection('renewals');
                  }}
                  onOpenExport={() =>
                    setExportModalState({ open: true, template: 'active_certificates' })
                  }
                  onOpenPrint={() =>
                    setPrintModalState({ open: true, mode: 'certificates' })
                  }
                />
              )}

              {activeSection === 'pending' && (
                <PendingRequestsView
                  requests={db.pendingRequests}
                  settings={db.settings}
                  onAddNew={() => setPendingFormState({ open: true, editing: null })}
                  onEdit={(req) => setPendingFormState({ open: true, editing: req })}
                  onDeleteRequest={handleRequestDeletePending}
                  onStatusChange={handlePendingStatusChange}
                  onChannelChange={handlePendingChannelChange}
                  onBulkRefer={handleBulkRefer}
                  onMigrate={handleMigrateRequest}
                  onOpenExport={() =>
                    setExportModalState({ open: true, template: 'pending_requests' })
                  }
                  onOpenPrint={() =>
                    setPrintModalState({ open: true, mode: 'pending' })
                  }
                />
              )}

              {activeSection === 'renewals' && (
                <RenewalsView
                  certificates={db.certificates}
                  expiredCertificates={db.expiredCertificates}
                  renewals={db.renewals}
                  settings={db.settings}
                  preselectedCertificate={renewalTarget}
                  onClearPreselected={() => setRenewalTarget(null)}
                  onExecuteRenewal={handleExecuteRenewal}
                />
              )}

              {activeSection === 'mc-hub' && <McHubView settings={db.settings} />}

              {activeSection === 'documents' && (
                <DocumentsView
                  settings={db.settings}
                  pendingRequests={db.pendingRequests}
                  onOpenExport={(template) =>
                    setExportModalState({ open: true, template })
                  }
                  onOpenPrint={(mode) => setPrintModalState({ open: true, mode })}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  db={db}
                  storageEngine={storageEngine}
                  onSaveSettings={handleSaveSettings}
                  onImportJsonBackup={handleImportJsonBackup}
                  onImportLegacyHtml={handleImportLegacyHtml}
                  onResetRequest={handleResetDatabase}
                  onNotify={(type, title, description) =>
                    pushToast({ type, title, description })
                  }
                />
              )}
            </>
          )}
        </main>

        {/* Compact Mobile Quick Bottom Bar */}
        <nav
          aria-label="التنقل السريع على الهاتف"
          className="no-print fixed inset-x-0 bottom-0 z-20 flex h-14 items-center justify-around border-t border-slate-200 bg-white/95 px-2 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
        >
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex min-w-14 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
                  active
                    ? 'text-emerald-800 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex min-w-14 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
          >
            <Menu className="h-4 w-4" />
            <span>المزيد</span>
          </button>
        </nav>
      </div>

      {/* Global Modals */}
      <CertificateFormModal
        key={certFormState.editing?.id || (certFormState.open ? 'new-cert' : 'closed-cert')}
        isOpen={certFormState.open}
        editingCertificate={certFormState.editing}
        onClose={() => setCertFormState({ open: false, editing: null })}
        onSave={handleSaveCertificate}
      />

      <PendingFormModal
        key={pendingFormState.editing?.id || (pendingFormState.open ? 'new-req' : 'closed-req')}
        isOpen={pendingFormState.open}
        editingRequest={pendingFormState.editing}
        onClose={() => setPendingFormState({ open: false, editing: null })}
        onSave={handleSavePending}
      />

      <ExportExcelModal
        key={exportModalState.open ? exportModalState.template : 'closed-export'}
        isOpen={exportModalState.open}
        onClose={() => setExportModalState((s) => ({ ...s, open: false }))}
        certificates={db.certificates}
        pendingRequests={db.pendingRequests}
        initialTemplate={exportModalState.template}
        onExported={(msg) =>
          pushToast({ type: 'success', title: 'تم تصدير ملف Excel', description: msg })
        }
      />

      <PrintA4Modal
        key={printModalState.open ? printModalState.mode : 'closed-print'}
        isOpen={printModalState.open}
        onClose={() => setPrintModalState((s) => ({ ...s, open: false }))}
        mode={printModalState.mode}
        certificates={db.certificates}
        pendingRequests={db.pendingRequests}
        settings={db.settings}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
