// Cấu trúc dữ liệu chuẩn khớp chính xác 9 sheet Google Sheets của hệ thống PCCC - KV4

export type ModuleKey =
  | 'dashboard'
  | 'facilities'
  | 'documents'
  | 'templates'
  | 'catalogs'
  | 'admin';

export type ActionPermission =
  | 'view'
  | 'create'
  | 'edit'
  | 'export'
  | 'change_status';

export type ModulePermissions = Record<ModuleKey, ActionPermission[]>;

export type RoleName =
  | 'Admin'
  | 'Cán bộ kiểm tra'
  | 'Cán bộ hồ sơ / Văn thư'
  | 'Chỉ xem báo cáo';

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  role: RoleName;
  unit: DonViQuanLy;
  officerName?: string;
  email: string;
  active: boolean;
  permissions: ModulePermissions;
  lastLogin?: string;
}

export interface AuthSession {
  token: string;
  user: UserAccount;
}

// 1) Sheet: CBKT
export interface CBKTRecord {
  ID_CBKT: string;
  'Tên CBKT': string;
  'Cấp bậc': string;
  'Họ tên': string;
  'Chức vụ': string;
  'Phường phụ trách mặc định': string;
}

// 2) Sheet: Khupho
export interface KhuphoRecord {
  ID_khupho: string;
  'Khu phố': string;
  KP: string;
}

// 3) Sheet: Tenduong
export interface TenduongRecord {
  ID_tenduong: string;
  'Tên đường': string;
}

// 4) Sheet: linhvuc_data
export interface LinhVucRecord {
  ID_linhvuc: string;
  'Lĩnh vực hoạt động': string;
  'Tính chất hoạt động': string;
}

// 5) Sheet: loai_vanban
export interface LoaiVanBanRecord {
  ID_loaiVB: string;
  'Loại văn bản': string;
  'Tên văn bản': string;
  'Ký hiệu': string;
}

export type PhanLoaiQuanLy =
  | 'Cơ sở đã có hồ sơ quản lý'
  | 'Cơ sở ngưng hoạt động, giải thể'
  | 'Cơ sở thuộc UBND phường quản lý'
  | 'Cơ sở bị trùng, không tính';

export type DonViQuanLy =
  | 'Đội CC&CNCH KV4'
  | 'UBND P. Khánh Hội'
  | 'UBND P. Vĩnh Hội'
  | 'UBND P. Xóm Chiếu';

export type TenPhuong = 'Xóm Chiếu' | 'Khánh Hội' | 'Vĩnh Hội';

export type PhanLoaiCapQuanLy =
  | 'Nhóm 1 - Phụ lục II'
  | 'Nhóm 2 - Phụ lục II'
  | 'Ngoài Phụ lục II (UBND cấp xã quản lý)';

export type CoKhong = 'Có' | 'Không';

export type HinhThucLuu = 'Bản chính' | 'Bản sao';

// 6) Sheet: DS_coso
export interface FacilityRecord {
  ID_coso: string;
  'Dấu thời gian': string;
  'Địa chỉ email': string;
  'Phân loại quản lý': PhanLoaiQuanLy;
  'Số hồ sơ': string;
  'Ngày lập hồ sơ': string;
  'Số lưu trữ': string;
  'Ngày kết thúc hồ sơ': string;
  'Số tài khoản': string;
  'Đơn vị quản lý': DonViQuanLy;
  'Cán bộ quản lý': string;
  'Tên cơ sở': string;
  'Số nhà': string;
  'Tên đường': string;
  'Khu phố': string;
  'Tên phường': TenPhuong;
  'Lĩnh vực hoạt động': string;
  'Tính chất hoạt động': string;
  'Tháng Năm đưa vào hoạt động': string;
  'Họ, tên người đứng đầu cơ sở, người đại diện pháp luật': string;
  'Số điện thoại của người đứng đầu cơ sở, người đại diện pháp luật': string;
  'Số tầng hầm': number | string;
  'Số tầng nổi': number | string;
  'Khối tích m3': number | string;
  'Tổng diện tích sàn m2': number | string;
  'Thông tin đặc thù khác': string;
  'Phân loại cấp quản lý': PhanLoaiCapQuanLy;
  'Thuộc diện thẩm duyệt, thẩm định về PCCC': CoKhong;
  'Thuộc diện mua bảo hiểm cháy, nổ bắt buộc': CoKhong;
  'Tháng năm xây dựng': string;
  'Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001': CoKhong;
  'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025': CoKhong;
  'Kinh độ': string;
  'Vĩ độ': string;
  // Các trường cấu trúc mới cho Mẫu PC01 (cột CJ:CQ trong DS_coso)
  Chieu_rong_duong_CC?: string | number;
  Chieu_cao_thong_thuy?: string | number;
  Bai_do_xe_ben_trong?: string;
  Bai_do_xe_ben_ngoai?: string;
  So_doi_vien_PCCC?: string | number;
  Ten_doi_truong_PCCC?: string;
  SDT_doi_truong?: string;
  So_nguoi_phan_cong_PCCC?: string | number;
  // Cho phép truy cập các cột Mẫu PC01 có sẵn (AI:CI) trong DS_coso
  [key: string]: string | number | undefined;
}

// 7) Sheet: HS_quanly
export interface DocumentRecord {
  ID_quanly: string;
  ID_coso: string;
  'Loại văn bản': string;
  'Tên văn bản': string;
  'Số văn bản': string;
  'Ngày ban hành': string;
  'Đơn vị ban hành': string;
  'Ngày đến hạn': string;
  'Số tiền': number | string;
  'Số tờ': number | string;
  'Hình thức lưu': HinhThucLuu;
  'File lưu': string;
  'Ngày cập nhật': string;
  User: string;
}

// 8) Sheet: PC03_MailMerge (Chính xác 82 trường)
export interface PC03Record {
  ID_BBKT: string;
  ID_coso: string;
  Gio_KT: string;
  Phut_KT: string;
  Ngay_KT: string;
  Thang_KT: string;
  Nam_KT: string;
  Ten_co_so: string;
  Dia_chi_co_so: string;
  Thanh_phan_doan_KT: string;
  Dai_dien_co_quan_phoi_hop: string;
  Can_cu_ke_hoach: string;
  Thong_bao_kiem_tra: string;
  Dai_dien_co_so: string;
  Van_ban_uy_quyen: string;
  Linh_vuc_phan_loai: string;
  Nhom_co_so_PL2: string;
  Thoi_gian_hoat_dong: string;
  Thong_tin_phap_ly_DN: string;
  So_nguoi_thuong_xuyen: string;
  Quy_mo_xay_dung: string;
  Tham_duyet_nghiem_thu_PCCC: string;
  Thay_doi_so_voi_thiet_ke: string;
  Thuc_hien_kien_nghi_cu: string;

  KQ_2_1_a: string;
  Ton_tai_2_1_a: string;
  KQ_2_1_b: string;
  Ton_tai_2_1_b: string;
  KQ_2_1_c: string;
  Trang_bi_doi_PCCC: string;
  Ton_tai_2_1_c: string;
  KQ_2_1_d: string;
  Ton_tai_2_1_d: string;
  KQ_2_1_e: string;
  Ton_tai_2_1_e: string;
  KQ_2_1_f: string;
  Ton_tai_2_1_f: string;
  KQ_2_1_g: string;
  Ton_tai_2_1_g: string;
  KQ_2_1_h: string;
  Ton_tai_2_1_h: string;
  KQ_2_1_i: string;
  Ton_tai_2_1_i: string;
  KQ_2_1_k: string;
  Ton_tai_2_1_k: string;
  KQ_2_1_l: string;
  Ton_tai_2_1_l: string;

  KQ_2_2_khac_phuc: string;
  Ton_tai_2_2: string;

  KQ_2_3_a: string;
  Ton_tai_2_3_a: string;
  KQ_2_3_b: string;
  Ton_tai_2_3_b: string;
  KQ_2_3_c_nuoc: string;
  KQ_2_3_c_bot: string;
  KQ_2_3_c_khi: string;
  Ton_tai_2_3_c: string;
  KQ_2_3_d: string;
  Ton_tai_2_3_d: string;
  KQ_2_3_e: string;
  Ton_tai_2_3_e: string;

  KQ_2_4_truyen_tin: string;
  Ton_tai_2_4: string;

  Danh_gia_chung: string;
  Tong_hop_ton_tai_vi_pham: string;
  Noi_dung_kien_nghi: string;
  Huong_dan_tang_cuong: string;

  Gio_ket_thuc: string;
  Phut_ket_thuc: string;
  Ngay_ket_thuc: string;
  Thang_ket_thuc: string;
  Nam_ket_thuc: string;
  So_trang: string;
  So_ban: string;
  Ho_ten_DD_co_so: string;
  Ho_ten_DD_don_vi_lien_quan: string;
  Ho_ten_DD_doan_KT: string;
  Chuc_vu_DD_doan_KT: string;

  Trang_thai_xuat: string;
  Link_Docs_PC03: string;
  Link_PDF_PC03: string;
  Ngay_xuat: string;
}

// 9) Sheet: Danh_muc_mau_PC03 (11 cột KQ_2_1_a -> KQ_2_1_l)
export type PC03PhraseColumn =
  | 'KQ_2_1_a'
  | 'KQ_2_1_b'
  | 'KQ_2_1_c'
  | 'KQ_2_1_d'
  | 'KQ_2_1_e'
  | 'KQ_2_1_f'
  | 'KQ_2_1_g'
  | 'KQ_2_1_h'
  | 'KQ_2_1_i'
  | 'KQ_2_1_k'
  | 'KQ_2_1_l';

export type DanhMucMauPC03 = Record<PC03PhraseColumn, string[]>;


// 10) Sheet: NĐ106 (Bảng lỗi vi phạm & thẩm quyền xử phạt lực lượng CAND)
export interface ND106ViolationRecord {
  'Điều, khoản, điểm': string;
  'Mức phạt tối thiểu (VNĐ)': number | string;
  'Mức phạt tối đa (VNĐ)': number | string;
  'Hình thức phạt bổ sung nếu có': string;
  ID_loi: string;
  'Nhóm mục PC03': string;
  'Tóm tắt nội dung lỗi': string;
  'Có cảnh cáo': string;
  'Phạt min - Tổ chức (VNĐ)': number | string;
  'Phạt max - Tổ chức (VNĐ)': number | string;
  KPHQ: string;
  'Thẩm quyền xử phạt (Công an nhân dân)': string;
  'Hiệu lực / Ghi chú': string;
}


// 11) Sheet: Tieu_chuan_PCCC
export interface TieuChuanPCCCRecord {
  ID_TC: string;
  Nhom_he_thong: string;
  Loai_cong_trinh: string;
  Dieu_kien_ap_dung: string;
  So_tia_phun: number | string;
  Luu_luong_1_tia_Ls: number | string;
  Thoi_gian_CC_gio: number | string;
  Be_nuoc_min_m3: number | string;
  Ap_suat_tinh_max_MPa: string;
  Tia_nuoc_dac_min_m: number | string;
  Yeu_cau_bat_buoc: string;
  Can_cu_phap_ly: string;
  Ghi_chu_hien_hanh: string;
}

// 12) Sheet: Hang_muc_cong_trinh (Tầng 2)
export interface HangMucCongTrinhRecord {
  ID_hang_muc: string;
  ID_coso: string;
  'Tên hạng mục': string;
  'Nhóm công năng': string;
  'Loại hạng mục': string;
  'Bậc chịu lửa': string;
  'Hạng nguy hiểm cháy': string;
  'Cấp kết cấu': string;
  'Số tầng nổi': number | string;
  'Số tầng hầm': number | string;
  'Chiều cao PCCC (m)': number | string;
  'Diện tích sàn/tầng (m2)': number | string;
  'Tổng diện tích sàn (m2)': number | string;
  'Khối tích (m3)': number | string;
  'Hệ thống nước CC': string;
  'Ghi chú thực tế': string;
  // Các cột bổ sung phục vụ Mẫu PC01 (cột W:Z trong Hang_muc_cong_trinh)
  Loai_khu_vuc?: string;
  So_loi_thoat_nan?: string | number;
  Giao_thong_tiep_can?: string;
  Nguon_nuoc_CC?: string;
  [key: string]: string | number | undefined;
}

// 15) Sheet: Phuong_tien_HT_PCCC (Thống kê phương tiện & hệ thống PCCC theo cơ sở/hạng mục)
export type NhomMucPC01 =
  | 'Phuong_tien_ban_dau'
  | 'He_thong_bao_chay'
  | 'He_thong_chua_chay_tu_dong'
  | 'He_thong_chua_chay_nuoc'
  | 'Phuong_tien_co_gioi'
  | 'Thoat_nan_su_co'
  | 'Dien_PCCC'
  | 'Truyen_tin_bao_chay';

export interface PhuongTienHTPCCCRecord {
  ID_TB: string;
  ID_coso: string;
  ID_hang_muc: string;
  Nhom_muc_PC01: NhomMucPC01 | string;
  Ma_nhom_HT: SystemGroupKey | string;
  Ten_thiet_bi: string;
  Don_vi_tinh: string;
  So_luong: number | string;
  Vi_tri_bo_tri: string;
  Tinh_trang: string;
  Ngay_cap_nhat: string;
}

// 16) Sheet: Nguon_nuoc_CC (Nguồn nước phục vụ chữa cháy)
export type LoaiNguonNuoc =
  | 'Be_chua_nuoc'
  | 'Ao_ho_song_suoi'
  | 'Tru_nuoc_noi_bo'
  | 'Tru_nuoc_cong_cong';

export type KhaNangLayNuoc =
  | 'Xe_chua_chay'
  | 'May_bom_chua_chay'
  | 'Ca_hai'
  | 'Khong_lay_duoc';

export interface NguonNuocCCRecord {
  ID_nguon_nuoc: string;
  ID_coso: string;
  ID_hang_muc: string;
  Loai_nguon: LoaiNguonNuoc | string;
  So_luong: number | string;
  Vi_tri: string;
  Khoi_tich_m3: number | string;
  Kha_nang_lay_nuoc: KhaNangLayNuoc | string;
  Ghi_chu: string;
}

export type SystemGroupKey =
  | 'vach_tuong'
  | 'bao_chay'
  | 'sprinkler'
  | 'chua_chay_bot'
  | 'chua_chay_khi'
  | 'thoat_nan'
  | 'pt_ban_dau'
  | 'dien_pccc'
  | 'truyen_tin';

export type SystemEvaluationStatus =
  | 'BatBuoc'
  | 'TuTrangBi'
  | 'MienTru'
  | 'ApDungQCVNCu';

export type SystemConclusion =
  | 'Dat'
  | 'KhongDat'
  | 'KhongTheKT'
  | 'DatTheoHoSo'
  | 'ChuaDanhGia';

// 13) Sheet: Ket_qua_KT_HT (Lịch sử kiểm tra thực tế hệ thống PCCC)
export interface KetQuaKTHTRecord {
  ID_danh_gia: string;
  Thoi_gian_KT: string;
  ID_coso: string;
  Ten_co_so: string;
  ID_hang_muc: string;
  Ten_hang_muc: string;
  ID_BBKT: string;
  Can_bo_KT: string;
  Ma_nhom_HT: SystemGroupKey;
  Ten_nhom_HT: string;
  Trang_thai_bat_buoc: SystemEvaluationStatus;
  Ket_luan: SystemConclusion;
  Ly_do_khong_the_KT: string;
  Chi_tiet_JSON: string;
  Ghi_chu_loi_ND106: string;
}

// 14) Sheet: Ke_hoach_Kiem_tra (Danh sách kế hoạch / thông báo kiểm tra PCCC)
export interface KeHoachKiemTraRecord {
  ID_KH: string;
  So_Ke_hoach: string;
  So_Thong_bao: string;
  Ngay_Thong_bao: string;
  Dot_kiem_tra: string;
  Phuong: string;
  STT_trong_TB: string | number;
  Ten_co_so: string;
  Dia_chi: string;
  Ngay_KT: string;
  Gio_KT: string;
  Can_bo_phu_trach: string;
  Thanh_phan_doan_KT: string;
  Trang_thai_KT: string;
  Ghi_chu: string;
  ID_coso: string;
  ID_BBKT: string;
}

export interface BootstrapData {
  CBKT: CBKTRecord[];
  Khupho: KhuphoRecord[];
  Tenduong: TenduongRecord[];
  linhvuc_data: LinhVucRecord[];
  loai_vanban: LoaiVanBanRecord[];
  DS_coso: FacilityRecord[];
  HS_quanly: DocumentRecord[];
  PC03_MailMerge: PC03Record[];
  Danh_muc_mau_PC03: DanhMucMauPC03;
  ND106?: ND106ViolationRecord[];
  Tieu_chuan_PCCC?: TieuChuanPCCCRecord[];
  Hang_muc_cong_trinh?: HangMucCongTrinhRecord[];
  Ket_qua_KT_HT?: KetQuaKTHTRecord[];
  Ke_hoach_Kiem_tra?: KeHoachKiemTraRecord[];
  Phuong_tien_HT_PCCC?: PhuongTienHTPCCCRecord[];
  Nguon_nuoc_CC?: NguonNuocCCRecord[];
  users: UserAccount[];
}

export type QuickFacilityFilter =
  | 'all'
  | 'active_managed'
  | 'ceased'
  | 'ubnd_ward'
  | 'duplicate'
  | 'unidentified'
  | 'missing_profile'
  | 'ceased_missing_archive'
  | 'no_documents'
  | 'no_pc03'
  | 'not_digitized';

export interface FacilityNavigationPreset {
  quickFilter?: QuickFacilityFilter;
  phuong?: string;
  donVi?: string;
  canBo?: string;
  linhVuc?: string;
  capQuanLy?: string;
  search?: string;
}