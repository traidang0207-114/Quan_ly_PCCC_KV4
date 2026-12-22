import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  getActiveTemplates,
  getRoadmapTemplates,
  TemplateDefinition,
} from '../../config/templates';
import { BootstrapData, FacilityRecord, PC03Record } from '../../types/pccc';
import { PC03Editor } from './PC03Editor';

interface TemplatesModuleProps {
  data: BootstrapData;
  currentOfficerName?: string;
  initialPC03Record: PC03Record | null;
  initialFacilityForPC03: FacilityRecord | null;
  onClearInitialIntent: () => void;
  canCreate: boolean;
  canEdit: boolean;
  canExport: boolean;
  onSavePC03: (record: PC03Record) => Promise<PC03Record>;
  onExportPC03: (record: PC03Record) => Promise<PC03Record>;
}

export function TemplatesModule({
  data,
  currentOfficerName,
  initialPC03Record,
  initialFacilityForPC03,
  onClearInitialIntent,
  canCreate,
  canEdit,
  canExport,
  onSavePC03,
  onExportPC03,
}: TemplatesModuleProps) {
  const [editorMode, setEditorMode] = useState(false);
  const [activeRecord, setActiveRecord] = useState<PC03Record | null>(null);
  const [activeFacility, setActiveFacility] = useState<FacilityRecord | null>(null);
  const [search, setSearch] = useState('');
  const [inspectTemplate, setInspectTemplate] = useState<TemplateDefinition | null>(null);

  useEffect(() => {
    if (initialPC03Record) {
      setActiveRecord(initialPC03Record);
      setActiveFacility(null);
      setEditorMode(true);
      onClearInitialIntent();
    } else if (initialFacilityForPC03 && canCreate) {
      setActiveRecord(null);
      setActiveFacility(initialFacilityForPC03);
      setEditorMode(true);
      onClearInitialIntent();
    }
  }, [initialPC03Record, initialFacilityForPC03, canCreate, onClearInitialIntent]);

  if (editorMode) {
    return (
      <PC03Editor
        data={data}
        initialRecord={activeRecord}
        initialFacility={activeFacility}
        currentOfficerName={currentOfficerName}
        canEdit={canEdit || canCreate}
        canExport={canExport}
        onBack={() => {
          setEditorMode(false);
          setActiveRecord(null);
          setActiveFacility(null);
        }}
        onSaveDraft={onSavePC03}
        onExportDocsPdf={onExportPC03}
      />
    );
  }

  const activeTemplates = getActiveTemplates();
  const roadmapTemplates = getRoadmapTemplates();

  const filteredPC03 = data.PC03_MailMerge.filter((rec) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${rec.ID_BBKT} ${rec.ID_coso} ${rec.Ten_co_so} ${rec.Ho_ten_DD_doan_KT}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Kho biểu mẫu nghiệp vụ &amp; Xuất văn bản tự động
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kiến trúc Template Registry mở rộng linh hoạt — kết nối trộn dữ liệu Google Docs/PDF
            chuẩn theo bảng MailMerge.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setActiveRecord(null);
              setActiveFacility(null);
              setEditorMode(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Soạn Biên bản PC03 mới</span>
          </button>
        )}
      </div>

      {/* Active Templates */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#0f2942]">Biểu mẫu đang hoạt động</h2>
        <div className="grid grid-cols-1 gap-4">
          {activeTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-[#0f2942] text-white flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0f2942]">{tpl.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tpl.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Sheet: {tpl.targetSheet}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-semibold">Đang hoạt động</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{tpl.name}</h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRecord(null);
                      setActiveFacility(null);
                      setEditorMode(true);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg whitespace-nowrap"
                  >
                    Tạo biên bản mới
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PC03 Records Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Danh sách Biên bản kiểm tra PC03 đã lập ({data.PC03_MailMerge.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bấm vào từng bản ghi để tiếp tục chỉnh sửa, xem trước hoặc xuất Google Docs / PDF.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã BB, cơ sở, trưởng đoàn..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
            />
          </div>
        </div>

        {filteredPC03.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Chưa có biên bản kiểm tra PC03 nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Mã BB · Ngày KT</th>
                  <th className="py-3 px-4">Cơ sở kiểm tra</th>
                  <th className="py-3 px-4">Đại diện đoàn KT</th>
                  <th className="py-3 px-4">Trạng thái &amp; File xuất</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPC03.map((rec) => (
                  <tr key={rec.ID_BBKT} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums">
                      <p className="font-semibold text-slate-900">{rec.ID_BBKT}</p>
                      <p className="text-slate-500 mt-0.5">
                        {rec.Ngay_KT}/{rec.Thang_KT}/{rec.Nam_KT}
                      </p>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-semibold text-slate-900 line-clamp-1">{rec.Ten_co_so}</p>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{rec.ID_coso}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">{rec.Ho_ten_DD_doan_KT || '—'}</p>
                      <p className="text-slate-500 mt-0.5">{rec.Chuc_vu_DD_doan_KT || ''}</p>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <p
                        className={`font-semibold ${
                          rec.Trang_thai_xuat.includes('Đã xuất')
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {rec.Trang_thai_xuat || 'Bản nháp'}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        {rec.Link_Docs_PC03 && (
                          <a
                            href={rec.Link_Docs_PC03}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#0f2942] hover:underline font-medium"
                          >
                            <span>Docs</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {rec.Link_PDF_PC03 && (
                          <a
                            href={rec.Link_PDF_PC03}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#dc2626] hover:underline font-medium"
                          >
                            <span>PDF</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRecord(rec);
                          setActiveFacility(null);
                          setEditorMode(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0f2942] border border-slate-300 rounded-lg hover:bg-slate-100"
                      >
                        {canEdit ? 'Mở & Chỉnh sửa' : 'Xem & Xuất'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Roadmap Extension Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-500" />
            <span>Biểu mẫu mở rộng chờ tích hợp (Template Registry Schema)</span>
          </h2>
          <span className="text-xs text-slate-500">Đã cấu hình sẵn khung trong src/config/templates/</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {roadmapTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-dashed border-slate-300 rounded-xl p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">{tpl.code}</span>
                  <span>Chờ kích hoạt</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">{tpl.name}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{tpl.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400">{tpl.targetSheet}</span>
                <button
                  type="button"
                  onClick={() => setInspectTemplate(tpl)}
                  className="font-semibold text-[#0f2942] hover:underline"
                >
                  Xem schema ({tpl.fields.length})
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Schema Inspection Modal */}
      {inspectTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0f2942] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-bold">{inspectTemplate.name}</h3>
                  <p className="text-xs text-slate-300 font-mono">
                    {inspectTemplate.code} · Sheet đích: {inspectTemplate.targetSheet}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectTemplate(null)}
                className="p-1 text-slate-300 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              <p className="text-xs text-slate-600 leading-relaxed">{inspectTemplate.description}</p>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {inspectTemplate.fields.map((f) => (
                  <div key={f.key} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{f.label}</p>
                      <p className="text-slate-500">{f.group}</p>
                    </div>
                    <span className="font-mono text-slate-600">{f.key}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-right">
              <button
                type="button"
                onClick={() => setInspectTemplate(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
