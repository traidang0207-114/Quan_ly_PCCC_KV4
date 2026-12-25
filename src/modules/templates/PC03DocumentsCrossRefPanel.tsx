import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FolderOpen,
  Send,
} from 'lucide-react';
import { DocumentRecord, PC03Record } from '../../types/pccc';
import { daysUntil, formatDateVN, formatVND, getDirectHttpUrl } from '../../utils/format';
import { getStoredSession, pcccApi } from '../../services/api';
import { useToast } from '../../components/ToastProvider';

interface PC03DocumentsCrossRefPanelProps {
  facilityId: string;
  facilityName: string;
  documents: DocumentRecord[];
  currentForm: PC03Record;
  onApplyToField: (targetKey: keyof PC03Record, text: string, mode: 'replace' | 'append') => void;
}

interface SuggestedMapping {
  targetKey: keyof PC03Record;
  targetLabel: string;
  generatedText: string;
}

function getInsuranceStatus(doc: DocumentRecord) {
  const isInsurance =
    doc['Loại văn bản'].toLowerCase().includes('bảo hiểm') ||
    doc['Tên văn bản'].toLowerCase().includes('bảo hiểm');
  if (!isInsurance) return null;

  const remain = daysUntil(doc['Ngày đến hạn']);
  if (remain === null) {
    return { label: 'Chưa có ngày đến hạn', tone: 'neutral' as const, remain: null };
  }
  if (remain < 0) {
    return {
      label: `Đã hết hạn (${Math.abs(remain)} ngày)`,
      tone: 'expired' as const,
      remain,
    };
  }
  if (remain <= 60) {
    return {
      label: `Sắp hết hạn (còn ${remain} ngày)`,
      tone: 'expiring' as const,
      remain,
    };
  }
  return {
    label: `Còn hạn (đến ${formatDateVN(doc['Ngày đến hạn'])})`,
    tone: 'valid' as const,
    remain,
  };
}

function buildSuggestedMapping(doc: DocumentRecord): SuggestedMapping {
  const typeLower = `${doc['Loại văn bản']} ${doc['Tên văn bản']}`.toLowerCase();
  const soVB = doc['Số văn bản'] || '...';
  const ngayBH = formatDateVN(doc['Ngày ban hành']);
  const donViBH = doc['Đơn vị ban hành'] || '...';

  if (
    typeLower.includes('thẩm duyệt') ||
    typeLower.includes('thẩm định') ||
    typeLower.includes('nghiệm thu')
  ) {
    return {
      targetKey: 'Tham_duyet_nghiem_thu_PCCC',
      targetLabel: 'Thẩm duyệt / Nghiệm thu PCCC (Mục I)',
      generatedText: `Văn bản số ${soVB} ngày ${ngayBH} của ${donViBH}`,
    };
  }

  if (typeLower.includes('biên bản kiểm tra') || typeLower.includes('pc03')) {
    return {
      targetKey: 'Thuc_hien_kien_nghi_cu',
      targetLabel: 'Thực hiện kiến nghị cũ (Mục I)',
      generatedText: `Theo Biên bản kiểm tra số ${soVB} ngày ${ngayBH} của ${donViBH}: Cơ sở đã tổ chức thực hiện các kiến nghị về an toàn PCCC.`,
    };
  }

  if (typeLower.includes('bảo hiểm')) {
    const status = getInsuranceStatus(doc);
    const expiryText = doc['Ngày đến hạn']
      ? `có hiệu lực đến ngày ${formatDateVN(doc['Ngày đến hạn'])}`
      : '';
    const statusSuffix =
      status?.tone === 'expired' ? ' (Đã hết hạn, đề nghị tái tục ngay).' : '.';
    return {
      targetKey: 'KQ_2_1_k',
      targetLabel: 'Mục 2.1.k — Bảo hiểm cháy, nổ bắt buộc',
      generatedText: `Đã mua bảo hiểm cháy, nổ bắt buộc theo GCN số ${soVB} ngày ${ngayBH} của ${donViBH}${expiryText ? `, ${expiryText}` : ''}${statusSuffix}`,
    };
  }

  if (typeLower.includes('phương án')) {
    return {
      targetKey: 'KQ_2_1_f',
      targetLabel: 'Mục 2.1.f — Phương án CC, CNCH (PC06)',
      generatedText: `Đã xây dựng Phương án chữa cháy & CNCH số ${soVB} ngày ${ngayBH} (${donViBH}).`,
    };
  }

  if (typeLower.includes('thành lập đội') || typeLower.includes('đội pccc')) {
    return {
      targetKey: 'KQ_2_1_c',
      targetLabel: 'Mục 2.1.c — Đội PCCC cơ sở',
      generatedText: `Đã thành lập Đội PCCC cơ sở theo Quyết định số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  if (typeLower.includes('huấn luyện')) {
    return {
      targetKey: 'KQ_2_1_b',
      targetLabel: 'Mục 2.1.b — Huấn luyện nghiệp vụ PCCC&CNCH',
      generatedText: `Đã tổ chức huấn luyện nghiệp vụ PCCC&CNCH theo văn bản/chứng nhận số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  if (typeLower.includes('nội quy')) {
    return {
      targetKey: 'KQ_2_1_d',
      targetLabel: 'Mục 2.1.d — Nội quy PCCC, CNCH',
      generatedText: `Đã ban hành nội quy PCCC, CNCH số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  if (typeLower.includes('tự kiểm tra') || typeLower.includes('pc02') || typeLower.includes('pc04')) {
    return {
      targetKey: 'KQ_2_1_e',
      targetLabel: 'Mục 2.1.e — Tự kiểm tra, giám sát (PC02, PC04)',
      generatedText: `Đã thực hiện tự kiểm tra/báo cáo PCCC theo ${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  if (typeLower.includes('xử phạt') || typeLower.includes('vi phạm hành chính')) {
    const fineNum = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));
    const fineText =
      Number.isFinite(fineNum) && fineNum > 0 ? ` với số tiền ${formatVND(fineNum)}` : '';
    return {
      targetKey: 'KQ_2_2_khac_phuc',
      targetLabel: 'Mục 2.2 — Khắc phục tồn tại, xử phạt',
      generatedText: `Cơ sở từng bị xử lý theo ${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} của ${donViBH}${fineText}.`,
    };
  }

  if (typeLower.includes('pháp lý') || typeLower.includes('đăng ký doanh nghiệp')) {
    return {
      targetKey: 'Thong_tin_phap_ly_DN',
      targetLabel: 'Thông tin pháp lý DN (Mục I)',
      generatedText: `${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} do ${donViBH} cấp.`,
    };
  }

  return {
    targetKey: 'KQ_2_1_h',
    targetLabel: 'Mục 2.1.h — Hồ sơ quản lý PCCC&CNCH',
    generatedText: `Đã lưu giữ ${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
  };
}

export function PC03DocumentsCrossRefPanel({
  facilityId,
  facilityName,
  documents,
  onApplyToField,
}: PC03DocumentsCrossRefPanelProps) {
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(true);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const sortedDocs = useMemo(() => {
    return [...documents].sort((a, b) => {
      const da = a['Ngày ban hành'] || '';
      const db = b['Ngày ban hành'] || '';
      return db.localeCompare(da);
    });
  }, [documents]);

  const selectedDocs = useMemo(
    () => sortedDocs.filter((d) => selectedIds.includes(d.ID_quanly)),
    [sortedDocs, selectedIds]
  );

  // Gom nội dung các tài liệu đã tick theo đúng mục PC03 gợi ý
  const groupedSelections = useMemo(() => {
    const map = new Map<
      keyof PC03Record,
      { targetKey: keyof PC03Record; targetLabel: string; lines: string[] }
    >();
    selectedDocs.forEach((doc) => {
      const s = buildSuggestedMapping(doc);
      const existing = map.get(s.targetKey);
      if (existing) {
        existing.lines.push(s.generatedText);
      } else {
        map.set(s.targetKey, {
          targetKey: s.targetKey,
          targetLabel: s.targetLabel,
          lines: [s.generatedText],
        });
      }
    });
    return Array.from(map.values());
  }, [selectedDocs]);

  const combinedPreviewText = useMemo(() => {
    return groupedSelections
      .map((g) => `[${g.targetLabel}]\n${g.lines.map((l) => `- ${l}`).join('\n')}`)
      .join('\n\n');
  }, [groupedSelections]);

  if (!facilityId) return null;

  const toggleDoc = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = sortedDocs.length > 0 && selectedIds.length === sortedDocs.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedDocs.map((d) => d.ID_quanly));
    }
  };

  const handleApplyAllSelected = () => {
    if (groupedSelections.length === 0) return;
    groupedSelections.forEach((g) => {
      onApplyToField(g.targetKey, g.lines.join('\n'), 'append');
    });
    showToast(
      `Đã đưa ${selectedDocs.length} hồ sơ vào ${groupedSelections.length} mục biên bản`,
      'success'
    );
  };

  const handleCopyPreview = async () => {
    if (!combinedPreviewText) return;
    try {
      await navigator.clipboard.writeText(combinedPreviewText);
      showToast('Đã sao chép nội dung đã chọn', 'success');
    } catch {
      showToast('Không thể sao chép tự động, bạn vui lòng bôi đen trong khung.', 'warning');
    }
  };

  const handleOpenFile = async (doc: DocumentRecord) => {
    const raw = String(doc['File lưu'] || '').trim();
    if (!raw) return;
    const directUrl = getDirectHttpUrl(raw);
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const token = getStoredSession()?.token || '';
    setOpeningDocId(doc.ID_quanly);
    try {
      const res = await pcccApi.resolveDriveFileUrl(token, {
        ID_coso: doc.ID_coso || facilityId,
        facilityName,
        rawPath: raw,
      });
      window.open(res.url, '_blank', 'noopener,noreferrer');
      if (!res.foundExactFile) {
        showToast(
          'Chưa khớp chính xác tên file, đã mở thư mục Google Drive',
          'warning',
          `Đường dẫn lưu: ${raw}`
        );
      }
    } catch (err) {
      showToast(
        'Không tìm được đường dẫn Google Drive',
        'error',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-3 bg-[#0f2942]/5 hover:bg-[#0f2942]/8 flex items-center justify-between gap-3 text-left transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <FolderOpen className="w-4 h-4 text-[#0f2942] shrink-0" />
          <div className="min-w-0">
            <span className="text-sm font-bold text-[#0f2942]">
              Đối chiếu hồ sơ quản lý (HS_quanly)
            </span>
            <span className="text-xs text-slate-600 ml-2 tabular-nums">
              {sortedDocs.length} tài liệu
              {selectedIds.length > 0 ? ` · đã chọn ${selectedIds.length}` : ''}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] shrink-0">
          <span>{expanded ? 'Thu gọn' : 'Mở đối chiếu'}</span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="p-4 border-t border-slate-200 space-y-3">
          {sortedDocs.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              Cơ sở này chưa có đầu tài liệu nào được ghi nhận trong bảng HS_quanly.
            </p>
          ) : (
            <>
              {/* Thanh chọn nhanh */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942]"
                  />
                  <span>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả tài liệu'}</span>
                </label>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-slate-500 hover:text-slate-800 underline"
                  >
                    Xóa chọn ({selectedIds.length})
                  </button>
                )}
              </div>

              {/* Danh sách checkbox đơn giản */}
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                {sortedDocs.map((doc) => {
                  const checked = selectedIds.includes(doc.ID_quanly);
                  const bhStatus = getInsuranceStatus(doc);
                  const fineNum = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));
                  const hasFine = Number.isFinite(fineNum) && fineNum > 0;

                  return (
                    <label
                      key={doc.ID_quanly}
                      className={`p-3 flex items-start gap-3 cursor-pointer transition-colors ${
                        checked ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(doc.ID_quanly)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-semibold text-[#0f2942]">{doc['Loại văn bản']}</span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="font-mono text-slate-700">
                            Số: {doc['Số văn bản'] || '—'}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="tabular-nums text-slate-600">
                            {formatDateVN(doc['Ngày ban hành'])}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700">
                          {doc['Tên văn bản']}{' '}
                          {doc['Đơn vị ban hành'] ? (
                            <span className="text-slate-500">— {doc['Đơn vị ban hành']}</span>
                          ) : null}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          {bhStatus && (
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                bhStatus.tone === 'expired'
                                  ? 'text-[#dc2626]'
                                  : bhStatus.tone === 'expiring'
                                    ? 'text-[#ea580c]'
                                    : bhStatus.tone === 'valid'
                                      ? 'text-emerald-700'
                                      : 'text-slate-500'
                              }`}
                            >
                              {bhStatus.tone === 'expired' ? (
                                <AlertCircle className="w-3.5 h-3.5" />
                              ) : bhStatus.tone === 'expiring' ? (
                                <Clock className="w-3.5 h-3.5" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>BHCNBB: {bhStatus.label}</span>
                            </span>
                          )}

                          {hasFine && (
                            <span className="font-bold text-[#dc2626] tabular-nums">
                              Xử phạt: {formatVND(fineNum)}
                            </span>
                          )}

                          {doc['File lưu'] && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleOpenFile(doc);
                              }}
                              disabled={openingDocId === doc.ID_quanly}
                              className="inline-flex items-center gap-1 text-[#0f2942] font-semibold hover:underline disabled:opacity-60"
                            >
                              <span>{openingDocId === doc.ID_quanly ? 'Đang mở...' : 'Mở file'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Khung nội dung các mục đã chọn ngay bên dưới */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Nội dung hồ sơ đã chọn ({selectedDocs.length})
                  </span>
                  {selectedDocs.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPreview}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                      >
                        Sao chép
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyAllSelected}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#163a5c] rounded-lg"
                      >
                        <Send className="w-3 h-3" />
                        Đưa vào biên bản PC03
                      </button>
                    </div>
                  )}
                </div>

                {selectedDocs.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                    Tick chọn hồ sơ ở danh sách phía trên để hiện nội dung tại đây.
                  </p>
                ) : (
                  <textarea
                    readOnly
                    rows={Math.min(10, Math.max(4, selectedDocs.length * 2 + 1))}
                    value={combinedPreviewText}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:outline-none"
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}