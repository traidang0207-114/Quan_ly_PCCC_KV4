import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
} from 'lucide-react';
import {
  BootstrapData,
  FacilityNavigationPreset,
  FacilityRecord,
  PC03Record,
  QuickFacilityFilter,
} from '../../types/pccc';
import { buildFacilityAddress, maskPhoneNumber, todayISO } from '../../utils/format';
import { FacilityDetailDrawer } from './FacilityDetailDrawer';
import { FacilityFormModal } from './FacilityFormModal';
import { FacilityStatusModal } from './FacilityStatusModal';
import { useToast } from '../../components/ToastProvider';

interface FacilitiesModuleProps {
  data: BootstrapData;
  preset: FacilityNavigationPreset | null;
  canCreate: boolean;
  canEdit: boolean;
  canExport: boolean;
  canChangeStatus: boolean;
  canCreateDocument: boolean;
  canCreatePC03: boolean;
  onSaveFacility: (facility: FacilityRecord, isNew: boolean) => Promise<void>;
  onUpdateStatus: (payload: {
    ID_coso: string;
    'Số lưu trữ': string;
    'Ngày kết thúc hồ sơ': string;
    ghiChu: string;
  }) => Promise<void>;
  onQuickCreateDocument: (facility: FacilityRecord) => void;
  onQuickCreatePC03: (facility: FacilityRecord) => void;
  onOpenPC03: (record: PC03Record) => void;
}

const QUICK_FILTERS: { id: QuickFacilityFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unidentified', label: 'Chưa định danh' },
  { id: 'missing_profile', label: 'Thiếu số hồ sơ' },
  { id: 'no_pc03', label: 'Chưa có BBKT' },
  { id: 'not_digitized', label: 'Chưa số hóa' },
  { id: 'no_documents', label: 'Chưa có tài liệu' },
  { id: 'ceased', label: 'Ngưng hoạt động' },
  { id: 'ceased_missing_archive', label: 'Ngưng HĐ thiếu lưu trữ' },
];

const PAGE_SIZE = 10;

export function FacilitiesModule({
  data,
  preset,
  canCreate,
  canEdit,
  canExport,
  canChangeStatus,
  canCreateDocument,
  canCreatePC03,
  onSaveFacility,
  onUpdateStatus,
  onQuickCreateDocument,
  onQuickCreatePC03,
  onOpenPC03,
}: FacilitiesModuleProps) {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFacilityFilter>('all');
  const [phuongFilter, setPhuongFilter] = useState('all');
  const [donViFilter, setDonViFilter] = useState('all');
  const [canBoFilter, setCanBoFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [selectedFacility, setSelectedFacility] = useState<FacilityRecord | null>(null);
  const [editingFacility, setEditingFacility] = useState<FacilityRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<FacilityRecord | null>(null);
  const [saving, setSaving] = useState(false);

  // Apply preset from Dashboard KPI click
  useEffect(() => {
    if (!preset) return;
    setQuickFilter(preset.quickFilter || 'all');
    setPhuongFilter(preset.phuong || 'all');
    setDonViFilter(preset.donVi || 'all');
    setCanBoFilter(preset.canBo || 'all');
    setSearch(preset.search || '');
    setPage(1);
  }, [preset]);

  const docsByFacility = useMemo(() => {
    const map = new Map<string, typeof data.HS_quanly>();
    for (const d of data.HS_quanly) {
      const list = map.get(d.ID_coso) || [];
      list.push(d);
      map.set(d.ID_coso, list);
    }
    return map;
  }, [data.HS_quanly]);

  const pc03ByFacility = useMemo(() => {
    const map = new Map<string, PC03Record[]>();
    for (const p of data.PC03_MailMerge) {
      const list = map.get(p.ID_coso) || [];
      list.push(p);
      map.set(p.ID_coso, list);
    }
    return map;
  }, [data.PC03_MailMerge]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.DS_coso.filter((f) => {
      if (phuongFilter !== 'all' && f['Tên phường'] !== phuongFilter) return false;
      if (donViFilter !== 'all' && f['Đơn vị quản lý'] !== donViFilter) return false;
      if (canBoFilter !== 'all' && f['Cán bộ quản lý'] !== canBoFilter) return false;

      if (q) {
        const hay = [
          f.ID_coso,
          f['Tên cơ sở'],
          f['Số nhà'],
          f['Tên đường'],
          f['Số hồ sơ'],
          f['Số tài khoản'],
          f['Họ, tên người đứng đầu cơ sở, người đại diện pháp luật'],
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const isDup = f['Phân loại quản lý'] === 'Cơ sở bị trùng, không tính';
      const isCeased = f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể';
      const isActive = !isDup && !isCeased;
      const fDocs = docsByFacility.get(f.ID_coso) || [];
      const fPc03 = pc03ByFacility.get(f.ID_coso) || [];

      switch (quickFilter) {
        case 'unidentified':
          return !isDup && !String(f['Số tài khoản'] || '').trim();
        case 'missing_profile':
          return (
            isActive &&
            (!String(f['Số hồ sơ'] || '').trim() || !String(f['Ngày lập hồ sơ'] || '').trim())
          );
        case 'ceased':
          return isCeased;
        case 'ceased_missing_archive':
          return (
            isCeased &&
            (!String(f['Số lưu trữ'] || '').trim() ||
              !String(f['Ngày kết thúc hồ sơ'] || '').trim())
          );
        case 'no_documents':
          return f['Phân loại quản lý'] === 'Cơ sở đã có hồ sơ quản lý' && fDocs.length === 0;
        case 'no_pc03':
          return isActive && fPc03.length === 0;
        case 'not_digitized':
          return (
            isActive &&
            (fDocs.length === 0 || fDocs.some((d) => !String(d['File lưu'] || '').trim()))
          );
        case 'active_managed':
          return f['Phân loại quản lý'] === 'Cơ sở đã có hồ sơ quản lý';
        case 'ubnd_ward':
          return f['Phân loại quản lý'] === 'Cơ sở thuộc UBND phường quản lý';
        case 'duplicate':
          return isDup;
        default:
          return true;
      }
    });
  }, [
    data.DS_coso,
    search,
    quickFilter,
    phuongFilter,
    donViFilter,
    canBoFilter,
    docsByFacility,
    pc03ByFacility,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredList.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Sync selected facility with latest data
  const activeDrawerFacility = useMemo(() => {
    if (!selectedFacility) return null;
    return data.DS_coso.find((f) => f.ID_coso === selectedFacility.ID_coso) || null;
  }, [selectedFacility, data.DS_coso]);

  const handleSave = async (facility: FacilityRecord, isNew: boolean) => {
    setSaving(true);
    try {
      await onSaveFacility(facility, isNew);
      setFormOpen(false);
      setEditingFacility(null);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCease = async (payload: {
    ID_coso: string;
    'Số lưu trữ': string;
    'Ngày kết thúc hồ sơ': string;
    ghiChu: string;
  }) => {
    setSaving(true);
    try {
      await onUpdateStatus(payload);
      setStatusTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const handleExportFacilities = () => {
    const rows = filteredList.map((f, idx) => ({
      STT: idx + 1,
      ...f,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'DS_coso');
    XLSX.writeFile(wb, `DS_coso_KV4_${todayISO()}.xlsx`);
    showToast('Đã xuất danh sách cơ sở Excel', 'success', `${filteredList.length} cơ sở được xuất.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Quản lý cơ sở (DS_coso)
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Hiển thị {filteredList.length} / {data.DS_coso.length} cơ sở trên địa bàn KV4.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {canExport && (
            <button
              type="button"
              onClick={handleExportFacilities}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Xuất Excel</span>
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingFacility(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm cơ sở mới</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên cơ sở, số nhà, đường, số HS, số TK, người đại diện..."
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={phuongFilter}
              onChange={(e) => {
                setPhuongFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả phường</option>
              <option value="Xóm Chiếu">P. Xóm Chiếu</option>
              <option value="Khánh Hội">P. Khánh Hội</option>
              <option value="Vĩnh Hội">P. Vĩnh Hội</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={donViFilter}
              onChange={(e) => {
                setDonViFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả đơn vị quản lý</option>
              <option value="Đội CC&CNCH KV4">Đội CC&amp;CNCH KV4</option>
              <option value="UBND P. Xóm Chiếu">UBND P. Xóm Chiếu</option>
              <option value="UBND P. Khánh Hội">UBND P. Khánh Hội</option>
              <option value="UBND P. Vĩnh Hội">UBND P. Vĩnh Hội</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={canBoFilter}
              onChange={(e) => {
                setCanBoFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả CBKT</option>
              {data.CBKT.map((cb) => (
                <option key={cb.ID_CBKT} value={cb['Tên CBKT']}>
                  {cb['Tên CBKT']}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Quick Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {QUICK_FILTERS.map((item) => {
            const active = quickFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuickFilter(item.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0f2942] text-white border-[#0f2942]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Không tìm thấy cơ sở phù hợp điều kiện lọc
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Thử thay đổi từ khóa tìm kiếm hoặc chuyển về chế độ xem Tất cả.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setQuickFilter('all');
                setPhuongFilter('all');
                setDonViFilter('all');
                setCanBoFilter('all');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-[#0f2942] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Xóa điều kiện lọc
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Cơ sở &amp; Địa chỉ</th>
                    <th className="py-3 px-4">Số HS · Định danh</th>
                    <th className="py-3 px-4">Đơn vị · CBKT</th>
                    <th className="py-3 px-4">Đại diện PL</th>
                    <th className="py-3 px-4">Trạng thái &amp; Tiến độ</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((f) => {
                    const fDocs = docsByFacility.get(f.ID_coso) || [];
                    const fPc03 = pc03ByFacility.get(f.ID_coso) || [];
                    const isCeased =
                      f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể';
                    const isDup = f['Phân loại quản lý'] === 'Cơ sở bị trùng, không tính';

                    return (
                      <tr
                        key={f.ID_coso}
                        className="hover:bg-slate-50/80 transition-colors align-top"
                      >
                        <td className="py-3 px-4 max-w-xs">
                          <button
                            type="button"
                            onClick={() => setSelectedFacility(f)}
                            className="text-left font-semibold text-slate-900 hover:text-[#0f2942] hover:underline leading-snug"
                          >
                            {f['Tên cơ sở']}
                          </button>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                            {buildFacilityAddress(f)}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {f['Phân loại cấp quản lý']} · {f['Lĩnh vực hoạt động']}
                          </p>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums">
                          <p className="font-semibold text-slate-800">{f.ID_coso}</p>
                          <p className="mt-0.5 text-slate-600">
                            HS:{' '}
                            {f['Số hồ sơ'] ? (
                              f['Số hồ sơ']
                            ) : (
                              <span className="text-[#dc2626] font-sans font-medium">Thiếu số</span>
                            )}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            TK:{' '}
                            {f['Số tài khoản'] ? (
                              f['Số tài khoản']
                            ) : (
                              <span className="text-[#ea580c] font-sans font-medium">
                                Chưa định danh
                              </span>
                            )}
                          </p>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap text-xs">
                          <p className="font-medium text-slate-800">{f['Đơn vị quản lý']}</p>
                          <p className="text-slate-500 mt-0.5">P. {f['Tên phường']}</p>
                          <p className="text-slate-600 mt-0.5">{f['Cán bộ quản lý'] || '—'}</p>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap text-xs">
                          <p className="font-medium text-slate-800">
                            {f['Họ, tên người đứng đầu cơ sở, người đại diện pháp luật'] || '—'}
                          </p>
                          <p className="font-mono text-slate-500 mt-0.5 tabular-nums">
                            {maskPhoneNumber(
                              f['Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật']
                            )}
                          </p>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap text-xs">
                          <p
                            className={`font-semibold ${
                              isCeased
                                ? 'text-amber-700'
                                : isDup
                                  ? 'text-slate-400'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {f['Phân loại quản lý']}
                          </p>
                          <p className="text-slate-500 mt-0.5 tabular-nums">
                            {fDocs.length} tài liệu · {fPc03.length} BBKT PC03
                          </p>
                          {isCeased && !f['Số lưu trữ'] && (
                            <p className="text-[#dc2626] font-medium mt-0.5">Thiếu số lưu trữ</p>
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedFacility(f)}
                              title="Xem chi tiết cơ sở"
                              className="p-2 text-slate-600 hover:text-[#0f2942] hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingFacility(f);
                                  setFormOpen(true);
                                }}
                                title="Chỉnh sửa cơ sở"
                                className="p-2 text-slate-600 hover:text-[#0f2942] hover:bg-slate-100 rounded-lg transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {canChangeStatus && !isCeased && !isDup && (
                              <button
                                type="button"
                                onClick={() => setStatusTarget(f)}
                                title="Chuyển ngưng hoạt động / giải thể"
                                className="p-2 text-amber-700 hover:text-[#dc2626] hover:bg-amber-50 rounded-lg transition-colors"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <span>
                Trang <strong>{currentPage}</strong> / {totalPages} · Tổng{' '}
                <strong>{filteredList.length}</strong> cơ sở
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modals & Drawer */}
      <FacilityDetailDrawer
        facility={activeDrawerFacility}
        documents={activeDrawerFacility ? docsByFacility.get(activeDrawerFacility.ID_coso) || [] : []}
        pc03List={activeDrawerFacility ? pc03ByFacility.get(activeDrawerFacility.ID_coso) || [] : []}
        canEditFacility={canEdit}
        canChangeStatus={canChangeStatus}
        canCreateDocument={canCreateDocument}
        canCreatePC03={canCreatePC03}
        onClose={() => setSelectedFacility(null)}
        onEdit={(f) => {
          setEditingFacility(f);
          setFormOpen(true);
        }}
        onCeaseStatus={(f) => setStatusTarget(f)}
        onQuickCreateDocument={(f) => {
          setSelectedFacility(null);
          onQuickCreateDocument(f);
        }}
        onQuickCreatePC03={(f) => {
          setSelectedFacility(null);
          onQuickCreatePC03(f);
        }}
        onOpenPC03={(rec) => {
          setSelectedFacility(null);
          onOpenPC03(rec);
        }}
      />

      <FacilityFormModal
        open={formOpen}
        initialFacility={editingFacility}
        data={data}
        saving={saving}
        onClose={() => {
          setFormOpen(false);
          setEditingFacility(null);
        }}
        onSave={handleSave}
      />

      <FacilityStatusModal
        facility={statusTarget}
        saving={saving}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmCease}
      />
    </div>
  );
}
