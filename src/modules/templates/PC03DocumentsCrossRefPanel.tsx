import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileCheck2,
  FolderOpen,
  X,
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

const TARGET_FIELD_OPTIONS: { key: keyof PC03Record; label: string }[] = [
  { key: 'Tham_duyet_nghiem_thu_PCCC', label: 'Thẩm duyệt / Nghiệm thu PCCC (Mục I)' },
  { key: 'Thuc_hien_kien_nghi_cu', label: 'Thực hiện kiến nghị cũ (Mục I)' },
  { key: 'Thong_tin_phap_ly_DN', label: 'Thông tin pháp lý doanh nghiệp (Mục I)' },
  { key: 'KQ_2_1_a', label: 'Mục 2.1.a — Tuyên truyền, phổ biến kiến thức PCCC&CNCH' },
  { key: 'KQ_2_1_b', label: 'Mục 2.1.b — Huấn luyện, bồi dưỡng nghiệp vụ PCCC&CNCH' },
  { key: 'KQ_2_1_c', label: 'Mục 2.1.c — Thành lập Đội PCCC&CNCH / phân công nhiệm vụ' },
  { key: 'KQ_2_1_d', label: 'Mục 2.1.d — Ban hành nội quy PCCC, CNCH' },
  { key: 'KQ_2_1_e', label: 'Mục 2.1.e — Tự kiểm tra, giám sát (PC02, PC04)' },
  { key: 'KQ_2_1_f', label: 'Mục 2.1.f — Phương án CC, CNCH (PC06) & thực tập' },
  { key: 'KQ_2_1_g', label: 'Mục 2.1.g — Trang bị, bảo dưỡng phương tiện PCCC&CNCH' },
  { key: 'KQ_2_1_h', label: 'Mục 2.1.h — Hồ sơ quản lý, theo dõi PCCC&CNCH' },
  { key: 'KQ_2_1_i', label: 'Mục 2.1.i — Khai báo dữ liệu & truyền tin báo cháy' },
  { key: 'KQ_2_1_k', label: 'Mục 2.1.k — Bảo hiểm cháy, nổ bắt buộc' },
  { key: 'KQ_2_1_l', label: 'Mục 2.1.l — Cải tạo, tự thẩm định (PC13), nghiệm thu PCCC' },
  { key: 'KQ_2_2_khac_phuc', label: 'Mục 2.2 — Khắc phục tồn tại, xử phạt' },
];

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

  // 1. Thẩm duyệt / thẩm định / nghiệm thu PCCC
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

  // 2. Biên bản kiểm tra gần nhất
  if (typeLower.includes('biên bản kiểm tra') || typeLower.includes('pc03')) {
    return {
      targetKey: 'Thuc_hien_kien_nghi_cu',
      targetLabel: 'Thực hiện kiến nghị cũ (Mục I)',
      generatedText: `Theo Biên bản kiểm tra số ${soVB} ngày ${ngayBH} của ${donViBH}: Cơ sở đã tổ chức thực hiện các kiến nghị về an toàn PCCC.`,
    };
  }

  // 3. Bảo hiểm cháy nổ bắt buộc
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

  // 4. Phương án chữa cháy & CNCH
  if (typeLower.includes('phương án')) {
    return {
      targetKey: 'KQ_2_1_f',
      targetLabel: 'Mục 2.1.f — Phương án CC, CNCH (PC06) & thực tập',
      generatedText: `Đã xây dựng Phương án chữa cháy & CNCH số ${soVB} ngày ${ngayBH} (${donViBH}).`,
    };
  }

  // 5. Đội PCCC cơ sở
  if (typeLower.includes('thành lập đội') || typeLower.includes('đội pccc')) {
    return {
      targetKey: 'KQ_2_1_c',
      targetLabel: 'Mục 2.1.c — Thành lập Đội PCCC cơ sở',
      generatedText: `Đã thành lập Đội PCCC cơ sở theo Quyết định số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  // 6. Huấn luyện nghiệp vụ PCCC
  if (typeLower.includes('huấn luyện')) {
    return {
      targetKey: 'KQ_2_1_b',
      targetLabel: 'Mục 2.1.b — Huấn luyện, bồi dưỡng nghiệp vụ PCCC&CNCH',
      generatedText: `Đã tổ chức huấn luyện nghiệp vụ PCCC&CNCH theo văn bản/chứng nhận số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  // 6b. Nội quy PCCC, CNCH
  if (typeLower.includes('nội quy')) {
    return {
      targetKey: 'KQ_2_1_d',
      targetLabel: 'Mục 2.1.d — Ban hành nội quy PCCC, CNCH',
      generatedText: `Đã ban hành nội quy PCCC, CNCH số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  // 6c. Tự kiểm tra / PC02 / PC04
  if (typeLower.includes('tự kiểm tra') || typeLower.includes('pc02') || typeLower.includes('pc04')) {
    return {
      targetKey: 'KQ_2_1_e',
      targetLabel: 'Mục 2.1.e — Tự kiểm tra, giám sát (PC02, PC04)',
      generatedText: `Đã thực hiện tự kiểm tra/báo cáo PCCC theo ${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
    };
  }

  // 7. Quyết định xử phạt / Biên bản VPHC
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

  // 8. Hồ sơ pháp lý / mặc định
  if (typeLower.includes('pháp lý') || typeLower.includes('đăng ký doanh nghiệp')) {
    return {
      targetKey: 'Thong_tin_phap_ly_DN',
      targetLabel: 'Thông tin pháp lý doanh nghiệp (Mục I)',
      generatedText: `${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} do ${donViBH} cấp.`,
    };
  }

  return {
    targetKey: 'KQ_2_1_h',
    targetLabel: 'Mục 2.1.h — Hồ sơ quản lý, theo dõi PCCC&CNCH',
    generatedText: `Đã lưu giữ ${doc['Tên văn bản']} số ${soVB} ngày ${ngayBH} của ${donViBH}.`,
  };
}

export function PC03DocumentsCrossRefPanel({
  facilityId,
  facilityName,
  documents,
  currentForm,
  onApplyToField,
}: PC03DocumentsCrossRefPanelProps) {
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(true);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [pendingDoc, setPendingDoc] = useState<DocumentRecord | null>(null);
  const [selectedTargetKey, setSelectedTargetKey] =
    useState<keyof PC03Record>('Tham_duyet_nghiem_thu_PCCC');
  const [draftText, setDraftText] = useState('');

  const sortedDocs = useMemo(() => {
    return [...documents].sort((a, b) => {
      const da = a['Ngày ban hành'] || '';
      const db = b['Ngày ban hành'] || '';
      return db.localeCompare(da);
    });
  }, [documents]);

  if (!facilityId) return null;

  const openApplyConfirm = (doc: DocumentRecord) => {
    const suggestion = buildSuggestedMapping(doc);
    setPendingDoc(doc);
    setSelectedTargetKey(suggestion.targetKey);
    setDraftText(suggestion.generatedText);
  };

  const existingTargetValue = String(currentForm[selectedTargetKey] || '').trim();

  const handleConfirmApply = (mode: 'replace' | 'append') => {
    if (!draftText.trim()) return;
    onApplyToField(selectedTargetKey, draftText.trim(), mode);
    setPendingDoc(null);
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
              {sortedDocs.length} tài liệu của {facilityName || facilityId}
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
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {sortedDocs.map((doc) => {
                const bhStatus = getInsuranceStatus(doc);
                const fineNum = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));
                const hasFine = Number.isFinite(fineNum) && fineNum > 0;
                const suggestion = buildSuggestedMapping(doc);

                return (
                  <div
                    key={doc.ID_quanly}
                    className="p-3 bg-white hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-semibold text-[#0f2942]">{doc['Loại văn bản']}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-slate-700">
                          Số: {doc['Số văn bản'] || '—'}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums text-slate-600">
                          Ngày BH: {formatDateVN(doc['Ngày ban hành'])}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700">
                        {doc['Tên văn bản']}{' '}
                        <span className="text-slate-500">— {doc['Đơn vị ban hành']}</span>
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
                            Xử phạt VPHC: {formatVND(fineNum)}
                          </span>
                        )}

                        {doc['File lưu'] && (
                          <button
                            type="button"
                            onClick={() => handleOpenFile(doc)}
                            disabled={openingDocId === doc.ID_quanly}
                            className="inline-flex items-center gap-1 text-[#0f2942] font-semibold hover:underline disabled:opacity-60"
                          >
                            <span>{openingDocId === doc.ID_quanly ? 'Đang mở...' : 'Mở file'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}

                        <span className="text-slate-400">
                          Gợi ý chèn → {suggestion.targetLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openApplyConfirm(doc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-slate-100 hover:bg-[#0f2942] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Áp dụng vào biên bản</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Confirmation Modal / Box before writing to any PC03 field */}
          {pendingDoc && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4">
              <div className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
                <div className="px-5 py-3.5 bg-[#0f2942] text-white flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold">Xác nhận áp dụng tài liệu vào Biên bản PC03</h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {pendingDoc['Loại văn bản']} · Số {pendingDoc['Số văn bản'] || '—'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDoc(null)}
                    className="p-1 text-slate-300 hover:text-white rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trường đích trên Biên bản PC03
                    </label>
                    <select
                      value={selectedTargetKey}
                      onChange={(e) =>
                        setSelectedTargetKey(e.target.value as keyof PC03Record)
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                    >
                      {TARGET_FIELD_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label} ({opt.key})
                        </option>
                      ))}
                    </select>
                  </div>

                  {existingTargetValue && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs">
                      <p className="font-semibold text-amber-900">
                        Giá trị hiện có tại trường {selectedTargetKey}:
                      </p>
                      <p className="text-amber-800 mt-1 whitespace-pre-wrap">
                        {existingTargetValue}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nội dung sẽ đưa vào biên bản (có thể chỉnh sửa trước khi xác nhận)
                    </label>
                    <textarea
                      rows={3}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                    />
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingDoc(null)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                  >
                    Hủy
                  </button>
                  {existingTargetValue && (
                    <button
                      type="button"
                      onClick={() => handleConfirmApply('append')}
                      className="px-3.5 py-2 text-xs font-semibold text-[#0f2942] bg-white border border-[#0f2942] rounded-lg hover:bg-[#0f2942]/5"
                    >
                      Chèn thêm vào cuối
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleConfirmApply('replace')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg"
                  >
                    {existingTargetValue ? 'Xác nhận ghi đè' : 'Xác nhận áp dụng'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}