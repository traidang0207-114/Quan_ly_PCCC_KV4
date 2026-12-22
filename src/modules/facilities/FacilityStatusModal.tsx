import React, { useEffect, useState } from 'react';
import { Archive, X } from 'lucide-react';
import { FacilityRecord } from '../../types/pccc';
import { todayISO } from '../../utils/format';

interface FacilityStatusModalProps {
  facility: FacilityRecord | null;
  saving: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    ID_coso: string;
    'Số lưu trữ': string;
    'Ngày kết thúc hồ sơ': string;
    ghiChu: string;
  }) => Promise<void>;
}

export function FacilityStatusModal({
  facility,
  saving,
  onClose,
  onConfirm,
}: FacilityStatusModalProps) {
  const [soLuuTru, setSoLuuTru] = useState('');
  const [ngayKetThuc, setNgayKetThuc] = useState(todayISO());
  const [ghiChu, setGhiChu] = useState('');

  useEffect(() => {
    if (facility) {
      setSoLuuTru(facility['Số lưu trữ'] || '');
      setNgayKetThuc(facility['Ngày kết thúc hồ sơ'] || todayISO());
      setGhiChu('');
    }
  }, [facility]);

  if (!facility) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      ID_coso: facility.ID_coso,
      'Số lưu trữ': soLuuTru.trim(),
      'Ngày kết thúc hồ sơ': ngayKetThuc,
      ghiChu: ghiChu.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-amber-50/70">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Chuyển trạng thái Ngưng hoạt động / Giải thể
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {facility['Tên cơ sở']} ({facility.ID_coso})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3">
            Thao tác này sẽ chuyển <strong>Phân loại quản lý</strong> sang{' '}
            <strong>"Cơ sở ngưng hoạt động, giải thể"</strong> và giữ nguyên toàn bộ lịch sử hồ sơ,
            biên bản kiểm tra cũ (không xóa dữ liệu).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ngày kết thúc hồ sơ *
              </label>
              <input
                type="date"
                required
                value={ngayKetThuc}
                onChange={(e) => setNgayKetThuc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Số lưu trữ hồ sơ *
              </label>
              <input
                type="text"
                required
                value={soLuuTru}
                onChange={(e) => setSoLuuTru(e.target.value)}
                placeholder="Ví dụ: LT-2026/025"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Lý do / Ghi chú lưu lịch sử
            </label>
            <textarea
              rows={2}
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ví dụ: Cơ sở đã trả mặt bằng, có xác nhận của UBND phường..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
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
              className="px-4 py-2 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:bg-red-300 rounded-lg transition-colors"
            >
              {saving ? 'Đang cập nhật...' : 'Xác nhận chuyển ngưng hoạt động'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
