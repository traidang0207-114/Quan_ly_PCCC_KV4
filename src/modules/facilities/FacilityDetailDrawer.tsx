import React, { useState } from 'react';
import {
  Archive,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import { DocumentRecord, FacilityRecord, PC03Record } from '../../types/pccc';
import {
  buildFacilityAddress,
  formatDateVN,
  formatNumber,
  formatVND,
  maskPhoneNumber,
  getDirectHttpUrl,
} from '../../utils/format';
import { getStoredSession, pcccApi } from '../../services/api';

interface FacilityDetailDrawerProps {
  facility: FacilityRecord | null;
  documents: DocumentRecord[];
  pc03List: PC03Record[];
  canEditFacility: boolean;
  canChangeStatus: boolean;
  canCreateDocument: boolean;
  canCreatePC03: boolean;
  onClose: () => void;
  onEdit: (facility: FacilityRecord) => void;
  onCeaseStatus: (facility: FacilityRecord) => void;
  onQuickCreateDocument: (facility: FacilityRecord) => void;
  onQuickCreatePC03: (facility: FacilityRecord) => void;
  onOpenPC03: (record: PC03Record) => void;
}

export function FacilityDetailDrawer({
  facility,
  documents,
  pc03List,
  canEditFacility,
  canChangeStatus,
  canCreateDocument,
  canCreatePC03,
  onClose,
  onEdit,
  onCeaseStatus,
  onQuickCreateDocument,
  onQuickCreatePC03,
  onOpenPC03,
}: FacilityDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'docs' | 'pc03'>('info');
  const [showPhone, setShowPhone] = useState(false);

  if (!facility) return null;

  const isCeased = facility['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0f2942] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
              <span>{facility.ID_coso}</span>
              <span aria-hidden="true">·</span>
              <span>{facility['Số hồ sơ'] || 'Chưa có số HS'}</span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1 leading-snug">
              {facility['Tên cơ sở']}
            </h2>
            <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{buildFacilityAddress(facility)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Đóng ngăn chi tiết"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 shrink-0">
          {canEditFacility && (
            <button
              type="button"
              onClick={() => onEdit(facility)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
          )}
          {canCreateDocument && (
            <button
              type="button"
              onClick={() => onQuickCreateDocument(facility)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Lập hồ sơ</span>
            </button>
          )}
          {canCreatePC03 && (
            <button
              type="button"
              onClick={() => onQuickCreatePC03(facility)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Tạo biên bản kiểm tra</span>
            </button>
          )}
          {canChangeStatus && !isCeased && (
            <button
              type="button"
              onClick={() => onCeaseStatus(facility)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap ml-auto"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Ngưng hoạt động</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-slate-200 flex items-center gap-6 shrink-0 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'info'
                ? 'border-[#0f2942] text-[#0f2942]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Thông tin cơ sở
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('docs')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'docs'
                ? 'border-[#0f2942] text-[#0f2942]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Tài liệu HS_quanly ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pc03')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'pc03'
                ? 'border-[#0f2942] text-[#0f2942]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Biên bản PC03 ({pc03List.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'info' && (
            <div className="space-y-6 text-sm">
              {/* Management & legal */}
              <div>
                <h3 className="text-xs font-bold text-slate-500 pb-2 border-b border-slate-200">
                  Phân loại &amp; Quản lý hồ sơ
                </h3>
                <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  <div>
                    <dt className="text-xs text-slate-500">Phân loại quản lý</dt>
                    <dd
                      className={`font-semibold mt-0.5 ${
                        isCeased ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {facility['Phân loại quản lý']}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Phân loại cấp quản lý</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {facility['Phân loại cấp quản lý']}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Đơn vị quản lý</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {facility['Đơn vị quản lý']}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Cán bộ quản lý</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {facility['Cán bộ quản lý'] || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Số tài khoản CSDL</dt>
                    <dd className="font-mono text-slate-900 mt-0.5">
                      {facility['Số tài khoản'] || 'Chưa định danh'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Số hồ sơ · Ngày lập</dt>
                    <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                      {facility['Số hồ sơ'] || '—'} · {formatDateVN(facility['Ngày lập hồ sơ'])}
                    </dd>
                  </div>
                  {isCeased && (
                    <div className="sm:col-span-2 bg-amber-50/70 border border-amber-200 rounded-lg p-3">
                      <dt className="text-xs font-semibold text-amber-800">
                        Thông tin lưu trữ kết thúc hồ sơ
                      </dt>
                      <dd className="mt-1 text-sm text-amber-950 font-mono tabular-nums">
                        Số lưu trữ: {facility['Số lưu trữ'] || 'Chưa nhập'} · Ngày kết thúc:{' '}
                        {formatDateVN(facility['Ngày kết thúc hồ sơ'])}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Sensitive representative info */}
              <div>
                <h3 className="text-xs font-bold text-slate-500 pb-2 border-b border-slate-200">
                  Người đứng đầu cơ sở / Đại diện pháp luật (Thông tin nhạy cảm)
                </h3>
                <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  <div>
                    <dt className="text-xs text-slate-500">Họ và tên</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {facility['Họ, tên người đứng đầu cơ sở, người đại diện pháp luật'] || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Số điện thoại</dt>
                    <dd className="mt-0.5 flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {showPhone
                          ? facility[
                              'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật'
                            ] || '—'
                          : maskPhoneNumber(
                              facility[
                                'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật'
                              ]
                            )}
                      </span>
                      {facility[
                        'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật'
                      ] && (
                        <button
                          type="button"
                          onClick={() => setShowPhone((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0f2942] hover:underline ml-1"
                        >
                          {showPhone ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Ẩn
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Hiện
                            </>
                          )}
                        </button>
                      )}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">Email liên hệ</dt>
                    <dd className="text-slate-800 mt-0.5">{facility['Địa chỉ email'] || '—'}</dd>
                  </div>
                </dl>
              </div>

              {/* Scale & PCCC specifics */}
              <div>
                <h3 className="text-xs font-bold text-slate-500 pb-2 border-b border-slate-200">
                  Quy mô &amp; Điều kiện PCCC
                </h3>
                <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
                  <div>
                    <dt className="text-xs text-slate-500">Tầng hầm / nổi</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {facility['Số tầng hầm'] || 0} hầm / {facility['Số tầng nổi'] || 0} nổi
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Diện tích sàn</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {formatNumber(facility['Tổng diện tích sàn m2'])} m²
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Khối tích</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {formatNumber(facility['Khối tích m3'])} m³
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Xây dựng / Hoạt động</dt>
                    <dd className="font-mono text-slate-900 mt-0.5 text-xs">
                      {facility['Tháng năm xây dựng'] || '—'} /{' '}
                      {facility['Tháng Năm đưa vào hoạt động'] || '—'}
                    </dd>
                  </div>
                </dl>

                <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <div>
                    <dt className="text-xs text-slate-500">Lĩnh vực &amp; Tính chất</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {facility['Lĩnh vực hoạt động']}
                    </dd>
                    <dd className="text-xs text-slate-500 mt-0.5">
                      {facility['Tính chất hoạt động']}
                    </dd>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <p>
                      Diện thẩm duyệt PCCC:{' '}
                      <strong className="text-slate-900">
                        {facility['Thuộc diện thẩm duyệt, thẩm định về PCCC']}
                      </strong>
                    </p>
                    <p>
                      Diện mua BHCNBB:{' '}
                      <strong className="text-slate-900">
                        {facility['Thuộc diện mua bảo hiểm cháy, nổ bắt buộc']}
                      </strong>
                    </p>
                    <p>
                      Trước Luật PCCC 2001:{' '}
                      <strong
                        className={
                          facility[
                            'Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001'
                          ] === 'Có'
                            ? 'text-[#dc2626]'
                            : 'text-slate-900'
                        }
                      >
                        {
                          facility[
                            'Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001'
                          ]
                        }
                      </strong>
                    </p>
                    <p>
                      Tồn tại trước 01/7/2025:{' '}
                      <strong
                        className={
                          facility[
                            'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025'
                          ] === 'Có'
                            ? 'text-[#dc2626]'
                            : 'text-slate-900'
                        }
                      >
                        {
                          facility[
                            'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025'
                          ]
                        }
                      </strong>
                    </p>
                  </div>
                </dl>

                {facility['Thông tin đặc thù khác'] && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <p className="text-xs text-slate-500">Thông tin đặc thù khác</p>
                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                      {facility['Thông tin đặc thù khác']}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="space-y-3">
              {documents.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-700 mt-2">
                    Chưa có tài liệu nào trong HS_quanly
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Cơ sở này chưa ghi nhận đầu văn bản hoặc file số hóa.
                  </p>
                  {canCreateDocument && (
                    <button
                      type="button"
                      onClick={() => onQuickCreateDocument(facility)}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      <span>Thêm đầu tài liệu đầu tiên</span>
                    </button>
                  )}
                </div>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.ID_quanly}
                    className="border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">
                          {doc['Loại văn bản']} · {doc['Hình thức lưu']}
                        </p>
                        <h4 className="text-sm font-semibold text-slate-900 mt-0.5">
                          {doc['Tên văn bản']}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5 tabular-nums">
                          <span>Số VB: {doc['Số văn bản'] || '—'}</span>
                          <span aria-hidden="true">·</span>
                          <span>Ngày BH: {formatDateVN(doc['Ngày ban hành'])}</span>
                          {doc['Ngày đến hạn'] && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#ea580c] font-medium">
                                Đến hạn: {formatDateVN(doc['Ngày đến hạn'])}
                              </span>
                            </>
                          )}
                          {Number(doc['Số tiền']) > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#dc2626] font-semibold">
                                Phạt: {formatVND(doc['Số tiền'])}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      {doc['File lưu'] ? (
                        <button
                          type="button"
                          onClick={async () => {
                            const raw = String(doc['File lưu'] || '').trim();
                            const direct = getDirectHttpUrl(raw);
                            if (direct) {
                              window.open(direct, '_blank', 'noopener,noreferrer');
                              return;
                            }
                            try {
                              const res = await pcccApi.resolveDriveFileUrl(
                                getStoredSession()?.token || '',
                                {
                                  ID_coso: doc.ID_coso || facility.ID_coso,
                                  facilityName: facility['Tên cơ sở'] || '',
                                  rawPath: raw,
                                }
                              );
                              window.open(res.url, '_blank', 'noopener,noreferrer');
                            } catch {
                              // ignore
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>Mở file</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-[#ea580c] whitespace-nowrap shrink-0">
                          Chưa số hóa
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'pc03' && (
            <div className="space-y-3">
              {pc03List.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
                  <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-700 mt-2">
                    Chưa có biên bản kiểm tra PC03
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Chưa phát sinh bản ghi kiểm tra an toàn PCCC nào cho cơ sở này.
                  </p>
                  {canCreatePC03 && (
                    <button
                      type="button"
                      onClick={() => onQuickCreatePC03(facility)}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Tạo biên bản PC03 ngay</span>
                    </button>
                  )}
                </div>
              ) : (
                pc03List.map((bb) => (
                  <div
                    key={bb.ID_BBKT}
                    className="border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                          <span>{bb.ID_BBKT}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Ngày KT: {bb.Ngay_KT}/{bb.Thang_KT}/{bb.Nam_KT}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              bb.Trang_thai_xuat.includes('Đã xuất')
                                ? 'text-emerald-700 font-semibold font-sans'
                                : 'text-amber-700 font-semibold font-sans'
                            }
                          >
                            {bb.Trang_thai_xuat || 'Bản nháp'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                          Trưởng đoàn: {bb.Ho_ten_DD_doan_KT || '—'}
                        </p>
                        {bb.Danh_gia_chung && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {bb.Danh_gia_chung}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenPC03(bb)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0f2942] border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Mở biên bản
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}