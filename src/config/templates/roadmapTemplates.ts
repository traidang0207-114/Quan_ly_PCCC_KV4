import { TemplateDefinition } from './types';

export const ROADMAP_TEMPLATE_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'tpl-bb-vphc',
    code: 'BB-VPHC',
    name: 'Biên bản vi phạm hành chính',
    targetSheet: 'BBVPHC_MailMerge',
    category: 'Xử lý vi phạm',
    status: 'roadmap',
    description:
      'Ghi nhận hành vi vi phạm hành chính trong lĩnh vực PCCC&CNCH theo Nghị định xử phạt hiện hành, liên kết trực tiếp từ tồn tại của Mẫu PC03.',
    fields: [
      { key: 'ID_BBVPHC', label: 'Số biên bản VPHC', group: 'Thông tin chung', required: true },
      { key: 'ID_coso', label: 'Mã cơ sở vi phạm', group: 'Thông tin chung', required: true },
      { key: 'Ngay_lap', label: 'Thời gian lập biên bản', group: 'Thông tin chung' },
      { key: 'Nguoi_lap_BB', label: 'Cán bộ lập biên bản', group: 'Thành phần' },
      { key: 'Ca_nhan_to_chuc_VP', label: 'Cá nhân / Tổ chức vi phạm', group: 'Đối tượng vi phạm' },
      { key: 'Hanh_vi_vi_pham', label: 'Mô tả hành vi vi phạm', group: 'Nội dung vi phạm' },
      { key: 'Dieu_khoan_ap_dung', label: 'Điều, khoản, điểm áp dụng', group: 'Căn cứ pháp lý' },
      { key: 'Y_kien_nguoi_VP', label: 'Ý kiến trình bày của đại diện cơ sở', group: 'Kết thúc' },
    ],
  },
  {
    id: 'tpl-tt-xphc',
    code: 'TT-XPHC',
    name: 'Tờ trình đề xuất xử phạt',
    targetSheet: 'ToTrinh_MailMerge',
    category: 'Xử lý vi phạm',
    status: 'roadmap',
    description:
      'Tờ trình báo cáo lãnh đạo Đội / Phòng PC07 xem xét ban hành Quyết định xử phạt vi phạm hành chính kèm khung tiền phạt đề xuất.',
    fields: [
      { key: 'ID_ToTrinh', label: 'Số tờ trình', group: 'Thông tin chung', required: true },
      { key: 'ID_BBVPHC', label: 'Căn cứ Biên bản VPHC', group: 'Căn cứ' },
      { key: 'ID_coso', label: 'Mã cơ sở', group: 'Thông tin chung', required: true },
      { key: 'Tinh_tiet_tang_nang_giam_nhe', label: 'Tình tiết tăng nặng / giảm nhẹ', group: 'Phân tích' },
      { key: 'Muc_phat_de_xuat', label: 'Mức phạt tiền đề xuất (VNĐ)', group: 'Đề xuất' },
      { key: 'Bien_phap_khac_phuc', label: 'Biện pháp khắc phục hậu quả', group: 'Đề xuất' },
    ],
  },
  {
    id: 'tpl-qd-xphc',
    code: 'QD-XPHC',
    name: 'Quyết định xử phạt VPHC',
    targetSheet: 'QDXPHC_MailMerge',
    category: 'Xử lý vi phạm',
    status: 'roadmap',
    description:
      'Xuất Quyết định xử phạt VPHC đồng thời tự động ghi nhận số tiền phạt và hạn chấp hành vào bảng HS_quanly.',
    fields: [
      { key: 'So_QD', label: 'Số Quyết định xử phạt', group: 'Thông tin chung', required: true },
      { key: 'Ngay_ban_hanh', label: 'Ngày ban hành Quyết định', group: 'Thông tin chung' },
      { key: 'ID_coso', label: 'Mã cơ sở', group: 'Thông tin chung', required: true },
      { key: 'Nguoi_ky_QD', label: 'Thẩm quyền ký ban hành', group: 'Thẩm quyền' },
      { key: 'Tong_so_tien_phat', label: 'Tổng số tiền phạt (VNĐ)', group: 'Hình thức xử phạt' },
      { key: 'Thoi_han_nop_phat', label: 'Thời hạn chấp hành', group: 'Thi hành' },
    ],
  },
  {
    id: 'tpl-pql-cs',
    code: 'PQL-CS',
    name: 'Phiếu quản lý cơ sở',
    targetSheet: 'PhieuQL_MailMerge',
    category: 'Quản lý cơ sở',
    status: 'roadmap',
    description:
      'Trích xuất nhanh Phiếu theo dõi tổng hợp thông tin cơ sở, đặc điểm giao thông nguồn nước và lịch sử kiểm tra phục vụ lưu bìa hồ sơ.',
    fields: [
      { key: 'ID_coso', label: 'Mã cơ sở', group: 'Thông tin chung', required: true },
      { key: 'So_ho_so', label: 'Số hồ sơ quản lý', group: 'Thông tin chung' },
      { key: 'Dac_diem_giao_thong', label: 'Đặc điểm giao thông, hẻm tiếp cận', group: 'Kỹ thuật chữa cháy' },
      { key: 'Nguon_nuoc_chua_chay', label: 'Trụ nước / Nguồn nước gần nhất', group: 'Kỹ thuật chữa cháy' },
      { key: 'Lich_su_kiem_tra', label: 'Tóm tắt lịch sử kiểm tra PCCC', group: 'Theo dõi' },
    ],
  },
];
