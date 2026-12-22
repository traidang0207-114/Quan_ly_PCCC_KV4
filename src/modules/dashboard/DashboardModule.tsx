import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Building2,
  ClipboardX,
  Download,
  FileWarning,
  Filter,
  FolderX,
  RotateCcw,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BootstrapData,
  FacilityNavigationPreset,
  QuickFacilityFilter,
} from '../../types/pccc';
import { daysUntil, formatDateVN, formatNumber, formatVND } from '../../utils/format';
import { exportPC07ExcelReport } from './exportExcelReport';
import { useToast } from '../../components/ToastProvider';

interface DashboardModuleProps {
  data: BootstrapData;
  canExport: boolean;
  canNavigateFacilities: boolean;
  onNavigateToFacilities: (preset: FacilityNavigationPreset) => void;
}

type TimeRangeFilter = 'all' | 'month' | 'quarter' | 'year_2026' | 'year_2025';

const PIE_COLORS = ['#0f2942', '#ea580c', '#64748b'];

function matchesDateRange(dateStr: string | undefined, range: TimeRangeFilter): boolean {
  if (range === 'all') return true;
  if (!dateStr) return false;
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return false;

  const now = new Date();
  if (range === 'year_2026') return dt.getFullYear() === 2026;
  if (range === 'year_2025') return dt.getFullYear() === 2025;
  if (range === 'month') {
    return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth();
  }
  if (range === 'quarter') {
    const qNow = Math.floor(now.getMonth() / 3);
    const qDt = Math.floor(dt.getMonth() / 3);
    return dt.getFullYear() === now.getFullYear() && qDt === qNow;
  }
  return true;
}

export function DashboardModule({
  data,
  canExport,
  canNavigateFacilities,
  onNavigateToFacilities,
}: DashboardModuleProps) {
  const { showToast } = useToast();

  const [phuong, setPhuong] = useState('all');
  const [donVi, setDonVi] = useState('all');
  const [canBo, setCanBo] = useState('all');
  const [linhVuc, setLinhVuc] = useState('all');
  const [capQuanLy, setCapQuanLy] = useState('all');
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('all');
  const [bhcnWindow, setBhcnWindow] = useState<30 | 60 | 90>(60);
  const [geoChartMode, setGeoChartMode] = useState<'phuong' | 'donVi'>('phuong');

  const filteredFacilities = useMemo(() => {
    return data.DS_coso.filter((f) => {
      if (phuong !== 'all' && f['Tên phường'] !== phuong) return false;
      if (donVi !== 'all' && f['Đơn vị quản lý'] !== donVi) return false;
      if (canBo !== 'all' && f['Cán bộ quản lý'] !== canBo) return false;
      if (linhVuc !== 'all' && f['Lĩnh vực hoạt động'] !== linhVuc) return false;
      if (capQuanLy !== 'all' && f['Phân loại cấp quản lý'] !== capQuanLy) return false;
      return true;
    });
  }, [data.DS_coso, phuong, donVi, canBo, linhVuc, capQuanLy]);

  const filteredFacilityIds = useMemo(
    () => new Set(filteredFacilities.map((f) => f.ID_coso)),
    [filteredFacilities]
  );

  const filteredDocuments = useMemo(() => {
    return data.HS_quanly.filter((d) => {
      if (!filteredFacilityIds.has(d.ID_coso)) return false;
      if (timeRange !== 'all' && !matchesDateRange(d['Ngày ban hành'], timeRange)) return false;
      return true;
    });
  }, [data.HS_quanly, filteredFacilityIds, timeRange]);

  const filteredPC03 = useMemo(() => {
    return data.PC03_MailMerge.filter((p) => {
      if (!filteredFacilityIds.has(p.ID_coso)) return false;
      if (timeRange !== 'all') {
        const isoDate = `${p.Nam_KT}-${String(p.Thang_KT).padStart(2, '0')}-${String(p.Ngay_KT).padStart(2, '0')}`;
        if (!matchesDateRange(isoDate, timeRange)) return false;
      }
      return true;
    });
  }, [data.PC03_MailMerge, filteredFacilityIds, timeRange]);

  // All documents belonging to filtered facilities (independent of time range for completeness checks)
  const allDocsByFacility = useMemo(() => {
    const map = new Map<string, typeof data.HS_quanly>();
    for (const d of data.HS_quanly) {
      if (!filteredFacilityIds.has(d.ID_coso)) continue;
      const arr = map.get(d.ID_coso) || [];
      arr.push(d);
      map.set(d.ID_coso, arr);
    }
    return map;
  }, [data.HS_quanly, filteredFacilityIds]);

  const pc03FacilitySet = useMemo(() => {
    return new Set(filteredPC03.map((p) => p.ID_coso));
  }, [filteredPC03]);

  // KPI calculations
  const metrics = useMemo(() => {
    const daCoHoSo = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] === 'Cơ sở đã có hồ sơ quản lý'
    );
    const ngungHoatDong = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể'
    );
    const ubndPhuong = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] === 'Cơ sở thuộc UBND phường quản lý'
    );
    const biTrung = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] === 'Cơ sở bị trùng, không tính'
    );

    const hopLe = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
    );
    const dangHoatDong = hopLe.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở ngưng hoạt động, giải thể'
    );

    const chuaDinhDanh = hopLe.filter((f) => !String(f['Số tài khoản'] || '').trim());
    const thieuHoSo = dangHoatDong.filter(
      (f) => !String(f['Số hồ sơ'] || '').trim() || !String(f['Ngày lập hồ sơ'] || '').trim()
    );
    const ngungThieuLuuTru = ngungHoatDong.filter(
      (f) => !String(f['Số lưu trữ'] || '').trim() || !String(f['Ngày kết thúc hồ sơ'] || '').trim()
    );
    const coHoSoChuaCoTaiLieu = daCoHoSo.filter(
      (f) => (allDocsByFacility.get(f.ID_coso) || []).length === 0
    );
    const chuaCoPC03 = dangHoatDong.filter((f) => !pc03FacilitySet.has(f.ID_coso));
    const chuaSoHoa = dangHoatDong.filter((f) => {
      const docs = allDocsByFacility.get(f.ID_coso) || [];
      return docs.length === 0 || docs.some((d) => !String(d['File lưu'] || '').trim());
    });

    const dienThamDuyet = hopLe.filter(
      (f) => f['Thuộc diện thẩm duyệt, thẩm định về PCCC'] === 'Có'
    ).length;
    const dienBHCNBB = hopLe.filter(
      (f) => f['Thuộc diện mua bảo hiểm cháy, nổ bắt buộc'] === 'Có'
    ).length;
    const truoc2001 = hopLe.filter(
      (f) => f['Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001'] === 'Có'
    ).length;
    const tonTaiTruoc2025 = hopLe.filter(
      (f) =>
        f[
          'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025'
        ] === 'Có'
    ).length;

    const tongTienPhat = filteredDocuments.reduce((sum, doc) => {
      const amt = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0);

    const soQuyetDinhPhat = filteredDocuments.filter((doc) => {
      const amt = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));
      return Number.isFinite(amt) && amt > 0;
    }).length;

    return {
      tongHopLe: hopLe.length,
      dangHoatDong: dangHoatDong.length,
      daCoHoSo: daCoHoSo.length,
      ngungHoatDong: ngungHoatDong.length,
      ubndPhuong: ubndPhuong.length,
      biTrung: biTrung.length,
      chuaDinhDanh: chuaDinhDanh.length,
      thieuHoSo: thieuHoSo.length,
      ngungThieuLuuTru: ngungThieuLuuTru.length,
      coHoSoChuaCoTaiLieu: coHoSoChuaCoTaiLieu.length,
      chuaCoPC03: chuaCoPC03.length,
      chuaSoHoa: chuaSoHoa.length,
      dienThamDuyet,
      dienBHCNBB,
      truoc2001,
      tonTaiTruoc2025,
      tongTienPhat,
      soQuyetDinhPhat,
    };
  }, [filteredFacilities, allDocsByFacility, pc03FacilitySet, filteredDocuments]);

  // Chart 1: Phân loại cấp quản lý
  const levelChartData = useMemo(() => {
    const valid = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
    );
    const counts = [
      {
        name: 'Nhóm 1 - Phụ lục II',
        value: valid.filter((f) => f['Phân loại cấp quản lý'] === 'Nhóm 1 - Phụ lục II').length,
      },
      {
        name: 'Nhóm 2 - Phụ lục II',
        value: valid.filter((f) => f['Phân loại cấp quản lý'] === 'Nhóm 2 - Phụ lục II').length,
      },
      {
        name: 'Ngoài Phụ lục II',
        value: valid.filter(
          (f) => f['Phân loại cấp quản lý'] === 'Ngoài Phụ lục II (UBND cấp xã quản lý)'
        ).length,
      },
    ];
    return counts;
  }, [filteredFacilities]);

  // Chart 2: Theo phường / đơn vị quản lý
  const geoChartData = useMemo(() => {
    const valid = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
    );
    const map = new Map<string, { label: string; dangHD: number; ngungHD: number }>();
    for (const f of valid) {
      const key = geoChartMode === 'phuong' ? `P. ${f['Tên phường']}` : f['Đơn vị quản lý'];
      if (!map.has(key)) map.set(key, { label: key, dangHD: 0, ngungHD: 0 });
      const entry = map.get(key)!;
      if (f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể') entry.ngungHD += 1;
      else entry.dangHD += 1;
    }
    return Array.from(map.values());
  }, [filteredFacilities, geoChartMode]);

  // Chart 3: Top 10 lĩnh vực hoạt động
  const fieldChartData = useMemo(() => {
    const valid = filteredFacilities.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
    );
    const map = new Map<string, number>();
    for (const f of valid) {
      const key = f['Lĩnh vực hoạt động'] || 'Khác';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name: name.length > 32 ? `${name.slice(0, 32)}…` : name,
        fullName: name,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredFacilities]);

  // Chart 4: Tiến độ kiểm tra PC03 & số hóa hồ sơ theo Cán bộ quản lý
  const officerProgressData = useMemo(() => {
    const active = filteredFacilities.filter(
      (f) =>
        f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính' &&
        f['Phân loại quản lý'] !== 'Cơ sở ngưng hoạt động, giải thể'
    );
    const map = new Map<
      string,
      { canBo: string; tongCS: number; daPC03: number; daSoHoa: number }
    >();
    for (const f of active) {
      const officer = f['Cán bộ quản lý'] || 'Chưa phân công';
      if (!map.has(officer)) {
        map.set(officer, { canBo: officer, tongCS: 0, daPC03: 0, daSoHoa: 0 });
      }
      const row = map.get(officer)!;
      row.tongCS += 1;
      if (pc03FacilitySet.has(f.ID_coso)) row.daPC03 += 1;
      const docs = allDocsByFacility.get(f.ID_coso) || [];
      if (docs.length > 0 && docs.every((d) => String(d['File lưu'] || '').trim().length > 0)) {
        row.daSoHoa += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.tongCS - a.tongCS);
  }, [filteredFacilities, pc03FacilitySet, allDocsByFacility]);

  // BHCNBB expiring in 30 / 60 / 90 days
  const expiringInsuranceList = useMemo(() => {
    const facilityById = new Map(data.DS_coso.map((f) => [f.ID_coso, f]));
    return data.HS_quanly
      .filter((doc) => {
        if (!filteredFacilityIds.has(doc.ID_coso)) return false;
        const isBHCN =
          doc['Loại văn bản'].toLowerCase().includes('bảo hiểm') ||
          doc['Tên văn bản'].toLowerCase().includes('bảo hiểm');
        if (!isBHCN || !doc['Ngày đến hạn']) return false;
        const remain = daysUntil(doc['Ngày đến hạn']);
        return remain !== null && remain >= -15 && remain <= bhcnWindow;
      })
      .map((doc) => ({
        doc,
        facility: facilityById.get(doc.ID_coso),
        remainingDays: daysUntil(doc['Ngày đến hạn']) ?? 0,
      }))
      .sort((a, b) => a.remainingDays - b.remainingDays);
  }, [data.HS_quanly, data.DS_coso, filteredFacilityIds, bhcnWindow]);

  const jumpToList = (quickFilter: QuickFacilityFilter) => {
    if (!canNavigateFacilities) return;
    onNavigateToFacilities({
      quickFilter,
      phuong: phuong === 'all' ? undefined : phuong,
      donVi: donVi === 'all' ? undefined : donVi,
      canBo: canBo === 'all' ? undefined : canBo,
      linhVuc: linhVuc === 'all' ? undefined : linhVuc,
      capQuanLy: capQuanLy === 'all' ? undefined : capQuanLy,
    });
  };

  const handleResetFilters = () => {
    setPhuong('all');
    setDonVi('all');
    setCanBo('all');
    setLinhVuc('all');
    setCapQuanLy('all');
    setTimeRange('all');
  };

  const handleExportExcel = () => {
    const summaryParts = [
      phuong !== 'all' ? `Phường: ${phuong}` : 'Tất cả phường',
      donVi !== 'all' ? `Đơn vị: ${donVi}` : 'Tất cả đơn vị',
      canBo !== 'all' ? `CBKT: ${canBo}` : 'Tất cả cán bộ',
    ];
    exportPC07ExcelReport({
      facilities: filteredFacilities,
      documents: filteredDocuments,
      pc03Records: filteredPC03,
      filterSummary: summaryParts.join(' | '),
    });
    showToast(
      'Đã xuất báo cáo Excel PC07',
      'success',
      'File gồm 5 sheet tổng hợp và danh sách rà soát đã được tải xuống.'
    );
  };

  const hasActiveFilters =
    phuong !== 'all' ||
    donVi !== 'all' ||
    canBo !== 'all' ||
    linhVuc !== 'all' ||
    capQuanLy !== 'all' ||
    timeRange !== 'all';

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Tổng quan &amp; Thống kê thời gian thực
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Số liệu tự động tổng hợp trực tiếp từ danh sách cơ sở, hồ sơ quản lý và biên bản PC03.
          </p>
        </div>

        {canExport && (
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Xuất báo cáo Excel PC07 (.xlsx)</span>
          </button>
        )}
      </div>

      {/* Multi-dimensional Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Filter className="w-4 h-4 text-[#0f2942]" />
            <span>Bộ lọc đa chiều</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#dc2626] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Tên phường</label>
            <select
              value={phuong}
              onChange={(e) => setPhuong(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả 3 phường</option>
              <option value="Xóm Chiếu">P. Xóm Chiếu</option>
              <option value="Khánh Hội">P. Khánh Hội</option>
              <option value="Vĩnh Hội">P. Vĩnh Hội</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Đơn vị quản lý</label>
            <select
              value={donVi}
              onChange={(e) => setDonVi(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả đơn vị</option>
              <option value="Đội CC&CNCH KV4">Đội CC&amp;CNCH KV4</option>
              <option value="UBND P. Xóm Chiếu">UBND P. Xóm Chiếu</option>
              <option value="UBND P. Khánh Hội">UBND P. Khánh Hội</option>
              <option value="UBND P. Vĩnh Hội">UBND P. Vĩnh Hội</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Cán bộ quản lý</label>
            <select
              value={canBo}
              onChange={(e) => setCanBo(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả cán bộ</option>
              {data.CBKT.map((cb) => (
                <option key={cb.ID_CBKT} value={cb['Tên CBKT']}>
                  {cb['Tên CBKT']}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Lĩnh vực hoạt động
            </label>
            <select
              value={linhVuc}
              onChange={(e) => setLinhVuc(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả lĩnh vực</option>
              {data.linhvuc_data.map((lv) => (
                <option key={lv.ID_linhvuc} value={lv['Lĩnh vực hoạt động']}>
                  {lv['Lĩnh vực hoạt động']}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Phân loại cấp quản lý
            </label>
            <select
              value={capQuanLy}
              onChange={(e) => setCapQuanLy(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Tất cả cấp quản lý</option>
              <option value="Nhóm 1 - Phụ lục II">Nhóm 1 - Phụ lục II</option>
              <option value="Nhóm 2 - Phụ lục II">Nhóm 2 - Phụ lục II</option>
              <option value="Ngoài Phụ lục II (UBND cấp xã quản lý)">Ngoài Phụ lục II</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Kỳ thống kê văn bản
            </label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRangeFilter)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            >
              <option value="all">Toàn thời gian</option>
              <option value="month">Tháng hiện tại</option>
              <option value="quarter">Quý hiện tại</option>
              <option value="year_2026">Năm 2026</option>
              <option value="year_2025">Năm 2025</option>
            </select>
          </div>
        </div>
      </section>

      {/* 6 Interactive KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* KPI 1 */}
        <div
          onClick={() => jumpToList('all')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
            canNavigateFacilities ? 'cursor-pointer hover:border-[#0f2942]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng cơ sở đang quản lý</p>
              <p className="text-3xl font-bold text-[#0f2942] mt-1 tabular-nums">
                {formatNumber(metrics.tongHopLe)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#0f2942]/8 text-[#0f2942] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              Đã có hồ sơ: <strong className="text-slate-900">{metrics.daCoHoSo}</strong>
            </span>
            <span>
              UBND phường: <strong className="text-slate-900">{metrics.ubndPhuong}</strong>
            </span>
            <span>
              Ngưng HĐ/GT: <strong className="text-amber-700">{metrics.ngungHoatDong}</strong>
            </span>
            <span>
              Trùng (loại): <strong className="text-slate-500">{metrics.biTrung}</strong>
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div
          onClick={() => jumpToList('unidentified')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
            canNavigateFacilities ? 'cursor-pointer hover:border-[#ea580c]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Cơ sở chưa định danh (Số tài khoản trống)
              </p>
              <p className="text-3xl font-bold text-[#ea580c] mt-1 tabular-nums">
                {formatNumber(metrics.chuaDinhDanh)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-50 text-[#ea580c] flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Cần cấp mã định danh trên phần mềm CSDL PCCC quốc gia.
            {canNavigateFacilities && (
              <span className="text-[#0f2942] font-medium ml-1">Xem danh sách →</span>
            )}
          </p>
        </div>

        {/* KPI 3 */}
        <div
          onClick={() => jumpToList('missing_profile')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
            canNavigateFacilities ? 'cursor-pointer hover:border-[#dc2626]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Hoạt động nhưng thiếu Số HS / Ngày lập
              </p>
              <p className="text-3xl font-bold text-[#dc2626] mt-1 tabular-nums">
                {formatNumber(metrics.thieuHoSo)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-50 text-[#dc2626] flex items-center justify-center shrink-0">
              <FileWarning className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Cơ sở đang hoạt động thiếu thông tin hồ sơ quản lý cơ bản.
            {canNavigateFacilities && (
              <span className="text-[#0f2942] font-medium ml-1">Rà soát ngay →</span>
            )}
          </p>
        </div>

        {/* KPI 4 */}
        <div
          onClick={() => jumpToList('ceased_missing_archive')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
            canNavigateFacilities ? 'cursor-pointer hover:border-amber-600' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Ngưng HĐ thiếu Số lưu trữ / Ngày kết thúc
              </p>
              <p className="text-3xl font-bold text-amber-700 mt-1 tabular-nums">
                {formatNumber(metrics.ngungThieuLuuTru)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Đã ngưng hoạt động hoặc giải thể nhưng chưa hoàn tất thủ tục nộp lưu.
            {canNavigateFacilities && (
              <span className="text-[#0f2942] font-medium ml-1">Bổ sung →</span>
            )}
          </p>
        </div>

        {/* KPI 5 */}
        <div
          onClick={() => jumpToList('no_documents')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
            canNavigateFacilities ? 'cursor-pointer hover:border-[#0f2942]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Có hồ sơ quản lý nhưng chưa có tài liệu
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                {formatNumber(metrics.coHoSoChuaCoTaiLieu)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <FolderX className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Thuộc diện đã có hồ sơ nhưng chưa ghi nhận đầu văn bản trong HS_quanly.
            {canNavigateFacilities && (
              <span className="text-[#0f2942] font-medium ml-1">Cập nhật →</span>
            )}
          </p>
        </div>

        {/* KPI 6 */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Chưa có BBKT PC03 &amp; Chưa số hóa hồ sơ
              </p>
              <div className="flex items-baseline gap-3 mt-1 tabular-nums">
                <button
                  type="button"
                  onClick={() => jumpToList('no_pc03')}
                  disabled={!canNavigateFacilities}
                  className="text-3xl font-bold text-[#dc2626] hover:underline disabled:no-underline"
                  title="Cơ sở chưa có biên bản PC03"
                >
                  {formatNumber(metrics.chuaCoPC03)}
                </button>
                <span className="text-slate-300 text-xl">/</span>
                <button
                  type="button"
                  onClick={() => jumpToList('not_digitized')}
                  disabled={!canNavigateFacilities}
                  className="text-2xl font-bold text-[#ea580c] hover:underline disabled:no-underline"
                  title="Cơ sở chưa số hóa đủ file lưu"
                >
                  {formatNumber(metrics.chuaSoHoa)}
                </button>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-50 text-[#dc2626] flex items-center justify-center shrink-0">
              <ClipboardX className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
            <button
              type="button"
              onClick={() => jumpToList('no_pc03')}
              disabled={!canNavigateFacilities}
              className="hover:text-[#0f2942] font-medium disabled:cursor-default"
            >
              Chưa PC03: {metrics.chuaCoPC03} CS
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => jumpToList('not_digitized')}
              disabled={!canNavigateFacilities}
              className="hover:text-[#0f2942] font-medium disabled:cursor-default"
            >
              Chưa số hóa: {metrics.chuaSoHoa} CS
            </button>
          </div>
        </div>
      </section>

      {/* Thematic & Financial Alert Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-4 h-4 text-[#dc2626]" />
            <h2 className="text-base font-bold text-slate-900">
              Cảnh báo chuyên đề trọng điểm PCCC
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            <div className="pt-2 sm:pt-0">
              <p className="text-xs text-slate-500">Diện thẩm duyệt PCCC</p>
              <p className="text-2xl font-bold text-[#0f2942] mt-1 tabular-nums">
                {formatNumber(metrics.dienThamDuyet)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">cơ sở</p>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <p className="text-xs text-slate-500">Diện mua BHCNBB</p>
              <p className="text-2xl font-bold text-[#0f2942] mt-1 tabular-nums">
                {formatNumber(metrics.dienBHCNBB)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">cơ sở</p>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <p className="text-xs text-slate-500">Trước Luật PCCC 2001</p>
              <p className="text-2xl font-bold text-[#ea580c] mt-1 tabular-nums">
                {formatNumber(metrics.truoc2001)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">không đảm bảo</p>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <p className="text-xs text-slate-500">Tồn tại trước 01/7/2025</p>
              <p className="text-2xl font-bold text-[#dc2626] mt-1 tabular-nums">
                {formatNumber(metrics.tonTaiTruoc2025)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">không thể khắc phục</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0f2942] text-white rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-300">
              Tổng tiền xử phạt vi phạm hành chính về PCCC
            </p>
            <p className="text-3xl font-bold tracking-tight mt-2 tabular-nums text-white">
              {formatVND(metrics.tongTienPhat)}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-300 tabular-nums">
            <span>Số quyết định XPHC trong kỳ: {metrics.soQuyetDinhPhat} QĐ</span>
            <span>Nguồn: HS_quanly</span>
          </div>
        </div>
      </section>

      {/* Charts Row 1: Cấp quản lý + Phường / Đơn vị */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900">Phân bổ theo cấp quản lý</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhóm 1, Nhóm 2 Phụ lục II và Ngoài Phụ lục II
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={levelChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {levelChartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: unknown) => [`${val} cơ sở`, 'Số lượng']}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  wrapperStyle={{ fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Phân bổ cơ sở theo địa bàn &amp; đơn vị
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Phân tách cơ sở đang hoạt động và cơ sở ngưng hoạt động / giải thể
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setGeoChartMode('phuong')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  geoChartMode === 'phuong'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo Phường
              </button>
              <button
                type="button"
                onClick={() => setGeoChartMode('donVi')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  geoChartMode === 'donVi'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo Đơn vị
              </button>
            </div>
          </div>

          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={geoChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="dangHD"
                  name="Đang hoạt động"
                  fill="#0f2942"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
                <Bar
                  dataKey="ngungHD"
                  name="Ngưng HĐ / Giải thể"
                  fill="#ea580c"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Charts Row 2: Top 10 Lĩnh vực + Tiến độ CBKT */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900">
            Top 10 lĩnh vực hoạt động nhiều cơ sở
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xếp hạng loại hình kinh doanh, sản xuất trọng điểm trên địa bàn
          </p>
          <div className="h-80 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fieldChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={185}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(val: unknown) => [`${val} cơ sở`, 'Số lượng']}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Số cơ sở" fill="#1e3a5f" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900">
            Tiến độ kiểm tra PC03 &amp; số hóa theo Cán bộ quản lý
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Phục vụ giao ban định kỳ và đánh giá khối lượng hoàn thành từng địa bàn
          </p>
          <div className="h-80 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={officerProgressData}
                margin={{ top: 10, right: 16, left: -12, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="canBo"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="tongCS" name="Tổng CS phụ trách" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="daPC03" name="Đã có BBKT PC03" fill="#0f2942" radius={[3, 3, 0, 0]} />
                <Bar dataKey="daSoHoa" name="Đã số hóa đủ" fill="#16a34a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Expiring BHCNBB Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#ea580c] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Giấy chứng nhận bảo hiểm cháy, nổ bắt buộc sắp hết hạn
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tự động quét cột Ngày đến hạn trong HS_quanly để đôn đốc cơ sở tái tục kịp thời.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg self-start">
            {([30, 60, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setBhcnWindow(days)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  bhcnWindow === days
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trong {days} ngày
              </button>
            ))}
          </div>
        </div>

        {expiringInsuranceList.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            Không có giấy chứng nhận BHCNBB nào sắp hết hạn trong vòng {bhcnWindow} ngày tới theo bộ
            lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Cơ sở</th>
                  <th className="py-2.5 px-4">Số GCN / Đơn vị cấp</th>
                  <th className="py-2.5 px-4">Phường · Cán bộ QL</th>
                  <th className="py-2.5 px-4 text-right">Ngày đến hạn</th>
                  <th className="py-2.5 px-4 text-right">Còn lại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expiringInsuranceList.map(({ doc, facility, remainingDays }) => (
                  <tr key={doc.ID_quanly} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {facility?.['Tên cơ sở'] || doc.ID_coso}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">{doc.ID_coso}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{doc['Số văn bản'] || '—'}</p>
                      <p className="text-xs text-slate-500">{doc['Đơn vị ban hành']}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <span>P. {facility?.['Tên phường'] || '—'}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span>{facility?.['Cán bộ quản lý'] || '—'}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatDateVN(doc['Ngày đến hạn'])}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">
                      <span
                        className={
                          remainingDays <= 0
                            ? 'text-[#dc2626]'
                            : remainingDays <= 30
                              ? 'text-[#ea580c]'
                              : 'text-amber-700'
                        }
                      >
                        {remainingDays <= 0
                          ? `Quá hạn ${Math.abs(remainingDays)} ngày`
                          : `Còn ${remainingDays} ngày`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
