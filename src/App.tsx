import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Database,
  FileText,
  Flame,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AuthSession,
  BootstrapData,
  DocumentRecord,
  FacilityNavigationPreset,
  FacilityRecord,
  ModuleKey,
  PC03Record,
} from './types/pccc';
import {
  getStoredSession,
  IS_MOCK_MODE,
  ManageCatalogPayload,
  ManageUsersPayload,
  pcccApi,
  resetMockDB,
  setStoredSession,
} from './services/api';
import {
  canAccessModule,
  getFirstPermittedModule,
  getPermittedModules,
  hasPermission,
  MODULE_LABELS,
} from './utils/permissions';
import { ToastProvider, useToast } from './components/ToastProvider';
import { LoginView } from './components/LoginView';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { DashboardModule } from './modules/dashboard/DashboardModule';
import { FacilitiesModule } from './modules/facilities/FacilitiesModule';
import { DocumentsModule } from './modules/documents/DocumentsModule';
import { TemplatesModule } from './modules/templates/TemplatesModule';
import { CatalogsModule } from './modules/catalogs/CatalogsModule';
import { AdminModule } from './modules/admin/AdminModule';

const MODULE_ICONS: Record<ModuleKey, React.ComponentType<{ className?: string }>> = {
  dashboard: BarChart3,
  facilities: Building2,
  documents: FileText,
  templates: ClipboardList,
  catalogs: Database,
  admin: ShieldCheck,
};

function parseHashModule(): ModuleKey | null {
  const clean = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const valid: ModuleKey[] = [
    'dashboard',
    'facilities',
    'documents',
    'templates',
    'catalogs',
    'admin',
  ];
  return valid.includes(clean as ModuleKey) ? (clean as ModuleKey) : null;
}

function AppShell() {
  const { showToast } = useToast();

  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cross-module navigation intents
  const [facilityPreset, setFacilityPreset] = useState<FacilityNavigationPreset | null>(null);
  const [quickCreateDocFacilityId, setQuickCreateDocFacilityId] = useState<string | null>(null);
  const [quickPC03Record, setQuickPC03Record] = useState<PC03Record | null>(null);
  const [quickPC03Facility, setQuickPC03Facility] = useState<FacilityRecord | null>(null);

  const permittedModules = useMemo(
    () => getPermittedModules(session?.user || null),
    [session?.user]
  );

  // Navigate with strict Route Guard
  const navigateToModule = useCallback(
    (target: ModuleKey) => {
      if (!session?.user) return;
      if (canAccessModule(session.user, target)) {
        setActiveModule(target);
        if (window.location.hash !== `#/${target}`) {
          window.location.hash = `#/${target}`;
        }
        setMobileMenuOpen(false);
      } else {
        const fallback = getFirstPermittedModule(session.user);
        if (fallback) {
          setActiveModule(fallback);
          window.location.hash = `#/${fallback}`;
        }
      }
    },
    [session?.user]
  );

  // Enforce Route Guard on mount, login, permission change, and browser hashchange
  useEffect(() => {
    if (!session?.user) return;

    const resolveRoute = () => {
      const hashMod = parseHashModule();
      if (hashMod && canAccessModule(session.user, hashMod)) {
        setActiveModule(hashMod);
      } else {
        const first = getFirstPermittedModule(session.user);
        if (first) {
          setActiveModule(first);
          window.location.hash = `#/${first}`;
        }
      }
    };

    resolveRoute();
    window.addEventListener('hashchange', resolveRoute);
    return () => window.removeEventListener('hashchange', resolveRoute);
  }, [session?.user]);

  // Load bootstrap data when authenticated
  const loadData = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    setError('');
    try {
      const bootstrap = await pcccApi.getBootstrapData(session.token);
      setData(bootstrap);
      // Keep current session user permissions synced if admin updated them
      const freshUser = bootstrap.users.find((u) => u.id === session.user.id);
      if (freshUser) {
        const updatedSession: AuthSession = { ...session, user: freshUser };
        setSession(updatedSession);
        setStoredSession(updatedSession);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu từ hệ thống.');
    } finally {
      setLoading(false);
    }
  }, [session?.token, session?.user.id]);

  useEffect(() => {
    if (session?.token) {
      void loadData();
    }
  }, [session?.token]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setStoredSession(newSession);
    setSession(newSession);
    const first = getFirstPermittedModule(newSession.user);
    if (first) {
      setActiveModule(first);
      window.location.hash = `#/${first}`;
    }
    showToast(`Chào mừng ${newSession.user.fullName}`, 'success', `Vai trò: ${newSession.user.role}`);
  };

  const handleLogout = () => {
    setStoredSession(null);
    setSession(null);
    setData(null);
    window.location.hash = '';
  };

  // Mutation handlers
  const handleSaveFacility = async (facility: FacilityRecord, isNew: boolean) => {
    if (!session) return;
    const saved = await pcccApi.saveFacility(session.token, facility, isNew);
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.DS_coso.some((item) => item.ID_coso === saved.ID_coso);
      return {
        ...prev,
        DS_coso: exists
          ? prev.DS_coso.map((item) => (item.ID_coso === saved.ID_coso ? saved : item))
          : [saved, ...prev.DS_coso],
      };
    });
    showToast(
      isNew ? 'Đã thêm cơ sở mới' : 'Đã cập nhật thông tin cơ sở',
      'success',
      `${saved['Tên cơ sở']} (${saved.ID_coso})`
    );
  };

  const handleUpdateFacilityStatus = async (payload: {
    ID_coso: string;
    'Số lưu trữ': string;
    'Ngày kết thúc hồ sơ': string;
    ghiChu: string;
  }) => {
    if (!session) return;
    const updated = await pcccApi.updateFacilityStatus(session.token, {
      ...payload,
      'Phân loại quản lý': 'Cơ sở ngưng hoạt động, giải thể',
    });
    setData((prev) =>
      prev
        ? {
            ...prev,
            DS_coso: prev.DS_coso.map((item) =>
              item.ID_coso === updated.ID_coso ? updated : item
            ),
          }
        : prev
    );
    showToast(
      'Đã chuyển trạng thái ngưng hoạt động',
      'success',
      `Lưu lịch sử với Số lưu trữ ${updated['Số lưu trữ'] || '—'}.`
    );
  };

  const handleSaveDocument = async (doc: DocumentRecord, isNew: boolean) => {
    if (!session) return;
    const saved = await pcccApi.saveDocumentRecord(session.token, doc, isNew);
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.HS_quanly.some((d) => d.ID_quanly === saved.ID_quanly);
      return {
        ...prev,
        HS_quanly: exists
          ? prev.HS_quanly.map((d) => (d.ID_quanly === saved.ID_quanly ? saved : d))
          : [saved, ...prev.HS_quanly],
      };
    });
    showToast(
      isNew ? 'Đã thêm tài liệu vào HS_quanly' : 'Đã cập nhật đầu tài liệu',
      'success',
      saved['Tên văn bản']
    );
  };

  const handleDeleteDocument = async (idQuanLy: string) => {
    if (!session) return;
    await pcccApi.deleteDocumentRecord(session.token, idQuanLy);
    setData((prev) =>
      prev
        ? {
            ...prev,
            HS_quanly: prev.HS_quanly.filter((d) => d.ID_quanly !== idQuanLy),
          }
        : prev
    );
    showToast('Đã xóa đầu tài liệu', 'info', `Mã tài liệu: ${idQuanLy}`);
  };

  const handleSavePC03 = async (record: PC03Record): Promise<PC03Record> => {
    if (!session) return record;
    const saved = await pcccApi.saveTemplateRecord(session.token, {
      templateCode: 'PC03',
      record,
    });
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.PC03_MailMerge.some((p) => p.ID_BBKT === saved.ID_BBKT);
      return {
        ...prev,
        PC03_MailMerge: exists
          ? prev.PC03_MailMerge.map((p) => (p.ID_BBKT === saved.ID_BBKT ? saved : p))
          : [saved, ...prev.PC03_MailMerge],
      };
    });
    showToast('Đã lưu nháp Biên bản PC03', 'success', `Mã biên bản: ${saved.ID_BBKT}`);
    return saved;
  };

  const handleExportPC03 = async (record: PC03Record): Promise<PC03Record> => {
    if (!session) return record;
    const exportMeta = await pcccApi.exportDocument(session.token, {
      templateCode: 'PC03',
      record,
    });
    const merged: PC03Record = { ...record, ...exportMeta };
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.PC03_MailMerge.some((p) => p.ID_BBKT === merged.ID_BBKT);
      return {
        ...prev,
        PC03_MailMerge: exists
          ? prev.PC03_MailMerge.map((p) => (p.ID_BBKT === merged.ID_BBKT ? merged : p))
          : [merged, ...prev.PC03_MailMerge],
      };
    });
    showToast(
      'Đã xuất Google Docs & PDF thành công',
      'success',
      `Biên bản ${merged.ID_BBKT} đã cập nhật đường dẫn mở file trực tiếp.`
    );
    return merged;
  };

  const handleManageCatalog = async (payload: ManageCatalogPayload) => {
    if (!session) return;
    const partial = await pcccApi.manageCatalog(session.token, payload);
    setData((prev) => (prev ? { ...prev, ...partial } : prev));
    showToast('Đã cập nhật danh mục dùng chung', 'success', `Bảng ${payload.sheet}`);
  };

  const handleManageUsers = async (payload: ManageUsersPayload) => {
    if (!session) return;
    const updatedUsers = await pcccApi.manageUsers(session.token, payload);
    setData((prev) => (prev ? { ...prev, users: updatedUsers } : prev));
    const currentFresh = updatedUsers.find((u) => u.id === session.user.id);
    if (currentFresh) {
      const nextSession = { ...session, user: currentFresh };
      setSession(nextSession);
      setStoredSession(nextSession);
    }
    showToast('Đã cập nhật tài khoản & phân quyền', 'success');
  };

  const handleResetMockData = () => {
    const fresh = resetMockDB();
    setData(fresh);
    showToast('Đã khôi phục dữ liệu mẫu ban đầu', 'info');
  };

  if (!session) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  const user = session.user;

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0f2942] text-white border-r border-white/10 no-print">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#dc2626] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">PCCC - KV4</p>
            <p className="text-[11px] text-slate-300 truncate">Đội CC&amp;CNCH Khu vực 4</p>
          </div>
        </div>

        {/* Strict RBAC Navigation: renders ONLY permitted modules */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {permittedModules.map((mod) => {
            const Icon = MODULE_ICONS[mod];
            const active = activeModule === mod;
            return (
              <button
                key={mod}
                type="button"
                onClick={() => navigateToModule(mod)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-white/12 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#ea580c]' : 'text-slate-400'}`} />
                <span className="truncate">{MODULE_LABELS[mod]}</span>
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-xs text-slate-300 truncate mt-0.5">
              {user.role} · {user.unit}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-white/8 hover:bg-white/15 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0f2942] text-white flex flex-col z-10">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#dc2626] flex items-center justify-center">
                  <Flame className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-bold">PCCC - KV4</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {permittedModules.map((mod) => {
                const Icon = MODULE_ICONS[mod];
                const active = activeModule === mod;
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => navigateToModule(mod)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                      active ? 'bg-white/12 text-white font-semibold' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{MODULE_LABELS[mod]}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <p className="text-sm font-semibold truncate">{user.fullName}</p>
              <p className="text-xs text-slate-300 truncate">{user.role}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-white/10 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-bold text-[#0f2942] whitespace-nowrap hidden sm:inline">
                Hệ thống PCCC - KV4
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-800 truncate">
                {MODULE_LABELS[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {error ? (
            <div className="bg-white border border-red-200 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#dc2626]">{error}</p>
              <button
                type="button"
                onClick={() => void loadData()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2942] rounded-lg"
              >
                Thử tải lại
              </button>
            </div>
          ) : loading && !data ? (
            <LoadingSkeleton />
          ) : data ? (
            <>
              {activeModule === 'dashboard' && canAccessModule(user, 'dashboard') && (
                <DashboardModule
                  data={data}
                  canExport={hasPermission(user, 'dashboard', 'export')}
                  canNavigateFacilities={canAccessModule(user, 'facilities')}
                  onNavigateToFacilities={(preset) => {
                    setFacilityPreset({ ...preset });
                    navigateToModule('facilities');
                  }}
                />
              )}

              {activeModule === 'facilities' && canAccessModule(user, 'facilities') && (
                <FacilitiesModule
                  data={data}
                  preset={facilityPreset}
                  canCreate={hasPermission(user, 'facilities', 'create')}
                  canEdit={hasPermission(user, 'facilities', 'edit')}
                  canExport={hasPermission(user, 'facilities', 'export')}
                  canChangeStatus={hasPermission(user, 'facilities', 'change_status')}
                  canCreateDocument={hasPermission(user, 'documents', 'create')}
                  canCreatePC03={hasPermission(user, 'templates', 'create')}
                  onSaveFacility={handleSaveFacility}
                  onUpdateStatus={handleUpdateFacilityStatus}
                  onQuickCreateDocument={(fac) => {
                    setQuickCreateDocFacilityId(fac.ID_coso);
                    navigateToModule('documents');
                  }}
                  onQuickCreatePC03={(fac) => {
                    setQuickPC03Record(null);
                    setQuickPC03Facility(fac);
                    navigateToModule('templates');
                  }}
                  onOpenPC03={(rec) => {
                    setQuickPC03Facility(null);
                    setQuickPC03Record(rec);
                    navigateToModule('templates');
                  }}
                />
              )}

              {activeModule === 'documents' && canAccessModule(user, 'documents') && (
                <DocumentsModule
                  data={data}
                  currentUserName={user.officerName || user.fullName}
                  initialCreateFacilityId={quickCreateDocFacilityId}
                  onClearInitialCreate={() => setQuickCreateDocFacilityId(null)}
                  canCreate={hasPermission(user, 'documents', 'create')}
                  canEdit={hasPermission(user, 'documents', 'edit')}
                  canExport={hasPermission(user, 'documents', 'export')}
                  onSaveDocument={handleSaveDocument}
                  onDeleteDocument={handleDeleteDocument}
                />
              )}

              {activeModule === 'templates' && canAccessModule(user, 'templates') && (
                <TemplatesModule
                  data={data}
                  currentOfficerName={user.officerName || user.fullName}
                  initialPC03Record={quickPC03Record}
                  initialFacilityForPC03={quickPC03Facility}
                  onClearInitialIntent={() => {
                    setQuickPC03Record(null);
                    setQuickPC03Facility(null);
                  }}
                  canCreate={hasPermission(user, 'templates', 'create')}
                  canEdit={hasPermission(user, 'templates', 'edit')}
                  canExport={hasPermission(user, 'templates', 'export')}
                  onSavePC03={handleSavePC03}
                  onExportPC03={handleExportPC03}
                />
              )}

              {activeModule === 'catalogs' && canAccessModule(user, 'catalogs') && (
                <CatalogsModule
                  data={data}
                  canCreate={hasPermission(user, 'catalogs', 'create')}
                  canEdit={hasPermission(user, 'catalogs', 'edit')}
                  onManageCatalog={handleManageCatalog}
                />
              )}

              {activeModule === 'admin' && canAccessModule(user, 'admin') && (
                <AdminModule
                  users={data.users}
                  currentUserId={user.id}
                  canCreate={hasPermission(user, 'admin', 'create')}
                  canEdit={hasPermission(user, 'admin', 'edit')}
                  onManageUsers={handleManageUsers}
                  onResetMockData={handleResetMockData}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Requested small corner Mock Mode indicator when VITE_GAS_API_URL is empty */}
      {IS_MOCK_MODE && (
        <div
          className="fixed bottom-3 left-3 z-40 px-2.5 py-1 text-[11px] font-medium bg-[#0f2942]/92 text-slate-100 border border-white/15 rounded-md shadow-sm no-print"
          title="VITE_GAS_API_URL đang để trống - Ứng dụng chạy dữ liệu mẫu lưu cục bộ"
        >
          Chế độ dữ liệu mẫu
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
