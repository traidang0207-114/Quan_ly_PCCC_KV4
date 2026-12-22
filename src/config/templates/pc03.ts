import { PC03PhraseColumn, PC03Record } from '../../types/pccc';
import { TemplateDefinition } from './types';

export interface PC03Section21Item {
  code: string;
  title: string;
  kqKey: PC03PhraseColumn;
  tonTaiKey: keyof PC03Record;
  extraKey?: keyof PC03Record;
  extraLabel?: string;
}

export const PC03_SECTION_21_ITEMS: PC03Section21Item[] = [
  {
    code: '2.1.a',
    title: 'Ban hành nội quy, biển cấm, biển báo, sơ đồ chỉ dẫn về PCCC và CNCH',
    kqKey: 'KQ_2_1_a',
    tonTaiKey: 'Ton_tai_2_1_a',
  },
  {
    code: '2.1.b',
    title: 'Phân công chức trách, nhiệm vụ thực hiện công tác PCCC và CNCH tại cơ sở',
    kqKey: 'KQ_2_1_b',
    tonTaiKey: 'Ton_tai_2_1_b',
  },
  {
    code: '2.1.c',
    title: 'Thành lập, duy trì Đội PCCC cơ sở / Đội PCCC chuyên ngành và trang bị',
    kqKey: 'KQ_2_1_c',
    tonTaiKey: 'Ton_tai_2_1_c',
    extraKey: 'Trang_bi_doi_PCCC',
    extraLabel: 'Trang bị phương tiện cho Đội PCCC cơ sở (Trang_bi_doi_PCCC)',
  },
  {
    code: '2.1.d',
    title: 'Quản lý, sử dụng hệ thống điện, chống sét, chống tĩnh điện, nguồn lửa, nguồn nhiệt',
    kqKey: 'KQ_2_1_d',
    tonTaiKey: 'Ton_tai_2_1_d',
  },
  {
    code: '2.1.e',
    title: 'Quy trình kỹ thuật an toàn về PCCC phù hợp điều kiện sản xuất, kinh doanh',
    kqKey: 'KQ_2_1_e',
    tonTaiKey: 'Ton_tai_2_1_e',
  },
  {
    code: '2.1.f',
    title: 'Công tác tuyên truyền, phổ biến pháp luật và huấn luyện nghiệp vụ PCCC&CNCH',
    kqKey: 'KQ_2_1_f',
    tonTaiKey: 'Ton_tai_2_1_f',
  },
  {
    code: '2.1.g',
    title: 'Xây dựng, phê duyệt và tổ chức thực tập phương án chữa cháy, phương án CNCH',
    kqKey: 'KQ_2_1_g',
    tonTaiKey: 'Ton_tai_2_1_g',
  },
  {
    code: '2.1.h',
    title: 'Giao thông phục vụ chữa cháy, nguồn nước, khoảng cách an toàn và lối thoát nạn',
    kqKey: 'KQ_2_1_h',
    tonTaiKey: 'Ton_tai_2_1_h',
  },
  {
    code: '2.1.i',
    title: 'Lập và lưu giữ hồ sơ quản lý, theo dõi hoạt động PCCC và CNCH tại cơ sở',
    kqKey: 'KQ_2_1_i',
    tonTaiKey: 'Ton_tai_2_1_i',
  },
  {
    code: '2.1.k',
    title: 'Thực hiện quy định về mua bảo hiểm cháy, nổ bắt buộc',
    kqKey: 'KQ_2_1_k',
    tonTaiKey: 'Ton_tai_2_1_k',
  },
  {
    code: '2.1.l',
    title: 'Chế độ báo cáo định kỳ và cập nhật cơ sở dữ liệu về PCCC&CNCH',
    kqKey: 'KQ_2_1_l',
    tonTaiKey: 'Ton_tai_2_1_l',
  },
];

export const PC03_TEMPLATE_DEFINITION: TemplateDefinition = {
  id: 'tpl-pc03',
  code: 'PC03',
  name: 'Biên bản kiểm tra PCCC (Mẫu PC03)',
  targetSheet: 'PC03_MailMerge',
  category: 'Kiểm tra an toàn',
  status: 'active',
  description:
    'Biên bản kiểm tra an toàn PCCC và CNCH chuẩn gồm đủ 82 trường trộn dữ liệu Google Docs/PDF tự động, hỗ trợ cụm từ mẫu và tổng hợp kiến nghị.',
  fields: [
    { key: 'ID_BBKT', label: 'Mã biên bản', group: 'Thông tin chung' },
    { key: 'ID_coso', label: 'Mã cơ sở', group: 'Thông tin chung', required: true },
    { key: 'Ten_co_so', label: 'Tên cơ sở', group: 'Thông tin chung', required: true },
    { key: 'Dia_chi_co_so', label: 'Địa chỉ cơ sở', group: 'Thông tin chung' },
    { key: 'Thanh_phan_doan_KT', label: 'Thành phần đoàn kiểm tra', group: 'Thông tin chung' },
    { key: 'Dai_dien_co_so', label: 'Đại diện cơ sở', group: 'Thông tin chung' },
    ...PC03_SECTION_21_ITEMS.map((item) => ({
      key: item.kqKey,
      label: `Mục ${item.code}: ${item.title}`,
      group: 'Điều kiện 2.1 (a → l)',
    })),
    { key: 'KQ_2_2_khac_phuc', label: 'Mục 2.2: Khắc phục kiến nghị', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_3_a', label: 'Mục 2.3.a: Hệ thống báo cháy', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_3_b', label: 'Mục 2.3.b: Hệ thống chữa cháy', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_3_c_nuoc', label: 'Mục 2.3.c: Phương tiện chữa cháy (Nước/Bột/Khí)', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_3_d', label: 'Mục 2.3.d: Tăng áp, hút khói', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_3_e', label: 'Mục 2.3.e: Đèn chiếu sáng sự cố, chỉ dẫn thoát nạn', group: 'Mục 2.2 - 2.4' },
    { key: 'KQ_2_4_truyen_tin', label: 'Mục 2.4: Truyền tin báo sự cố', group: 'Mục 2.2 - 2.4' },
    { key: 'Danh_gia_chung', label: 'Đánh giá chung', group: 'Đánh giá & Kết thúc' },
    { key: 'Tong_hop_ton_tai_vi_pham', label: 'Tổng hợp tồn tại, vi phạm', group: 'Đánh giá & Kết thúc' },
    { key: 'Noi_dung_kien_nghi', label: 'Nội dung kiến nghị', group: 'Đánh giá & Kết thúc' },
    { key: 'Huong_dan_tang_cuong', label: 'Hướng dẫn tăng cường', group: 'Đánh giá & Kết thúc' },
  ],
};

export function createEmptyPC03Record(): PC03Record {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');

  return {
    ID_BBKT: '',
    ID_coso: '',
    Gio_KT: hh,
    Phut_KT: min,
    Ngay_KT: dd,
    Thang_KT: mm,
    Nam_KT: yyyy,
    Ten_co_so: '',
    Dia_chi_co_so: '',
    Thanh_phan_doan_KT: '',
    Dai_dien_co_quan_phoi_hop: '',
    Can_cu_ke_hoach: '',
    Thong_bao_kiem_tra: '',
    Dai_dien_co_so: '',
    Van_ban_uy_quyen: '',
    Linh_vuc_phan_loai: '',
    Nhom_co_so_PL2: '',
    Thoi_gian_hoat_dong: '',
    Thong_tin_phap_ly_DN: '',
    So_nguoi_thuong_xuyen: '',
    Quy_mo_xay_dung: '',
    Tham_duyet_nghiem_thu_PCCC: '',
    Thay_doi_so_voi_thiet_ke: '',
    Thuc_hien_kien_nghi_cu: '',

    KQ_2_1_a: '',
    Ton_tai_2_1_a: '',
    KQ_2_1_b: '',
    Ton_tai_2_1_b: '',
    KQ_2_1_c: '',
    Trang_bi_doi_PCCC: '',
    Ton_tai_2_1_c: '',
    KQ_2_1_d: '',
    Ton_tai_2_1_d: '',
    KQ_2_1_e: '',
    Ton_tai_2_1_e: '',
    KQ_2_1_f: '',
    Ton_tai_2_1_f: '',
    KQ_2_1_g: '',
    Ton_tai_2_1_g: '',
    KQ_2_1_h: '',
    Ton_tai_2_1_h: '',
    KQ_2_1_i: '',
    Ton_tai_2_1_i: '',
    KQ_2_1_k: '',
    Ton_tai_2_1_k: '',
    KQ_2_1_l: '',
    Ton_tai_2_1_l: '',

    KQ_2_2_khac_phuc: '',
    Ton_tai_2_2: '',

    KQ_2_3_a: '',
    Ton_tai_2_3_a: '',
    KQ_2_3_b: '',
    Ton_tai_2_3_b: '',
    KQ_2_3_c_nuoc: '',
    KQ_2_3_c_bot: '',
    KQ_2_3_c_khi: '',
    Ton_tai_2_3_c: '',
    KQ_2_3_d: '',
    Ton_tai_2_3_d: '',
    KQ_2_3_e: '',
    Ton_tai_2_3_e: '',

    KQ_2_4_truyen_tin: '',
    Ton_tai_2_4: '',

    Danh_gia_chung: '',
    Tong_hop_ton_tai_vi_pham: '',
    Noi_dung_kien_nghi: '',
    Huong_dan_tang_cuong: '',

    Gio_ket_thuc: hh,
    Phut_ket_thuc: min,
    Ngay_ket_thuc: dd,
    Thang_ket_thuc: mm,
    Nam_ket_thuc: yyyy,
    So_trang: '06',
    So_ban: '03',
    Ho_ten_DD_co_so: '',
    Ho_ten_DD_don_vi_lien_quan: '',
    Ho_ten_DD_doan_KT: '',
    Chuc_vu_DD_doan_KT: '',

    Trang_thai_xuat: 'Bản nháp',
    Link_Docs_PC03: '',
    Link_PDF_PC03: '',
    Ngay_xuat: '',
  };
}
