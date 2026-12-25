import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Camera,
  Download,
  Edit3,
  ExternalLink,
  Sparkles,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BootstrapData, DocumentRecord, HinhThucLuu } from '../../types/pccc';
import {
  HS_QUANLY_ROOT_FOLDER_URL,
  buildFacilityFolderName,
  formatDateVN,
  formatVND,
  getDirectHttpUrl,
  todayISO,
} from '../../utils/format';
import { getStoredSession, pcccApi } from '../../services/api';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../components/ToastProvider';

interface DocumentsModuleProps {
  data: BootstrapData;
  currentUserName: string;
  initialCreateFacilityId?: string | null;
  onClearInitialCreate: () => void;
  canCreate: boolean;
  canEdit: boolean;
  canExport: boolean;
  onSaveDocument: (doc: DocumentRecord, isNew: boolean) => Promise<void>;
  onDeleteDocument: (idQuanLy: string) => Promise<void>;
}

function createEmptyDocument(
  data: BootstrapData,
  currentUserName: string,
  facilityId?: string
): DocumentRecord {
  const firstType = data.loai_vanban[0];
  return {
    ID_quanly: '',
    ID_coso: facilityId || data.DS_coso[0]?.ID_coso || '',
    'Loại văn bản': firstType?.['Loại văn bản'] || '',
    'Tên văn bản': firstType?.['Tên văn bản'] || '',
    'Số văn bản': '',
    'Ngày ban hành': todayISO(),
    'Đơn vị ban hành': 'Đội CC&CNCH KV4',
    'Ngày đến hạn': '',
    'Số tiền': '',
    'Số tờ': 1,
    'Hình thức lưu': 'Bản chính',
    'File lưu': '',
    'Ngày cập nhật': todayISO(),
    User: currentUserName,
  };
}


function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function imageFileToJpeg(file: File, maxDim = 1600): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được ảnh chụp.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
    el.src = dataUrl;
  });

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxDim || h > maxDim) {
    const scale = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ chuyển đổi ảnh.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Không nén được ảnh sang JPEG.'))),
      'image/jpeg',
      0.82
    );
  });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
}

/** Ghép nhiều ảnh chụp thành 1 file PDF chuẩn A4 (không cần cài thêm thư viện ngoài) */
async function convertImagesToA4PdfBase64(files: File[]): Promise<{ base64: string; pageCount: number }> {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };
  const pushStr = (s: string) => pushBytes(encoder.encode(s));

  const jpegs = await Promise.all(files.map((f) => imageFileToJpeg(f)));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const n = jpegs.length;
  const catalogId = 1;
  const pagesId = 2;
  const pageIds: number[] = [];

  // Object 1: Catalog
  offsets[catalogId] = cursor;
  pushStr(`${catalogId} 0 obj\n<< /Type /Catalog /Pages ${pagesId} 0 R >>\nendobj\n`);

  // Reserve Object 2: Pages (fill after knowing kids)
  const pageObjsStart = 3;
  for (let i = 0; i < n; i++) {
    pageIds.push(pageObjsStart + i * 3);
  }

  offsets[pagesId] = cursor;
  pushStr(`${pagesId} 0 obj\n<< /Type /Pages /Count ${n} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>\nendobj\n`);

  const A4_W = 595.28;
  const A4_H = 841.89;
  const MARGIN = 18;

  for (let i = 0; i < n; i++) {
    const img = jpegs[i];
    const pageId = pageObjsStart + i * 3;
    const imgId = pageId + 1;
    const contentId = pageId + 2;

    const maxW = A4_W - MARGIN * 2;
    const maxH = A4_H - MARGIN * 2;
    const scale = Math.min(maxW / img.width, maxH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const x = (A4_W - drawW) / 2;
    const y = (A4_H - drawH) / 2;

    offsets[pageId] = cursor;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${A4_W.toFixed(2)} ${A4_H.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    offsets[imgId] = cursor;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`
    );
    pushBytes(img.bytes);
    pushStr('\nendstream\nendobj\n');

    const streamStr = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm\n/Im0 Do\nQ\n`;
    const streamBytes = encoder.encode(streamStr);
    offsets[contentId] = cursor;
    pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('endstream\nendobj\n');
  }

  const totalObjs = pageObjsStart + n * 3;
  const xrefPos = cursor;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(offsets[id] || 0).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return { base64: uint8ToBase64(out), pageCount: n };
}

export function DocumentsModule({
  data,
  currentUserName,
  initialCreateFacilityId,
  onClearInitialCreate,
  canCreate,
  canEdit,
  canExport,
  onSaveDocument,
  onDeleteDocument,
}: DocumentsModuleProps) {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [facilityFilter, setFacilityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [storageFilter, setStorageFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [form, setForm] = useState<DocumentRecord>(() =>
    createEmptyDocument(data, currentUserName)
  );
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [extractingAI, setExtractingAI] = useState(false);
  const [aiNote, setAiNote] = useState<string>('');
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Trigger quick-create from Facility Drawer
  useEffect(() => {
    if (initialCreateFacilityId && canCreate) {
      setEditingDoc(null);
      setForm(createEmptyDocument(data, currentUserName, initialCreateFacilityId));
      setModalOpen(true);
      onClearInitialCreate();
    }
  }, [initialCreateFacilityId, canCreate, data, currentUserName, onClearInitialCreate]);

  const facilityMap = useMemo(
    () => new Map(data.DS_coso.map((f) => [f.ID_coso, f])),
    [data.DS_coso]
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const d of data.HS_quanly) {
      if (d['Ngày ban hành'] && /^\d{4}/.test(d['Ngày ban hành'])) {
        set.add(d['Ngày ban hành'].slice(0, 4));
      }
    }
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [data.HS_quanly]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.HS_quanly.filter((d) => {
      if (facilityFilter !== 'all' && d.ID_coso !== facilityFilter) return false;
      if (typeFilter !== 'all' && d['Loại văn bản'] !== typeFilter) return false;
      if (yearFilter !== 'all' && !String(d['Ngày ban hành'] || '').startsWith(yearFilter))
        return false;
      if (storageFilter !== 'all' && d['Hình thức lưu'] !== storageFilter) return false;

      if (q) {
        const fac = facilityMap.get(d.ID_coso);
        const hay = [
          d.ID_quanly,
          d.ID_coso,
          fac?.['Tên cơ sở'] || '',
          d['Loại văn bản'],
          d['Tên văn bản'],
          d['Số văn bản'],
          d['Đơn vị ban hành'],
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.HS_quanly, search, facilityFilter, typeFilter, yearFilter, storageFilter, facilityMap]);

  const isInsuranceType = form['Loại văn bản'].toLowerCase().includes('bảo hiểm');
  const isPenaltyType = form['Loại văn bản'].toLowerCase().includes('xử phạt');

  const openCreateModal = () => {
    setEditingDoc(null);
    setForm(createEmptyDocument(data, currentUserName));
    setAiNote('');
    setModalOpen(true);
  };

  const openEditModal = (doc: DocumentRecord) => {
    setEditingDoc(doc);
    setForm({ ...doc });
    setAiNote('');
    setModalOpen(true);
  };

  const handleTypeChange = (loaiVB: string) => {
    const matched = data.loai_vanban.find((item) => item['Loại văn bản'] === loaiVB);
    setForm((prev) => ({
      ...prev,
      'Loại văn bản': loaiVB,
      'Tên văn bản': matched ? matched['Tên văn bản'] : prev['Tên văn bản'],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ID_coso || !form['Loại văn bản']) return;
    setSaving(true);
    try {
      await onSaveDocument(
        {
          ...form,
          User: currentUserName,
          'Ngày cập nhật': todayISO(),
        },
        !editingDoc
      );
      setModalOpen(false);
      setEditingDoc(null);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenFile = async (doc: { ID_quanly?: string; ID_coso?: string; 'File lưu'?: string }) => {
    const raw = String(doc['File lưu'] || '').trim();
    if (!raw) return;
    const directUrl = getDirectHttpUrl(raw);
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const token = getStoredSession()?.token || '';
    const key = doc.ID_quanly || 'modal';
    const facName = doc.ID_coso ? facilityMap.get(doc.ID_coso)?.['Tên cơ sở'] || '' : '';
    setOpeningDocId(key);
    try {
      const res = await pcccApi.resolveDriveFileUrl(token, {
        ID_coso: doc.ID_coso || '',
        facilityName: facName,
        rawPath: raw,
      });
      window.open(res.url, '_blank', 'noopener,noreferrer');
      if (!res.foundExactFile) {
        showToast('Chưa khớp chính xác tên file, đã mở thư mục Google Drive', 'warning');
      }
    } catch (err) {
      showToast(
        'Không mở được file Google Drive',
        'error',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const allImages = picked.every((f) => f.type.startsWith('image/'));
    const singlePdf = picked.length === 1 && (picked[0].type === 'application/pdf' || picked[0].name.toLowerCase().endsWith('.pdf'));

    setUploadingFile(true);
    setAiNote('');
    try {
      let base64Data = '';
      let mimeType = picked[0].type || 'application/octet-stream';
      let finalFileName = picked[0].name;
      let pageCountFromImages = 0;

      if (allImages) {
        showToast(`Đang ghép ${picked.length} ảnh chụp thành 1 file PDF...`, 'info');
        const converted = await convertImagesToA4PdfBase64(picked);
        base64Data = converted.base64;
        mimeType = 'application/pdf';
        pageCountFromImages = converted.pageCount;
        finalFileName = `van-ban-chup-${todayISO()}-${Date.now().toString().slice(-4)}.pdf`;
      } else if (singlePdf) {
        const file = picked[0];
        if (file.size > 20 * 1024 * 1024) {
          showToast('File vượt quá 20MB', 'error', 'Vui lòng nén file hoặc dán trực tiếp link Google Drive.');
          return;
        }
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = String(reader.result || '');
            const idx = result.indexOf(',');
            resolve(idx >= 0 ? result.slice(idx + 1) : result);
          };
          reader.onerror = () => reject(new Error('Không đọc được nội dung file trên máy.'));
          reader.readAsDataURL(file);
        });
      } else {
        showToast('Chỉ hỗ trợ chọn 1 file PDF hoặc nhiều hình chụp (JPG/PNG).', 'warning');
        return;
      }

      const token = getStoredSession()?.token || '';
      let resolvedFacilityId = form.ID_coso;

      // Bước 1: Gọi Gemini API đọc & tự điền các trường theo danh mục loai_vanban
      setExtractingAI(true);
      try {
        const aiRes = await pcccApi.extractDocumentInfo(token, {
          ID_coso: form.ID_coso || undefined,
          base64Data,
          mimeType,
        });
        if (!resolvedFacilityId && aiRes.ID_coso) {
          resolvedFacilityId = aiRes.ID_coso;
        }
        setForm((prev) => ({
          ...prev,
          ID_coso: prev.ID_coso || aiRes.ID_coso || prev.ID_coso,
          'Loại văn bản': aiRes.loaiVanBan || prev['Loại văn bản'],
          'Tên văn bản': aiRes.tenVanBan || prev['Tên văn bản'],
          'Số văn bản': aiRes.soVanBan || prev['Số văn bản'],
          'Ngày ban hành': aiRes.ngayBanHanh || prev['Ngày ban hành'],
          'Đơn vị ban hành': aiRes.donViBanHanh || prev['Đơn vị ban hành'],
          'Ngày đến hạn': aiRes.ngayDenHan || prev['Ngày đến hạn'],
          'Số tiền': aiRes.soTien !== '' && aiRes.soTien !== undefined ? aiRes.soTien : prev['Số tiền'],
          'Số tờ': pageCountFromImages > 0 ? pageCountFromImages : (aiRes.soTo || prev['Số tờ']),
          'Hình thức lưu': aiRes.hinhThucLuu || prev['Hình thức lưu'],
        }));
        const noteParts = ['AI đã đọc văn bản và điền nháp vào form — vui lòng kiểm tra lại trước khi bấm Lưu.'];
        if (aiRes.tenCoSoGoiY && !resolvedFacilityId) {
          noteParts.push(`Tên cơ sở trong văn bản: "${aiRes.tenCoSoGoiY}" (chưa khớp tự động, vui lòng chọn ở ô Cơ sở).`);
        }
        if (aiRes.ghiChu) noteParts.push(`Tóm tắt: ${aiRes.ghiChu}`);
        setAiNote(noteParts.join(' '));
      } catch (aiErr) {
        if (pageCountFromImages > 0) {
          setForm((prev) => ({ ...prev, 'Số tờ': pageCountFromImages }));
        }
        showToast(
          'Chưa đọc tự động được bằng AI',
          'warning',
          aiErr instanceof Error ? aiErr.message : undefined
        );
      } finally {
        setExtractingAI(false);
      }

      // Bước 2: Tải file PDF lên thư mục Google Drive của cơ sở (nếu đã chọn / khớp được cơ sở)
      if (!resolvedFacilityId) {
        showToast('Đã phân tích văn bản. Vui lòng chọn cơ sở rồi tải lại file để lưu Drive.', 'warning');
        return;
      }

      const facName = facilityMap.get(resolvedFacilityId)?.['Tên cơ sở'] || '';
      const uploaded = await pcccApi.uploadDocumentFile(token, {
        ID_coso: resolvedFacilityId,
        facilityName: facName,
        fileName: finalFileName,
        mimeType,
        base64Data,
      });

      setForm((prev) => ({ ...prev, ID_coso: prev.ID_coso || resolvedFacilityId, 'File lưu': uploaded.fileUrl }));
      showToast(
        allImages ? 'Đã ghép PDF, đọc nội dung & lưu Drive' : 'Đã đọc nội dung & tải file lên Drive',
        'success',
        `Thư mục: ${uploaded.folderName}`
      );
    } catch (err) {
      showToast(
        'Xử lý file thất bại',
        'error',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await onDeleteDocument(deleteTarget.ID_quanly);
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    const rows = filteredDocs.map((d, idx) => ({
      STT: idx + 1,
      'Tên cơ sở': facilityMap.get(d.ID_coso)?.['Tên cơ sở'] || '',
      ...d,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'HS_quanly');
    XLSX.writeFile(wb, `HS_quanly_KV4_${todayISO()}.xlsx`);
    showToast('Đã xuất danh sách hồ sơ Excel', 'success', `${filteredDocs.length} đầu tài liệu.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Hồ sơ quản lý (HS_quanly)
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Quản lý {filteredDocs.length} / {data.HS_quanly.length} đầu văn bản, giấy chứng nhận
            BHCNBB, quyết định xử phạt và link số hóa Drive.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {canExport && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Xuất Excel</span>
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm đầu tài liệu</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm số văn bản, tên văn bản, cơ sở..."
            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={facilityFilter}
            onChange={(e) => setFacilityFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
          >
            <option value="all">Tất cả cơ sở</option>
            {data.DS_coso.map((f) => (
              <option key={f.ID_coso} value={f.ID_coso}>
                {f.ID_coso} - {f['Tên cơ sở']}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
          >
            <option value="all">Tất cả loại VB</option>
            {data.loai_vanban.map((vb) => (
              <option key={vb.ID_loaiVB} value={vb['Loại văn bản']}>
                {vb['Loại văn bản']}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
          >
            <option value="all">Năm</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={storageFilter}
            onChange={(e) => setStorageFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
          >
            <option value="all">Hình thức lưu</option>
            <option value="Bản chính">Bản chính</option>
            <option value="Bản sao">Bản sao</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không có đầu tài liệu nào khớp điều kiện lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Cơ sở</th>
                  <th className="py-3 px-4">Loại &amp; Tên văn bản</th>
                  <th className="py-3 px-4">Số VB · Ban hành</th>
                  <th className="py-3 px-4">Hạn / Tiền phạt</th>
                  <th className="py-3 px-4">Lưu trữ · Số hóa</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => {
                  const fac = facilityMap.get(doc.ID_coso);
                  const amount = Number(String(doc['Số tiền'] ?? '').replace(/[^\d.-]/g, ''));

                  return (
                    <tr key={doc.ID_quanly} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 max-w-[230px]">
                        <p className="font-semibold text-slate-900 line-clamp-1">
                          {fac?.['Tên cơ sở'] || doc.ID_coso}
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          {doc.ID_coso} · {doc.ID_quanly}
                        </p>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-xs font-medium text-[#0f2942]">{doc['Loại văn bản']}</p>
                        <p className="text-sm text-slate-800 line-clamp-1 mt-0.5">
                          {doc['Tên văn bản']}
                        </p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        <p className="font-mono font-semibold text-slate-800">
                          {doc['Số văn bản'] || '—'}
                        </p>
                        <p className="text-slate-500 mt-0.5 tabular-nums">
                          {formatDateVN(doc['Ngày ban hành'])} · {doc['Đơn vị ban hành']}
                        </p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums">
                        {doc['Ngày đến hạn'] ? (
                          <p className="text-[#ea580c] font-semibold">
                            Hạn: {formatDateVN(doc['Ngày đến hạn'])}
                          </p>
                        ) : (
                          <p className="text-slate-400">—</p>
                        )}
                        {Number.isFinite(amount) && amount > 0 && (
                          <p className="text-[#dc2626] font-bold mt-0.5">{formatVND(amount)}</p>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        <p className="text-slate-700">
                          {doc['Hình thức lưu']} · {doc['Số tờ'] || 1} tờ
                        </p>
                        {doc['File lưu'] ? (
                          <button
                            type="button"
                            onClick={() => handleOpenFile(doc)}
                            disabled={openingDocId === doc.ID_quanly}
                            className="inline-flex items-center gap-1 text-[#0f2942] font-semibold hover:underline mt-0.5 disabled:opacity-60"
                          >
                            <span>
                              {openingDocId === doc.ID_quanly ? 'Đang mở...' : 'Xem file Drive'}
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-[#ea580c] font-medium mt-0.5 inline-block">
                            Chưa có link file
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(doc)}
                                title="Sửa tài liệu"
                                className="p-2 text-slate-600 hover:text-[#0f2942] hover:bg-slate-100 rounded-lg"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(doc)}
                                title="Xóa tài liệu"
                                className="p-2 text-slate-500 hover:text-[#dc2626] hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Document Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0f2942] text-white shrink-0">
              <div>
                <h2 className="text-base font-bold">
                  {editingDoc ? `Cập nhật tài liệu · ${editingDoc.ID_quanly}` : 'Thêm đầu tài liệu mới'}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Tự động bật trường ưu tiên theo loại văn bản (BHCNBB / Xử phạt VPHC)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {aiNote && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{aiNote}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cơ sở thuộc hồ sơ *
                </label>
                <select
                  required
                  value={form.ID_coso}
                  onChange={(e) => setForm((p) => ({ ...p, ID_coso: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                >
                  <option value="">-- Chọn cơ sở --</option>
                  {data.DS_coso.map((f) => (
                    <option key={f.ID_coso} value={f.ID_coso}>
                      {f.ID_coso} — {f['Tên cơ sở']} (P. {f['Tên phường']})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Loại văn bản *
                  </label>
                  <select
                    required
                    value={form['Loại văn bản']}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  >
                    <option value="">-- Chọn loại văn bản --</option>
                    {data.loai_vanban.map((vb) => (
                      <option key={vb.ID_loaiVB} value={vb['Loại văn bản']}>
                        {vb['Loại văn bản']}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Số văn bản
                  </label>
                  <input
                    type="text"
                    value={form['Số văn bản']}
                    onChange={(e) => setForm((p) => ({ ...p, 'Số văn bản': e.target.value }))}
                    placeholder="Ví dụ: 145/BBKT-KV4"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên văn bản *
                </label>
                <input
                  type="text"
                  required
                  value={form['Tên văn bản']}
                  onChange={(e) => setForm((p) => ({ ...p, 'Tên văn bản': e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ngày ban hành *
                  </label>
                  <input
                    type="date"
                    required
                    value={form['Ngày ban hành']}
                    onChange={(e) => setForm((p) => ({ ...p, 'Ngày ban hành': e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Đơn vị ban hành
                  </label>
                  <input
                    type="text"
                    value={form['Đơn vị ban hành']}
                    onChange={(e) => setForm((p) => ({ ...p, 'Đơn vị ban hành': e.target.value }))}
                    placeholder="Đội CC&CNCH KV4 / Phòng PC07 / Bảo Việt..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>
              </div>

              {/* Dynamic priority field: BHCNBB -> Ngày đến hạn */}
              {isInsuranceType && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <p className="text-xs font-bold text-amber-900">
                    Ưu tiên theo dõi hiệu lực Giấy chứng nhận bảo hiểm cháy, nổ bắt buộc
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-amber-900 mb-1">
                      Ngày đến hạn tái tục bảo hiểm *
                    </label>
                    <input
                      type="date"
                      required
                      value={form['Ngày đến hạn']}
                      onChange={(e) => setForm((p) => ({ ...p, 'Ngày đến hạn': e.target.value }))}
                      className="w-full px-3 py-2 text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
              )}

              {/* Dynamic priority field: Xử phạt VPHC -> Số tiền */}
              {isPenaltyType && (
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 space-y-2">
                  <p className="text-xs font-bold text-red-900">
                    Thông tin tài chính Quyết định xử phạt vi phạm hành chính về PCCC
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-red-900 mb-1">
                        Số tiền phạt (VNĐ) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step={100000}
                        value={form['Số tiền']}
                        onChange={(e) => setForm((p) => ({ ...p, 'Số tiền': e.target.value }))}
                        placeholder="Ví dụ: 15000000"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-red-300 rounded-lg focus:outline-none focus:border-red-600"
                      />
                      {Number(form['Số tiền']) > 0 && (
                        <p className="text-xs font-semibold text-[#dc2626] mt-1 tabular-nums">
                          Hiển thị: {formatVND(form['Số tiền'])}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-red-900 mb-1">
                        Ngày đến hạn chấp hành
                      </label>
                      <input
                        type="date"
                        value={form['Ngày đến hạn']}
                        onChange={(e) => setForm((p) => ({ ...p, 'Ngày đến hạn': e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg focus:outline-none focus:border-red-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* General optional Ngày đến hạn when not insurance/penalty */}
              {!isInsuranceType && !isPenaltyType && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ngày đến hạn (nếu có)
                  </label>
                  <input
                    type="date"
                    value={form['Ngày đến hạn']}
                    onChange={(e) => setForm((p) => ({ ...p, 'Ngày đến hạn': e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Số tờ</label>
                  <input
                    type="number"
                    min={1}
                    value={form['Số tờ']}
                    onChange={(e) => setForm((p) => ({ ...p, 'Số tờ': Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Hình thức lưu
                  </label>
                  <select
                    value={form['Hình thức lưu']}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, 'Hình thức lưu': e.target.value as HinhThucLuu }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  >
                    <option value="Bản chính">Bản chính</option>
                    <option value="Bản sao">Bản sao</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  File lưu (Chọn file từ máy tải lên Google Drive hoặc dán đường dẫn)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  multiple
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={form['File lưu']}
                    onChange={(e) => setForm((p) => ({ ...p, 'File lưu': e.target.value }))}
                    placeholder="https://drive.google.com/file/d/... hoặc bấm Chọn file tải lên"
                    className="flex-1 min-w-[220px] px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFile || extractingAI || saving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {extractingAI
                        ? 'AI đang đọc...'
                        : uploadingFile
                          ? 'Đang xử lý...'
                          : 'Tải PDF / Ảnh (AI tự đọc)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={uploadingFile || extractingAI || saving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0f2942] bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Chụp ảnh</span>
                  </button>
                  {form['File lưu'] && (
                    <button
                      type="button"
                      onClick={() => handleOpenFile(form)}
                      disabled={openingDocId === 'modal'}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0f2942] border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{openingDocId === 'modal' ? 'Đang mở...' : 'Mở xem'}</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Tự lưu vào thư mục cơ sở:{' '}
                  <span className="font-mono text-slate-700">
                    {form.ID_coso
                      ? buildFacilityFolderName(
                          form.ID_coso,
                          facilityMap.get(form.ID_coso)?.['Tên cơ sở'] || ''
                        )
                      : '{ID_coso}-{TenCoSo}'}
                  </span>{' '}
                  trong{' '}
                  <a
                    href={HS_QUANLY_ROOT_FOLDER_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0f2942] underline"
                  >
                    thư mục Drive HS_quanly
                  </a>
                  .
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Đang lưu...' : 'Lưu tài liệu'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa đầu tài liệu khỏi HS_quanly?"
        description={`Bạn có chắc muốn xóa tài liệu "${deleteTarget?.['Tên văn bản'] || ''}" (${deleteTarget?.ID_quanly || ''})? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa tài liệu"
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}