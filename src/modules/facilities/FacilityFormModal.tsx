import React, { useEffect, useMemo, useState } from 'react';
import { Crosshair, ExternalLink, MapPin, Save, X } from 'lucide-react';
import {
  BootstrapData,
  CoKhong,
  DonViQuanLy,
  FacilityRecord,
  PhanLoaiCapQuanLy,
  PhanLoaiQuanLy,
  TenPhuong,
} from '../../types/pccc';
import { nowDateTimeVN, todayISO } from '../../utils/format';

interface FacilityFormModalProps {
  open: boolean;
  initialFacility: FacilityRecord | null;
  data: BootstrapData;
  saving: boolean;
  onClose: () => void;
  onSave: (facility: FacilityRecord, isNew: boolean) => Promise<void>;
}

function toIntegerString(raw: number | string | undefined | null): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const digitsOnly = s.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  return String(parseInt(digitsOnly, 10));
}

function parseCoordsInput(input: string): { lat: string; lng: string } | null {
  const text = String(input || '').trim();
  if (!text) return null;

  // Match "@10.758,106.701" or "!3d10.758!4d106.701" from Google Maps URL
  const urlAtMatch = text.match(/@(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (urlAtMatch) {
    return {
      lat: Number(urlAtMatch[1]).toFixed(6),
      lng: Number(urlAtMatch[2]).toFixed(6),
    };
  }
  const url3d4dMatch = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (url3d4dMatch) {
    return {
      lat: Number(url3d4dMatch[1]).toFixed(6),
      lng: Number(url3d4dMatch[2]).toFixed(6),
    };
  }

  // Match plain "lat, lng" copied directly from Google Maps right-click
  const pairMatch = text.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!pairMatch) return null;

  let a = Number(pairMatch[1]);
  let b = Number(pairMatch[2]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

  // Auto-detect order for Vietnam coordinates (lat ~8..24, lng ~102..110)
  if (a > 50 && b < 50) {
    const tmp = a;
    a = b;
    b = tmp;
  }

  return {
    lat: a.toFixed(6),
    lng: b.toFixed(6),
  };
}

function createEmptyFacility(data: BootstrapData): FacilityRecord {
  const firstLV = data.linhvuc_data[0];
  return {
    ID_coso: '',
    'Dấu thời gian': nowDateTimeVN(),
    'Địa chỉ email': '',
    'Phân loại quản lý': 'Cơ sở đã có hồ sơ quản lý',
    'Số hồ sơ': '',
    'Ngày lập hồ sơ': todayISO(),
    'Số lưu trữ': '',
    'Ngày kết thúc hồ sơ': '',
    'Số tài khoản': '',
    'Đơn vị quản lý': 'Đội CC&CNCH KV4',
    'Cán bộ quản lý': data.CBKT[0]?.['Tên CBKT'] || '',
    'Tên cơ sở': '',
    'Số nhà': '',
    'Tên đường': data.Tenduong[0]?.['Tên đường'] || '',
    'Khu phố': data.Khupho[0]?.['Khu phố'] || '',
    'Tên phường': 'Xóm Chiếu',
    'Lĩnh vực hoạt động': firstLV?.['Lĩnh vực hoạt động'] || '',
    'Tính chất hoạt động': firstLV?.['Tính chất hoạt động'] || '',
    'Tháng Năm đưa vào hoạt động': '',
    'Họ, tên người đứng đầu cơ sở, người đại diện pháp luật': '',
    'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật': '',
    'Số tầng hầm': 0,
    'Số tầng nổi': 1,
    'Khối tích m3': '',
    'Tổng diện tích sàn m2': '',
    'Thông tin đặc thù khác': '',
    'Phân loại cấp quản lý': 'Nhóm 2 - Phụ lục II',
    'Thuộc diện thẩm duyệt, thẩm định về PCCC': 'Không',
    'Thuộc diện mua bảo hiểm cháy, nổ bắt buộc': 'Có',
    'Tháng năm xây dựng': '',
    'Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001': 'Không',
    'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025':
      'Không',
    'Kinh độ': '',
    'Vĩ độ': '',
  };
}

export function FacilityFormModal({
  open,
  initialFacility,
  data,
  saving,
  onClose,
  onSave,
}: FacilityFormModalProps) {
  const isNew = !initialFacility;
  const [form, setForm] = useState<FacilityRecord>(() =>
    initialFacility ? { ...initialFacility } : createEmptyFacility(data)
  );
  const [coordPaste, setCoordPaste] = useState('');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initialFacility ? { ...initialFacility } : createEmptyFacility(data));
      setCoordPaste('');
      setGpsStatus(null);
      setValidationError(null);
    }
  }, [open, initialFacility, data]);

  // Danh sách Lĩnh vực hoạt động không trùng
  const uniqueLinhVucList = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of data.linhvuc_data) {
      const name = String(item['Lĩnh vực hoạt động'] || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    return list;
  }, [data.linhvuc_data]);

  // Danh sách Tính chất hoạt động phụ thuộc theo Lĩnh vực đang chọn (không trùng)
  const availableTinhChatList = useMemo(() => {
    const currentLV = String(form['Lĩnh vực hoạt động'] || '').trim();
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of data.linhvuc_data) {
      const lvName = String(item['Lĩnh vực hoạt động'] || '').trim();
      const tcName = String(item['Tính chất hoạt động'] || '').trim();
      if ((!currentLV || lvName === currentLV) && tcName && !seen.has(tcName)) {
        seen.add(tcName);
        list.push(tcName);
      }
    }
    // Giữ lại giá trị cũ nếu đang sửa bản ghi có tính chất ngoài danh mục
    const currentTC = String(form['Tính chất hoạt động'] || '').trim();
    if (currentTC && !seen.has(currentTC)) {
      list.unshift(currentTC);
    }
    return list;
  }, [data.linhvuc_data, form['Lĩnh vực hoạt động'], form['Tính chất hoạt động']]);

  if (!open) return null;

  const isManagedProfileRequired = form['Phân loại quản lý'] === 'Cơ sở đã có hồ sơ quản lý';
  const isAccountRequired = isNew;

  const updateField = <K extends keyof FacilityRecord>(key: K, value: FacilityRecord[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validationError) setValidationError(null);
  };

  const handleLinhVucChange = (lvName: string) => {
    const matches = data.linhvuc_data
      .filter((item) => String(item['Lĩnh vực hoạt động'] || '').trim() === lvName.trim())
      .map((item) => String(item['Tính chất hoạt động'] || '').trim())
      .filter(Boolean);
    const uniqueMatches = Array.from(new Set(matches));

    setForm((prev) => ({
      ...prev,
      'Lĩnh vực hoạt động': lvName,
      'Tính chất hoạt động': uniqueMatches.length > 0 ? uniqueMatches[0] : '',
    }));
  };

  const handleCoordPasteChange = (value: string) => {
    setCoordPaste(value);
    const parsed = parseCoordsInput(value);
    if (parsed) {
      setForm((prev) => ({
        ...prev,
        'Vĩ độ': parsed.lat,
        'Kinh độ': parsed.lng,
      }));
      setGpsStatus(`Đã tách tọa độ: Vĩ độ ${parsed.lat}, Kinh độ ${parsed.lng}`);
    }
  };

  const handleOpenGoogleMaps = () => {
    const lat = String(form['Vĩ độ'] || '').trim();
    const lng = String(form['Kinh độ'] || '').trim();
    let url = 'https://www.google.com/maps/search/?api=1&query=';
    if (lat && lng) {
      url += encodeURIComponent(`${lat},${lng}`);
    } else {
      const addr = [
        [form['Số nhà'], form['Tên đường']].filter(Boolean).join(' '),
        form['Tên phường'] ? `Phường ${form['Tên phường']}` : '',
        'TP. Hồ Chí Minh',
      ]
        .filter(Boolean)
        .join(', ');
      url += encodeURIComponent(addr || 'Phường Xóm Chiếu, TP. Hồ Chí Minh');
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setLocatingGps(true);
    setGpsStatus('Đang lấy tọa độ GPS hiện tại...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setForm((prev) => ({
          ...prev,
          'Vĩ độ': lat,
          'Kinh độ': lng,
        }));
        setGpsStatus(`Đã lấy vị trí hiện tại: Vĩ độ ${lat}, Kinh độ ${lng}`);
        setLocatingGps(false);
      },
      () => {
        setGpsStatus('Không lấy được GPS. Hãy cấp quyền vị trí hoặc mở Google Maps để copy tọa độ.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form['Tên cơ sở'].trim()) {
      setValidationError('Vui lòng nhập Tên cơ sở.');
      return;
    }
    if (isAccountRequired && !String(form['Số tài khoản'] || '').trim()) {
      setValidationError('Số tài khoản (Định danh CSDL) là bắt buộc khi lập cơ sở mới.');
      return;
    }
    if (isManagedProfileRequired) {
      if (!String(form['Số hồ sơ'] || '').trim()) {
        setValidationError('Cơ sở đã có hồ sơ quản lý bắt buộc phải nhập Số hồ sơ.');
        return;
      }
      if (!String(form['Ngày lập hồ sơ'] || '').trim()) {
        setValidationError('Cơ sở đã có hồ sơ quản lý bắt buộc phải nhập Ngày lập hồ sơ.');
        return;
      }
    }

    const sanitized: FacilityRecord = {
      ...form,
      'Số tầng hầm': Number(toIntegerString(form['Số tầng hầm']) || '0'),
      'Số tầng nổi': Number(toIntegerString(form['Số tầng nổi']) || '0'),
      'Tổng diện tích sàn m2': toIntegerString(form['Tổng diện tích sàn m2']),
      'Khối tích m3': toIntegerString(form['Khối tích m3']),
    };
    await onSave(sanitized, isNew);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#0f2942] text-white shrink-0">
          <div>
            <h2 className="text-lg font-bold">
              {isNew ? 'Thêm cơ sở quản lý mới' : `Cập nhật cơ sở · ${form.ID_coso}`}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Dữ liệu đồng bộ trực tiếp với bảng DS_coso (Tự động liên kết danh mục dùng chung)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {validationError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
              {validationError}
            </div>
          )}

          {/* Group 1: Thông tin định danh */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-[#0f2942] pb-2 border-b border-slate-200 w-full">
              1. Thông tin định danh &amp; Hồ sơ quản lý
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phân loại quản lý *
                </label>
                <select
                  value={form['Phân loại quản lý']}
                  onChange={(e) =>
                    updateField('Phân loại quản lý', e.target.value as PhanLoaiQuanLy)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Cơ sở đã có hồ sơ quản lý">Cơ sở đã có hồ sơ quản lý</option>
                  <option value="Cơ sở thuộc UBND phường quản lý">
                    Cơ sở thuộc UBND phường quản lý
                  </option>
                  <option value="Cơ sở ngưng hoạt động, giải thể">
                    Cơ sở ngưng hoạt động, giải thể
                  </option>
                  <option value="Cơ sở bị trùng, không tính">Cơ sở bị trùng, không tính</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Đơn vị quản lý *
                </label>
                <select
                  value={form['Đơn vị quản lý']}
                  onChange={(e) => updateField('Đơn vị quản lý', e.target.value as DonViQuanLy)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Đội CC&CNCH KV4">Đội CC&amp;CNCH KV4</option>
                  <option value="UBND P. Xóm Chiếu">UBND P. Xóm Chiếu</option>
                  <option value="UBND P. Khánh Hội">UBND P. Khánh Hội</option>
                  <option value="UBND P. Vĩnh Hội">UBND P. Vĩnh Hội</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cán bộ quản lý (CBKT)
                </label>
                <select
                  value={form['Cán bộ quản lý']}
                  onChange={(e) => updateField('Cán bộ quản lý', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn cán bộ --</option>
                  {data.CBKT.map((cb) => (
                    <option key={cb.ID_CBKT} value={cb['Tên CBKT']}>
                      {cb['Tên CBKT']}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Số tài khoản (Định danh CSDL){' '}
                  {isAccountRequired && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  required={isAccountRequired}
                  value={form['Số tài khoản']}
                  onChange={(e) => updateField('Số tài khoản', e.target.value)}
                  placeholder="Ví dụ: PCCC-7904-0021"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Số hồ sơ {isManagedProfileRequired && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  required={isManagedProfileRequired}
                  value={form['Số hồ sơ']}
                  onChange={(e) => updateField('Số hồ sơ', e.target.value)}
                  placeholder="Ví dụ: 021/HS-KV4"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ngày lập hồ sơ{' '}
                  {isManagedProfileRequired && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="date"
                  required={isManagedProfileRequired}
                  value={form['Ngày lập hồ sơ']}
                  onChange={(e) => updateField('Ngày lập hồ sơ', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              {form['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-amber-800 mb-1">
                      Số lưu trữ
                    </label>
                    <input
                      type="text"
                      value={form['Số lưu trữ']}
                      onChange={(e) => updateField('Số lưu trữ', e.target.value)}
                      placeholder="Ví dụ: LT-2026/019"
                      className="w-full px-3 py-2 text-sm border border-amber-300 bg-amber-50/40 rounded-lg focus:outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-amber-800 mb-1">
                      Ngày kết thúc hồ sơ
                    </label>
                    <input
                      type="date"
                      value={form['Ngày kết thúc hồ sơ']}
                      onChange={(e) => updateField('Ngày kết thúc hồ sơ', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-amber-300 bg-amber-50/40 rounded-lg focus:outline-none focus:border-amber-600"
                    />
                  </div>
                </>
              )}
            </div>
          </fieldset>

          {/* Group 2: Địa chỉ & Phân loại */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-[#0f2942] pb-2 border-b border-slate-200 w-full">
              2. Địa chỉ &amp; Phân loại lĩnh vực
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên cơ sở *
                </label>
                <input
                  type="text"
                  required
                  value={form['Tên cơ sở']}
                  onChange={(e) => updateField('Tên cơ sở', e.target.value)}
                  placeholder="Nhập tên đầy đủ của cơ sở theo giấy phép hoặc bảng hiệu"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Số nhà</label>
                <input
                  type="text"
                  value={form['Số nhà']}
                  onChange={(e) => updateField('Số nhà', e.target.value)}
                  placeholder="Ví dụ: 151-155"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tên đường</label>
                <select
                  value={form['Tên đường']}
                  onChange={(e) => updateField('Tên đường', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn tên đường --</option>
                  {data.Tenduong.map((td) => (
                    <option key={td.ID_tenduong} value={td['Tên đường']}>
                      {td['Tên đường']}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Khu phố</label>
                <select
                  value={form['Khu phố']}
                  onChange={(e) => updateField('Khu phố', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn khu phố --</option>
                  {data.Khupho.map((kp) => (
                    <option key={kp.ID_khupho} value={kp['Khu phố']}>
                      {kp['Khu phố']}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên phường *
                </label>
                <select
                  value={form['Tên phường']}
                  onChange={(e) => updateField('Tên phường', e.target.value as TenPhuong)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Xóm Chiếu">Xóm Chiếu</option>
                  <option value="Khánh Hội">Khánh Hội</option>
                  <option value="Vĩnh Hội">Vĩnh Hội</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phân loại cấp quản lý *
                </label>
                <select
                  value={form['Phân loại cấp quản lý']}
                  onChange={(e) =>
                    updateField('Phân loại cấp quản lý', e.target.value as PhanLoaiCapQuanLy)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Nhóm 1 - Phụ lục II">Nhóm 1 - Phụ lục II</option>
                  <option value="Nhóm 2 - Phụ lục II">Nhóm 2 - Phụ lục II</option>
                  <option value="Ngoài Phụ lục II (UBND cấp xã quản lý)">
                    Ngoài Phụ lục II (UBND cấp xã quản lý)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lĩnh vực hoạt động
                </label>
                <select
                  value={form['Lĩnh vực hoạt động']}
                  onChange={(e) => handleLinhVucChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn lĩnh vực --</option>
                  {uniqueLinhVucList.map((lvName) => (
                    <option key={lvName} value={lvName}>
                      {lvName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tính chất hoạt động (Chọn theo Lĩnh vực hoạt động)
                </label>
                <select
                  value={form['Tính chất hoạt động']}
                  onChange={(e) => updateField('Tính chất hoạt động', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn tính chất hoạt động --</option>
                  {availableTinhChatList.map((tcName) => (
                    <option key={tcName} value={tcName}>
                      {tcName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* Group 3: Quy mô & Điều kiện PCCC */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-[#0f2942] pb-2 border-b border-slate-200 w-full">
              3. Quy mô công trình &amp; Điều kiện an toàn PCCC
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Số tầng hầm</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form['Số tầng hầm']}
                  onChange={(e) => {
                    const clean = toIntegerString(e.target.value);
                    updateField('Số tầng hầm', clean === '' ? 0 : parseInt(clean, 10));
                  }}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Số tầng nổi</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form['Số tầng nổi']}
                  onChange={(e) => {
                    const clean = toIntegerString(e.target.value);
                    updateField('Số tầng nổi', clean === '' ? 0 : parseInt(clean, 10));
                  }}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tổng diện tích sàn (m²)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form['Tổng diện tích sàn m2']}
                  onChange={(e) =>
                    updateField('Tổng diện tích sàn m2', toIntegerString(e.target.value))
                  }
                  placeholder="Số nguyên (vd: 450)"
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Khối tích (m³)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form['Khối tích m3']}
                  onChange={(e) => updateField('Khối tích m3', toIntegerString(e.target.value))}
                  placeholder="Số nguyên (vd: 1800)"
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tháng năm xây dựng (MM/YYYY)
                </label>
                <input
                  type="text"
                  value={form['Tháng năm xây dựng']}
                  onChange={(e) => updateField('Tháng năm xây dựng', e.target.value)}
                  placeholder="05/2018"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tháng Năm đưa vào hoạt động
                </label>
                <input
                  type="text"
                  value={form['Tháng Năm đưa vào hoạt động']}
                  onChange={(e) => updateField('Tháng Năm đưa vào hoạt động', e.target.value)}
                  placeholder="08/2019"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kinh độ</label>
                <input
                  type="text"
                  value={form['Kinh độ']}
                  onChange={(e) => updateField('Kinh độ', e.target.value)}
                  placeholder="106.701120"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vĩ độ</label>
                <input
                  type="text"
                  value={form['Vĩ độ']}
                  onChange={(e) => updateField('Vĩ độ', e.target.value)}
                  placeholder="10.764280"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>
            </div>

            {/* Công cụ chọn tọa độ trên Google Maps / GPS */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2942] mr-1">
                  <MapPin className="w-3.5 h-3.5" />
                  Chọn tọa độ nhanh:
                </span>
                <button
                  type="button"
                  onClick={handleOpenGoogleMaps}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở Google Maps</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseCurrentGPS}
                  disabled={locatingGps}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{locatingGps ? 'Đang định vị...' : 'Lấy GPS hiện tại'}</span>
                </button>
              </div>
              <input
                type="text"
                value={coordPaste}
                onChange={(e) => handleCoordPasteChange(e.target.value)}
                placeholder="Hoặc dán nhanh tọa độ / link từ Google Maps (vd: 10.758123, 106.701456) để tự điền Kinh độ & Vĩ độ"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
              />
              {gpsStatus && <p className="text-[11px] font-medium text-emerald-700">{gpsStatus}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thuộc diện thẩm duyệt, thẩm định về PCCC
                </label>
                <select
                  value={form['Thuộc diện thẩm duyệt, thẩm định về PCCC']}
                  onChange={(e) =>
                    updateField('Thuộc diện thẩm duyệt, thẩm định về PCCC', e.target.value as CoKhong)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Có">Có</option>
                  <option value="Không">Không</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thuộc diện mua bảo hiểm cháy, nổ bắt buộc
                </label>
                <select
                  value={form['Thuộc diện mua bảo hiểm cháy, nổ bắt buộc']}
                  onChange={(e) =>
                    updateField(
                      'Thuộc diện mua bảo hiểm cháy, nổ bắt buộc',
                      e.target.value as CoKhong
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Có">Có</option>
                  <option value="Không">Không</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001
                </label>
                <select
                  value={form['Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001']}
                  onChange={(e) =>
                    updateField(
                      'Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001',
                      e.target.value as CoKhong
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Không">Không</option>
                  <option value="Có">Có</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tồn tại vi phạm không có khả năng khắc phục trước 01/7/2025
                </label>
                <select
                  value={
                    form[
                      'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025'
                    ]
                  }
                  onChange={(e) =>
                    updateField(
                      'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025',
                      e.target.value as CoKhong
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="Không">Không</option>
                  <option value="Có">Có</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thông tin đặc thù khác
                </label>
                <textarea
                  rows={2}
                  value={form['Thông tin đặc thù khác']}
                  onChange={(e) => updateField('Thông tin đặc thù khác', e.target.value)}
                  placeholder="Ghi chú đặc điểm kiến trúc, chất cháy nguy hiểm, hệ thống PCCC đặc biệt..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>
            </div>
          </fieldset>

          {/* Group 4: Thông tin pháp lý */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-[#0f2942] pb-2 border-b border-slate-200 w-full">
              4. Thông tin người đứng đầu cơ sở / Người đại diện pháp luật
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Họ, tên người đứng đầu / đại diện PL
                </label>
                <input
                  type="text"
                  value={form['Họ, tên người đứng đầu cơ sở, người đại diện pháp luật']}
                  onChange={(e) =>
                    updateField(
                      'Họ, tên người đứng đầu cơ sở, người đại diện pháp luật',
                      e.target.value
                    )
                  }
                  placeholder="Nguyễn Văn A"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Số điện thoại liên hệ
                </label>
                <input
                  type="tel"
                  value={form['Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật']}
                  onChange={(e) =>
                    updateField(
                      'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật',
                      e.target.value
                    )
                  }
                  placeholder="0903xxxxxx"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Địa chỉ email cơ sở
                </label>
                <input
                  type="email"
                  value={form['Địa chỉ email']}
                  onChange={(e) => updateField('Địa chỉ email', e.target.value)}
                  placeholder="email@coso.vn"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>
            </div>
          </fieldset>

          {/* Footer actions inside form */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : isNew ? 'Lưu cơ sở mới' : 'Cập nhật cơ sở'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}