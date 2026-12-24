import {
  FacilityRecord,
  HangMucCongTrinhRecord,
  ND106ViolationRecord,
  SystemConclusion,
  SystemEvaluationStatus,
  SystemGroupKey,
  TieuChuanPCCCRecord,
} from '../types/pccc';

export interface SystemThresholdInfo {
  ruleIds: string[];
  soTia?: number;
  luuLuong1TiaLs?: number;
  tongLuuLuongLs?: number;
  thoiGianCCGio?: number;
  beNuocMinM3?: number;
  apSuatTinhMaxMPa?: string;
  tiaNuocDacMinM?: number;
  soHongUocTinhMoiTang?: number;
  soLoiThoatNanMin?: number;
  soBinhCCMin?: number;
  yeuCauText: string;
  canCuPhapLy: string;
  ghiChu?: string;
}

export interface EvaluatedSystemPlan {
  groupKey: SystemGroupKey;
  groupName: string;
  pc03ResultField: string;
  pc03DefectField: string;
  defaultStatus: SystemEvaluationStatus;
  exemptionReason: string;
  thresholds: SystemThresholdInfo;
  nd106Keywords: string[];
}

export interface VachTuongInputs {
  tinhTrangBom: 'Bình thường' | 'Lỗi/Hỏng' | 'Không kiểm tra được' | '';
  dungTichBeThucTe?: string; // m3
  beNuocNgamKhongQuanSat?: boolean;
  lyDoBeNuoc?: string;
  soHongThucTe?: string;
  apSuatDoDuocMPa?: string;
  duongOngNgamKhongQuanSat?: boolean;
  lyDoDuongOng?: string;
  tiaNuocDacThucTeM?: string;
  tinhTrangVanCuonVoi: 'Đầy đủ, tốt' | 'Thiếu/Hư hỏng' | 'Không kiểm tra được' | '';
}

export interface BaoChayInputs {
  tuTrungTam: 'Hoạt động bình thường' | 'Báo lỗi/Tắt nguồn' | 'Không kiểm tra được' | '';
  nguonDuPhong: 'Đảm bảo' | 'Hỏng/Hết bình' | 'Không kiểm tra được' | '';
  dauBaoNutAnChuong: 'Đầy đủ, hoạt động tốt' | 'Thiếu/Hư hỏng' | 'Không kiểm tra được' | '';
}

export interface SprinklerInputs {
  cumVanBom: 'Hoạt động bình thường' | 'Lỗi/Khóa van' | 'Không kiểm tra được' | '';
  apLucOng: 'Đạt ngưỡng' | 'Tụt áp' | 'Không kiểm tra được' | '';
  dauPhun: 'Thông thoáng, tốt' | 'Bị sơn/Che khuất/Hỏng' | 'Không kiểm tra được' | '';
}

export interface ChuaChayBotInputs {
  boTronBot: 'Hoạt động bình thường' | 'Lỗi/Hỏng' | 'Không kiểm tra được' | '';
  bonChuaBot: 'Đủ lượng bọt, còn hạn' | 'Thiếu/Hết hạn' | 'Không kiểm tra được' | '';
  dauPhunLangBot: 'Thông thoáng, tốt' | 'Thiếu/Hư hỏng' | 'Không kiểm tra được' | '';
}

export interface ChuaChayKhiInputs {
  cumBinhKhi: 'Đủ áp suất, niêm phong tốt' | 'Tụt áp/Thiếu bình' | 'Không kiểm tra được' | '';
  heThongDieuKhien: 'Hoạt động bình thường' | 'Báo lỗi/Hỏng' | 'Không kiểm tra được' | '';
  doKinKhongGian: 'Đảm bảo kín, an toàn' | 'Hở/Chưa đảm bảo' | 'Không kiểm tra được' | '';
}

export interface ThoatNanInputs {
  soLoiThucTe?: string;
  tinhTrangLoi: 'Thông thoáng, mở dễ' | 'Bị khóa/Chặn đồ' | 'Không kiểm tra được' | '';
  denExitSuCo: 'Sáng đủ khi cắt điện' | 'Thiếu/Cháy bóng/Hỏng pin' | 'Không kiểm tra được' | '';
}

export interface PTBanDauInputs {
  soBinhThucTe?: string;
  hanSuDungApSuat: 'Còn hạn, kim xanh' | 'Hết hạn/Tụt áp/Thiếu' | 'Không kiểm tra được' | '';
  boTriViTri: 'Dễ thấy, dễ lấy' | 'Bị che khuất/Khó lấy' | 'Không kiểm tra được' | '';
}

export interface DienPcccInputs {
  nguonUuTien: 'Đủ ≥ 02 nguồn' | 'Chỉ 01 nguồn/Thiếu' | 'Không kiểm tra được' | '';
  chuyenMachTuDong: 'Tự động/Liên động tốt' | 'Lỗi/Không tự chuyển' | 'Không kiểm tra được' | '';
  capDienBomPccc: 'Cấp đủ điện dự phòng' | 'Không cấp điện bơm' | 'Không áp dụng' | 'Không kiểm tra được' | '';
}

export interface TruyenTinInputs {
  thietBiTruyenTin: 'Đã lắp đặt, hoạt động' | 'Chưa lắp (lộ trình 01/7/2027)' | 'Hư hỏng/Mất kết nối' | 'Không kiểm tra được' | '';
  quyTrinhVanHanh: 'Đã niêm yết' | 'Chưa niêm yết' | 'Không áp dụng' | '';
  khaiBaoCSDL: 'Đã khai báo đầy đủ' | 'Chưa đầy đủ/Chậm cập nhật' | 'Chưa khai báo' | '';
}

export interface SystemEvaluationState {
  groupKey: SystemGroupKey;
  statusOverride?: SystemEvaluationStatus; // TuTrangBi / ApDungQCVNCu / BatBuoc / MienTru
  manualConclusion?: SystemConclusion; // DatTheoHoSo / KhongTheKT / Dat / KhongDat
  lyDoKhongTheKT: string;
  ghiChuThucTe: string;
  selectedND106Ids: string[];
  vachTuong: VachTuongInputs;
  baoChay: BaoChayInputs;
  sprinkler: SprinklerInputs;
  chuaChayBot: ChuaChayBotInputs;
  chuaChayKhi: ChuaChayKhiInputs;
  thoatNan: ThoatNanInputs;
  ptBanDau: PTBanDauInputs;
  dienPccc: DienPcccInputs;
  truyenTin: TruyenTinInputs;
}

export interface ComputedCriterionResult {
  label: string;
  expected: string;
  actual: string;
  result: 'Dat' | 'KhongDat' | 'KhongTheKT' | 'ChuaNhap';
  gapText?: string;
}

export interface ComputedSystemOutcome {
  autoConclusion: SystemConclusion;
  finalConclusion: SystemConclusion;
  criteria: ComputedCriterionResult[];
  pc03SummaryText: string;
  pc03DefectText: string;
}

export function createEmptyEvaluationState(groupKey: SystemGroupKey): SystemEvaluationState {
  return {
    groupKey,
    lyDoKhongTheKT: '',
    ghiChuThucTe: '',
    selectedND106Ids: [],
    vachTuong: {
      tinhTrangBom: '',
      dungTichBeThucTe: '',
      beNuocNgamKhongQuanSat: false,
      lyDoBeNuoc: '',
      soHongThucTe: '',
      apSuatDoDuocMPa: '',
      duongOngNgamKhongQuanSat: false,
      lyDoDuongOng: '',
      tiaNuocDacThucTeM: '',
      tinhTrangVanCuonVoi: '',
    },
    baoChay: {
      tuTrungTam: '',
      nguonDuPhong: '',
      dauBaoNutAnChuong: '',
    },
    sprinkler: {
      cumVanBom: '',
      apLucOng: '',
      dauPhun: '',
    },
    chuaChayBot: {
      boTronBot: '',
      bonChuaBot: '',
      dauPhunLangBot: '',
    },
    chuaChayKhi: {
      cumBinhKhi: '',
      heThongDieuKhien: '',
      doKinKhongGian: '',
    },
    thoatNan: {
      soLoiThucTe: '',
      tinhTrangLoi: '',
      denExitSuCo: '',
    },
    ptBanDau: {
      soBinhThucTe: '',
      hanSuDungApSuat: '',
      boTriViTri: '',
    },
    dienPccc: {
      nguonUuTien: '',
      chuyenMachTuDong: '',
      capDienBomPccc: '',
    },
    truyenTin: {
      thietBiTruyenTin: '',
      quyTrinhVanHanh: '',
      khaiBaoCSDL: '',
    },
  };
}

function toNum(v: unknown): number {
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  const s = String(v ?? '').trim().replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
}

function toDecimalNum(v: unknown): number | null {
  if (v === undefined || v === null || String(v).trim() === '') return null;
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  const s = String(v).trim().replace(',', '.');
  const n = parseFloat(s);
  return Number.isNaN(n) ? null : n;
}

function parseRuleNumber(v: unknown): number | undefined {
  const n = toDecimalNum(v);
  return n !== null && n > 0 ? n : undefined;
}

/**
 * Chuẩn hóa quy mô đầu vào từ Tầng 1 (DS_coso) hoặc Tầng 2 (Hang_muc_cong_trinh).
 * Nếu không có hạng mục Tầng 2 -> dùng trực tiếp số liệu toàn thể công trình (Tầng 1).
 */
export function buildEffectiveScale(
  facility: FacilityRecord,
  item?: HangMucCongTrinhRecord | null
) {
  const isTier2 = Boolean(item && item.ID_hang_muc);
  const loaiHinh = String(
    isTier2
      ? item?.['Nhóm công năng'] || item?.['Loại hạng mục'] || facility['Lĩnh vực hoạt động'] || ''
      : facility['Lĩnh vực hoạt động'] || ''
  ).toLowerCase();
  const tinhChat = String(
    isTier2
      ? `${item?.['Loại hạng mục'] || ''} ${item?.['Hạng nguy hiểm cháy'] || ''} ${facility['Tính chất hoạt động'] || ''}`
      : facility['Tính chất hoạt động'] || ''
  ).toLowerCase();

  const soTangNoi = toNum(isTier2 ? item?.['Số tầng nổi'] : facility['Số tầng nổi']);
  const soTangHam = toNum(isTier2 ? item?.['Số tầng hầm'] : facility['Số tầng hầm']);
  const dienTichSan = toNum(
    isTier2
      ? item?.['Tổng diện tích sàn (m2)'] || item?.['Diện tích sàn/tầng (m2)']
      : facility['Tổng diện tích sàn m2']
  );
  const dienTich1Tang = isTier2
    ? toNum(item?.['Diện tích sàn/tầng (m2)']) || (soTangNoi > 0 ? dienTichSan / soTangNoi : dienTichSan)
    : soTangNoi > 0
      ? dienTichSan / soTangNoi
      : dienTichSan;
  const khoiTich = toNum(isTier2 ? item?.['Khối tích (m3)'] : facility['Khối tích m3']);
  const chieuCaoPCCC = isTier2
    ? toNum(item?.['Chiều cao PCCC (m)']) || Math.max(0, soTangNoi * 3.5)
    : Math.max(0, soTangNoi * 3.5);
  const thamDuyet = facility['Thuộc diện thẩm duyệt, thẩm định về PCCC'] === 'Có';

  const isKhoXuong = /sản xuất|xưởng|kho|công nghiệp|cơ khí|may|gỗ|nhựa|hóa chất|bao bì/.test(
    loaiHinh + ' ' + tinhChat
  );
  const isNhaO = /chung cư|nhà ở|nhà trọ|ký túc xá|lưu trú|khách sạn|căn hộ/.test(
    loaiHinh + ' ' + tinhChat
  );
  const isXangDauGas = /xăng dầu|khí đốt|gas|lpg|cửa hàng bán lẻ xăng/.test(loaiHinh + ' ' + tinhChat);
  const isGara = /gara|bãi đỗ xe|giữ xe|tầng hầm để xe/.test(loaiHinh + ' ' + tinhChat);
  const isTapTrungDongNguoi = /hội trường|rạp|karaoke|vũ trường|bar|trung tâm thương mại|siêu thị|chợ|trường học|bệnh viện|văn phòng|nhà hàng/.test(
    loaiHinh + ' ' + tinhChat
  );

  return {
    isTier2,
    loaiHinhText: loaiHinh,
    tinhChatText: tinhChat,
    soTangNoi,
    soTangHam,
    dienTichSan,
    dienTich1Tang,
    khoiTich,
    chieuCaoPCCC,
    thamDuyet,
    isKhoXuong,
    isNhaO,
    isXangDauGas,
    isGara,
    isTapTrungDongNguoi,
    hangNguyHiem: String(isTier2 ? item?.['Hạng nguy hiểm cháy'] || '' : '').toUpperCase(),
  };
}

/**
 * Lọc danh mục hệ thống PCCC bắt buộc / miễn trừ dựa trên sheet Tieu_chuan_PCCC
 */
export function evaluateRequiredSystems(
  facility: FacilityRecord,
  rules: TieuChuanPCCCRecord[],
  item?: HangMucCongTrinhRecord | null
): EvaluatedSystemPlan[] {
  const s = buildEffectiveScale(facility, item);

  // Tiện ích tìm rule gần nhất theo từ khóa trong bảng Tieu_chuan_PCCC
  const findRules = (keywordRegex: RegExp) =>
    rules.filter((r) =>
      keywordRegex.test(
        `${r.Nhom_he_thong || ''} ${r.Loai_cong_trinh || ''} ${r.Dieu_kien_ap_dung || ''} ${r.Yeu_cau_bat_buoc || ''}`
      )
    );

  // 1) CẤP NƯỚC CHỮA CHÁY VÁCH TƯỜNG
  const vtRequired =
    s.khoiTich >= 5000 ||
    s.soTangNoi >= 5 ||
    (s.isNhaO && s.soTangNoi >= 5) ||
    (s.isKhoXuong && (s.khoiTich >= 5000 || (['A', 'B', 'C'].includes(s.hangNguyHiem) && s.khoiTich >= 500))) ||
    (s.isGara && s.soTangHam >= 1) ||
    (s.isTapTrungDongNguoi && (s.soTangNoi >= 3 || s.dienTichSan >= 1500));

  const vtRules = findRules(/vách tường|họng nước|bảng 11|bảng 12/i);
  const pickedVtRule =
    vtRules.find((r) =>
      s.isKhoXuong ? /sản xuất|kho|bảng 12/i.test(`${r.Loai_cong_trinh} ${r.Can_cu_phap_ly}`) : /nhà ở|công cộng|bảng 11/i.test(`${r.Loai_cong_trinh} ${r.Can_cu_phap_ly}`)
    ) || vtRules[0];

  const vtSoTia =
    parseRuleNumber(pickedVtRule?.So_tia_phun) ||
    (s.khoiTich >= 25000 || s.soTangNoi >= 10 || s.chieuCaoPCCC > 28 ? 2 : 1);
  const vtLuuLuong1Tia = parseRuleNumber(pickedVtRule?.Luu_luong_1_tia_Ls) || 2.5;
  const vtTongLuuLuong = vtSoTia * vtLuuLuong1Tia;
  const vtThoiGian = parseRuleNumber(pickedVtRule?.Thoi_gian_CC_gio) || 1;
  const vtBeNuoc =
    parseRuleNumber(pickedVtRule?.Be_nuoc_min_m3) || Math.round(vtTongLuuLuong * vtThoiGian * 3.6 * 10) / 10;
  const vtApSuatMax = String(pickedVtRule?.Ap_suat_tinh_max_MPa || '≤ 0,45 MPa (chung) / ≤ 0,6 MPa (riêng)');
  const vtTiaDacMin = parseRuleNumber(pickedVtRule?.Tia_nuoc_dac_min_m) || (s.isNhaO && s.chieuCaoPCCC > 50 ? 8 : 6);
  const vtHongMoiTang = Math.max(1, Math.ceil((s.dienTich1Tang > 0 ? s.dienTich1Tang : 300) / 800));

  const vachTuongPlan: EvaluatedSystemPlan = {
    groupKey: 'vach_tuong',
    groupName: 'Hệ thống cấp nước chữa cháy vách tường',
    pc03ResultField: 'KQ_2_3_c_nuoc',
    pc03DefectField: 'Ton_tai_2_3_c',
    defaultStatus: vtRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: vtRequired
      ? ''
      : `Không thuộc diện bắt buộc theo quy mô hiện tại (khối tích ${s.khoiTich || 0} m³, ${s.soTangNoi || 0} tầng nổi).`,
    thresholds: {
      ruleIds: pickedVtRule ? [pickedVtRule.ID_TC] : [],
      soTia: vtSoTia,
      luuLuong1TiaLs: vtLuuLuong1Tia,
      tongLuuLuongLs: vtTongLuuLuong,
      thoiGianCCGio: vtThoiGian,
      beNuocMinM3: vtBeNuoc,
      apSuatTinhMaxMPa: vtApSuatMax,
      tiaNuocDacMinM: vtTiaDacMin,
      soHongUocTinhMoiTang: vtHongMoiTang,
      yeuCauText:
        pickedVtRule?.Yeu_cau_bat_buoc ||
        `Trang bị ${vtSoTia} tia × ${vtLuuLuong1Tia} L/s (${vtTongLuuLuong} L/s), bể tối thiểu ${vtBeNuoc} m³ (${vtThoiGian} giờ), tia nước đặc ≥ ${vtTiaDacMin} m.`,
      canCuPhapLy: pickedVtRule?.Can_cu_phap_ly || 'VBHN 92/2026/VBHN-TT-BXD (QCVN 06:2022/BXD + SĐ 1:2023), Bảng 11 & 12',
      ghiChu: pickedVtRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['chữa cháy', 'nước', 'họng', 'bể nước', 'áp lực', 'duy trì'],
  };

  // 2) BÁO CHÁY TỰ ĐỘNG
  const bcRequired =
    s.dienTichSan >= 300 ||
    s.khoiTich >= 1500 ||
    s.soTangNoi >= 3 ||
    s.soTangHam >= 1 ||
    s.isGara ||
    s.isTapTrungDongNguoi ||
    s.isXangDauGas ||
    s.thamDuyet;
  const bcRule = findRules(/báo cháy/i)[0];
  const baoChayPlan: EvaluatedSystemPlan = {
    groupKey: 'bao_chay',
    groupName: 'Hệ thống báo cháy tự động',
    pc03ResultField: 'KQ_2_3_b',
    pc03DefectField: 'Ton_tai_2_3_b',
    defaultStatus: bcRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: bcRequired
      ? ''
      : 'Quy mô nhỏ chưa đến ngưỡng bắt buộc lắp đặt báo cháy tự động (tham chiếu QCVN 10:2025/BCA).',
    thresholds: {
      ruleIds: bcRule ? [bcRule.ID_TC] : [],
      yeuCauText:
        bcRule?.Yeu_cau_bat_buoc ||
        'Trang bị tủ trung tâm báo cháy, nguồn dự phòng, đầu báo/nút ấn/chuông đèn còi và kết nối truyền tin báo cháy theo lộ trình.',
      canCuPhapLy: bcRule?.Can_cu_phap_ly || 'QCVN 10:2025/BCA; TCVN 5738:2021 / TCVN 7568-14:2025',
      ghiChu: bcRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['báo cháy', 'tủ trung tâm', 'đầu báo', 'truyền tin'],
  };

  // 3) CHỮA CHÁY TỰ ĐỘNG (SPRINKLER / KHÍ / BỌT)
  const spRequired =
    (s.isKhoXuong && s.dienTichSan >= 1500) ||
    (s.isNhaO && s.chieuCaoPCCC > 28) ||
    (s.isGara && s.soTangHam >= 1 && s.dienTichSan >= 500) ||
    (s.isTapTrungDongNguoi && s.dienTichSan >= 1500) ||
    s.soTangNoi >= 10;
  const spRule = findRules(/sprinkler|tự động|fm200/i)[0];
  const sprinklerPlan: EvaluatedSystemPlan = {
    groupKey: 'sprinkler',
    groupName: 'Hệ thống chữa cháy tự động bằng nước (Sprinkler)',
    pc03ResultField: 'KQ_2_3_c_nuoc',
    pc03DefectField: 'Ton_tai_2_3_c',
    defaultStatus: spRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: spRequired
      ? ''
      : 'Không thuộc diện bắt buộc lắp đặt chữa cháy tự động (Sprinkler/khí/bọt) theo quy mô hiện tại.',
    thresholds: {
      ruleIds: spRule ? [spRule.ID_TC] : [],
      yeuCauText:
        spRule?.Yeu_cau_bat_buoc ||
        'Cụm bơm/van điều khiển hoạt động tự động, áp lực duy trì ổn định, đầu phun không bị sơn/che khuất.',
      canCuPhapLy: spRule?.Can_cu_phap_ly || 'QCVN 10:2025/BCA; TCVN 7336:2021',
      ghiChu: spRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['tự động', 'sprinkler', 'đầu phun', 'bơm chữa cháy'],
  };

  // 4) LỐI THOÁT NẠN & CHIẾU SÁNG SỰ CỐ
  const tnRule = findRules(/thoát nạn|chiếu sáng|exit/i)[0];
  const soLoiMin = s.dienTich1Tang > 300 || s.soTangNoi >= 3 ? 2 : 1;
  const thoatNanPlan: EvaluatedSystemPlan = {
    groupKey: 'thoat_nan',
    groupName: 'Lối thoát nạn, đèn Exit & chiếu sáng sự cố',
    pc03ResultField: 'KQ_2_3_d',
    pc03DefectField: 'Ton_tai_2_3_d',
    defaultStatus: 'BatBuoc',
    exemptionReason: '',
    thresholds: {
      ruleIds: tnRule ? [tnRule.ID_TC] : [],
      soLoiThoatNanMin: soLoiMin,
      yeuCauText:
        tnRule?.Yeu_cau_bat_buoc ||
        `Tối thiểu ${soLoiMin} lối thoát nạn thông thoáng (không khóa/chặn đồ); có đèn chỉ dẫn Exit và chiếu sáng sự cố hoạt động khi mất điện.`,
      canCuPhapLy: tnRule?.Can_cu_phap_ly || 'VBHN 92/2026/VBHN-TT-BXD; TCVN 13456:2022',
      ghiChu: tnRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['thoát nạn', 'cửa thoát', 'chiếu sáng', 'exit', 'hành lang'],
  };

  // 5) PHƯƠNG TIỆN CHỮA CHÁY BAN ĐẦU
  const ptRule = findRules(/bình chữa cháy|ban đầu/i)[0];
  const soBinhMin = Math.max(2, Math.ceil((s.dienTichSan > 0 ? s.dienTichSan : 100) / 100));
  const ptBanDauPlan: EvaluatedSystemPlan = {
    groupKey: 'pt_ban_dau',
    groupName: 'Phương tiện chữa cháy ban đầu (Bình CC xách tay/xe đẩy)',
    pc03ResultField: 'KQ_2_3_a',
    pc03DefectField: 'Ton_tai_2_3_a',
    defaultStatus: 'BatBuoc',
    exemptionReason: '',
    thresholds: {
      ruleIds: ptRule ? [ptRule.ID_TC] : [],
      soBinhCCMin: soBinhMin,
      yeuCauText:
        ptRule?.Yeu_cau_bat_buoc ||
        `Trang bị tối thiểu ước tính ${soBinhMin} bình chữa cháy phù hợp loại đám cháy (bột/CO2), còn hạn sử dụng, kim áp suất ở vạch xanh, dễ thấy dễ lấy.`,
      canCuPhapLy: ptRule?.Can_cu_phap_ly || 'QCVN 10:2025/BCA; TCVN 3890:2023',
      ghiChu: ptRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['bình chữa cháy', 'phương tiện chữa cháy', 'bảo dưỡng', 'trang bị'],
  };

  // 6) HỆ THỐNG ĐIỆN PHỤC VỤ PCCC (Mục 2.3.đ)
  const dienRequired = vtRequired || spRequired || s.soTangNoi >= 5 || s.thamDuyet;
  const dienRule = findRules(/điện phục vụ|nguồn điện|máy phát|ưu tiên/i)[0];
  const dienPcccPlan: EvaluatedSystemPlan = {
    groupKey: 'dien_pccc',
    groupName: 'Hệ thống điện phục vụ phòng cháy và chữa cháy',
    pc03ResultField: 'KQ_2_3_e',
    pc03DefectField: 'Ton_tai_2_3_e',
    defaultStatus: dienRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: dienRequired
      ? ''
      : 'Công trình quy mô nhỏ, không có hệ thống bơm/PCCC yêu cầu nguồn điện ưu tiên độc lập.',
    thresholds: {
      ruleIds: dienRule ? [dienRule.ID_TC] : [],
      yeuCauText:
        dienRule?.Yeu_cau_bat_buoc ||
        'Đảm bảo tối thiểu 02 nguồn điện ưu tiên (lưới + máy phát/dự phòng), chuyển mạch tự động/liên động tốt và cấp điện cho máy bơm chữa cháy khi mất điện lưới.',
      canCuPhapLy: dienRule?.Can_cu_phap_ly || 'QCVN 06:2022/BXD; TCVN 7336:2021 (Điều 8)',
      ghiChu: dienRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['điện', 'nguồn điện', 'dự phòng', 'máy phát', 'quá tải'],
  };

  // 7) THIẾT BỊ TRUYỀN TIN BÁO CHÁY & KHAI BÁO CSDL PCCC (Mục 2.4)
  const ttRule = findRules(/truyền tin|cơ sở dữ liệu|csdl/i)[0];
  const truyenTinPlan: EvaluatedSystemPlan = {
    groupKey: 'truyen_tin',
    groupName: 'Thiết bị truyền tin báo cháy & khai báo CSDL PCCC, CNCH',
    pc03ResultField: 'KQ_2_4_truyen_tin',
    pc03DefectField: 'Ton_tai_2_4',
    defaultStatus: 'BatBuoc',
    exemptionReason: '',
    thresholds: {
      ruleIds: ttRule ? [ttRule.ID_TC] : [],
      yeuCauText:
        ttRule?.Yeu_cau_bat_buoc ||
        'Trang bị, duy trì thiết bị truyền tin báo cháy kết nối hệ thống CSDL PCCC&CNCH (lộ trình trước 01/7/2027), niêm yết quy trình vận hành và khai báo đầy đủ dữ liệu.',
      canCuPhapLy: ttRule?.Can_cu_phap_ly || 'Điều 24, 25, 26, khoản 2 Điều 27 Nghị định 105/2025/NĐ-CP',
      ghiChu: ttRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['truyền tin', 'khai báo', 'cơ sở dữ liệu', 'csdl'],
  };

  // 3b) CHỮA CHÁY TỰ ĐỘNG BẰNG BỌT (FOAM) - Mặc định miễn trừ nếu không thuộc diện
  const botRequired = s.isXangDauGas;
  const botRule = findRules(/bọt|foam/i)[0];
  const chuaChayBotPlan: EvaluatedSystemPlan = {
    groupKey: 'chua_chay_bot',
    groupName: 'Hệ thống chữa cháy tự động bằng bọt (Foam)',
    pc03ResultField: 'KQ_2_3_c_bot',
    pc03DefectField: 'Ton_tai_2_3_c',
    defaultStatus: botRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: botRequired
      ? ''
      : 'Không thuộc diện bắt buộc lắp đặt hệ thống chữa cháy bằng bọt (Foam).',
    thresholds: {
      ruleIds: botRule ? [botRule.ID_TC] : [],
      yeuCauText:
        botRule?.Yeu_cau_bat_buoc ||
        'Bộ trộn bọt, bồn chứa chất tạo bọt còn hạn sử dụng, đầu phun/lăng phun bọt thông thoáng, hoạt động tốt.',
      canCuPhapLy: botRule?.Can_cu_phap_ly || 'QCVN 10:2025/BCA; TCVN 7336:2021',
      ghiChu: botRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['bọt', 'foam', 'chữa cháy'],
  };

  // 3c) CHỮA CHÁY BẰNG KHÍ (FM-200, Nitơ, CO2...) - Mặc định miễn trừ nếu không thuộc diện
  const khiRequired = false;
  const khiRule = findRules(/khí|fm-?200|co2|nitơ/i)[0];
  const chuaChayKhiPlan: EvaluatedSystemPlan = {
    groupKey: 'chua_chay_khi',
    groupName: 'Hệ thống chữa cháy bằng khí (FM-200, Nitơ, CO2...)',
    pc03ResultField: 'KQ_2_3_c_khi',
    pc03DefectField: 'Ton_tai_2_3_c',
    defaultStatus: khiRequired ? 'BatBuoc' : 'MienTru',
    exemptionReason: 'Không thuộc diện bắt buộc lắp đặt hệ thống chữa cháy bằng khí.',
    thresholds: {
      ruleIds: khiRule ? [khiRule.ID_TC] : [],
      yeuCauText:
        khiRule?.Yeu_cau_bat_buoc ||
        'Cụm bình khí đủ áp suất, niêm phong tốt, hệ thống điều khiển xả khí tự động bình thường, không gian bảo vệ đảm bảo độ kín.',
      canCuPhapLy: khiRule?.Can_cu_phap_ly || 'QCVN 10:2025/BCA; TCVN 7161:2022',
      ghiChu: khiRule?.Ghi_chu_hien_hanh,
    },
    nd106Keywords: ['khí', 'fm200', 'co2', 'chữa cháy'],
  };

  return [
    vachTuongPlan,
    baoChayPlan,
    sprinklerPlan,
    chuaChayBotPlan,
    chuaChayKhiPlan,
    thoatNanPlan,
    ptBanDauPlan,
    dienPcccPlan,
    truyenTinPlan,
  ];
}

/**
 * Tính kết luận Đạt / Không đạt / Không thể kiểm tra thực tế (an toàn với hạng mục ngầm).
 */
export function computeSystemOutcome(
  plan: EvaluatedSystemPlan,
  state: SystemEvaluationState
): ComputedSystemOutcome {
  const criteria: ComputedCriterionResult[] = [];
  const t = plan.thresholds;

  if (plan.groupKey === 'vach_tuong') {
    const v = state.vachTuong;
    // Bơm
    criteria.push({
      label: 'Tình trạng bơm & vận hành',
      expected: 'Hoạt động bình thường',
      actual: v.tinhTrangBom || 'Chưa nhập',
      result:
        v.tinhTrangBom === 'Bình thường'
          ? 'Dat'
          : v.tinhTrangBom === 'Lỗi/Hỏng'
            ? 'KhongDat'
            : v.tinhTrangBom === 'Không kiểm tra được'
              ? 'KhongTheKT'
              : 'ChuaNhap',
    });
    // Bể nước
    if (v.beNuocNgamKhongQuanSat) {
      criteria.push({
        label: 'Dung tích bể nước CC',
        expected: `≥ ${t.beNuocMinM3} m³`,
        actual: `Không quan sát được (${v.lyDoBeNuoc || 'Bể nước ngầm'})`,
        result: 'KhongTheKT',
      });
    } else {
      const beVal = toDecimalNum(v.dungTichBeThucTe);
      if (beVal === null) {
        criteria.push({
          label: 'Dung tích bể nước CC',
          expected: `≥ ${t.beNuocMinM3} m³`,
          actual: 'Chưa nhập số liệu',
          result: 'ChuaNhap',
        });
      } else {
        const minBe = t.beNuocMinM3 || 9;
        const diff = Math.round((beVal - minBe) * 10) / 10;
        criteria.push({
          label: 'Dung tích bể nước CC',
          expected: `≥ ${minBe} m³`,
          actual: `${beVal} m³`,
          result: beVal >= minBe ? 'Dat' : 'KhongDat',
          gapText: diff < 0 ? `Thiếu ${Math.abs(diff)} m³` : undefined,
        });
      }
    }
    // Số họng nước
    const hongVal = toDecimalNum(v.soHongThucTe);
    const minHong = t.soHongUocTinhMoiTang || 1;
    if (hongVal !== null) {
      criteria.push({
        label: 'Số họng nước / tầng',
        expected: `Ước tính ≥ ${minHong} họng`,
        actual: `${hongVal} họng`,
        result: hongVal >= minHong ? 'Dat' : 'KhongDat',
        gapText: hongVal < minHong ? `Thiếu ${minHong - hongVal} họng` : undefined,
      });
    }
    // Áp suất tĩnh
    if (v.duongOngNgamKhongQuanSat) {
      criteria.push({
        label: 'Áp suất tĩnh đường ống',
        expected: t.apSuatTinhMaxMPa || '≤ 0,45 / 0,6 MPa',
        actual: `Không quan sát được (${v.lyDoDuongOng || 'Đường ống đi ngầm'})`,
        result: 'KhongTheKT',
      });
    } else {
      const apVal = toDecimalNum(v.apSuatDoDuocMPa);
      if (apVal !== null) {
        const maxAp = 0.6;
        criteria.push({
          label: 'Áp suất tĩnh đường ống',
          expected: t.apSuatTinhMaxMPa || '≤ 0,45 MPa (chung) / ≤ 0,6 MPa (riêng)',
          actual: `${apVal} MPa`,
          result: apVal <= maxAp ? 'Dat' : 'KhongDat',
          gapText: apVal > maxAp ? `Vượt ${Math.round((apVal - maxAp) * 100) / 100} MPa` : undefined,
        });
      }
    }
    // Tia nước đặc
    const tiaVal = toDecimalNum(v.tiaNuocDacThucTeM);
    const minTia = t.tiaNuocDacMinM || 6;
    if (tiaVal !== null) {
      criteria.push({
        label: 'Chiều cao tia nước đặc',
        expected: `≥ ${minTia} m`,
        actual: `${tiaVal} m`,
        result: tiaVal >= minTia ? 'Dat' : 'KhongDat',
        gapText: tiaVal < minTia ? `Hụt ${Math.round((minTia - tiaVal) * 10) / 10} m` : undefined,
      });
    }
    // Van cuộn vòi lăng phun
    if (v.tinhTrangVanCuonVoi) {
      criteria.push({
        label: 'Van, cuộn vòi, lăng phun',
        expected: 'Đầy đủ, tốt',
        actual: v.tinhTrangVanCuonVoi,
        result:
          v.tinhTrangVanCuonVoi === 'Đầy đủ, tốt'
            ? 'Dat'
            : v.tinhTrangVanCuonVoi === 'Thiếu/Hư hỏng'
              ? 'KhongDat'
              : 'KhongTheKT',
      });
    }
  } else if (plan.groupKey === 'bao_chay') {
    const b = state.baoChay;
    const mapRes = (val: string, good: string, bad: string) =>
      val === good ? 'Dat' : val === bad ? 'KhongDat' : val === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap';
    criteria.push(
      { label: 'Tủ trung tâm báo cháy', expected: 'Hoạt động bình thường', actual: b.tuTrungTam || 'Chưa nhập', result: mapRes(b.tuTrungTam, 'Hoạt động bình thường', 'Báo lỗi/Tắt nguồn') },
      { label: 'Nguồn điện dự phòng', expected: 'Đảm bảo', actual: b.nguonDuPhong || 'Chưa nhập', result: mapRes(b.nguonDuPhong, 'Đảm bảo', 'Hỏng/Hết bình') },
      { label: 'Đầu báo, nút ấn, chuông đèn', expected: 'Đầy đủ, hoạt động tốt', actual: b.dauBaoNutAnChuong || 'Chưa nhập', result: mapRes(b.dauBaoNutAnChuong, 'Đầy đủ, hoạt động tốt', 'Thiếu/Hư hỏng') }
    );
  } else if (plan.groupKey === 'sprinkler') {
    const sp = state.sprinkler;
    const mapRes = (val: string, good: string, bad: string) =>
      val === good ? 'Dat' : val === bad ? 'KhongDat' : val === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap';
    criteria.push(
      { label: 'Cụm van, máy bơm tự động', expected: 'Hoạt động bình thường', actual: sp.cumVanBom || 'Chưa nhập', result: mapRes(sp.cumVanBom, 'Hoạt động bình thường', 'Lỗi/Khóa van') },
      { label: 'Áp lực đường ống', expected: 'Đạt ngưỡng', actual: sp.apLucOng || 'Chưa nhập', result: mapRes(sp.apLucOng, 'Đạt ngưỡng', 'Tụt áp') },
      { label: 'Đầu phun Sprinkler', expected: 'Thông thoáng, tốt', actual: sp.dauPhun || 'Chưa nhập', result: mapRes(sp.dauPhun, 'Thông thoáng, tốt', 'Bị sơn/Che khuất/Hỏng') }
    );
  } else if (plan.groupKey === 'chua_chay_bot') {
    const bt = state.chuaChayBot;
    const mapRes = (val: string, good: string, bad: string) =>
      val === good ? 'Dat' : val === bad ? 'KhongDat' : val === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap';
    criteria.push(
      { label: 'Bộ trộn bọt (Foam)', expected: 'Hoạt động bình thường', actual: bt.boTronBot || 'Chưa nhập', result: mapRes(bt.boTronBot, 'Hoạt động bình thường', 'Lỗi/Hỏng') },
      { label: 'Bồn chứa chất tạo bọt', expected: 'Đủ lượng bọt, còn hạn', actual: bt.bonChuaBot || 'Chưa nhập', result: mapRes(bt.bonChuaBot, 'Đủ lượng bọt, còn hạn', 'Thiếu/Hết hạn') },
      { label: 'Đầu phun/lăng phun bọt', expected: 'Thông thoáng, tốt', actual: bt.dauPhunLangBot || 'Chưa nhập', result: mapRes(bt.dauPhunLangBot, 'Thông thoáng, tốt', 'Thiếu/Hư hỏng') }
    );
  } else if (plan.groupKey === 'chua_chay_khi') {
    const kh = state.chuaChayKhi;
    const mapRes = (val: string, good: string, bad: string) =>
      val === good ? 'Dat' : val === bad ? 'KhongDat' : val === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap';
    criteria.push(
      { label: 'Cụm bình khí', expected: 'Đủ áp suất, niêm phong tốt', actual: kh.cumBinhKhi || 'Chưa nhập', result: mapRes(kh.cumBinhKhi, 'Đủ áp suất, niêm phong tốt', 'Tụt áp/Thiếu bình') },
      { label: 'Hệ thống điều khiển xả khí', expected: 'Hoạt động bình thường', actual: kh.heThongDieuKhien || 'Chưa nhập', result: mapRes(kh.heThongDieuKhien, 'Hoạt động bình thường', 'Báo lỗi/Hỏng') },
      { label: 'Độ kín không gian bảo vệ', expected: 'Đảm bảo kín, an toàn', actual: kh.doKinKhongGian || 'Chưa nhập', result: mapRes(kh.doKinKhongGian, 'Đảm bảo kín, an toàn', 'Hở/Chưa đảm bảo') }
    );
  } else if (plan.groupKey === 'thoat_nan') {
    const tn = state.thoatNan;
    const loiVal = toDecimalNum(tn.soLoiThucTe);
    const minLoi = t.soLoiThoatNanMin || 1;
    if (loiVal !== null) {
      criteria.push({
        label: 'Số lượng lối thoát nạn',
        expected: `≥ ${minLoi} lối`,
        actual: `${loiVal} lối`,
        result: loiVal >= minLoi ? 'Dat' : 'KhongDat',
        gapText: loiVal < minLoi ? `Thiếu ${minLoi - loiVal} lối` : undefined,
      });
    }
    criteria.push(
      {
        label: 'Tình trạng cửa/lối thoát nạn',
        expected: 'Thông thoáng, mở dễ',
        actual: tn.tinhTrangLoi || 'Chưa nhập',
        result: tn.tinhTrangLoi === 'Thông thoáng, mở dễ' ? 'Dat' : tn.tinhTrangLoi === 'Bị khóa/Chặn đồ' ? 'KhongDat' : tn.tinhTrangLoi === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap',
      },
      {
        label: 'Đèn Exit & chiếu sáng sự cố',
        expected: 'Sáng đủ khi cắt điện',
        actual: tn.denExitSuCo || 'Chưa nhập',
        result: tn.denExitSuCo === 'Sáng đủ khi cắt điện' ? 'Dat' : tn.denExitSuCo === 'Thiếu/Cháy bóng/Hỏng pin' ? 'KhongDat' : tn.denExitSuCo === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap',
      }
    );
  } else if (plan.groupKey === 'pt_ban_dau') {
    const pt = state.ptBanDau;
    const binhVal = toDecimalNum(pt.soBinhThucTe);
    const minBinh = t.soBinhCCMin || 2;
    if (binhVal !== null) {
      criteria.push({
        label: 'Số lượng bình chữa cháy',
        expected: `Ước tính ≥ ${minBinh} bình`,
        actual: `${binhVal} bình`,
        result: binhVal >= minBinh ? 'Dat' : 'KhongDat',
        gapText: binhVal < minBinh ? `Thiếu ${minBinh - binhVal} bình` : undefined,
      });
    }
    criteria.push(
      {
        label: 'Hạn sử dụng & áp suất đồng hồ',
        expected: 'Còn hạn, kim xanh',
        actual: pt.hanSuDungApSuat || 'Chưa nhập',
        result: pt.hanSuDungApSuat === 'Còn hạn, kim xanh' ? 'Dat' : pt.hanSuDungApSuat === 'Hết hạn/Tụt áp/Thiếu' ? 'KhongDat' : pt.hanSuDungApSuat === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap',
      },
      {
        label: 'Vị trí bố trí',
        expected: 'Dễ thấy, dễ lấy',
        actual: pt.boTriViTri || 'Chưa nhập',
        result: pt.boTriViTri === 'Dễ thấy, dễ lấy' ? 'Dat' : pt.boTriViTri === 'Bị che khuất/Khó lấy' ? 'KhongDat' : pt.boTriViTri === 'Không kiểm tra được' ? 'KhongTheKT' : 'ChuaNhap',
      }
    );
  } else if (plan.groupKey === 'dien_pccc') {
    const dp = state.dienPccc;
    criteria.push(
      {
        label: 'Nguồn điện ưu tiên cấp cho PCCC',
        expected: 'Đủ ≥ 02 nguồn',
        actual: dp.nguonUuTien || 'Chưa nhập',
        result:
          dp.nguonUuTien === 'Đủ ≥ 02 nguồn'
            ? 'Dat'
            : dp.nguonUuTien === 'Chỉ 01 nguồn/Thiếu'
            ? 'KhongDat'
            : dp.nguonUuTien === 'Không kiểm tra được'
            ? 'KhongTheKT'
            : 'ChuaNhap',
      },
      {
        label: 'Thử nghiệm chuyển mạch & liên động',
        expected: 'Tự động/Liên động tốt',
        actual: dp.chuyenMachTuDong || 'Chưa nhập',
        result:
          dp.chuyenMachTuDong === 'Tự động/Liên động tốt'
            ? 'Dat'
            : dp.chuyenMachTuDong === 'Lỗi/Không tự chuyển'
            ? 'KhongDat'
            : dp.chuyenMachTuDong === 'Không kiểm tra được'
            ? 'KhongTheKT'
            : 'ChuaNhap',
      },
      {
        label: 'Cấp điện dự phòng cho bơm chữa cháy',
        expected: 'Cấp đủ điện dự phòng',
        actual: dp.capDienBomPccc || 'Chưa nhập',
        result:
          dp.capDienBomPccc === 'Cấp đủ điện dự phòng'
            ? 'Dat'
            : dp.capDienBomPccc === 'Không cấp điện bơm'
            ? 'KhongDat'
            : dp.capDienBomPccc === 'Không kiểm tra được'
            ? 'KhongTheKT'
            : 'ChuaNhap',
      }
    );
  } else if (plan.groupKey === 'truyen_tin') {
    const tt = state.truyenTin;
    criteria.push(
      {
        label: 'Thiết bị truyền tin báo cháy',
        expected: 'Đã lắp đặt, hoạt động',
        actual: tt.thietBiTruyenTin || 'Chưa nhập',
        result:
          tt.thietBiTruyenTin === 'Đã lắp đặt, hoạt động' ||
          tt.thietBiTruyenTin === 'Chưa lắp (lộ trình 01/7/2027)'
            ? 'Dat'
            : tt.thietBiTruyenTin === 'Hư hỏng/Mất kết nối'
            ? 'KhongDat'
            : tt.thietBiTruyenTin === 'Không kiểm tra được'
            ? 'KhongTheKT'
            : 'ChuaNhap',
      },
      {
        label: 'Niêm yết quy trình vận hành',
        expected: 'Đã niêm yết',
        actual: tt.quyTrinhVanHanh || 'Chưa nhập',
        result:
          tt.quyTrinhVanHanh === 'Đã niêm yết'
            ? 'Dat'
            : tt.quyTrinhVanHanh === 'Chưa niêm yết'
            ? 'KhongDat'
            : 'ChuaNhap',
      },
      {
        label: 'Khai báo, cập nhật CSDL PCCC&CNCH',
        expected: 'Đã khai báo đầy đủ',
        actual: tt.khaiBaoCSDL || 'Chưa nhập',
        result:
          tt.khaiBaoCSDL === 'Đã khai báo đầy đủ'
            ? 'Dat'
            : tt.khaiBaoCSDL === 'Chưa đầy đủ/Chậm cập nhật' || tt.khaiBaoCSDL === 'Chưa khai báo'
            ? 'KhongDat'
            : 'ChuaNhap',
      }
    );
  }

  const hasFail = criteria.some((c) => c.result === 'KhongDat');
  const hasPass = criteria.some((c) => c.result === 'Dat');
  const hasUnobservable = criteria.some((c) => c.result === 'KhongTheKT');
  const hasAnyEntered = hasFail || hasPass || hasUnobservable;

  let autoConclusion: SystemConclusion = 'ChuaDanhGia';
  if (hasFail) {
    autoConclusion = 'KhongDat';
  } else if (hasUnobservable && !hasPass) {
    autoConclusion = 'KhongTheKT';
  } else if (hasPass && hasUnobservable) {
    // Có phần đạt, phần còn lại không quan sát được -> không đánh lỗi tự động
    autoConclusion = 'Dat';
  } else if (hasPass) {
    autoConclusion = 'Dat';
  } else if (!hasAnyEntered) {
    autoConclusion = 'ChuaDanhGia';
  }

  const finalConclusion: SystemConclusion = state.manualConclusion || autoConclusion;

  // Tạo nội dung chi tiết đầy đủ từng tiêu chí đã nhập để chuyển vào Biên bản PC03
  const enteredCriteria = criteria.filter((c) => c.result !== 'ChuaNhap');
  const detailLines = enteredCriteria.map((c) => {
    if (c.result === 'Dat') {
      return `  + ${c.label}: ${c.actual} (đạt yêu cầu: ${c.expected}).`;
    }
    if (c.result === 'KhongDat') {
      return `  + ${c.label}: thực tế ${c.actual} — CHƯA ĐẠT (quy định: ${c.expected}${c.gapText ? `, ${c.gapText}` : ''}).`;
    }
    return `  + ${c.label}: không thể kiểm tra thực tế (${c.actual}).`;
  });

  const failLines = criteria
    .filter((c) => c.result === 'KhongDat')
    .map((c) => `${c.label}: thực tế ${c.actual} (quy định ${c.expected}${c.gapText ? `, ${c.gapText}` : ''})`);
  const unobsLines = criteria
    .filter((c) => c.result === 'KhongTheKT')
    .map((c) => `${c.label}: không thể kiểm tra thực tế (${c.actual})`);

  const noteLine = state.ghiChuThucTe?.trim() ? `\n  + Ghi chú thực tế: ${state.ghiChuThucTe.trim()}` : '';
  const detailBlock = detailLines.length ? `\n${detailLines.join('\n')}` : '';

  let pc03SummaryText = '';
  let pc03DefectText = '';

  if (finalConclusion === 'Dat') {
    pc03SummaryText = `${plan.groupName}: Đã kiểm tra thực tế, cơ bản đảm bảo theo quy định (${t.canCuPhapLy}).${detailBlock}${noteLine}`;
  } else if (finalConclusion === 'DatTheoHoSo') {
    pc03SummaryText = `${plan.groupName}: Đạt theo hồ sơ thiết kế/thẩm duyệt và hiện trạng quan sát được${
      state.lyDoKhongTheKT ? ` (${state.lyDoKhongTheKT})` : ''
    }.${detailBlock}${noteLine}`;
  } else if (finalConclusion === 'KhongTheKT') {
    pc03SummaryText = `${plan.groupName}: Không thể kiểm tra định lượng trực tiếp tại hiện trường (${
      state.lyDoKhongTheKT || unobsLines.join('; ') || 'hạng mục lắp đặt ngầm/che khuất'
    }).${detailBlock}${noteLine}`;
  } else if (finalConclusion === 'KhongDat') {
    pc03SummaryText = `${plan.groupName}: Qua kiểm tra thực tế phát hiện tồn tại chưa đảm bảo theo ${t.canCuPhapLy}.${detailBlock}${noteLine}`;
    pc03DefectText = `${plan.groupName}:\n${failLines.map((l) => `  - ${l}`).join('\n') || state.ghiChuThucTe || 'Chưa đảm bảo yêu cầu kỹ thuật.'}${
      state.ghiChuThucTe?.trim() ? `\n  - Ghi chú thực tế: ${state.ghiChuThucTe.trim()}` : ''
    }`;
  }

  return {
    autoConclusion,
    finalConclusion,
    criteria,
    pc03SummaryText,
    pc03DefectText,
  };
}

export function suggestND106ForSystem(
  plan: EvaluatedSystemPlan,
  violations: ND106ViolationRecord[]
): ND106ViolationRecord[] {
  if (!violations || violations.length === 0) return [];
  return violations
    .filter((v) => {
      if ((v['Hiệu lực / Ghi chú'] || '').toLowerCase().includes('đã bãi bỏ')) return false;
      const hay = `${v['Tóm tắt nội dung lỗi'] || ''} ${v['Điều, khoản, điểm'] || ''} ${v['Nhóm mục PC03'] || ''}`.toLowerCase();
      return plan.nd106Keywords.some((kw) => hay.includes(kw.toLowerCase()));
    })
    .slice(0, 6);
}