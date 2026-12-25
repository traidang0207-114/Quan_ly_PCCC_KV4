import { INITIAL_BOOTSTRAP_DATA } from '../data/mockData';
import {
  AuthSession,
  BootstrapData,
  CBKTRecord,
  DanhMucMauPC03,
  DocumentRecord,
  FacilityRecord,
  HangMucCongTrinhRecord,
  KetQuaKTHTRecord,
  NguonNuocCCRecord,
  PhuongTienHTPCCCRecord,
  KhuphoRecord,
  LinhVucRecord,
  LoaiVanBanRecord,
  PC03PhraseColumn,
  PC03Record,
  PhanLoaiQuanLy,
  RoleName,
  TenduongRecord,
  UserAccount,
} from '../types/pccc';
import { HS_QUANLY_ROOT_FOLDER_URL, buildFacilityFolderName, getDirectHttpUrl, nowDateTimeVN, todayISO } from '../utils/format';

export type ApiAction =
  | 'login'
  | 'sendEmailOtp'
  | 'verifyEmailOtp'
  | 'getBootstrapData'
  | 'saveFacility'
  | 'updateFacilityStatus'
  | 'saveDocumentRecord'
  | 'deleteDocumentRecord'
  | 'saveTemplateRecord'
  | 'exportDocument'
  | 'manageCatalog'
  | 'manageUsers'
  | 'uploadDocumentFile'
  | 'resolveDriveFileUrl'
  | 'saveHangMuc'
  | 'deleteHangMuc'
  | 'saveEvaluationHistory'
  | 'savePhuongTien'
  | 'deletePhuongTien'
  | 'saveNguonNuoc'
  | 'deleteNguonNuoc'
  | 'exportPC01'
  | 'extractDocumentInfo';

export type CatalogSheetKey =
  | 'CBKT'
  | 'Khupho'
  | 'Tenduong'
  | 'linhvuc_data'
  | 'loai_vanban'
  | 'Danh_muc_mau_PC03';

export interface ManageCatalogPayload {
  sheet: CatalogSheetKey;
  operation: 'create' | 'update' | 'delete' | 'update_pc03_phrases';
  record?:
    | CBKTRecord
    | KhuphoRecord
    | TenduongRecord
    | LinhVucRecord
    | LoaiVanBanRecord;
  id?: string;
  column?: PC03PhraseColumn;
  phrases?: string[];
}

export interface ManageUsersPayload {
  operation: 'create' | 'update' | 'delete';
  user?: UserAccount & { password?: string };
  id?: string;
}

export interface ExportDocumentResult {
  ID_BBKT: string;
  Trang_thai_xuat: string;
  Link_Docs_PC03: string;
  Link_PDF_PC03: string;
  Ngay_xuat: string;
}

export interface ExportPC01Result {
  ID_coso: string;
  Link_Docs_PC01: string;
  Link_PDF_PC01: string;
  Ngay_xuat: string;
}

export interface ExtractDocumentInfoResult {
  ID_coso: string;
  tenCoSoGoiY: string;
  loaiVanBan: string;
  tenVanBan: string;
  soVanBan: string;
  ngayBanHanh: string;
  donViBanHanh: string;
  ngayDenHan: string;
  soTien: number | string;
  soTo: number;
  hinhThucLuu: 'Bản chính' | 'Bản sao';
  ghiChu: string;
}

export interface UploadDocumentFileResult {
  fileId: string;
  fileName: string;
  fileUrl: string;
  folderUrl: string;
  folderName: string;
}

export interface ResolveDriveFileResult {
  url: string;
  foundExactFile: boolean;
  message?: string;
}

const GAS_API_URL = (import.meta.env.VITE_GAS_API_URL || '').trim();
export const IS_MOCK_MODE = GAS_API_URL.length === 0;

const MOCK_DB_STORAGE_KEY = 'pccc_kv4_mock_db_v2';
const SESSION_STORAGE_KEY = 'pccc_kv4_auth_session_v1';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadMockDB(): BootstrapData {
  try {
    const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BootstrapData;
      if (parsed && Array.isArray(parsed.DS_coso) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const cloned = structuredClone(INITIAL_BOOTSTRAP_DATA);
  saveMockDB(cloned);
  return cloned;
}

function saveMockDB(db: BootstrapData): void {
  try {
    localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues in mock mode
  }
}

export function resetMockDB(): BootstrapData {
  const fresh = structuredClone(INITIAL_BOOTSTRAP_DATA);
  saveMockDB(fresh);
  return fresh;
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.token && parsed?.user?.id) return parsed;
  } catch {
    return null;
  }
  return null;
}

export function setStoredSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

async function callGasApi<TResponse>(
  action: ApiAction,
  token: string,
  payload: unknown
): Promise<TResponse> {
  const response = await fetch(GAS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, token, payload }),
  });

  if (!response.ok) {
    throw new Error(`Lỗi kết nối máy chủ GAS (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as {
    success?: boolean;
    error?: string;
    message?: string;
    data?: TResponse;
  };

  if (json.success === false) {
    throw new Error(json.error || json.message || 'Yêu cầu xử lý không thành công.');
  }

  return (json.data !== undefined ? json.data : (json as unknown as TResponse));
}

export interface SendEmailOtpResult {
  sent: boolean;
  email: string;
  expiresInSeconds: number;
  message: string;
}

export interface VerifyEmailOtpResult {
  token?: string;
  user?: UserAccount;
  pendingApproval?: boolean;
  email?: string;
  username?: string;
  message?: string;
}

export const pcccApi = {
  async sendEmailOtp(payload: {
    email: string;
    purpose: 'login' | 'register';
    fullName?: string;
    unit?: string;
  }): Promise<SendEmailOtpResult> {
    if (!IS_MOCK_MODE) {
      return callGasApi<SendEmailOtpResult>('sendEmailOtp', '', payload);
    }
    await delay(300);
    return {
      sent: true,
      email: payload.email.trim().toLowerCase(),
      expiresInSeconds: 600,
      message: '[Chế độ mẫu] Mã OTP kiểm thử là 123456.',
    };
  },

  async verifyEmailOtp(payload: {
    email: string;
    code: string;
    purpose: 'login' | 'register';
    fullName?: string;
    unit?: string;
    password?: string;
  }): Promise<VerifyEmailOtpResult> {
    if (!IS_MOCK_MODE) {
      return callGasApi<VerifyEmailOtpResult>('verifyEmailOtp', '', payload);
    }
    await delay(300);
    if (payload.code.trim() !== '123456') {
      throw new Error('[Chế độ mẫu] Vui lòng nhập mã 123456 để thử nghiệm.');
    }
    const db = loadMockDB();
    const email = payload.email.trim().toLowerCase();
    if (payload.purpose === 'register') {
      return {
        pendingApproval: true,
        email,
        username: email.split('@')[0],
        message: '[Chế độ mẫu] Đã xác minh email. Tài khoản đang chờ Admin phê duyệt.',
      };
    }
    const user = db.users.find((u) => (u.email || '').toLowerCase() === email && u.active) || db.users[0];
    return { token: 'mock_otp_token_' + Date.now(), user };
  },

  async login(payload: {
    username?: string;
    password?: string;
    quickRole?: RoleName;
  }): Promise<AuthSession> {
    if (!IS_MOCK_MODE) {
      return callGasApi<AuthSession>('login', '', {
        username: payload.username?.trim(),
        password: payload.password || '',
      });
    }

    await delay(260);
    const db = loadMockDB();

    let matchedUser: UserAccount | undefined;
    if (payload.quickRole) {
      matchedUser = db.users.find((u) => u.role === payload.quickRole && u.active);
    } else {
      const uname = (payload.username || '').trim().toLowerCase();
      if (!uname) {
        throw new Error('Vui lòng nhập tên đăng nhập.');
      }
      matchedUser = db.users.find(
        (u) => u.username.toLowerCase() === uname || u.email.toLowerCase() === uname
      );
      if (!matchedUser) {
        throw new Error('Không tìm thấy tài khoản trong dữ liệu mẫu. Bạn có thể chọn nhanh vai trò bên dưới.');
      }
      if (!matchedUser.active) {
        throw new Error('Tài khoản này đang bị tạm khóa.');
      }
    }

    if (!matchedUser) {
      throw new Error('Không tìm thấy tài khoản khả dụng cho vai trò đã chọn.');
    }

    matchedUser.lastLogin = nowDateTimeVN();
    saveMockDB(db);

    return {
      token: `mock-token-${matchedUser.id}-${Date.now()}`,
      user: structuredClone(matchedUser),
    };
  },

  async getBootstrapData(token: string): Promise<BootstrapData> {
    if (!IS_MOCK_MODE) {
      return callGasApi<BootstrapData>('getBootstrapData', token, {});
    }
    await delay(220);
    return loadMockDB();
  },

  async saveFacility(
    token: string,
    facility: FacilityRecord,
    isNew: boolean
  ): Promise<FacilityRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<FacilityRecord>('saveFacility', token, { facility, isNew });
    }
    await delay(200);
    const db = loadMockDB();
    const record: FacilityRecord = {
      ...facility,
      ID_coso:
        facility.ID_coso?.trim() ||
        `KV4-${String(db.DS_coso.length + 1).padStart(4, '0')}`,
      'Dấu thời gian': facility['Dấu thời gian'] || nowDateTimeVN(),
    };
    const idx = db.DS_coso.findIndex((item) => item.ID_coso === record.ID_coso);
    if (idx >= 0) {
      db.DS_coso[idx] = record;
    } else {
      db.DS_coso.unshift(record);
    }
    saveMockDB(db);
    return record;
  },

  async updateFacilityStatus(
    token: string,
    payload: {
      ID_coso: string;
      'Phân loại quản lý': PhanLoaiQuanLy;
      'Số lưu trữ'?: string;
      'Ngày kết thúc hồ sơ'?: string;
      ghiChu?: string;
    }
  ): Promise<FacilityRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<FacilityRecord>('updateFacilityStatus', token, payload);
    }
    await delay(200);
    const db = loadMockDB();
    const idx = db.DS_coso.findIndex((item) => item.ID_coso === payload.ID_coso);
    if (idx < 0) {
      throw new Error('Không tìm thấy cơ sở cần cập nhật trạng thái.');
    }
    const existing = db.DS_coso[idx];
    const updated: FacilityRecord = {
      ...existing,
      'Phân loại quản lý': payload['Phân loại quản lý'],
      'Số lưu trữ':
        payload['Số lưu trữ'] !== undefined ? payload['Số lưu trữ'] : existing['Số lưu trữ'],
      'Ngày kết thúc hồ sơ':
        payload['Ngày kết thúc hồ sơ'] !== undefined
          ? payload['Ngày kết thúc hồ sơ']
          : existing['Ngày kết thúc hồ sơ'],
      'Thông tin đặc thù khác': payload.ghiChu
        ? `${existing['Thông tin đặc thù khác'] ? `${existing['Thông tin đặc thù khác']} | ` : ''}[${todayISO()}] ${payload.ghiChu}`
        : existing['Thông tin đặc thù khác'],
    };
    db.DS_coso[idx] = updated;
    saveMockDB(db);
    return updated;
  },

  async saveDocumentRecord(
    token: string,
    document: DocumentRecord,
    isNew: boolean
  ): Promise<DocumentRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<DocumentRecord>('saveDocumentRecord', token, { document, isNew });
    }
    await delay(180);
    const db = loadMockDB();
    const record: DocumentRecord = {
      ...document,
      ID_quanly:
        document.ID_quanly?.trim() ||
        `HS-${new Date().getFullYear()}-${String(db.HS_quanly.length + 1).padStart(3, '0')}`,
      'Ngày cập nhật': todayISO(),
    };
    const idx = db.HS_quanly.findIndex((d) => d.ID_quanly === record.ID_quanly);
    if (idx >= 0) {
      db.HS_quanly[idx] = record;
    } else {
      db.HS_quanly.unshift(record);
    }
    saveMockDB(db);
    return record;
  },

  async deleteDocumentRecord(token: string, idQuanLy: string): Promise<{ deletedId: string }> {
    if (!IS_MOCK_MODE) {
      return callGasApi<{ deletedId: string }>('deleteDocumentRecord', token, {
        ID_quanly: idQuanLy,
      });
    }
    await delay(180);
    const db = loadMockDB();
    db.HS_quanly = db.HS_quanly.filter((d) => d.ID_quanly !== idQuanLy);
    saveMockDB(db);
    return { deletedId: idQuanLy };
  },

  async saveTemplateRecord(
    token: string,
    payload: { templateCode: string; record: PC03Record }
  ): Promise<PC03Record> {
    if (!IS_MOCK_MODE) {
      return callGasApi<PC03Record>('saveTemplateRecord', token, payload);
    }
    await delay(220);
    const db = loadMockDB();
    const rec: PC03Record = {
      ...payload.record,
      ID_BBKT:
        payload.record.ID_BBKT?.trim() ||
        `PC03-${new Date().getFullYear()}-${String(db.PC03_MailMerge.length + 1).padStart(3, '0')}`,
      Trang_thai_xuat: payload.record.Trang_thai_xuat || 'Bản nháp',
    };
    const idx = db.PC03_MailMerge.findIndex((item) => item.ID_BBKT === rec.ID_BBKT);
    if (idx >= 0) {
      db.PC03_MailMerge[idx] = rec;
    } else {
      db.PC03_MailMerge.unshift(rec);
    }
    saveMockDB(db);
    return rec;
  },

  async exportDocument(
    token: string,
    payload: { templateCode: string; record: PC03Record }
  ): Promise<ExportDocumentResult> {
    if (!IS_MOCK_MODE) {
      return callGasApi<ExportDocumentResult>('exportDocument', token, payload);
    }
    await delay(550);
    const db = loadMockDB();
    const id =
      payload.record.ID_BBKT?.trim() ||
      `PC03-${new Date().getFullYear()}-${String(db.PC03_MailMerge.length + 1).padStart(3, '0')}`;
    const exportMeta: ExportDocumentResult = {
      ID_BBKT: id,
      Trang_thai_xuat: 'Đã xuất Docs & PDF',
      Link_Docs_PC03: `https://docs.google.com/document/d/demo-${id.toLowerCase()}/edit`,
      Link_PDF_PC03: `https://drive.google.com/file/d/demo-${id.toLowerCase()}-pdf/view`,
      Ngay_xuat: nowDateTimeVN(),
    };

    const updatedRecord: PC03Record = {
      ...payload.record,
      ...exportMeta,
    };

    const idx = db.PC03_MailMerge.findIndex((item) => item.ID_BBKT === id);
    if (idx >= 0) {
      db.PC03_MailMerge[idx] = updatedRecord;
    } else {
      db.PC03_MailMerge.unshift(updatedRecord);
    }
    saveMockDB(db);
    return exportMeta;
  },

  async manageCatalog(
    token: string,
    payload: ManageCatalogPayload
  ): Promise<Partial<BootstrapData>> {
    if (!IS_MOCK_MODE) {
      return callGasApi<Partial<BootstrapData>>('manageCatalog', token, payload);
    }
    await delay(180);
    const db = loadMockDB();

    if (payload.sheet === 'Danh_muc_mau_PC03' && payload.column && payload.phrases) {
      db.Danh_muc_mau_PC03 = {
        ...db.Danh_muc_mau_PC03,
        [payload.column]: payload.phrases,
      } as DanhMucMauPC03;
      saveMockDB(db);
      return { Danh_muc_mau_PC03: db.Danh_muc_mau_PC03 };
    }

    if (payload.sheet === 'CBKT') {
      if (payload.operation === 'delete' && payload.id) {
        db.CBKT = db.CBKT.filter((r) => r.ID_CBKT !== payload.id);
      } else if (payload.record) {
        const rec = payload.record as CBKTRecord;
        const idx = db.CBKT.findIndex((r) => r.ID_CBKT === rec.ID_CBKT);
        if (idx >= 0) db.CBKT[idx] = rec;
        else db.CBKT.push(rec);
      }
      saveMockDB(db);
      return { CBKT: db.CBKT };
    }

    if (payload.sheet === 'Khupho') {
      if (payload.operation === 'delete' && payload.id) {
        db.Khupho = db.Khupho.filter((r) => r.ID_khupho !== payload.id);
      } else if (payload.record) {
        const rec = payload.record as KhuphoRecord;
        const idx = db.Khupho.findIndex((r) => r.ID_khupho === rec.ID_khupho);
        if (idx >= 0) db.Khupho[idx] = rec;
        else db.Khupho.push(rec);
      }
      saveMockDB(db);
      return { Khupho: db.Khupho };
    }

    if (payload.sheet === 'Tenduong') {
      if (payload.operation === 'delete' && payload.id) {
        db.Tenduong = db.Tenduong.filter((r) => r.ID_tenduong !== payload.id);
      } else if (payload.record) {
        const rec = payload.record as TenduongRecord;
        const idx = db.Tenduong.findIndex((r) => r.ID_tenduong === rec.ID_tenduong);
        if (idx >= 0) db.Tenduong[idx] = rec;
        else db.Tenduong.push(rec);
      }
      saveMockDB(db);
      return { Tenduong: db.Tenduong };
    }

    if (payload.sheet === 'linhvuc_data') {
      if (payload.operation === 'delete' && payload.id) {
        db.linhvuc_data = db.linhvuc_data.filter((r) => r.ID_linhvuc !== payload.id);
      } else if (payload.record) {
        const rec = payload.record as LinhVucRecord;
        const idx = db.linhvuc_data.findIndex((r) => r.ID_linhvuc === rec.ID_linhvuc);
        if (idx >= 0) db.linhvuc_data[idx] = rec;
        else db.linhvuc_data.push(rec);
      }
      saveMockDB(db);
      return { linhvuc_data: db.linhvuc_data };
    }

    if (payload.sheet === 'loai_vanban') {
      if (payload.operation === 'delete' && payload.id) {
        db.loai_vanban = db.loai_vanban.filter((r) => r.ID_loaiVB !== payload.id);
      } else if (payload.record) {
        const rec = payload.record as LoaiVanBanRecord;
        const idx = db.loai_vanban.findIndex((r) => r.ID_loaiVB === rec.ID_loaiVB);
        if (idx >= 0) db.loai_vanban[idx] = rec;
        else db.loai_vanban.push(rec);
      }
      saveMockDB(db);
      return { loai_vanban: db.loai_vanban };
    }

    return {};
  },

  async manageUsers(token: string, payload: ManageUsersPayload): Promise<UserAccount[]> {
    if (!IS_MOCK_MODE) {
      return callGasApi<UserAccount[]>('manageUsers', token, payload);
    }
    await delay(200);
    const db = loadMockDB();

    if (payload.operation === 'delete' && payload.id) {
      db.users = db.users.filter((u) => u.id !== payload.id);
    } else if (payload.user) {
      const { password: _unusedPassword, ...safeUser } = payload.user;
      const record: UserAccount = {
        ...safeUser,
        id: safeUser.id || `USR-${String(db.users.length + 1).padStart(2, '0')}`,
      };
      const idx = db.users.findIndex((u) => u.id === record.id);
      if (idx >= 0) {
        db.users[idx] = record;
      } else {
        db.users.push(record);
      }
    }
    saveMockDB(db);
    return db.users;
  },

  async uploadDocumentFile(
    token: string,
    payload: {
      ID_coso: string;
      facilityName: string;
      fileName: string;
      mimeType: string;
      base64Data: string;
    }
  ): Promise<UploadDocumentFileResult> {
    if (!IS_MOCK_MODE) {
      return callGasApi<UploadDocumentFileResult>('uploadDocumentFile', token, payload);
    }
    await delay(450);
    const folderName = buildFacilityFolderName(payload.ID_coso, payload.facilityName);
    return {
      fileId: `mock-file-${Date.now()}`,
      fileName: payload.fileName,
      fileUrl: `https://drive.google.com/file/d/mock-${Date.now()}/view`,
      folderUrl: HS_QUANLY_ROOT_FOLDER_URL,
      folderName,
    };
  },

  async resolveDriveFileUrl(
    token: string,
    payload: {
      ID_coso?: string;
      facilityName?: string;
      rawPath: string;
    }
  ): Promise<ResolveDriveFileResult> {
    const direct = getDirectHttpUrl(payload.rawPath);
    if (direct) {
      return { url: direct, foundExactFile: true };
    }
    if (!IS_MOCK_MODE) {
      return callGasApi<ResolveDriveFileResult>('resolveDriveFileUrl', token, payload);
    }
    await delay(250);
    return {
      url: HS_QUANLY_ROOT_FOLDER_URL,
      foundExactFile: false,
      message: 'Đang ở chế độ dữ liệu mẫu nên mở thư mục gốc Drive.',
    };
  },

  async saveHangMuc(
    token: string,
    record: HangMucCongTrinhRecord
  ): Promise<HangMucCongTrinhRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<HangMucCongTrinhRecord>('saveHangMuc', token, { record });
    }
    await delay(200);
    const db = loadMockDB();
    const list = db.Hang_muc_cong_trinh ? [...db.Hang_muc_cong_trinh] : [];
    const saved: HangMucCongTrinhRecord = {
      ...record,
      ID_hang_muc: record.ID_hang_muc?.trim() || `HM-${Date.now().toString(36).toUpperCase()}`,
    };
    const idx = list.findIndex((i) => i.ID_hang_muc === saved.ID_hang_muc);
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    db.Hang_muc_cong_trinh = list;
    saveMockDB(db);
    return saved;
  },

  async deleteHangMuc(token: string, idHangMuc: string): Promise<{ deletedId: string }> {
    if (!IS_MOCK_MODE) {
      return callGasApi<{ deletedId: string }>('deleteHangMuc', token, { ID_hang_muc: idHangMuc });
    }
    await delay(180);
    const db = loadMockDB();
    db.Hang_muc_cong_trinh = (db.Hang_muc_cong_trinh || []).filter((i) => i.ID_hang_muc !== idHangMuc);
    saveMockDB(db);
    return { deletedId: idHangMuc };
  },

  async saveEvaluationHistory(
    token: string,
    records: KetQuaKTHTRecord[]
  ): Promise<KetQuaKTHTRecord[]> {
    if (!IS_MOCK_MODE) {
      return callGasApi<KetQuaKTHTRecord[]>('saveEvaluationHistory', token, { records });
    }
    await delay(220);
    const db = loadMockDB();
    const existing = db.Ket_qua_KT_HT ? [...db.Ket_qua_KT_HT] : [];
    const saved = records.map((r, i) => ({
      ...r,
      ID_danh_gia: r.ID_danh_gia || `DG-${Date.now().toString(36).toUpperCase()}-${i + 1}`,
      Thoi_gian_KT: r.Thoi_gian_KT || nowDateTimeVN(),
    }));
    db.Ket_qua_KT_HT = [...saved, ...existing];
    saveMockDB(db);
    return saved;
  },

  async savePhuongTien(
    token: string,
    record: PhuongTienHTPCCCRecord
  ): Promise<PhuongTienHTPCCCRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<PhuongTienHTPCCCRecord>('savePhuongTien', token, { record });
    }
    await delay(180);
    const db = loadMockDB();
    const list = db.Phuong_tien_HT_PCCC ? [...db.Phuong_tien_HT_PCCC] : [];
    const saved: PhuongTienHTPCCCRecord = {
      ...record,
      ID_TB: record.ID_TB?.trim() || `TB-${Date.now().toString(36).toUpperCase()}`,
      Ngay_cap_nhat: record.Ngay_cap_nhat || todayISO(),
    };
    const idx = list.findIndex((i) => i.ID_TB === saved.ID_TB);
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    db.Phuong_tien_HT_PCCC = list;
    saveMockDB(db);
    return saved;
  },

  async deletePhuongTien(token: string, idTB: string): Promise<{ deletedId: string }> {
    if (!IS_MOCK_MODE) {
      return callGasApi<{ deletedId: string }>('deletePhuongTien', token, { ID_TB: idTB });
    }
    await delay(150);
    const db = loadMockDB();
    db.Phuong_tien_HT_PCCC = (db.Phuong_tien_HT_PCCC || []).filter((i) => i.ID_TB !== idTB);
    saveMockDB(db);
    return { deletedId: idTB };
  },

  async saveNguonNuoc(
    token: string,
    record: NguonNuocCCRecord
  ): Promise<NguonNuocCCRecord> {
    if (!IS_MOCK_MODE) {
      return callGasApi<NguonNuocCCRecord>('saveNguonNuoc', token, { record });
    }
    await delay(180);
    const db = loadMockDB();
    const list = db.Nguon_nuoc_CC ? [...db.Nguon_nuoc_CC] : [];
    const saved: NguonNuocCCRecord = {
      ...record,
      ID_nguon_nuoc: record.ID_nguon_nuoc?.trim() || `NN-${Date.now().toString(36).toUpperCase()}`,
    };
    const idx = list.findIndex((i) => i.ID_nguon_nuoc === saved.ID_nguon_nuoc);
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    db.Nguon_nuoc_CC = list;
    saveMockDB(db);
    return saved;
  },

  async deleteNguonNuoc(token: string, idNguonNuoc: string): Promise<{ deletedId: string }> {
    if (!IS_MOCK_MODE) {
      return callGasApi<{ deletedId: string }>('deleteNguonNuoc', token, { ID_nguon_nuoc: idNguonNuoc });
    }
    await delay(150);
    const db = loadMockDB();
    db.Nguon_nuoc_CC = (db.Nguon_nuoc_CC || []).filter((i) => i.ID_nguon_nuoc !== idNguonNuoc);
    saveMockDB(db);
    return { deletedId: idNguonNuoc };
  },

  async exportPC01(
    token: string,
    payload: { ID_coso: string; facility?: FacilityRecord }
  ): Promise<ExportPC01Result> {
    if (!IS_MOCK_MODE) {
      return callGasApi<ExportPC01Result>('exportPC01', token, payload);
    }
    await delay(300);
    return {
      ID_coso: payload.ID_coso,
      Link_Docs_PC01: 'https://docs.google.com/document/d/150yrZ4wWnPWs_52uZcLGC_gxqOWQFjQg2SOPoPxO3KM/edit',
      Link_PDF_PC01: 'https://docs.google.com/document/d/150yrZ4wWnPWs_52uZcLGC_gxqOWQFjQg2SOPoPxO3KM/edit',
      Ngay_xuat: nowDateTimeVN(),
    };
  },

  async extractDocumentInfo(
    token: string,
    payload: { ID_coso?: string; base64Data: string; mimeType: string }
  ): Promise<ExtractDocumentInfoResult> {
    if (!IS_MOCK_MODE) {
      return callGasApi<ExtractDocumentInfoResult>('extractDocumentInfo', token, payload);
    }
    await delay(400);
    return {
      ID_coso: payload.ID_coso || '',
      tenCoSoGoiY: '',
      loaiVanBan: '',
      tenVanBan: 'Văn bản mẫu (chế độ dữ liệu mẫu)',
      soVanBan: '',
      ngayBanHanh: todayISO(),
      donViBanHanh: '',
      ngayDenHan: '',
      soTien: '',
      soTo: 1,
      hinhThucLuu: 'Bản chính',
      ghiChu: 'Chưa kết nối GAS API nên không gọi Gemini OCR.',
    };
  },
};