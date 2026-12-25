import React, { useMemo, useState } from 'react';
import {
  Building2,
  Droplets,
  ExternalLink,
  FileDown,
  Flame,
  Plus,
  Route,
  Save,
  Trash2,
} from 'lucide-react';
import {
  BootstrapData,
  FacilityRecord,
  HangMucCongTrinhRecord,
  KhaNangLayNuoc,
  LoaiNguonNuoc,
  NguonNuocCCRecord,
  NhomMucPC01,
  PhuongTienHTPCCCRecord,
  SystemGroupKey,
} from '../../types/pccc';
import { api, ExportPC01Result } from '../../services/api';
import { todayISO } from '../../utils/format';

interface FacilityPC01DataPanelProps {
  token: string;
  facility: FacilityRecord;
  data: BootstrapData;
  onFacilityChange: (patch: Partial<FacilityRecord>) => void;
  onSaveFacility?: (facility: FacilityRecord) => Promise<void>;
  onRefreshData?: (patch: {
    Hang_muc_cong_trinh?: HangMucCongTrinhRecord[];
    Phuong_tien_HT_PCCC?: PhuongTienHTPCCCRecord[];
    Nguon_nuoc_CC?: NguonNuocCCRecord[];
  }) => void;
}

const LOAI_NGUON_OPTIONS: { value: LoaiNguonNuoc; label: string }[] = [
  { value: 'Be_chua_nuoc', label: 'Bồn, bể chứa nước' },
  { value: 'Ao_ho_song_suoi', label: 'Ao, hồ, sông, suối...' },
  { value: 'Tru_nuoc_noi_bo', label: 'Trụ cấp nước nội bộ' },
  { value: 'Tru_nuoc_cong_cong', label: 'Trụ cấp nước công cộng' },
];

const KHA_NANG_LAY_NUOC_OPTIONS: { value: KhaNangLayNuoc; label: string }[] = [
  { value: 'Ca_hai', label: 'Xe CC & máy bơm đều lấy được' },
  { value: 'Xe_chua_chay', label: 'Chỉ xe chữa cháy lấy được' },
  { value: 'May_bom_chua_chay', label: 'Chỉ máy bơm CC lấy được' },
  { value: 'Khong_lay_duoc', label: 'Không lấy nước được' },
];

const NHOM_MUC_PC01_OPTIONS: { value: NhomMucPC01; label: string }[] = [
  { value: 'Phuong_tien_ban_dau', label: 'Phương tiện CC ban đầu' },
  { value: 'He_thong_bao_chay', label: 'Hệ thống báo cháy tự động' },
  { value: 'He_thong_chua_chay_tu_dong', label: 'Hệ thống CC tự động' },
  { value: 'He_thong_chua_chay_nuoc', label: 'Hệ thống CC bằng nước' },
  { value: 'Phuong_tien_co_gioi', label: 'Phương tiện CC cơ giới' },
  { value: 'Thoat_nan_su_co', label: 'Chiếu sáng sự cố & thoát nạn' },
  { value: 'Dien_PCCC', label: 'Hệ thống điện phục vụ PCCC' },
  { value: 'Truyen_tin_bao_chay', label: 'Thiết bị truyền tin báo cháy' },
];

const MA_NHOM_HT_OPTIONS: { value: SystemGroupKey; label: string }[] = [
  { value: 'vach_tuong', label: 'Họng nước vách tường' },
  { value: 'bao_chay', label: 'Báo cháy tự động' },
  { value: 'sprinkler', label: 'Chữa cháy nước (Sprinkler)' },
  { value: 'chua_chay_bot', label: 'Chữa cháy bọt (Foam)' },
  { value: 'chua_chay_khi', label: 'Chữa cháy khí' },
  { value: 'thoat_nan', label: 'Thoát nạn & chiếu sáng sự cố' },
  { value: 'pt_ban_dau', label: 'Bình CC ban đầu' },
  { value: 'dien_pccc', label: 'Điện phục vụ PCCC' },
  { value: 'truyen_tin', label: 'Truyền tin báo cháy' },
];

const TINH_TRANG_OPTIONS = [
  'Hoạt động tốt',
  'Cần bảo dưỡng',
  'Hư hỏng',
  'Chưa trang bị',
  'Đang lắp đặt',
];

type SubTab = 'traffic_team' | 'buildings' | 'equipment' | 'water';

export function FacilityPC01DataPanel({
  token,
  facility,
  data,
  onFacilityChange,
  onSaveFacility,
  onRefreshData,
}: FacilityPC01DataPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('traffic_team');
  const [busy, setBusy] = useState(false);
  const [exportResult, setExportResult] = useState<ExportPC01Result | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const idCoso = String(facility.ID_coso || '').trim();

  const buildings = useMemo(
    () => (data.Hang_muc_cong_trinh || []).filter((h) => String(h.ID_coso || '').trim() === idCoso),
    [data.Hang_muc_cong_trinh, idCoso]
  );

  const equipmentList = useMemo(
    () => (data.Phuong_tien_HT_PCCC || []).filter((t) => String(t.ID_coso || '').trim() === idCoso),
    [data.Phuong_tien_HT_PCCC, idCoso]
  );

  const waterList = useMemo(
    () => (data.Nguon_nuoc_CC || []).filter((n) => String(n.ID_coso || '').trim() === idCoso),
    [data.Nguon_nuoc_CC, idCoso]
  );

  const [newHM, setNewHM] = useState<Partial<HangMucCongTrinhRecord>>({
    Loai_khu_vuc: 'Khối nhà',
    'Tên hạng mục': '',
    'Nhóm công năng': '',
    'Bậc chịu lửa': 'II',
    'Số tầng nổi': 1,
    'Số tầng hầm': 0,
    'Tổng diện tích sàn (m2)': '',
    So_loi_thoat_nan: '',
    Giao_thong_tiep_can: '',
    Nguon_nuoc_CC: '',
  });

  const [newTB, setNewTB] = useState<Partial<PhuongTienHTPCCCRecord>>({
    ID_hang_muc: '',
    Nhom_muc_PC01: 'Phuong_tien_ban_dau',
    Ma_nhom_HT: 'pt_ban_dau',
    Ten_thiet_bi: '',
    Don_vi_tinh: 'Bình',
    So_luong: 1,
    Vi_tri_bo_tri: '',
    Tinh_trang: 'Hoạt động tốt',
  });

  const [newNN, setNewNN] = useState<Partial<NguonNuocCCRecord>>({
    ID_hang_muc: '',
    Loai_nguon: 'Be_chua_nuoc',
    So_luong: 1,
    Vi_tri: '',
    Khoi_tich_m3: '',
    Kha_nang_lay_nuoc: 'Ca_hai',
    Ghi_chu: '',
  });

  const totalWaterM3 = useMemo(
    () =>
      waterList
        .filter((n) => n.Loai_nguon === 'Be_chua_nuoc')
        .reduce((sum, n) => sum + (Number(String(n.Khoi_tich_m3 || 0).replace(/[^\d.]/g, '')) || 0), 0),
    [waterList]
  );

  const handleAddBuilding = async () => {
    if (!idCoso) return setErrorMsg('Vui lòng lưu cơ sở trước khi thêm hạng mục công trình.');
    if (!String(newHM['Tên hạng mục'] || '').trim()) return setErrorMsg('Vui lòng nhập tên hạng mục công trình.');
    setBusy(true);
    setErrorMsg('');
    try {
      const saved = await api.saveHangMuc(token, {
        ID_hang_muc: '',
        ID_coso: idCoso,
        Ten_hang_muc: newHM['Tên hạng mục'],
        'Tên hạng mục': String(newHM['Tên hạng mục'] || ''),
        Nhom_loai_hinh: newHM['Nhóm công năng'] || '',
        'Nhóm công năng': String(newHM['Nhóm công năng'] || ''),
        'Loại hạng mục': String(newHM.Loai_khu_vuc || 'Khối nhà'),
        Bac_chiu_lua: newHM['Bậc chịu lửa'] || '',
        'Bậc chịu lửa': String(newHM['Bậc chịu lửa'] || ''),
        'Hạng nguy hiểm cháy': '',
        'Cấp kết cấu': '',
        So_tang_noi: newHM['Số tầng nổi'] ?? '',
        'Số tầng nổi': newHM['Số tầng nổi'] ?? '',
        So_tang_ham: newHM['Số tầng hầm'] ?? 0,
        'Số tầng hầm': newHM['Số tầng hầm'] ?? 0,
        'Chiều cao PCCC (m)': '',
        'Diện tích sàn/tầng (m2)': '',
        Dien_tich_san_m2: newHM['Tổng diện tích sàn (m2)'] ?? '',
        'Tổng diện tích sàn (m2)': newHM['Tổng diện tích sàn (m2)'] ?? '',
        'Khối tích (m3)': '',
        'Hệ thống nước CC': '',
        'Ghi chú thực tế': '',
        Loai_khu_vuc: String(newHM.Loai_khu_vuc || 'Khối nhà'),
        So_loi_thoat_nan: newHM.So_loi_thoat_nan ?? '',
        Giao_thong_tiep_can: String(newHM.Giao_thong_tiep_can || ''),
        Nguon_nuoc_CC: String(newHM.Nguon_nuoc_CC || ''),
      });
      const updated = [saved, ...(data.Hang_muc_cong_trinh || [])];
      onRefreshData?.({ Hang_muc_cong_trinh: updated });
      setNewHM({ ...newHM, 'Tên hạng mục': '', 'Tổng diện tích sàn (m2)': '', So_loi_thoat_nan: '' });
    } catch (e: any) {
      setErrorMsg(e?.message || 'Không lưu được hạng mục.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBuilding = async (id: string) => {
    setBusy(true);
    try {
      await api.deleteHangMuc(token, id);
      onRefreshData?.({
        Hang_muc_cong_trinh: (data.Hang_muc_cong_trinh || []).filter((h) => h.ID_hang_muc !== id),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddEquipment = async () => {
    if (!idCoso) return setErrorMsg('Vui lòng lưu cơ sở trước khi thêm phương tiện/hệ thống PCCC.');
    if (!String(newTB.Ten_thiet_bi || '').trim()) return setErrorMsg('Vui lòng nhập tên thiết bị / hệ thống.');
    setBusy(true);
    setErrorMsg('');
    try {
      const saved = await api.savePhuongTien(token, {
        ID_TB: '',
        ID_coso: idCoso,
        ID_hang_muc: String(newTB.ID_hang_muc || ''),
        Nhom_muc_PC01: String(newTB.Nhom_muc_PC01 || 'Phuong_tien_ban_dau'),
        Ma_nhom_HT: String(newTB.Ma_nhom_HT || 'pt_ban_dau'),
        Ten_thiet_bi: String(newTB.Ten_thiet_bi || ''),
        Don_vi_tinh: String(newTB.Don_vi_tinh || 'Cái'),
        So_luong: newTB.So_luong ?? 1,
        Vi_tri_bo_tri: String(newTB.Vi_tri_bo_tri || ''),
        Tinh_trang: String(newTB.Tinh_trang || 'Hoạt động tốt'),
        Ngay_cap_nhat: todayISO(),
      });
      onRefreshData?.({
        Phuong_tien_HT_PCCC: [saved, ...(data.Phuong_tien_HT_PCCC || [])],
      });
      setNewTB({ ...newTB, Ten_thiet_bi: '', So_luong: 1, Vi_tri_bo_tri: '' });
    } catch (e: any) {
      setErrorMsg(e?.message || 'Không lưu được phương tiện/hệ thống PCCC.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEquipment = async (id: string) => {
    setBusy(true);
    try {
      await api.deletePhuongTien(token, id);
      onRefreshData?.({
        Phuong_tien_HT_PCCC: (data.Phuong_tien_HT_PCCC || []).filter((t) => t.ID_TB !== id),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddWater = async () => {
    if (!idCoso) return setErrorMsg('Vui lòng lưu cơ sở trước khi thêm nguồn nước chữa cháy.');
    setBusy(true);
    setErrorMsg('');
    try {
      const saved = await api.saveNguonNuoc(token, {
        ID_nguon_nuoc: '',
        ID_coso: idCoso,
        ID_hang_muc: String(newNN.ID_hang_muc || ''),
        Loai_nguon: String(newNN.Loai_nguon || 'Be_chua_nuoc'),
        So_luong: newNN.So_luong ?? 1,
        Vi_tri: String(newNN.Vi_tri || ''),
        Khoi_tich_m3: newNN.Khoi_tich_m3 ?? '',
        Kha_nang_lay_nuoc: String(newNN.Kha_nang_lay_nuoc || 'Ca_hai'),
        Ghi_chu: String(newNN.Ghi_chu || ''),
      });
      onRefreshData?.({
        Nguon_nuoc_CC: [saved, ...(data.Nguon_nuoc_CC || [])],
      });
      setNewNN({ ...newNN, So_luong: 1, Vi_tri: '', Khoi_tich_m3: '', Ghi_chu: '' });
    } catch (e: any) {
      setErrorMsg(e?.message || 'Không lưu được nguồn nước chữa cháy.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWater = async (id: string) => {
    setBusy(true);
    try {
      await api.deleteNguonNuoc(token, id);
      onRefreshData?.({
        Nguon_nuoc_CC: (data.Nguon_nuoc_CC || []).filter((n) => n.ID_nguon_nuoc !== id),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExportPC01 = async () => {
    if (!idCoso) return setErrorMsg('Vui lòng lưu cơ sở trước khi xuất Phiếu PC01.');
    setBusy(true);
    setErrorMsg('');
    try {
      if (onSaveFacility) {
        await onSaveFacility(facility);
      }
      const res = await api.exportPC01(token, { ID_coso: idCoso, facility });
      setExportResult(res);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Không xuất được Phiếu PC01.');
    } finally {
      setBusy(false);
    }
  };

  const buildingLabel = (idHm: string) => {
    if (!idHm) return 'Toàn cơ sở';
    const found = buildings.find((b) => b.ID_hang_muc === idHm);
    return found ? String(found.Ten_hang_muc || found['Tên hạng mục'] || idHm) : idHm;
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">
            Dữ liệu dùng chung cơ sở theo Mẫu PC01 (Nghị định 105/2025/NĐ-CP)
          </h3>
          <p className="text-xs text-slate-500">
            Cập nhật một lần để tự động xuất Phiếu PC01 và điền sẵn số liệu sang Biên bản PC03.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || !idCoso}
          onClick={handleExportPC01}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          <FileDown className="h-3.5 w-3.5" />
          Xuất Phiếu PC01 (Docs/PDF)
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {exportResult && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <span className="font-semibold">Đã xuất Phiếu PC01 lúc {exportResult.Ngay_xuat}:</span>
          <a
            href={exportResult.Link_Docs_PC01}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-700 underline"
          >
            Mở Google Docs <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={exportResult.Link_PDF_PC01}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-700 underline"
          >
            Mở file PDF <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('traffic_team')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
            subTab === 'traffic_team' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Route className="h-3.5 w-3.5" /> Giao thông &amp; Đội PCCC
        </button>
        <button
          type="button"
          onClick={() => setSubTab('buildings')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
            subTab === 'buildings' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" /> Hạng mục công trình ({buildings.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('equipment')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
            subTab === 'equipment' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Flame className="h-3.5 w-3.5" /> Phương tiện &amp; Hệ thống ({equipmentList.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('water')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
            subTab === 'water' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Droplets className="h-3.5 w-3.5" /> Nguồn nước CC ({waterList.length} · {totalWaterM3} m³)
        </button>
      </div>

      {/* Tab 1: Giao thông & Đội PCCC */}
      {subTab === 'traffic_team' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Chiều rộng đường giao thông CC (m)
            </label>
            <input
              type="text"
              value={String(facility.Chieu_rong_duong_CC ?? '')}
              onChange={(e) => onFacilityChange({ Chieu_rong_duong_CC: e.target.value })}
              placeholder="VD: 3.5"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Chiều cao thông thủy (m)
            </label>
            <input
              type="text"
              value={String(facility.Chieu_cao_thong_thuy ?? '')}
              onChange={(e) => onFacilityChange({ Chieu_cao_thong_thuy: e.target.value })}
              placeholder="VD: 4.5 (hoặc Không hạn chế)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Bãi đỗ xe chữa cháy bên trong cơ sở
            </label>
            <input
              type="text"
              value={String(facility.Bai_do_xe_ben_trong ?? '')}
              onChange={(e) => onFacilityChange({ Bai_do_xe_ben_trong: e.target.value })}
              placeholder="Vị trí, kích thước (hoặc Không có)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Bãi đỗ xe chữa cháy bên ngoài cơ sở
            </label>
            <input
              type="text"
              value={String(facility.Bai_do_xe_ben_ngoai ?? '')}
              onChange={(e) => onFacilityChange({ Bai_do_xe_ben_ngoai: e.target.value })}
              placeholder="Tên đường, vị trí tiếp cận mặt tiền"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Mô tả tổng hợp giao thông phục vụ CC&amp;CNCH
            </label>
            <textarea
              rows={2}
              value={String(facility['Giao thông phục vụ chữa cháy, cứu nạn, cứu hộ'] ?? '')}
              onChange={(e) =>
                onFacilityChange({ 'Giao thông phục vụ chữa cháy, cứu nạn, cứu hộ': e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Số đội viên Đội PCCC cơ sở/chuyên ngành
            </label>
            <input
              type="number"
              min={0}
              value={String(facility.So_doi_vien_PCCC ?? '')}
              onChange={(e) => onFacilityChange({ So_doi_vien_PCCC: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Số người được phân công nhiệm vụ PCCC &amp; CNCH
            </label>
            <input
              type="number"
              min={0}
              value={String(facility.So_nguoi_phan_cong_PCCC ?? '')}
              onChange={(e) => onFacilityChange({ So_nguoi_phan_cong_PCCC: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Họ tên Đội trưởng PCCC</label>
            <input
              type="text"
              value={String(facility.Ten_doi_truong_PCCC ?? '')}
              onChange={(e) => onFacilityChange({ Ten_doi_truong_PCCC: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">SĐT Đội trưởng PCCC</label>
            <input
              type="text"
              value={String(facility.SDT_doi_truong ?? '')}
              onChange={(e) => onFacilityChange({ SDT_doi_truong: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          {onSaveFacility && (
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => onSaveFacility(facility)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
              >
                <Save className="h-3.5 w-3.5" /> Lưu thông tin Giao thông &amp; Đội PCCC
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Hạng mục công trình */}
      {subTab === 'buildings' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 md:grid-cols-4">
            <input
              type="text"
              placeholder="Tên khối nhà / hạng mục *"
              value={String(newHM['Tên hạng mục'] || '')}
              onChange={(e) => setNewHM({ ...newHM, 'Tên hạng mục': e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs md:col-span-2"
            />
            <select
              value={String(newHM.Loai_khu_vuc || 'Khối nhà')}
              onChange={(e) => setNewHM({ ...newHM, Loai_khu_vuc: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="Khối nhà">Khối nhà</option>
              <option value="Khu vực ngoài nhà">Khu vực ngoài nhà</option>
              <option value="Hầm / Gara">Hầm / Gara</option>
            </select>
            <input
              type="text"
              placeholder="Bậc chịu lửa (VD: II)"
              value={String(newHM['Bậc chịu lửa'] || '')}
              onChange={(e) => setNewHM({ ...newHM, 'Bậc chịu lửa': e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Công năng sử dụng"
              value={String(newHM['Nhóm công năng'] || '')}
              onChange={(e) => setNewHM({ ...newHM, 'Nhóm công năng': e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              placeholder="Số tầng nổi"
              value={String(newHM['Số tầng nổi'] ?? '')}
              onChange={(e) => setNewHM({ ...newHM, 'Số tầng nổi': e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="DT sàn (m²)"
              value={String(newHM['Tổng diện tích sàn (m2)'] ?? '')}
              onChange={(e) => setNewHM({ ...newHM, 'Tổng diện tích sàn (m2)': e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              placeholder="Số lối thoát nạn"
              value={String(newHM.So_loi_thoat_nan ?? '')}
              onChange={(e) => setNewHM({ ...newHM, So_loi_thoat_nan: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <div className="md:col-span-4 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={handleAddBuilding}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm hạng mục
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-2">Hạng mục</th>
                  <th className="p-2">Loại</th>
                  <th className="p-2">Bậc CL</th>
                  <th className="p-2">Tầng nổi / hầm</th>
                  <th className="p-2">DT sàn (m²)</th>
                  <th className="p-2">Lối thoát</th>
                  <th className="p-2 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {buildings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-3 text-center text-slate-400">
                      Chưa có hạng mục công trình nào.
                    </td>
                  </tr>
                ) : (
                  buildings.map((h) => (
                    <tr key={h.ID_hang_muc} className="border-b border-slate-100">
                      <td className="p-2 font-medium text-slate-800">
                        {String(h.Ten_hang_muc || h['Tên hạng mục'] || '')}
                      </td>
                      <td className="p-2">{String(h.Loai_khu_vuc || h['Loại hạng mục'] || '')}</td>
                      <td className="p-2">{String(h.Bac_chiu_lua || h['Bậc chịu lửa'] || '')}</td>
                      <td className="p-2">
                        {String(h.So_tang_noi ?? h['Số tầng nổi'] ?? '')} /{' '}
                        {String(h.So_tang_ham ?? h['Số tầng hầm'] ?? 0)}
                      </td>
                      <td className="p-2">
                        {String(h.Dien_tich_san_m2 ?? h['Tổng diện tích sàn (m2)'] ?? '')}
                      </td>
                      <td className="p-2">{String(h.So_loi_thoat_nan ?? '')}</td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteBuilding(h.ID_hang_muc)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Phương tiện & Hệ thống PCCC */}
      {subTab === 'equipment' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 md:grid-cols-4">
            <select
              value={String(newTB.ID_hang_muc || '')}
              onChange={(e) => setNewTB({ ...newTB, ID_hang_muc: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Toàn cơ sở</option>
              {buildings.map((h) => (
                <option key={h.ID_hang_muc} value={h.ID_hang_muc}>
                  {String(h.Ten_hang_muc || h['Tên hạng mục'] || h.ID_hang_muc)}
                </option>
              ))}
            </select>
            <select
              value={String(newTB.Nhom_muc_PC01 || 'Phuong_tien_ban_dau')}
              onChange={(e) => setNewTB({ ...newTB, Nhom_muc_PC01: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {NHOM_MUC_PC01_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={String(newTB.Ma_nhom_HT || 'pt_ban_dau')}
              onChange={(e) => setNewTB({ ...newTB, Ma_nhom_HT: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {MA_NHOM_HT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={String(newTB.Tinh_trang || 'Hoạt động tốt')}
              onChange={(e) => setNewTB({ ...newTB, Tinh_trang: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {TINH_TRANG_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Tên phương tiện / hệ thống *"
              value={String(newTB.Ten_thiet_bi || '')}
              onChange={(e) => setNewTB({ ...newTB, Ten_thiet_bi: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs md:col-span-2"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                placeholder="SL"
                value={String(newTB.So_luong ?? 1)}
                onChange={(e) => setNewTB({ ...newTB, So_luong: e.target.value })}
                className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="ĐVT (Bình/Bộ/Đầu)"
                value={String(newTB.Don_vi_tinh || '')}
                onChange={(e) => setNewTB({ ...newTB, Don_vi_tinh: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Vị trí bố trí"
              value={String(newTB.Vi_tri_bo_tri || '')}
              onChange={(e) => setNewTB({ ...newTB, Vi_tri_bo_tri: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <div className="md:col-span-4 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={handleAddEquipment}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm phương tiện / hệ thống
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-2">Tên thiết bị</th>
                  <th className="p-2">Phạm vi</th>
                  <th className="p-2">Số lượng</th>
                  <th className="p-2">Vị trí</th>
                  <th className="p-2">Tình trạng</th>
                  <th className="p-2 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {equipmentList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-3 text-center text-slate-400">
                      Chưa có dữ liệu phương tiện / hệ thống PCCC.
                    </td>
                  </tr>
                ) : (
                  equipmentList.map((t) => (
                    <tr key={t.ID_TB} className="border-b border-slate-100">
                      <td className="p-2 font-medium text-slate-800">{t.Ten_thiet_bi}</td>
                      <td className="p-2">{buildingLabel(t.ID_hang_muc)}</td>
                      <td className="p-2">
                        {t.So_luong} {t.Don_vi_tinh}
                      </td>
                      <td className="p-2">{t.Vi_tri_bo_tri}</td>
                      <td className="p-2">{t.Tinh_trang}</td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEquipment(t.ID_TB)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Nguồn nước chữa cháy */}
      {subTab === 'water' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 md:grid-cols-4">
            <select
              value={String(newNN.Loai_nguon || 'Be_chua_nuoc')}
              onChange={(e) => setNewNN({ ...newNN, Loai_nguon: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {LOAI_NGUON_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={String(newNN.ID_hang_muc || '')}
              onChange={(e) => setNewNN({ ...newNN, ID_hang_muc: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Toàn cơ sở</option>
              {buildings.map((h) => (
                <option key={h.ID_hang_muc} value={h.ID_hang_muc}>
                  {String(h.Ten_hang_muc || h['Tên hạng mục'] || h.ID_hang_muc)}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              placeholder="Số lượng"
              value={String(newNN.So_luong ?? 1)}
              onChange={(e) => setNewNN({ ...newNN, So_luong: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Khối tích (m³)"
              value={String(newNN.Khoi_tich_m3 ?? '')}
              onChange={(e) => setNewNN({ ...newNN, Khoi_tich_m3: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Vị trí bố trí (hầm, mái, tên đường...)"
              value={String(newNN.Vi_tri || '')}
              onChange={(e) => setNewNN({ ...newNN, Vi_tri: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs md:col-span-2"
            />
            <select
              value={String(newNN.Kha_nang_lay_nuoc || 'Ca_hai')}
              onChange={(e) => setNewNN({ ...newNN, Kha_nang_lay_nuoc: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {KHA_NANG_LAY_NUOC_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Ghi chú (họng hút, tình trạng...)"
              value={String(newNN.Ghi_chu || '')}
              onChange={(e) => setNewNN({ ...newNN, Ghi_chu: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <div className="md:col-span-4 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={handleAddWater}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm nguồn nước chữa cháy
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-2">Loại nguồn nước</th>
                  <th className="p-2">Phạm vi</th>
                  <th className="p-2">SL</th>
                  <th className="p-2">Khối tích (m³)</th>
                  <th className="p-2">Vị trí</th>
                  <th className="p-2">Khả năng lấy nước</th>
                  <th className="p-2 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {waterList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-3 text-center text-slate-400">
                      Chưa có dữ liệu nguồn nước chữa cháy.
                    </td>
                  </tr>
                ) : (
                  waterList.map((n) => (
                    <tr key={n.ID_nguon_nuoc} className="border-b border-slate-100">
                      <td className="p-2 font-medium text-slate-800">
                        {LOAI_NGUON_OPTIONS.find((o) => o.value === n.Loai_nguon)?.label || n.Loai_nguon}
                      </td>
                      <td className="p-2">{buildingLabel(n.ID_hang_muc)}</td>
                      <td className="p-2">{n.So_luong}</td>
                      <td className="p-2">{n.Khoi_tich_m3 || ''}</td>
                      <td className="p-2">{n.Vi_tri}</td>
                      <td className="p-2">
                        {KHA_NANG_LAY_NUOC_OPTIONS.find((o) => o.value === n.Kha_nang_lay_nuoc)?.label ||
                          n.Kha_nang_lay_nuoc}
                      </td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteWater(n.ID_nguon_nuoc)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}