import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Plus, Scale, Search } from 'lucide-react';
import { ND106ViolationRecord } from '../../types/pccc';

interface ND106ViolationPickerProps {
  violations: ND106ViolationRecord[];
  sectionGroup: string;
  onInsertViolation: (formattedText: string) => void;
}

function formatMoneyVN(val: number | string | undefined): string {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '';
  return num.toLocaleString('vi-VN');
}

function buildViolationCitationText(v: ND106ViolationRecord): string {
  const ref = String(v['Điều, khoản, điểm'] || '').trim();
  const summary = String(v['Tóm tắt nội dung lỗi'] || '').trim();
  const minCN = formatMoneyVN(v['Mức phạt tối thiểu (VNĐ)']);
  const maxCN = formatMoneyVN(v['Mức phạt tối đa (VNĐ)']);
  const minTC = formatMoneyVN(v['Phạt min - Tổ chức (VNĐ)']);
  const maxTC = formatMoneyVN(v['Phạt max - Tổ chức (VNĐ)']);
  const warning = String(v['Có cảnh cáo'] || '').trim() === 'Có' ? 'Cảnh cáo hoặc ' : '';
  const extra = String(v['Hình thức phạt bổ sung nếu có'] || '').trim();
  const authority = String(v['Thẩm quyền xử phạt (Công an nhân dân)'] || '').trim();
  const note = String(v['Hiệu lực / Ghi chú'] || '').trim();

  const parts: string[] = [];
  if (summary) parts.push(`Vi phạm: ${summary}`);
  const meta: string[] = [];
  if (ref) meta.push(`Căn cứ: ${ref} NĐ 106/2025/NĐ-CP`);
  if (minCN && maxCN) {
    meta.push(`Cá nhân: ${warning}${minCN}–${maxCN} đ`);
  }
  if (minTC && maxTC) {
    meta.push(`Tổ chức: ${minTC}–${maxTC} đ`);
  }
  if (extra && extra.toLowerCase() !== 'không có') {
    meta.push(`Phạt bổ sung: ${extra}`);
  }
  if (authority) {
    meta.push(`Thẩm quyền CAND: ${authority}`);
  }
  if (note && note.toLowerCase().includes('lưu ý')) {
    meta.push(note);
  }
  return meta.length > 0 ? `${parts.join(' ')} (${meta.join('; ')}).` : parts.join(' ');
}

export function ND106ViolationPicker({
  violations,
  sectionGroup,
  onInsertViolation,
}: ND106ViolationPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const normalizedGroup = sectionGroup.trim().toLowerCase();

  const matchesSectionToken = (rawGroup: unknown, target: string) => {
    if (!target) return true;
    const tokens = String(rawGroup || '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    return tokens.includes(target);
  };

  const matchedCount = useMemo(() => {
    if (!violations.length) return 0;
    return violations.filter((v) => matchesSectionToken(v['Nhóm mục PC03'], normalizedGroup)).length;
  }, [violations, normalizedGroup]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return violations.filter((v) => {
      const groupMatch = showAll || matchesSectionToken(v['Nhóm mục PC03'], normalizedGroup);
      if (!groupMatch) return false;
      if (!q) return true;
      return (
        String(v['Điều, khoản, điểm'] || '').toLowerCase().includes(q) ||
        String(v['Tóm tắt nội dung lỗi'] || '').toLowerCase().includes(q) ||
        String(v.ID_loi || '').toLowerCase().includes(q)
      );
    });
  }, [violations, normalizedGroup, showAll, search]);

  if (!violations || violations.length === 0) {
    return null;
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#0f2942] bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors"
      >
        <Scale className="w-3.5 h-3.5 text-[#dc2626]" />
        <span>
          Tra cứu lỗi NĐ 106/69 ({matchedCount > 0 ? `${matchedCount} gợi ý` : `${violations.length} điều`})
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="mt-2 bg-white border border-slate-200 rounded-lg p-3 shadow-sm space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo Điều, khoản hoặc nội dung lỗi..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#0f2942]"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer whitespace-nowrap select-none">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="rounded border-slate-300 text-[#0f2942]"
              />
              <span>Hiện tất cả Điều 6–28</span>
            </label>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-md">
            {filtered.length === 0 ? (
              <p className="p-3 text-xs text-slate-500 text-center">
                Không có lỗi khớp. Thử tick &quot;Hiện tất cả Điều 6–28&quot;.
              </p>
            ) : (
              filtered.map((v, idx) => {
                const status = String(v['Hiệu lực / Ghi chú'] || '').trim();
                const isRepealed = status.toLowerCase().includes('bãi bỏ');
                const isAmended = status.toLowerCase().includes('69/2026');
                const isCaution = status.toLowerCase().includes('66.18');
                const minCN = formatMoneyVN(v['Mức phạt tối thiểu (VNĐ)']);
                const maxCN = formatMoneyVN(v['Mức phạt tối đa (VNĐ)']);
                const minTC = formatMoneyVN(v['Phạt min - Tổ chức (VNĐ)']);
                const maxTC = formatMoneyVN(v['Phạt max - Tổ chức (VNĐ)']);

                return (
                  <div
                    key={v.ID_loi || `${v['Điều, khoản, điểm']}_${idx}`}
                    className={`p-2.5 flex items-start justify-between gap-2.5 text-xs ${
                      isRepealed ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#0f2942]">
                          {v['Điều, khoản, điểm']}
                        </span>
                        {isRepealed && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-200 text-slate-700 rounded">
                            Đã bãi bỏ
                          </span>
                        )}
                        {!isRepealed && isAmended && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded">
                            Sửa theo NĐ 69/2026
                          </span>
                        )}
                        {isCaution && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-orange-100 text-orange-800 rounded inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Lưu ý NQ 66.18/2026
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 leading-snug">
                        {v['Tóm tắt nội dung lỗi'] || '(Chưa có mô tả tóm tắt)'}
                      </p>
                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                        {minCN && maxCN && (
                          <span>
                            CN: <b>{minCN}–{maxCN}đ</b>
                          </span>
                        )}
                        {minTC && maxTC && (
                          <span>
                            TC: <b>{minTC}–{maxTC}đ</b>
                          </span>
                        )}
                        {v['Hình thức phạt bổ sung nếu có'] &&
                          String(v['Hình thức phạt bổ sung nếu có']).toLowerCase() !== 'không có' && (
                            <span className="text-red-700">
                              BS: {v['Hình thức phạt bổ sung nếu có']}
                            </span>
                          )}
                      </div>
                      {v['Thẩm quyền xử phạt (Công an nhân dân)'] && (
                        <p className="text-[11px] text-slate-600">
                          <span className="font-medium text-slate-700">Thẩm quyền CAND:</span>{' '}
                          {v['Thẩm quyền xử phạt (Công an nhân dân)']}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isRepealed}
                      onClick={() => onInsertViolation(buildViolationCitationText(v))}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Chèn</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}