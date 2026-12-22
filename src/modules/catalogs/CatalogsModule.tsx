import React, { useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { PC03_SECTION_21_ITEMS } from '../../config/templates/pc03';
import { CatalogSheetKey, ManageCatalogPayload } from '../../services/api';
import {
  BootstrapData,
  CBKTRecord,
  KhuphoRecord,
  LinhVucRecord,
  LoaiVanBanRecord,
  PC03PhraseColumn,
  TenduongRecord,
} from '../../types/pccc';
import { ConfirmDialog } from '../../components/ConfirmDialog';

interface CatalogsModuleProps {
  data: BootstrapData;
  canCreate: boolean;
  canEdit: boolean;
  onManageCatalog: (payload: ManageCatalogPayload) => Promise<void>;
}

const CATALOG_TABS: { key: CatalogSheetKey; label: string }[] = [
  { key: 'CBKT', label: 'Cán bộ kiểm tra (CBKT)' },
  { key: 'Khupho', label: 'Khu phố (Khupho)' },
  { key: 'Tenduong', label: 'Tên đường (Tenduong)' },
  { key: 'linhvuc_data', label: 'Lĩnh vực hoạt động' },
  { key: 'loai_vanban', label: 'Loại văn bản' },
  { key: 'Danh_muc_mau_PC03', label: 'Cụm từ mẫu PC03 (11 cột)' },
];

export function CatalogsModule({
  data,
  canCreate,
  canEdit,
  onManageCatalog,
}: CatalogsModuleProps) {
  const [activeTab, setActiveTab] = useState<CatalogSheetKey>('CBKT');
  const [saving, setSaving] = useState(false);

  // Modal state for standard 5 catalog sheets
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [fieldA, setFieldA] = useState('');
  const [fieldB, setFieldB] = useState('');
  const [fieldC, setFieldC] = useState('');
  const [fieldD, setFieldD] = useState('');
  const [fieldE, setFieldE] = useState('');

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // PC03 phrases editor state
  const [selectedPhraseCol, setSelectedPhraseCol] = useState<PC03PhraseColumn>('KQ_2_1_a');
  const [newPhrase, setNewPhrase] = useState('');
  const [editingPhraseIndex, setEditingPhraseIndex] = useState<number | null>(null);
  const [editingPhraseText, setEditingPhraseText] = useState('');

  const openAdd = () => {
    setIsEditing(false);
    const prefix =
      activeTab === 'CBKT'
        ? `CB${String(data.CBKT.length + 1).padStart(2, '0')}`
        : activeTab === 'Khupho'
          ? `KP${String(data.Khupho.length + 1).padStart(2, '0')}`
          : activeTab === 'Tenduong'
            ? `TD${String(data.Tenduong.length + 1).padStart(2, '0')}`
            : activeTab === 'linhvuc_data'
              ? `LV${String(data.linhvuc_data.length + 1).padStart(2, '0')}`
              : `VB${String(data.loai_vanban.length + 1).padStart(2, '0')}`;
    setFieldA(prefix);
    setFieldB('');
    setFieldC(activeTab === 'CBKT' ? 'Đại úy' : '');
    setFieldD(activeTab === 'CBKT' ? 'Cán bộ' : '');
    setFieldE(activeTab === 'CBKT' ? 'Xóm Chiếu' : '');
    setModalOpen(true);
  };

  const openEditRow = (a: string, b: string, c = '', d = '', e = '') => {
    setIsEditing(true);
    setFieldA(a);
    setFieldB(b);
    setFieldC(c);
    setFieldD(d);
    setFieldE(e);
    setModalOpen(true);
  };

  const handleSaveRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldA.trim() || !fieldB.trim()) return;

    let record:
      | CBKTRecord
      | KhuphoRecord
      | TenduongRecord
      | LinhVucRecord
      | LoaiVanBanRecord;

    if (activeTab === 'CBKT') {
      const fullName = fieldB.trim();
      record = {
        ID_CBKT: fieldA.trim(),
        'Tên CBKT': fullName,
        'Họ tên': fullName,
        'Cấp bậc': fieldC.trim(),
        'Chức vụ': fieldD.trim(),
        'Phường phụ trách mặc định': fieldE.trim(),
      };
    } else if (activeTab === 'Khupho') {
      record = { ID_khupho: fieldA.trim(), 'Khu phố': fieldB.trim(), KP: fieldC.trim() };
    } else if (activeTab === 'Tenduong') {
      record = { ID_tenduong: fieldA.trim(), 'Tên đường': fieldB.trim() };
    } else if (activeTab === 'linhvuc_data') {
      record = {
        ID_linhvuc: fieldA.trim(),
        'Lĩnh vực hoạt động': fieldB.trim(),
        'Tính chất hoạt động': fieldC.trim(),
      };
    } else {
      record = {
        ID_loaiVB: fieldA.trim(),
        'Loại văn bản': fieldB.trim(),
        'Tên văn bản': fieldC.trim(),
        'Ký hiệu': fieldD.trim(),
      };
    }

    setSaving(true);
    try {
      await onManageCatalog({
        sheet: activeTab,
        operation: isEditing ? 'update' : 'create',
        record,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async () => {
    if (!deleteId) return;
    setSaving(true);
    try {
      await onManageCatalog({
        sheet: activeTab,
        operation: 'delete',
        id: deleteId,
      });
      setDeleteId(null);
    } finally {
      setSaving(false);
    }
  };

  // PC03 phrases handlers
  const currentPhrases = data.Danh_muc_mau_PC03[selectedPhraseCol] || [];

  const handleAddPhrase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhrase.trim()) return;
    setSaving(true);
    try {
      await onManageCatalog({
        sheet: 'Danh_muc_mau_PC03',
        operation: 'update_pc03_phrases',
        column: selectedPhraseCol,
        phrases: [...currentPhrases, newPhrase.trim()],
      });
      setNewPhrase('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditedPhrase = async (idx: number) => {
    if (!editingPhraseText.trim()) return;
    const updated = currentPhrases.map((item, i) => (i === idx ? editingPhraseText.trim() : item));
    setSaving(true);
    try {
      await onManageCatalog({
        sheet: 'Danh_muc_mau_PC03',
        operation: 'update_pc03_phrases',
        column: selectedPhraseCol,
        phrases: updated,
      });
      setEditingPhraseIndex(null);
      setEditingPhraseText('');
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhrase = async (idx: number) => {
    const updated = currentPhrases.filter((_, i) => i !== idx);
    setSaving(true);
    try {
      await onManageCatalog({
        sheet: 'Danh_muc_mau_PC03',
        operation: 'update_pc03_phrases',
        column: selectedPhraseCol,
        phrases: updated,
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedMeta = PC03_SECTION_21_ITEMS.find((i) => i.kqKey === selectedPhraseCol);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Danh mục dùng chung hệ thống
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý 6 bảng chuẩn hóa dữ liệu (CBKT, Khupho, Tenduong, linhvuc_data, loai_vanban,
            Danh_muc_mau_PC03).
          </p>
        </div>

        {activeTab !== 'Danh_muc_mau_PC03' && canCreate && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm mục mới</span>
          </button>
        )}
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-2">
        {CATALOG_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0f2942] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'Danh_muc_mau_PC03' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Column selector */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
            <p className="px-2.5 py-1.5 text-xs font-bold text-slate-500">
              11 cột cụm từ mẫu (KQ_2_1_a → KQ_2_1_l)
            </p>
            {PC03_SECTION_21_ITEMS.map((item) => {
              const active = selectedPhraseCol === item.kqKey;
              const count = (data.Danh_muc_mau_PC03[item.kqKey] || []).length;
              return (
                <button
                  key={item.kqKey}
                  type="button"
                  onClick={() => {
                    setSelectedPhraseCol(item.kqKey);
                    setEditingPhraseIndex(null);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    active ? 'bg-[#0f2942] text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold">{item.kqKey}</span>
                    <span className={active ? 'text-slate-300' : 'text-slate-400'}>
                      {count} mẫu
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-0.5 line-clamp-1 ${
                      active ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {item.title}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Phrases editor */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <p className="text-xs font-mono font-semibold text-[#0f2942]">{selectedPhraseCol}</p>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">{selectedMeta?.title}</h2>
            </div>

            <div className="space-y-2.5">
              {currentPhrases.map((phrase, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  {editingPhraseIndex === idx ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={editingPhraseText}
                        onChange={(e) => setEditingPhraseText(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPhraseIndex(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveEditedPhrase(idx)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0f2942] rounded-lg"
                        >
                          Lưu thay đổi
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-slate-800 leading-relaxed">{phrase}</p>
                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPhraseIndex(idx);
                              setEditingPhraseText(phrase);
                            }}
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] hover:bg-white rounded"
                            title="Sửa câu mẫu"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRemovePhrase(idx)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] hover:bg-white rounded"
                            title="Xóa câu mẫu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {canCreate && (
              <form
                onSubmit={handleAddPhrase}
                className="pt-3 border-t border-slate-200 space-y-2.5"
              >
                <label className="block text-xs font-semibold text-slate-700">
                  Thêm cụm từ mẫu mới cho {selectedPhraseCol}
                </label>
                <textarea
                  rows={2}
                  value={newPhrase}
                  onChange={(e) => setNewPhrase(e.target.value)}
                  placeholder="Nhập nội dung câu mẫu chuẩn nghiệp vụ..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
                <div className="text-right">
                  <button
                    type="submit"
                    disabled={saving || !newPhrase.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm câu mẫu</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-32">Mã danh mục</th>
                  {activeTab === 'CBKT' && (
                    <>
                      <th className="py-3 px-4">Cấp bậc</th>
                      <th className="py-3 px-4">Họ tên</th>
                      <th className="py-3 px-4">Chức vụ</th>
                      <th className="py-3 px-4">Phường phụ trách mặc định</th>
                    </>
                  )}
                  {activeTab === 'Khupho' && (
                    <>
                      <th className="py-3 px-4">Khu phố</th>
                      <th className="py-3 px-4">Ký hiệu KP</th>
                    </>
                  )}
                  {activeTab === 'Tenduong' && <th className="py-3 px-4">Tên đường</th>}
                  {activeTab === 'linhvuc_data' && (
                    <>
                      <th className="py-3 px-4">Lĩnh vực hoạt động</th>
                      <th className="py-3 px-4">Tính chất hoạt động</th>
                    </>
                  )}
                  {activeTab === 'loai_vanban' && (
                    <>
                      <th className="py-3 px-4">Loại văn bản</th>
                      <th className="py-3 px-4">Tên văn bản mặc định</th>
                      <th className="py-3 px-4">Ký hiệu</th>
                    </>
                  )}
                  {canEdit && <th className="py-3 px-4 text-right w-28">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTab === 'CBKT' &&
                  data.CBKT.map((row) => (
                    <tr key={row.ID_CBKT} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold">{row.ID_CBKT}</td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700">
                        {row['Cấp bậc'] || '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {row['Họ tên'] || row['Tên CBKT']}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{row['Chức vụ'] || '—'}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {row['Phường phụ trách mặc định'] || '—'}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openEditRow(
                                row.ID_CBKT,
                                row['Họ tên'] || row['Tên CBKT'],
                                row['Cấp bậc'] || '',
                                row['Chức vụ'] || '',
                                row['Phường phụ trách mặc định'] || ''
                              )
                            }
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] rounded"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(row.ID_CBKT)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] rounded ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                {activeTab === 'Khupho' &&
                  data.Khupho.map((row) => (
                    <tr key={row.ID_khupho} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold">{row.ID_khupho}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{row['Khu phố']}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-xs">{row.KP}</td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditRow(row.ID_khupho, row['Khu phố'], row.KP)}
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] rounded"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(row.ID_khupho)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] rounded ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                {activeTab === 'Tenduong' &&
                  data.Tenduong.map((row) => (
                    <tr key={row.ID_tenduong} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold">
                        {row.ID_tenduong}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{row['Tên đường']}</td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditRow(row.ID_tenduong, row['Tên đường'])}
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] rounded"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(row.ID_tenduong)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] rounded ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                {activeTab === 'linhvuc_data' &&
                  data.linhvuc_data.map((row) => (
                    <tr key={row.ID_linhvuc} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold">
                        {row.ID_linhvuc}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row['Lĩnh vực hoạt động']}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {row['Tính chất hoạt động']}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openEditRow(
                                row.ID_linhvuc,
                                row['Lĩnh vực hoạt động'],
                                row['Tính chất hoạt động']
                              )
                            }
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] rounded"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(row.ID_linhvuc)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] rounded ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                {activeTab === 'loai_vanban' &&
                  data.loai_vanban.map((row) => (
                    <tr key={row.ID_loaiVB} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold">{row.ID_loaiVB}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row['Loại văn bản']}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{row['Tên văn bản']}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">
                        {row['Ký hiệu']}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openEditRow(
                                row.ID_loaiVB,
                                row['Loại văn bản'],
                                row['Tên văn bản'],
                                row['Ký hiệu']
                              )
                            }
                            className="p-1.5 text-slate-500 hover:text-[#0f2942] rounded"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(row.ID_loaiVB)}
                            className="p-1.5 text-slate-500 hover:text-[#dc2626] rounded ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Catalog Row */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0f2942] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {isEditing ? 'Chỉnh sửa danh mục' : 'Thêm mục danh mục mới'} · {activeTab}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-300 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRow} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mã định danh *
                </label>
                <input
                  type="text"
                  required
                  disabled={isEditing}
                  value={fieldA}
                  onChange={(e) => setFieldA(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>

              {activeTab === 'CBKT' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Cấp bậc *
                      </label>
                      <select
                        value={fieldC}
                        onChange={(e) => setFieldC(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      >
                        <option value="Thượng tá">Thượng tá</option>
                        <option value="Trung tá">Trung tá</option>
                        <option value="Thiếu tá">Thiếu tá</option>
                        <option value="Đại úy">Đại úy</option>
                        <option value="Thượng úy">Thượng úy</option>
                        <option value="Trung úy">Trung úy</option>
                        <option value="Thiếu úy">Thiếu úy</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Chức vụ *
                      </label>
                      <input
                        type="text"
                        required
                        value={fieldD}
                        onChange={(e) => setFieldD(e.target.value)}
                        placeholder="Phó Đội trưởng / Cán bộ"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Họ tên cán bộ *
                    </label>
                    <input
                      type="text"
                      required
                      value={fieldB}
                      onChange={(e) => setFieldB(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Phường phụ trách mặc định
                    </label>
                    <input
                      type="text"
                      value={fieldE}
                      onChange={(e) => setFieldE(e.target.value)}
                      placeholder="Vĩnh Hội / Khánh Hội / Xóm Chiếu"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {activeTab === 'Khupho'
                        ? 'Tên Khu phố *'
                        : activeTab === 'Tenduong'
                          ? 'Tên đường *'
                          : activeTab === 'linhvuc_data'
                            ? 'Lĩnh vực hoạt động *'
                            : 'Loại văn bản *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={fieldB}
                      onChange={(e) => setFieldB(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  {(activeTab === 'Khupho' ||
                    activeTab === 'linhvuc_data' ||
                    activeTab === 'loai_vanban') && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {activeTab === 'Khupho'
                          ? 'Ký hiệu KP'
                          : activeTab === 'linhvuc_data'
                            ? 'Tính chất hoạt động'
                            : 'Tên văn bản mặc định'}
                      </label>
                      <input
                        type="text"
                        value={fieldC}
                        onChange={(e) => setFieldC(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  )}

                  {activeTab === 'loai_vanban' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ký hiệu
                      </label>
                      <input
                        type="text"
                        value={fieldD}
                        onChange={(e) => setFieldD(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Đang lưu...' : 'Lưu lại'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Xóa mục danh mục này?"
        description={`Xác nhận xóa mã "${deleteId}" khỏi bảng ${activeTab}.`}
        confirmLabel="Xóa"
        loading={saving}
        onConfirm={handleDeleteRow}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
