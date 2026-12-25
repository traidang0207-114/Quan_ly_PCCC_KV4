import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FileOutput,
  ListChecks,
  Save,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { createEmptyPC03Record, PC03_SECTION_21_ITEMS } from '../../config/templates/pc03';
import {
  BootstrapData,
  FacilityRecord,
  KeHoachKiemTraRecord,
  HangMucCongTrinhRecord,
  KetQuaKTHTRecord,
  PC03PhraseColumn,
  PC03Record,
  TenPhuong,
} from '../../types/pccc';
import { buildFacilityAddress, formatNumber } from '../../utils/format';
import { PC03PreviewModal } from './PC03PreviewModal';
import { PC03ParticipantsBuilder } from './PC03ParticipantsBuilder';
import { PC03DocumentsCrossRefPanel } from './PC03DocumentsCrossRefPanel';
import { ND106ViolationPicker } from './ND106ViolationPicker';
import { SystemEvaluationPanel, PC03PushPatch } from './SystemEvaluationPanel';
import {
  buildWardTeamRows,
  CoopAgencyRepRow,
  FacilityRepRow,
  formatCoopAgencyReps,
  formatFacilityReps,
  formatInspectionTeam,
  getSignerFromTeam,
  inferDanhXung,
  makeRowUid,
  parseCoopAgencyRepsText,
  parseFacilityRepsText,
  parseInspectionTeamText,
  TeamMemberRow,
} from './pc03StructuredHelpers';
import { useToast } from '../../components/ToastProvider';

interface PC03EditorProps {
  data: BootstrapData;
  initialRecord: PC03Record | null;
  initialFacility?: FacilityRecord | null;
  currentOfficerName?: string;
  canEdit: boolean;
  canExport: boolean;
  onBack: () => void;
  onSaveDraft: (record: PC03Record) => Promise<PC03Record>;
  onExportDocsPdf: (record: PC03Record) => Promise<PC03Record>;
  onSaveEvaluationHistory?: (records: KetQuaKTHTRecord[]) => Promise<void>;
  onSaveHangMuc?: (record: HangMucCongTrinhRecord) => Promise<HangMucCongTrinhRecord>;
}

type WizardStep = 1 | 2 | 3 | 4;

const KIEN_NGHI_PRESETS: { label: string; text: string }[] = [
  {
    label: '1. Nội quy PCCC&CNCH',
    text: '- Người đứng đầu cơ sở ban hành hoặc tham mưu người có thẩm quyền ban hành nội quy PCCC, CNCH phù hợp với tính chất, đặc điểm hoạt động của cơ sở và phổ biến, niêm yết ở vị trí dễ thấy (quy định tại Khoản 3 Điều 8 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '2. Hồ sơ PCCC&CNCH',
    text: '- Người đứng đầu cơ sở lập, quản lý, cập nhật hồ sơ về PCCC, CNCH của cơ sở (quy định tại Khoản 2 Điều 4 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '3. Tự kiểm tra thường xuyên',
    text: '- Người đứng đầu cơ sở quyết định thời gian, phạm vi và hình thức ghi nhận kết quả tự kiểm tra thường xuyên đối với cơ sở thuộc phạm vi quản lý nhưng không quá 01 tháng một lần (quy định tại Khoản 1 Điều 14 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '4. Tự kiểm tra định kỳ (PC02/PC04)',
    text: '- Người đứng đầu cơ sở hoặc người được phân công thực hiện kiểm tra định kỳ về PCCC 06 tháng một lần đối với cơ sở thuộc Phụ lục II Nghị định số 105/2025/NĐ-CP; kết thúc kiểm tra lập biên bản Mẫu số PC02; gửi báo cáo Mẫu số PC04 đến cơ quan Công an, cơ quan chuyên môn về xây dựng trực tiếp quản lý hoặc cập nhật lên hệ thống CSDL về PCCC, CNCH và truyền tin báo cháy trước ngày 15/6 và trước ngày 15/12 hằng năm (quy định tại Khoản 2 Điều 14 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '5. Đội PCCC / phân công nhiệm vụ',
    text: '- Người đứng đầu cơ sở có từ 20 người thường xuyên làm việc trở lên phải thành lập và duy trì hoạt động Đội PCCC và CNCH cơ sở; cơ sở dưới 20 người phải phân công người thực hiện nhiệm vụ PCCC và CNCH bằng văn bản (quy định tại Khoản 2 Điều 20 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '6. Thiết bị truyền tin báo cháy',
    text: '- Người đứng đầu cơ sở phải trang bị, duy trì hoạt động và tự chi trả chi phí duy trì hoạt động của thiết bị truyền tin báo cháy, cập nhật dữ liệu và kết nối với hệ thống CSDL về PCCC, CNCH và truyền tin báo cháy (quy định tại Điểm b Khoản 1 Điều 25 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '7. Khai báo CSDL PCCC',
    text: '- Người đứng đầu cơ sở có trách nhiệm khai báo, cập nhật thông tin của cơ sở vào phần mềm khai báo của hệ thống CSDL về PCCC, CNCH và truyền tin báo cháy theo hướng dẫn của Cục Cảnh sát PCCC và CNCH, Bộ Công an và chịu trách nhiệm về tính chính xác của thông tin đã khai báo (quy định tại Khoản 1 Điều 26 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '8. Huấn luyện nghiệp vụ',
    text: '- Tổ chức huấn luyện nghiệp vụ PCCC, CNCH cho người đứng đầu cơ sở, thành viên Đội PCCC và CNCH cơ sở (quy định tại Điểm c Khoản 2 Điều 13 Thông tư số 36/2025/TT-BCA ngày 15/5/2025 của Bộ Công an).',
  },
  {
    label: '9. Kinh phí bảo dưỡng PT',
    text: '- Lãnh đạo cơ sở phải bảo đảm kinh phí phục vụ công tác quản lý, bảo quản, bảo dưỡng phương tiện PCCC, CNCH trong phạm vi quản lý (quy định tại Điểm đ Khoản 1 Điều 8 Thông tư số 36/2025/TT-BCA ngày 15/5/2025 của Bộ Công an).',
  },
  {
    label: '10. Phương án CC, CNCH',
    text: '- Lãnh đạo cơ sở phải tiến hành xây dựng, tổ chức thực tập phương án chữa cháy, CNCH (quy định tại Điểm đ Khoản 3 Điều 8 Luật PCCC&CNCH số 55/2024/QH15 ngày 30/12/2024 của Quốc hội).',
  },
  {
    label: '11. Bảo hiểm cháy, nổ bắt buộc',
    text: '- Lãnh đạo cơ sở thuộc danh mục quy định tại Phụ lục VII Nghị định số 105/2025/NĐ-CP phải mua bảo hiểm cháy, nổ bắt buộc đối với tài sản của cơ sở (quy định tại Khoản 1 Điều 35 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ).',
  },
  {
    label: '12. Trang bị báo cháy, EXIT, mặt nạ',
    text: '- Trang bị, lắp đặt hệ thống báo cháy tự động, đèn chiếu sáng sự cố, biển chỉ dẫn thoát nạn, mặt nạ phòng độc cho công trình theo quy định tại TCVN 3890-2023 và QCVN 10:2025/BXD.',
  },
  {
    label: '13. Thực tập PA định kỳ (Đ16 NĐ 105)',
    text: '- Phối hợp với Đội Chữa cháy và CNCH Khu vực 4 tổ chức thực tập Phương án chữa cháy và cứu nạn, cứu hộ định kỳ hằng năm theo quy định tại Khoản 1 Điều 16 Nghị định số 105/2025/NĐ-CP ngày 15/5/2025 của Chính phủ.',
  },
  {
    label: '14. Ca trực & tuần tra ban đêm',
    text: '- Ban hành quyết định thành lập, quy chế hoạt động của Đội PCCC cơ sở và hằng ngày phân công chức năng, nhiệm vụ, ca trực cụ thể cho từng đội viên; tổ chức tuần tra canh gác tại cơ sở (nhất là ban đêm) để kịp thời phát hiện, khắc phục thiếu sót, sai phạm về PCCC và xử lý kịp thời khi có sự cố cháy, nổ xảy ra.',
  },
  {
    label: '15. Lưu ý xử phạt nếu không thực hiện',
    text: '- Đội Chữa cháy và CNCH Khu vực 4 sẽ tiến hành kiểm tra các điều kiện an toàn về PCCC và CNCH đối với cơ sở và xử phạt vi phạm hành chính nếu người đứng đầu cơ sở không tổ chức thực hiện các nội dung kiến nghị nêu trên theo quy định.',
  },
];

const HUONG_DAN_TANG_CUONG_PRESETS: { label: string; text: string }[] = [
  {
    label: 'Tự kiểm tra thường xuyên',
    text: '- Duy trì công tác tự kiểm tra về PCCC và CNCH thường xuyên tại cơ sở, kiểm tra đầy đủ các khu vực, hạng mục, hệ thống để kịp thời phát hiện và khắc phục những tồn tại, vi phạm về PCCC và CNCH trong quá trình hoạt động (thực hiện thường xuyên).',
  },
  {
    label: 'Tuyên truyền, tập huấn & thực tập PA',
    text: '- Thường xuyên tổ chức tuyên truyền, tập huấn kiến thức, kỹ năng về PCCC và CNCH cho cán bộ, công nhân viên; tổ chức tự thực tập phương án chữa cháy và CNCH phù hợp với quy mô và tính chất hoạt động của cơ sở.',
  },
  {
    label: 'An toàn điện & sắp xếp hàng hóa',
    text: '- Quản lý chặt chẽ nguồn lửa, nguồn nhiệt, hệ thống điện (tắt các thiết bị tiêu thụ điện không cần thiết trước khi hết giờ làm việc); sắp xếp vật tư, hàng hóa bảo đảm khoảng cách an toàn tối thiểu 0,5m đối với tủ điện, bảng điện và không cản trở lối thoát nạn, phương tiện PCCC.',
  },
  {
    label: 'Bảo dưỡng phương tiện & trực cơ sở',
    text: '- Thực hiện quản lý, bảo quản, bảo dưỡng phương tiện, hệ thống PCCC và CNCH định kỳ theo Thông tư số 36/2025/TT-BCA (ghi nhận tại Sổ theo dõi); duy trì chế độ trực sẵn sàng chữa cháy của Đội PCCC và CNCH cơ sở, cập nhật đầy đủ hồ sơ quản lý PCCC.',
  },
  {
    label: 'Lộ trình truyền tin báo cháy (01/7/2027)',
    text: '- Thực hiện khai báo, cập nhật đầy đủ dữ liệu về PCCC và CNCH; hoàn thành trang bị và kết nối thiết bị truyền tin báo cháy với hệ thống Cơ sở dữ liệu về PCCC, CNCH trước ngày 01/7/2027 theo khoản 2 Điều 27 Nghị định số 105/2025/NĐ-CP.',
  },
];

function applyFacilityBaseFields(base: PC03Record, f: FacilityRecord): PC03Record {
  const quyMoParts = [
    `${f['Số tầng hầm'] || 0} tầng hầm`,
    `${f['Số tầng nổi'] || 0} tầng nổi`,
    f['Tổng diện tích sàn m2']
      ? `tổng diện tích sàn ${formatNumber(f['Tổng diện tích sàn m2'])} m2`
      : '',
    f['Khối tích m3'] ? `khối tích ${formatNumber(f['Khối tích m3'])} m3` : '',
  ].filter(Boolean);

  return {
    ...base,
    ID_coso: f.ID_coso,
    Ten_co_so: f['Tên cơ sở'],
    Dia_chi_co_so: buildFacilityAddress(f),
    Linh_vuc_phan_loai: f['Lĩnh vực hoạt động'],
    Nhom_co_so_PL2: f['Phân loại cấp quản lý'],
    Thoi_gian_hoat_dong: f['Tháng Năm đưa vào hoạt động']
      ? `Từ ${f['Tháng Năm đưa vào hoạt động']} đến nay`
      : base.Thoi_gian_hoat_dong,
    Quy_mo_xay_dung: quyMoParts.join('; '),
    Tham_duyet_nghiem_thu_PCCC:
      f['Thuộc diện thẩm duyệt, thẩm định về PCCC'] === 'Có'
        ? 'Thuộc diện thẩm duyệt thiết kế và nghiệm thu về PCCC'
        : 'Không thuộc diện thẩm duyệt thiết kế về PCCC',
  };
}

function makeInitialFacilityRepRows(f: FacilityRecord): FacilityRepRow[] {
  const repName = (f['Họ, tên người đứng đầu cơ sở, người đại diện pháp luật'] || '').trim();
  if (!repName) return [];
  return [
    {
      uid: makeRowUid('frep'),
      danhXung: inferDanhXung(repName),
      hoTen: repName,
      chucVu: 'Người đứng đầu cơ sở / Đại diện pháp luật',
    },
  ];
}

const MILITARY_RANKS = [
  'Đại tá',
  'Thượng tá',
  'Trung tá',
  'Thiếu tá',
  'Đại úy',
  'Thượng úy',
  'Trung úy',
  'Thiếu úy',
];

function normalizeSignerRankAndRole(hoTen: string, chucVu: string): { hoTen: string; chucVu: string } {
  const cleanName = (hoTen || '').trim();
  const cleanRole = (chucVu || '').trim();
  for (const rank of MILITARY_RANKS) {
    const regex = new RegExp(`^${rank}\\s*[–—-]\\s*(.+)$`, 'i');
    const match = cleanRole.match(regex);
    if (match) {
      const nextName = cleanName.toLowerCase().startsWith(rank.toLowerCase())
        ? cleanName
        : `${rank} ${cleanName}`.trim();
      return { hoTen: nextName, chucVu: match[1].trim() };
    }
  }
  return { hoTen: cleanName, chucVu: cleanRole };
}

const DANH_GIA_CHUNG_PRESETS: { label: string; text: string }[] = [
  {
    label: 'Cơ bản đảm bảo',
    text: 'Qua kiểm tra thực tế, cơ sở cơ bản chấp hành tốt các quy định của pháp luật về phòng cháy, chữa cháy và cứu nạn, cứu hộ; hồ sơ quản lý, phương tiện và hệ thống PCCC được trang bị, duy trì hoạt động ổn định.',
  },
  {
    label: 'Cơ bản đảm bảo (còn thiếu sót nhỏ)',
    text: 'Cơ sở đã quan tâm thực hiện công tác PCCC và CNCH, cơ bản duy trì các điều kiện an toàn về PCCC theo quy định; tuy nhiên vẫn còn một số tồn tại, thiếu sót nhỏ cần kịp thời khắc phục, bổ sung.',
  },
  {
    label: 'Còn nhiều tồn tại cần khắc phục',
    text: 'Qua kiểm tra thực tế, cơ sở chưa bảo đảm đầy đủ các điều kiện an toàn về PCCC và CNCH theo quy định; còn một số tồn tại, vi phạm ảnh hưởng trực tiếp đến khả năng phòng ngừa và xử lý khi có sự cố cháy, nổ xảy ra, đề nghị cơ sở khẩn trương khắc phục.',
  },
  {
    label: 'Đang tạm ngưng / chuyển đổi',
    text: 'Tại thời điểm kiểm tra, cơ sở đang tạm ngưng hoạt động hoặc đang sửa chữa, sắp xếp lại mặt bằng; Đoàn kiểm tra yêu cầu cơ sở duy trì điều kiện an toàn PCCC và chỉ đưa vào hoạt động khi bảo đảm đầy đủ theo quy định.',
  },
];

const TRANG_BI_DOI_PCCC_PRESETS: string[] = [
  'Đã trang bị đầy đủ phương tiện PCCC và CNCH cho Đội PCCC cơ sở theo quy định tại Phụ lục I Thông tư số 36/2025/TT-BCA (quần áo chữa cháy, mũ, ủng, găng tay, mặt nạ lọc độc, đèn pin, dụng cụ phá dỡ thô sơ...).',
  'Đã trang bị cơ bản phương tiện chữa cháy ban đầu; chưa trang bị đầy đủ quần áo chữa cháy, ủng, găng tay, mặt nạ lọc độc cho thành viên Đội PCCC cơ sở.',
  'Đội PCCC cơ sở được trang bị một số bình chữa cháy xách tay và dụng cụ phá dỡ thông thường, cần bổ sung đầy đủ theo định mức quy định.',
  'Cơ sở không thuộc diện bắt buộc thành lập Đội PCCC cơ sở/chuyên ngành.',
];

export function PC03Editor({
  data,
  initialRecord,
  initialFacility,
  currentOfficerName,
  canEdit,
  canExport,
  onBack,
  onSaveDraft,
  onExportDocsPdf,
  onSaveEvaluationHistory,
  onSaveHangMuc,
}: PC03EditorProps) {
  const { showToast } = useToast();

  const [step, setStep] = useState<WizardStep>(1);

  // Structured participant states
  const [teamRows, setTeamRows] = useState<TeamMemberRow[]>(() => {
    if (initialRecord?.Thanh_phan_doan_KT) {
      return parseInspectionTeamText(initialRecord.Thanh_phan_doan_KT, data.CBKT);
    }
    if (initialFacility) {
      return buildWardTeamRows(initialFacility['Tên phường'], data.CBKT);
    }
    return [];
  });

  const [facilityRepRows, setFacilityRepRows] = useState<FacilityRepRow[]>(() => {
    if (initialRecord?.Dai_dien_co_so) {
      return parseFacilityRepsText(initialRecord.Dai_dien_co_so);
    }
    if (initialFacility) {
      return makeInitialFacilityRepRows(initialFacility);
    }
    return [];
  });

  const [isAuthorizedWork, setIsAuthorizedWork] = useState<boolean>(() =>
    Boolean(initialRecord?.Van_ban_uy_quyen?.trim())
  );

  const initialCoop = useMemo(
    () => parseCoopAgencyRepsText(initialRecord?.Dai_dien_co_quan_phoi_hop || ''),
    [initialRecord?.Dai_dien_co_quan_phoi_hop]
  );

  const [hasCoopAgency, setHasCoopAgency] = useState<boolean>(initialCoop.hasCoop);
  const [coopRows, setCoopRows] = useState<CoopAgencyRepRow[]>(initialCoop.rows);

  const [form, setForm] = useState<PC03Record>(() => {
    if (initialRecord) {
      const norm = normalizeSignerRankAndRole(
        initialRecord.Ho_ten_DD_doan_KT,
        initialRecord.Chuc_vu_DD_doan_KT
      );
      return {
        ...initialRecord,
        Ho_ten_DD_doan_KT: norm.hoTen,
        Chuc_vu_DD_doan_KT: norm.chucVu,
      };
    }
    let blank = createEmptyPC03Record();
    if (initialFacility) {
      blank = applyFacilityBaseFields(blank, initialFacility);
      const wardRows = buildWardTeamRows(initialFacility['Tên phường'], data.CBKT);
      blank.Thanh_phan_doan_KT = formatInspectionTeam(wardRows);
      const leader = getSignerFromTeam(wardRows, 'Trưởng đoàn');
      if (leader) {
        const norm = normalizeSignerRankAndRole(leader.hoTen, leader.chucVu);
        blank.Ho_ten_DD_doan_KT = norm.hoTen;
        blank.Chuc_vu_DD_doan_KT = norm.chucVu;
      }
      const repRows = makeInitialFacilityRepRows(initialFacility);
      blank.Dai_dien_co_so = formatFacilityReps(repRows);
      if (repRows[0]) {
        blank.Ho_ten_DD_co_so = repRows[0].hoTen;
      }
    } else if (currentOfficerName) {
      blank.Ho_ten_DD_doan_KT = currentOfficerName;
      blank.Chuc_vu_DD_doan_KT = 'Cán bộ Đội CC&CNCH KV4';
    }
    blank.Dai_dien_co_quan_phoi_hop = 'Không có';
    return blank;
  });

  const [facilitySearch, setFacilitySearch] = useState('');
  const [showFacilityDropdown, setShowFacilityDropdown] = useState(false);
  const [planSearch, setPlanSearch] = useState('');
  const [planWardFilter, setPlanWardFilter] = useState<string>('ALL');
  const [showPlanDropdown, setShowPlanDropdown] = useState(false);
  const [openPhrasePicker, setOpenPhrasePicker] = useState<PC03PhraseColumn | null>(null);
  const [expandedDefects, setExpandedDefects] = useState<Record<string, boolean>>({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Selected facility object for ward suggestions & HS_quanly cross-reference
  const selectedFacilityObj = useMemo(
    () => data.DS_coso.find((f) => f.ID_coso === form.ID_coso) || null,
    [data.DS_coso, form.ID_coso]
  );

  const facilityDocuments = useMemo(
    () => (form.ID_coso ? data.HS_quanly.filter((d) => d.ID_coso === form.ID_coso) : []),
    [data.HS_quanly, form.ID_coso]
  );

  // Auto-open defect textboxes for any non-empty Ton_tai_* fields on mount
  useEffect(() => {
    const init: Record<string, boolean> = {};
    for (const key of Object.keys(form) as (keyof PC03Record)[]) {
      if (key.startsWith('Ton_tai_') && String(form[key] || '').trim().length > 0) {
        init[key] = true;
      }
    }
    setExpandedDefects(init);
  }, [initialRecord?.ID_BBKT]);

  const matchingFacilities = useMemo(() => {
    const q = facilitySearch.trim().toLowerCase();
    const active = data.DS_coso.filter(
      (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
    );
    if (!q) return active.slice(0, 12);
    return active
      .filter((f) =>
        `${f.ID_coso} ${f['Tên cơ sở']} ${f['Số nhà']} ${f['Tên đường']} ${f['Tên phường']}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 12);
  }, [data.DS_coso, facilitySearch]);

  const inspectionPlans = data.Ke_hoach_Kiem_tra || [];

  const planWards = useMemo(() => {
    const set = new Set<string>();
    inspectionPlans.forEach((p) => {
      if (p.Phuong && String(p.Phuong).trim()) set.add(String(p.Phuong).trim());
    });
    return Array.from(set);
  }, [inspectionPlans]);

  const matchingPlans = useMemo(() => {
    const q = planSearch.trim().toLowerCase();
    return inspectionPlans
      .filter((p) => {
        if (planWardFilter !== 'ALL' && String(p.Phuong || '').trim() !== planWardFilter) {
          return false;
        }
        if (!q) return true;
        return `${p.ID_KH} ${p.Ten_co_so} ${p.Dia_chi} ${p.Phuong} ${p.So_Ke_hoach} ${p.So_Thong_bao} ${p.Ngay_KT} ${p.ID_coso}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 30);
  }, [inspectionPlans, planSearch, planWardFilter]);

  const setField = <K extends keyof PC03Record>(key: K, val: PC03Record[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  // Sync structured Inspection Team -> Thanh_phan_doan_KT + Trưởng đoàn signer
  const syncTeamRows = (nextRows: TeamMemberRow[]) => {
    setTeamRows(nextRows);
    const formatted = formatInspectionTeam(nextRows);
    const leader = getSignerFromTeam(nextRows, 'Trưởng đoàn');
    setForm((prev) => ({
      ...prev,
      Thanh_phan_doan_KT: formatted,
      ...(leader
        ? (() => {
            const norm = normalizeSignerRankAndRole(leader.hoTen, leader.chucVu);
            return {
              Ho_ten_DD_doan_KT: norm.hoTen,
              Chuc_vu_DD_doan_KT: norm.chucVu,
            };
          })()
        : {}),
    }));
  };

  const handleSelectWardPreset = (ward: TenPhuong) => {
    const rows = buildWardTeamRows(ward, data.CBKT);
    syncTeamRows(rows);
    showToast(
      `Đã chọn Đoàn kiểm tra P. ${ward}`,
      'info',
      'Đã ghép chuỗi chuẩn hành chính và tự điền Trưởng đoàn ký biên bản.'
    );
  };

  // Sync structured Facility Representatives -> Dai_dien_co_so + Ho_ten_DD_co_so
  const syncFacilityRepRows = (nextRows: FacilityRepRow[]) => {
    setFacilityRepRows(nextRows);
    const formatted = formatFacilityReps(nextRows);
    const firstValid = nextRows.find((r) => r.hoTen.trim());
    setForm((prev) => ({
      ...prev,
      Dai_dien_co_so: formatted,
      Ho_ten_DD_co_so: firstValid ? firstValid.hoTen.trim() : '',
    }));
  };

  const handleToggleAuthorizedWork = (checked: boolean) => {
    setIsAuthorizedWork(checked);
    if (!checked) {
      setField('Van_ban_uy_quyen', '');
    }
  };

  // Sync structured Cooperating Agencies -> Dai_dien_co_quan_phoi_hop + Ho_ten_DD_don_vi_lien_quan
  const syncCoopRows = (nextHasCoop: boolean, nextRows: CoopAgencyRepRow[]) => {
    setHasCoopAgency(nextHasCoop);
    setCoopRows(nextRows);
    if (!nextHasCoop) {
      setForm((prev) => ({
        ...prev,
        Dai_dien_co_quan_phoi_hop: 'Không có',
        Ho_ten_DD_don_vi_lien_quan: '',
      }));
      return;
    }
    const formatted = formatCoopAgencyReps(nextRows);
    const firstValid = nextRows.find((r) => r.hoTen.trim());
    setForm((prev) => ({
      ...prev,
      Dai_dien_co_quan_phoi_hop: formatted,
      Ho_ten_DD_don_vi_lien_quan: firstValid ? firstValid.hoTen.trim() : '',
    }));
  };

  const handleSelectFacility = (f: FacilityRecord) => {
    const nextRepRows = makeInitialFacilityRepRows(f);
    setFacilityRepRows(nextRepRows);
    const formattedRep = formatFacilityReps(nextRepRows);

    // If no team has been picked yet, auto-load the facility's ward inspection team
    let nextTeamText = form.Thanh_phan_doan_KT;
    let leaderSigner: { hoTen: string; chucVu: string } | null = null;
    if (teamRows.length === 0) {
      const wardRows = buildWardTeamRows(f['Tên phường'], data.CBKT);
      setTeamRows(wardRows);
      nextTeamText = formatInspectionTeam(wardRows);
      const rawLeader = getSignerFromTeam(wardRows, 'Trưởng đoàn');
      leaderSigner = rawLeader ? normalizeSignerRankAndRole(rawLeader.hoTen, rawLeader.chucVu) : null;
    }

    setForm((prev) => {
      const withBase = applyFacilityBaseFields(prev, f);
      return {
        ...withBase,
        Dai_dien_co_so: formattedRep,
        Ho_ten_DD_co_so: nextRepRows[0]?.hoTen || withBase.Ho_ten_DD_co_so,
        Thanh_phan_doan_KT: nextTeamText,
        ...(leaderSigner
          ? {
              Ho_ten_DD_doan_KT: leaderSigner.hoTen,
              Chuc_vu_DD_doan_KT: leaderSigner.chucVu,
            }
          : {}),
      };
    });

    setFacilitySearch('');
    setShowFacilityDropdown(false);
    showToast(
      'Đã điền tự động thông tin cơ sở',
      'info',
      `Đã đồng bộ địa chỉ, đại diện cơ sở, quy mô và tải hồ sơ đối chiếu của ${f['Tên cơ sở']}.`
    );
  };

  const handleSelectPlanRow = (plan: KeHoachKiemTraRecord) => {
    const matchedFac =
      (plan.ID_coso ? data.DS_coso.find((f) => f.ID_coso === plan.ID_coso) : undefined) ||
      data.DS_coso.find(
        (f) => String(f['Tên cơ sở'] || '').trim().toLowerCase() === String(plan.Ten_co_so || '').trim().toLowerCase()
      );

    // Format Thông báo kiểm tra đầy đủ (giữ nguyên trích yếu/đơn vị nếu có trong So_Thong_bao)
    const rawSoTB = String(plan.So_Thong_bao || '').trim();
    const rawNgayTB = String(plan.Ngay_Thong_bao || '').trim();
    let tbText = rawSoTB;
    if (tbText && !/^thông báo/i.test(tbText)) {
      tbText = `Thông báo số ${tbText}`;
    }
    if (rawNgayTB && tbText && !tbText.toLowerCase().includes(rawNgayTB.toLowerCase())) {
      tbText = `${tbText} ngày ${rawNgayTB}`;
    }

    // Parse Ngay_KT (DD/MM/YYYY) & Gio_KT (HH:MM)
    let nextNgay = form.Ngay_KT;
    let nextThang = form.Thang_KT;
    let nextNam = form.Nam_KT;
    const dateParts = String(plan.Ngay_KT || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dateParts) {
      nextNgay = dateParts[1].padStart(2, '0');
      nextThang = dateParts[2].padStart(2, '0');
      nextNam = dateParts[3];
    }
    let nextGio = form.Gio_KT;
    let nextPhut = form.Phut_KT;
    const timeParts = String(plan.Gio_KT || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (timeParts) {
      nextGio = timeParts[1].padStart(2, '0');
      nextPhut = timeParts[2];
    }

    if (matchedFac) {
      const nextRepRows = makeInitialFacilityRepRows(matchedFac);
      setFacilityRepRows(nextRepRows);
      const formattedRep = formatFacilityReps(nextRepRows);

      let nextTeamText = form.Thanh_phan_doan_KT;
      let leaderSigner: { hoTen: string; chucVu: string } | null = null;
      if (teamRows.length === 0) {
        const wardRows = buildWardTeamRows(matchedFac['Tên phường'], data.CBKT);
        setTeamRows(wardRows);
        nextTeamText = formatInspectionTeam(wardRows);
        const rawLeader = getSignerFromTeam(wardRows, 'Trưởng đoàn');
        leaderSigner = rawLeader ? normalizeSignerRankAndRole(rawLeader.hoTen, rawLeader.chucVu) : null;
      }

      setForm((prev) => {
        const withBase = applyFacilityBaseFields(prev, matchedFac);
        return {
          ...withBase,
          Dai_dien_co_so: formattedRep,
          Ho_ten_DD_co_so: nextRepRows[0]?.hoTen || withBase.Ho_ten_DD_co_so,
          Thanh_phan_doan_KT: plan.Thanh_phan_doan_KT?.trim() || nextTeamText,
          Can_cu_ke_hoach: String(plan.So_Ke_hoach || '').trim() || withBase.Can_cu_ke_hoach,
          Thong_bao_kiem_tra: tbText || withBase.Thong_bao_kiem_tra,
          Ngay_KT: nextNgay,
          Thang_KT: nextThang,
          Nam_KT: nextNam,
          Gio_KT: nextGio,
          Phut_KT: nextPhut,
          ...(leaderSigner
            ? {
                Ho_ten_DD_doan_KT: leaderSigner.hoTen,
                Chuc_vu_DD_doan_KT: leaderSigner.chucVu,
              }
            : {}),
        };
      });
    } else {
      setForm((prev) => ({
        ...prev,
        Ten_co_so: plan.Ten_co_so || prev.Ten_co_so,
        Dia_chi_co_so: plan.Dia_chi ? `${plan.Dia_chi}${plan.Phuong ? `, P. ${plan.Phuong}` : ''}` : prev.Dia_chi_co_so,
        Can_cu_ke_hoach: String(plan.So_Ke_hoach || '').trim() || prev.Can_cu_ke_hoach,
        Thong_bao_kiem_tra: tbText || prev.Thong_bao_kiem_tra,
        Thanh_phan_doan_KT: plan.Thanh_phan_doan_KT?.trim() || prev.Thanh_phan_doan_KT,
        Ngay_KT: nextNgay,
        Thang_KT: nextThang,
        Nam_KT: nextNam,
        Gio_KT: nextGio,
        Phut_KT: nextPhut,
      }));
    }

    setPlanSearch('');
    setShowPlanDropdown(false);
    showToast(
      `Đã nạp từ kế hoạch ${plan.ID_KH}`,
      matchedFac ? 'success' : 'warning',
      matchedFac
        ? `Đã ghép cơ sở ${matchedFac['Tên cơ sở']}, kế hoạch, thông báo và lịch kiểm tra.`
        : `Chưa khớp ID_coso trong DS_coso — đã điền tạm tên, địa chỉ, kế hoạch và thông báo.`
    );
  };

  const handleApplyDocumentToField = (
    targetKey: keyof PC03Record,
    text: string,
    mode: 'replace' | 'append'
  ) => {
    setForm((prev) => {
      const existing = String(prev[targetKey] || '').trim();
      const nextVal = mode === 'append' && existing ? `${existing}\n${text}` : text;
      return { ...prev, [targetKey]: nextVal };
    });
    showToast(
      `Đã áp dụng vào trường ${targetKey}`,
      'success',
      mode === 'append' ? 'Nội dung đã được chèn thêm vào cuối trường.' : 'Đã cập nhật nội dung vào biên bản.'
    );
  };

  const toggleDefect = (tonTaiKey: keyof PC03Record) => {
    setExpandedDefects((prev) => {
      const next = !prev[tonTaiKey];
      if (!next) {
        setForm((f) => ({ ...f, [tonTaiKey]: '' }));
      }
      return { ...prev, [tonTaiKey]: next };
    });
  };

  const handleInsertPhrase = (col: PC03PhraseColumn, phrase: string) => {
    setForm((prev) => {
      const current = String(prev[col] || '').trim();
      return {
        ...prev,
        [col]: current ? `${current}\n${phrase}` : phrase,
      };
    });
    setOpenPhrasePicker(null);
  };

  const handleInsertND106Violation = (tonTaiKey: keyof PC03Record, formattedText: string) => {
    setForm((prev) => {
      const current = String(prev[tonTaiKey] || '').trim();
      const next = current ? `${current}\n- ${formattedText}` : `- ${formattedText}`;
      return { ...prev, [tonTaiKey]: next };
    });
    showToast('success', 'Đã chèn lỗi vi phạm NĐ 106/69 vào mục tồn tại.');
  };

  const handleAutoSummarize = () => {
    const defectEntries: { code: string; text: string }[] = [];

    for (const item of PC03_SECTION_21_ITEMS) {
      const text = String(form[item.tonTaiKey] || '').trim();
      if (text) defectEntries.push({ code: `Mục ${item.code}`, text });
    }

    const extraDefects: { code: string; key: keyof PC03Record }[] = [
      { code: 'Mục 2.2 (Khắc phục tồn tại, kiến nghị trước đó)', key: 'Ton_tai_2_2' },
      { code: 'Mục 2.3.a (Phương tiện PCCC ban đầu, CNCH, phá dỡ thô sơ)', key: 'Ton_tai_2_3_a' },
      { code: 'Mục 2.3.b (Hệ thống báo cháy tự động)', key: 'Ton_tai_2_3_b' },
      { code: 'Mục 2.3.c (Hệ thống chữa cháy)', key: 'Ton_tai_2_3_c' },
      { code: 'Mục 2.3.d (Chiếu sáng sự cố và chỉ dẫn thoát nạn)', key: 'Ton_tai_2_3_d' },
      { code: 'Mục 2.3.đ (Hệ thống điện phục vụ PCCC)', key: 'Ton_tai_2_3_e' },
      { code: 'Mục 2.4 (Thiết bị truyền tin báo cháy & CSDL PCCC, CNCH)', key: 'Ton_tai_2_4' },
    ];

    for (const d of extraDefects) {
      const text = String(form[d.key] || '').trim();
      if (text) defectEntries.push({ code: d.code, text });
    }

    if (defectEntries.length === 0) {
      setForm((prev) => ({
        ...prev,
        Tong_hop_ton_tai_vi_pham: 'Không phát hiện tồn tại, vi phạm tại thời điểm kiểm tra.',
        Noi_dung_kien_nghi:
          '1. Tiếp tục duy trì thường xuyên các điều kiện an toàn PCCC và CNCH đã đạt yêu cầu.\n2. Thực hiện chế độ tự kiểm tra định kỳ, kịp thời bảo dưỡng phương tiện PCCC và báo cáo theo quy định.',
      }));
      showToast('Đã tổng hợp kết quả kiểm tra', 'info', 'Không ghi nhận tồn tại/vi phạm nào.');
      return;
    }

    const summaryLines = defectEntries.map((d) => `- ${d.code}: ${d.text}`).join('\n');
    const recommendationLines = defectEntries
      .map(
        (d, idx) =>
          `${idx + 1}. Tổ chức khắc phục ngay nội dung tồn tại tại ${d.code} (${d.text}) và báo cáo kết quả bằng văn bản về Đội CC&CNCH KV4 trong thời hạn 15 ngày.`
      )
      .join('\n');

    setForm((prev) => ({
      ...prev,
      Tong_hop_ton_tai_vi_pham: summaryLines,
      Noi_dung_kien_nghi: `${recommendationLines}\n${defectEntries.length + 1}. Duy trì nghiêm chế độ trực, tự kiểm tra an toàn PCCC định kỳ tại cơ sở.`,
    }));

    showToast(
      `Đã tổng hợp ${defectEntries.length} mục tồn tại & gợi ý kiến nghị`,
      'success',
      'Bạn có thể chỉnh sửa trực tiếp nội dung vừa tạo.'
    );
  };

  const handleSave = async () => {
    if (!form.ID_coso || !form.Ten_co_so) {
      showToast('Vui lòng chọn cơ sở trước khi lưu', 'warning');
      setStep(1);
      return;
    }
    setSaving(true);
    try {
      const saved = await onSaveDraft(form);
      setForm(saved);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!form.ID_coso || !form.Ten_co_so) {
      showToast('Vui lòng chọn cơ sở trước khi xuất văn bản', 'warning');
      setStep(1);
      return;
    }
    setExporting(true);
    try {
      const exported = await onExportDocsPdf(form);
      setForm(exported);
    } finally {
      setExporting(false);
    }
  };

  const deputySigner = useMemo(() => {
    const found = teamRows.find((r) => r.vaiTro === 'Phó Trưởng đoàn' && r.hoTen.trim());
    if (!found) return null;
    const raw = getSignerFromTeam([found], 'Phó Trưởng đoàn');
    return raw ? normalizeSignerRankAndRole(raw.hoTen, raw.chucVu) : null;
  }, [teamRows]);

  const leaderSigner = useMemo(() => {
    const found = teamRows.find((r) => r.vaiTro === 'Trưởng đoàn' && r.hoTen.trim());
    if (!found) return null;
    const raw = getSignerFromTeam([found], 'Trưởng đoàn');
    return raw ? normalizeSignerRankAndRole(raw.hoTen, raw.chucVu) : null;
  }, [teamRows]);

  // Tìm biên bản kiểm tra liền trước của cùng cơ sở để hỗ trợ Mục 2.2
  const previousPC03Record = useMemo(() => {
    if (!form.ID_coso) return null;
    const candidates = (data.PC03_MailMerge || []).filter(
      (r) => r.ID_coso === form.ID_coso && r.ID_BBKT !== form.ID_BBKT
    );
    if (candidates.length === 0) return null;
    const toDateKey = (r: PC03Record) => {
      const y = String(r.Nam_KT || '0').padStart(4, '0');
      const m = String(r.Thang_KT || '0').padStart(2, '0');
      const d = String(r.Ngay_KT || '0').padStart(2, '0');
      return `${y}-${m}-${d}-${r.ID_BBKT || ''}`;
    };
    return [...candidates].sort((a, b) => toDateKey(b).localeCompare(toDateKey(a)))[0] || null;
  }, [data.PC03_MailMerge, form.ID_coso, form.ID_BBKT]);

  const steps: { id: WizardStep; title: string; subtitle: string }[] = [
    { id: 1, title: '1. Thông tin chung & Đại diện', subtitle: 'Đoàn KT, Cơ sở & Đối chiếu HS' },
    { id: 2, title: '2. Kiểm tra điều kiện 2.1 (a → l)', subtitle: '11 nội dung + cụm từ mẫu' },
    { id: 3, title: '3. Mục 2.2 – 2.4 (Kỹ thuật)', subtitle: 'Khắc phục, Hệ thống, Truyền tin' },
    { id: 4, title: '4. Đánh giá, Kiến nghị & Kết thúc', subtitle: 'Tổng hợp & Xuất Docs/PDF' },
  ];

  return (
    <div className="space-y-5">
      {/* Top Editor Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shrink-0"
            title="Quay lại thư viện biểu mẫu"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
              <span>Mẫu PC03 (82 trường)</span>
              <span aria-hidden="true">·</span>
              <span>{form.ID_BBKT || 'Biên bản mới'}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-sans font-semibold ${
                  form.Trang_thai_xuat.includes('Đã xuất')
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {form.Trang_thai_xuat || 'Bản nháp'}
              </span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 mt-0.5">
              {form.Ten_co_so || 'Soạn thảo Biên bản kiểm tra an toàn PCCC (PC03)'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            <span>Xem trước</span>
          </button>
          {canEdit && (
            <button
              type="button"
              disabled={saving || exporting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu nháp'}</span>
            </button>
          )}
          {canExport && (
            <button
              type="button"
              disabled={exporting || saving}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:bg-red-300 rounded-lg whitespace-nowrap"
            >
              <FileOutput className="w-4 h-4" />
              <span>{exporting ? 'Đang xuất...' : 'Xuất Docs + PDF'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Exported links strip if already exported */}
      {(form.Link_Docs_PC03 || form.Link_PDF_PC03) && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-emerald-900">
            Biên bản đã xuất tự động lúc {form.Ngay_xuat || 'vừa xong'}:
          </span>
          <div className="flex items-center gap-4">
            {form.Link_Docs_PC03 && (
              <a
                href={form.Link_Docs_PC03}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0f2942] hover:underline"
              >
                <span>Mở Google Docs</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {form.Link_PDF_PC03 && (
              <a
                href={form.Link_PDF_PC03}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#dc2626] hover:underline"
              >
                <span>Mở bản PDF</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Wizard Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((s) => {
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors ${
                active
                  ? 'bg-[#0f2942] text-white border-[#0f2942]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-bold leading-snug">{s.title}</p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {s.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Persistent Smart HS_quanly Cross-Reference Panel (accessible across Step 1 & Step 2) */}
      {form.ID_coso && (step === 1 || step === 2) && (
        <PC03DocumentsCrossRefPanel
          facilityId={form.ID_coso}
          facilityName={form.Ten_co_so}
          documents={facilityDocuments}
          currentForm={form}
          onApplyToField={handleApplyDocumentToField}
        />
      )}

      {/* Step Content */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Quick-pick from Ke_hoach_Kiem_tra */}
            {inspectionPlans.length > 0 && (
              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#0f2942]">
                    Chọn nhanh từ Kế hoạch kiểm tra (Ke_hoach_Kiem_tra — {inspectionPlans.length} cơ sở)
                  </label>
                  <select
                    value={planWardFilter}
                    onChange={(e) => {
                      setPlanWardFilter(e.target.value);
                      setShowPlanDropdown(true);
                    }}
                    className="px-2.5 py-1 text-xs bg-white border border-sky-300 rounded-md text-slate-700"
                  >
                    <option value="ALL">Tất cả phường</option>
                    {planWards.map((w) => (
                      <option key={w} value={w}>
                        P. {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={planSearch}
                    onFocus={() => setShowPlanDropdown(true)}
                    onChange={(e) => {
                      setPlanSearch(e.target.value);
                      setShowPlanDropdown(true);
                    }}
                    placeholder="Gõ tên cơ sở, số kế hoạch, số thông báo hoặc ngày kiểm tra để nạp nhanh..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  {showPlanDropdown && (
                    <div className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-y-auto bg-white border border-sky-200 rounded-lg shadow-lg divide-y divide-slate-100">
                      {matchingPlans.length === 0 ? (
                        <p className="p-3 text-xs text-slate-500">Không có cơ sở nào khớp bộ lọc kế hoạch.</p>
                      ) : (
                        matchingPlans.map((p) => (
                          <button
                            key={p.ID_KH}
                            type="button"
                            onClick={() => handleSelectPlanRow(p)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50 transition-colors"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                {p.Ten_co_so}
                              </p>
                              <span className="text-[11px] font-mono text-sky-700 bg-sky-100 px-2 py-0.5 rounded">
                                {p.ID_KH} · {p.Ngay_KT || 'Chưa rõ ngày'} {p.Gio_KT || ''}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              P. {p.Phuong} · {p.Dia_chi}
                              {p.ID_coso ? (
                                <span className="ml-1.5 font-mono text-emerald-700">({p.ID_coso})</span>
                              ) : (
                                <span className="ml-1.5 text-amber-700">(chưa ghép ID_coso)</span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                              KH: {p.So_Ke_hoach || '—'} · TB: {p.So_Thong_bao || '—'}
                              {p.Ngay_Thong_bao ? ` (${p.Ngay_Thong_bao})` : ''}
                            </p>
                          </button>
                        ))
                      )}
                      <div className="p-2 bg-slate-50 text-right">
                        <button
                          type="button"
                          onClick={() => setShowPlanDropdown(false)}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
                        >
                          Đóng danh sách
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Searchable Facility Auto-Fill */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="block text-xs font-bold text-[#0f2942]">
                Chọn cơ sở kiểm tra (Tự động điền Tên, Địa chỉ, Đại diện cơ sở, Gợi ý Đoàn theo
                phường &amp; Đối chiếu HS_quanly)
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={facilitySearch}
                  onFocus={() => setShowFacilityDropdown(true)}
                  onChange={(e) => {
                    setFacilitySearch(e.target.value);
                    setShowFacilityDropdown(true);
                  }}
                  placeholder={
                    form.ID_coso
                      ? `Đang chọn: ${form.ID_coso} - ${form.Ten_co_so} (Gõ để đổi cơ sở)`
                      : 'Gõ tên cơ sở, mã ID_coso hoặc tên đường để tìm...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
                {showFacilityDropdown && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100">
                    {matchingFacilities.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500">Không tìm thấy cơ sở phù hợp.</p>
                    ) : (
                      matchingFacilities.map((f) => (
                        <button
                          key={f.ID_coso}
                          type="button"
                          onClick={() => handleSelectFacility(f)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors"
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            {f['Tên cơ sở']}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{f.ID_coso}</span> · P. {f['Tên phường']} ·{' '}
                            {buildFacilityAddress(f)}
                          </p>
                        </button>
                      ))
                    )}
                    <div className="p-2 bg-slate-50 text-right">
                      <button
                        type="button"
                        onClick={() => setShowFacilityDropdown(false)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
                      >
                        Đóng danh sách
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Time & ID */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ID_coso *</label>
                <input
                  type="text"
                  value={form.ID_coso}
                  onChange={(e) => setField('ID_coso', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Giờ KT</label>
                <input
                  type="text"
                  value={form.Gio_KT}
                  onChange={(e) => setField('Gio_KT', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phút KT</label>
                <input
                  type="text"
                  value={form.Phut_KT}
                  onChange={(e) => setField('Phut_KT', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ngày KT</label>
                <input
                  type="text"
                  value={form.Ngay_KT}
                  onChange={(e) => setField('Ngay_KT', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tháng KT</label>
                <input
                  type="text"
                  value={form.Thang_KT}
                  onChange={(e) => setField('Thang_KT', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Năm KT</label>
                <input
                  type="text"
                  value={form.Nam_KT}
                  onChange={(e) => setField('Nam_KT', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Facility Name, Address, Legal basis */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên cơ sở (Ten_co_so) *
                </label>
                <input
                  type="text"
                  value={form.Ten_co_so}
                  onChange={(e) => setField('Ten_co_so', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Địa chỉ cơ sở (Dia_chi_co_so)
                </label>
                <input
                  type="text"
                  value={form.Dia_chi_co_so}
                  onChange={(e) => setField('Dia_chi_co_so', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Căn cứ kế hoạch kiểm tra
                </label>
                <input
                  type="text"
                  value={form.Can_cu_ke_hoach}
                  onChange={(e) => setField('Can_cu_ke_hoach', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thông báo kiểm tra
                </label>
                <input
                  type="text"
                  value={form.Thong_bao_kiem_tra}
                  onChange={(e) => setField('Thong_bao_kiem_tra', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Structured Participants Builders (Đoàn KT, Đại diện cơ sở, Cơ quan phối hợp) */}
            <PC03ParticipantsBuilder
              cbktList={data.CBKT}
              facilityWard={selectedFacilityObj?.['Tên phường']}
              teamRows={teamRows}
              teamPreviewText={form.Thanh_phan_doan_KT}
              onSelectWardPreset={handleSelectWardPreset}
              onChangeTeamRows={syncTeamRows}
              facilityRepRows={facilityRepRows}
              facilityRepPreviewText={form.Dai_dien_co_so}
              isAuthorizedWork={isAuthorizedWork}
              vanBanUyQuyen={form.Van_ban_uy_quyen}
              onChangeFacilityRepRows={syncFacilityRepRows}
              onToggleAuthorizedWork={handleToggleAuthorizedWork}
              onChangeVanBanUyQuyen={(val) => setField('Van_ban_uy_quyen', val)}
              hasCoopAgency={hasCoopAgency}
              coopRows={coopRows}
              coopPreviewText={form.Dai_dien_co_quan_phoi_hop}
              onToggleCoopAgency={(flag) => syncCoopRows(flag, flag ? coopRows : [])}
              onChangeCoopRows={(rows) => syncCoopRows(true, rows)}
            />

            {/* Remaining Section I fields */}
            <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thông tin pháp lý doanh nghiệp
                </label>
                <input
                  type="text"
                  value={form.Thong_tin_phap_ly_DN}
                  onChange={(e) => setField('Thong_tin_phap_ly_DN', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Số người thường xuyên có mặt
                </label>
                <input
                  type="text"
                  value={form.So_nguoi_thuong_xuyen}
                  onChange={(e) => setField('So_nguoi_thuong_xuyen', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lĩnh vực phân loại
                </label>
                <input
                  type="text"
                  value={form.Linh_vuc_phan_loai}
                  onChange={(e) => setField('Linh_vuc_phan_loai', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nhóm cơ sở Phụ lục II
                </label>
                <input
                  type="text"
                  value={form.Nhom_co_so_PL2}
                  onChange={(e) => setField('Nhom_co_so_PL2', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thời gian hoạt động
                </label>
                <input
                  type="text"
                  value={form.Thoi_gian_hoat_dong}
                  onChange={(e) => setField('Thoi_gian_hoat_dong', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quy mô xây dựng (Quy_mo_xay_dung)
                </label>
                <input
                  type="text"
                  value={form.Quy_mo_xay_dung}
                  onChange={(e) => setField('Quy_mo_xay_dung', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thẩm duyệt, nghiệm thu về PCCC (Tham_duyet_nghiem_thu_PCCC)
                </label>
                <input
                  type="text"
                  value={form.Tham_duyet_nghiem_thu_PCCC}
                  onChange={(e) => setField('Tham_duyet_nghiem_thu_PCCC', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thay đổi so với thiết kế được duyệt
                </label>
                <textarea
                  rows={2}
                  value={form.Thay_doi_so_voi_thiet_ke}
                  onChange={(e) => setField('Thay_doi_so_voi_thiet_ke', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tình hình thực hiện kiến nghị cũ (Thuc_hien_kien_nghi_cu)
                </label>
                <textarea
                  rows={2}
                  value={form.Thuc_hien_kien_nghi_cu}
                  onChange={(e) => setField('Thuc_hien_kien_nghi_cu', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 2.1 a -> l */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="pb-2 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0f2942]">
                Kiểm tra điều kiện an toàn PCCC&amp;CNCH — Mục 2.1 (a → l)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sử dụng nút "Chọn cụm từ mẫu" lấy từ Danh_muc_mau_PC03 hoặc chèn nhanh từ panel Đối
                chiếu HS_quanly phía trên; bật "Có tồn tại / vi phạm" khi phát hiện thiếu sót.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {PC03_SECTION_21_ITEMS.map((item) => {
                const phrases = data.Danh_muc_mau_PC03[item.kqKey] || [];
                const defectOpen = Boolean(expandedDefects[item.tonTaiKey]);

                return (
                  <div key={item.code} className="py-4 first:pt-2 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <label className="text-sm font-semibold text-slate-900">
                        <span className="font-mono text-[#0f2942] mr-1.5">{item.code}</span>
                        {item.title}
                      </label>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenPhrasePicker((cur) => (cur === item.kqKey ? null : item.kqKey))
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#0f2942] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                          >
                            <ListChecks className="w-3.5 h-3.5" />
                            <span>Chọn cụm từ mẫu ({phrases.length})</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>

                          {openPhrasePicker === item.kqKey && (
                            <div className="absolute right-0 mt-1.5 z-20 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-xl p-2 space-y-1">
                              <p className="px-2 py-1 text-[11px] font-semibold text-slate-500 border-b border-slate-100">
                                Chọn câu mẫu cho {item.kqKey}
                              </p>
                              {phrases.map((phrase, pIdx) => (
                                <button
                                  key={pIdx}
                                  type="button"
                                  onClick={() => handleInsertPhrase(item.kqKey, phrase)}
                                  className="w-full text-left px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-[#0f2942] rounded-md leading-relaxed"
                                >
                                  {phrase}
                                </button>
                              ))}
                              <div className="pt-1 border-t border-slate-100 text-right">
                                <button
                                  type="button"
                                  onClick={() => setOpenPhrasePicker(null)}
                                  className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900"
                                >
                                  Đóng
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={defectOpen}
                            onChange={() => toggleDefect(item.tonTaiKey)}
                            className="rounded border-slate-300 text-[#dc2626] focus:ring-[#dc2626]"
                          />
                          <span className={defectOpen ? 'text-[#dc2626] font-semibold' : ''}>
                            Có tồn tại / vi phạm
                          </span>
                        </label>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={String(form[item.kqKey] || '')}
                      onChange={(e) => setField(item.kqKey, e.target.value)}
                      placeholder={`Nhập kết quả kiểm tra ${item.code}...`}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                    />

                    {item.extraKey && (
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600">
                          {item.extraLabel}
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {TRANG_BI_DOI_PCCC_PRESETS.map((preset, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => setField(item.extraKey!, preset)}
                              className="px-2 py-1 text-[11px] font-medium bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-md transition-colors text-left"
                            >
                              + Mẫu {pIdx + 1}: {preset.slice(0, 48)}...
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={String(form[item.extraKey] || '')}
                          onChange={(e) => setField(item.extraKey!, e.target.value)}
                          placeholder="Ghi rõ số lượng thành viên, quần áo, búa rìu, mặt nạ lọc độc..."
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                        />
                      </div>
                    )}

                    {defectOpen && (
                      <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                        <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                          Nội dung tồn tại / vi phạm ({item.tonTaiKey})
                        </label>
                        <textarea
                          rows={2}
                          value={String(form[item.tonTaiKey] || '')}
                          onChange={(e) => setField(item.tonTaiKey, e.target.value)}
                          placeholder="Mô tả cụ thể thiếu sót, tồn tại hoặc hành vi vi phạm để tự động tổng hợp..."
                          className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg focus:outline-none focus:border-[#dc2626]"
                        />
                        <ND106ViolationPicker
                          violations={data.ND106 || []}
                          sectionGroup={item.kqKey}
                          onInsertViolation={(txt) => handleInsertND106Violation(item.tonTaiKey, txt)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: 2.2 - 2.4 */}
        {step === 3 && (
          <div className="space-y-6">
            {(() => {
              const currentFac = data.DS_coso.find((f) => f.ID_coso === form.ID_coso) || initialFacility;
              if (!currentFac) return null;
              return (
                <SystemEvaluationPanel
                  facility={currentFac}
                  idBBKT={form.ID_BBKT}
                  currentOfficerName={currentOfficerName || ''}
                  rules={data.Tieu_chuan_PCCC || []}
                  hangMucList={data.Hang_muc_cong_trinh || []}
                  historyList={data.Ket_qua_KT_HT || []}
                  nd106List={data.ND106 || []}
                  onSaveHistory={onSaveEvaluationHistory}
                  onSaveHangMuc={onSaveHangMuc}
                  onPushToPC03={(patch: PC03PushPatch) => {
                    Object.entries(patch.fieldUpdates).forEach(([k, val]) => {
                      setField(k as keyof PC03Record, val);
                    });
                    if (patch.defectFieldsToExpand.length > 0) {
                      setExpandedDefects((prev) => {
                        const next = { ...prev };
                        patch.defectFieldsToExpand.forEach((f) => {
                          next[f] = true;
                        });
                        return next;
                      });
                    }
                    showToast(
                      'success',
                      `Đã đẩy kết quả vào PC03 (${patch.summaryCount.passed} đạt, ${patch.summaryCount.failed} không đạt, ${patch.summaryCount.unobservable} không thể KT).`
                    );
                  }}
                />
              );
            })()}
            {/* 2.2 */}
            <div className="space-y-2.5 pb-5 border-b border-slate-200">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#0f2942]">
                  2.2. Kết quả khắc phục tồn tại, kiến nghị trước đó (KQ_2_2_khac_phuc)
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(expandedDefects.Ton_tai_2_2)}
                    onChange={() => toggleDefect('Ton_tai_2_2')}
                    className="rounded border-slate-300 text-[#dc2626]"
                  />
                  <span
                    className={expandedDefects.Ton_tai_2_2 ? 'text-[#dc2626] font-semibold' : ''}
                  >
                    Có tồn tại / vi phạm
                  </span>
                </label>
              </div>
              {/* Tra cứu biên bản kiểm tra liền trước của cơ sở */}
              {previousPC03Record ? (
                <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 space-y-2 text-xs">
                  <div className="font-semibold text-amber-900">
                    Tìm thấy biên bản liền trước: {previousPC03Record.ID_BBKT} (ngày{' '}
                    {previousPC03Record.Ngay_KT || '...'}/{previousPC03Record.Thang_KT || '...'}/
                    {previousPC03Record.Nam_KT || '....'})
                  </div>
                  {(previousPC03Record.Noi_dung_kien_nghi || previousPC03Record.Tong_hop_ton_tai_vi_pham) ? (
                    <div className="text-slate-700 whitespace-pre-line max-h-32 overflow-y-auto bg-white/80 p-2 rounded border border-amber-100">
                      {previousPC03Record.Noi_dung_kien_nghi || previousPC03Record.Tong_hop_ton_tai_vi_pham}
                    </div>
                  ) : (
                    <div className="text-slate-600 italic">
                      Biên bản liền trước không ghi nhận nội dung kiến nghị tồn tại.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const prevRef = `${previousPC03Record.Ngay_KT || '...'}/${previousPC03Record.Thang_KT || '...'}/${previousPC03Record.Nam_KT || '....'}`;
                        const content = (previousPC03Record.Noi_dung_kien_nghi || previousPC03Record.Tong_hop_ton_tai_vi_pham || '').trim();
                        setField(
                          'KQ_2_2_khac_phuc',
                          content
                            ? `Cơ sở đã thực hiện xong các nội dung kiến nghị tại Biên bản kiểm tra ngày ${prevRef} (${previousPC03Record.ID_BBKT}): ${content}`
                            : 'Đã thực hiện xong các nội dung kiến nghị trước đây.'
                        );
                      }}
                      className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    >
                      Đã khắc phục
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const prevRef = `${previousPC03Record.Ngay_KT || '...'}/${previousPC03Record.Thang_KT || '...'}/${previousPC03Record.Nam_KT || '....'}`;
                        const content = (previousPC03Record.Noi_dung_kien_nghi || previousPC03Record.Tong_hop_ton_tai_vi_pham || '').trim();
                        const text = content
                          ? `Cơ sở chưa khắc phục xong các nội dung kiến nghị tại Biên bản kiểm tra ngày ${prevRef} (${previousPC03Record.ID_BBKT}): ${content}`
                          : `Cơ sở chưa khắc phục xong các nội dung kiến nghị tại Biên bản kiểm tra ngày ${prevRef}.`;
                        setField('KQ_2_2_khac_phuc', text);
                        setField('Ton_tai_2_2', text);
                        setExpandedDefects((prev) => ({ ...prev, Ton_tai_2_2: true }));
                      }}
                      className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold"
                    >
                      Chưa khắc phục
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-600 font-medium">Chưa có biên bản kiểm tra trước đó:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setField('KQ_2_2_khac_phuc', 'Không có nội dung kiến nghị trước đây.')
                    }
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium"
                  >
                    Không có nội dung kiến nghị trước đây
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setField('KQ_2_2_khac_phuc', 'Đã thực hiện xong các nội dung kiến nghị trước đây.')
                    }
                    className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-medium"
                  >
                    Đã thực hiện xong các nội dung kiến nghị trước đây
                  </button>
                </div>
              )}

              <textarea
                rows={2}
                value={form.KQ_2_2_khac_phuc}
                onChange={(e) => setField('KQ_2_2_khac_phuc', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              {expandedDefects.Ton_tai_2_2 && (
                <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                  <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                    Tồn tại 2.2 (Ton_tai_2_2)
                  </label>
                  <textarea
                    rows={2}
                    value={form.Ton_tai_2_2}
                    onChange={(e) => setField('Ton_tai_2_2', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                  />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="2.2"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_2', txt)}
                    />
                </div>
              )}
            </div>

            {/* 2.3 */}
            <div className="space-y-5 pb-5 border-b border-slate-200">
              <h3 className="text-sm font-bold text-[#0f2942]">
                2.3. Kiểm tra việc trang bị, duy trì hoạt động của phương tiện, hệ thống PCCC, CNCH, hệ thống điện phục vụ PCCC, nguồn nước chữa cháy
              </h3>

              {/* 2.3.a */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    2.3.a) Phương tiện PCCC ban đầu, phương tiện, dụng cụ CNCH, dụng cụ phá dỡ thô sơ (KQ_2_3_a)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(expandedDefects.Ton_tai_2_3_a)}
                      onChange={() => toggleDefect('Ton_tai_2_3_a')}
                      className="rounded border-slate-300 text-[#dc2626]"
                    />
                    <span
                      className={
                        expandedDefects.Ton_tai_2_3_a
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-slate-600'
                      }
                    >
                      Có tồn tại
                    </span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={form.KQ_2_3_a}
                  onChange={(e) => setField('KQ_2_3_a', e.target.value)}
                  placeholder="Nhập kết quả kiểm tra bình chữa cháy xách tay, dụng cụ CNCH, phá dỡ thô sơ..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {expandedDefects.Ton_tai_2_3_a && (
                  <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                    <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                      Tồn tại 2.3.a (Ton_tai_2_3_a)
                    </label>
                    <textarea
                      rows={2}
                      value={form.Ton_tai_2_3_a}
                      onChange={(e) => setField('Ton_tai_2_3_a', e.target.value)}
                      placeholder="Nhập tồn tại phương tiện PCCC ban đầu, CNCH, phá dỡ thô sơ (Ton_tai_2_3_a)..."
                      className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                    />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="KQ_2_3_a"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_3_a', txt)}
                    />
                  </div>
                )}
              </div>

              {/* 2.3.b */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    2.3.b) Hệ thống báo cháy tự động (KQ_2_3_b)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(expandedDefects.Ton_tai_2_3_b)}
                      onChange={() => toggleDefect('Ton_tai_2_3_b')}
                      className="rounded border-slate-300 text-[#dc2626]"
                    />
                    <span
                      className={
                        expandedDefects.Ton_tai_2_3_b
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-slate-600'
                      }
                    >
                      Có tồn tại
                    </span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={form.KQ_2_3_b}
                  onChange={(e) => setField('KQ_2_3_b', e.target.value)}
                  placeholder="Nhập kết quả kiểm tra tủ trung tâm báo cháy, đầu báo, nút ấn, chuông đèn, liên động..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {expandedDefects.Ton_tai_2_3_b && (
                  <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                    <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                      Tồn tại 2.3.b (Ton_tai_2_3_b)
                    </label>
                    <textarea
                      rows={2}
                      value={form.Ton_tai_2_3_b}
                      onChange={(e) => setField('Ton_tai_2_3_b', e.target.value)}
                      placeholder="Nhập tồn tại hệ thống báo cháy tự động (Ton_tai_2_3_b)..."
                      className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                    />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="KQ_2_3_b"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_3_b', txt)}
                    />
                  </div>
                )}
              </div>

              {/* 2.3.c (nước / bọt / khí) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    2.3.c) Hệ thống chữa cháy (bằng nước, bằng bọt và bằng khí)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(expandedDefects.Ton_tai_2_3_c)}
                      onChange={() => toggleDefect('Ton_tai_2_3_c')}
                      className="rounded border-slate-300 text-[#dc2626]"
                    />
                    <span
                      className={
                        expandedDefects.Ton_tai_2_3_c
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-slate-600'
                      }
                    >
                      Có tồn tại
                    </span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Hệ thống chữa cháy bằng nước (KQ_2_3_c_nuoc)
                    </label>
                    <textarea
                      rows={2}
                      value={form.KQ_2_3_c_nuoc}
                      onChange={(e) => setField('KQ_2_3_c_nuoc', e.target.value)}
                      placeholder="Vách tường, Sprinkler, Drencher, trạm bơm, nguồn nước..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Hệ thống chữa cháy bằng bọt (Foam) (KQ_2_3_c_bot)
                    </label>
                    <textarea
                      rows={2}
                      value={form.KQ_2_3_c_bot}
                      onChange={(e) => setField('KQ_2_3_c_bot', e.target.value)}
                      placeholder="Nếu có..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Hệ thống chữa cháy bằng khí (KQ_2_3_c_khi)
                    </label>
                    <textarea
                      rows={2}
                      value={form.KQ_2_3_c_khi}
                      onChange={(e) => setField('KQ_2_3_c_khi', e.target.value)}
                      placeholder="FM-200, Nitơ, CO2... (nếu có)"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                {expandedDefects.Ton_tai_2_3_c && (
                  <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                    <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                      Tồn tại 2.3.c (Ton_tai_2_3_c)
                    </label>
                    <textarea
                      rows={2}
                      value={form.Ton_tai_2_3_c}
                      onChange={(e) => setField('Ton_tai_2_3_c', e.target.value)}
                      placeholder="Nhập tồn tại hệ thống chữa cháy (Ton_tai_2_3_c)..."
                      className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                    />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="KQ_2_3_c"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_3_c', txt)}
                    />
                  </div>
                )}
              </div>

              {/* 2.3.d */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    2.3.d) Phương tiện chiếu sáng sự cố và chỉ dẫn thoát nạn (KQ_2_3_d)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(expandedDefects.Ton_tai_2_3_d)}
                      onChange={() => toggleDefect('Ton_tai_2_3_d')}
                      className="rounded border-slate-300 text-[#dc2626]"
                    />
                    <span
                      className={
                        expandedDefects.Ton_tai_2_3_d
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-slate-600'
                      }
                    >
                      Có tồn tại
                    </span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={form.KQ_2_3_d}
                  onChange={(e) => setField('KQ_2_3_d', e.target.value)}
                  placeholder="Nhập kết quả kiểm tra bố trí đèn, cường độ sáng, chiều cao biển báo EXIT, đấu nối nguồn..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {expandedDefects.Ton_tai_2_3_d && (
                  <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                    <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                      Tồn tại 2.3.d (Ton_tai_2_3_d)
                    </label>
                    <textarea
                      rows={2}
                      value={form.Ton_tai_2_3_d}
                      onChange={(e) => setField('Ton_tai_2_3_d', e.target.value)}
                      placeholder="Nhập tồn tại đèn chiếu sáng sự cố, chỉ dẫn thoát nạn (Ton_tai_2_3_d)..."
                      className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                    />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="KQ_2_3_d"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_3_d', txt)}
                    />
                  </div>
                )}
              </div>

              {/* 2.3.đ */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    2.3.đ) Hệ thống điện phục vụ phòng cháy và chữa cháy (KQ_2_3_e)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(expandedDefects.Ton_tai_2_3_e)}
                      onChange={() => toggleDefect('Ton_tai_2_3_e')}
                      className="rounded border-slate-300 text-[#dc2626]"
                    />
                    <span
                      className={
                        expandedDefects.Ton_tai_2_3_e
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-slate-600'
                      }
                    >
                      Có tồn tại
                    </span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={form.KQ_2_3_e}
                  onChange={(e) => setField('KQ_2_3_e', e.target.value)}
                  placeholder="Nhập kết quả kiểm tra nguồn ưu tiên, máy phát/máy biến áp, thử nghiệm bằng tay và liên động..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {expandedDefects.Ton_tai_2_3_e && (
                  <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                    <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                      Tồn tại 2.3.đ (Ton_tai_2_3_e)
                    </label>
                    <textarea
                      rows={2}
                      value={form.Ton_tai_2_3_e}
                      onChange={(e) => setField('Ton_tai_2_3_e', e.target.value)}
                      placeholder="Nhập tồn tại hệ thống điện phục vụ PCCC (Ton_tai_2_3_e)..."
                      className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                    />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="KQ_2_3_e"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_3_e', txt)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 2.4 */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#0f2942]">
                  2.4. Thiết bị truyền tin báo cháy &amp; khai báo, cập nhật dữ liệu PCCC, CNCH (KQ_2_4_truyen_tin)
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(expandedDefects.Ton_tai_2_4)}
                    onChange={() => toggleDefect('Ton_tai_2_4')}
                    className="rounded border-slate-300 text-[#dc2626]"
                  />
                  <span
                    className={expandedDefects.Ton_tai_2_4 ? 'text-[#dc2626] font-semibold' : ''}
                  >
                    Có tồn tại / vi phạm
                  </span>
                </label>
              </div>
              <textarea
                rows={2}
                value={form.KQ_2_4_truyen_tin}
                onChange={(e) => setField('KQ_2_4_truyen_tin', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              {expandedDefects.Ton_tai_2_4 && (
                <div className="bg-red-50/70 border border-red-200 rounded-lg p-3">
                  <label className="block text-xs font-semibold text-[#dc2626] mb-1">
                    Tồn tại 2.4 (Ton_tai_2_4)
                  </label>
                  <textarea
                    rows={2}
                    value={form.Ton_tai_2_4}
                    onChange={(e) => setField('Ton_tai_2_4', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg"
                  />
                    <ND106ViolationPicker
                      violations={data.ND106 || []}
                      sectionGroup="2.4"
                      onInsertViolation={(txt) => handleInsertND106Violation('Ton_tai_2_4', txt)}
                    />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Đánh giá, Kiến nghị & Kết thúc */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Tổng hợp tự động tồn tại &amp; gợi ý kiến nghị khắc phục
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quét toàn bộ các mục Ton_tai_* đã nhập từ Mục 2.1 → 2.4 để điền nhanh vào biên
                  bản.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoSummarize}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Tự động tổng hợp tồn tại &amp; gợi ý kiến nghị</span>
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Đánh giá chung (Danh_gia_chung)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DANH_GIA_CHUNG_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setField('Danh_gia_chung', preset.text)}
                      className="px-2.5 py-1 text-[11px] font-medium bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-md transition-colors"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={form.Danh_gia_chung}
                  onChange={(e) => setField('Danh_gia_chung', e.target.value)}
                  placeholder="Chọn mẫu đánh giá nhanh phía trên hoặc tự nhập nhận xét chung..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tổng hợp tồn tại, vi phạm (Tong_hop_ton_tai_vi_pham)
                </label>
                <textarea
                  rows={4}
                  value={form.Tong_hop_ton_tai_vi_pham}
                  onChange={(e) => setField('Tong_hop_ton_tai_vi_pham', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Nội dung kiến nghị (Noi_dung_kien_nghi)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const allText = KIEN_NGHI_PRESETS.map((p) => p.text).join('\n');
                      const cur = String(form.Noi_dung_kien_nghi || '').trim();
                      setField('Noi_dung_kien_nghi', cur ? `${cur}\n${allText}` : allText);
                      showToast('Đã chèn đủ 15 nội dung kiến nghị chuẩn', 'success');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0f2942] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors self-start sm:self-auto"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>Chèn tất cả 15 ý</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {KIEN_NGHI_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const cur = String(form.Noi_dung_kien_nghi || '').trim();
                        if (cur.includes(preset.text)) {
                          showToast('Kiến nghị này đã có trong nội dung', 'info');
                          return;
                        }
                        setField('Noi_dung_kien_nghi', cur ? `${cur}\n${preset.text}` : preset.text);
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#0f2942] bg-amber-50/70 hover:bg-amber-100 border border-amber-200 rounded-full transition-colors"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={5}
                  value={form.Noi_dung_kien_nghi}
                  onChange={(e) => setField('Noi_dung_kien_nghi', e.target.value)}
                  placeholder="Chọn nhanh các nội dung kiến nghị phía trên hoặc nhập nội dung..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Hướng dẫn tăng cường công tác PCCC&amp;CNCH (Huong_dan_tang_cuong)
                  </label>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        let next = String(form.Huong_dan_tang_cuong || '').trim();
                        for (const p of HUONG_DAN_TANG_CUONG_PRESETS.slice(0, 2)) {
                          if (!next.includes(p.text)) {
                            next = next ? `${next}\n${p.text}` : p.text;
                          }
                        }
                        setField('Huong_dan_tang_cuong', next);
                        showToast('Đã chọn nhanh 2 mẫu hướng dẫn chuẩn', 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0f2942] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>Chọn 2 mẫu chuẩn</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        let next = String(form.Huong_dan_tang_cuong || '');
                        for (const p of HUONG_DAN_TANG_CUONG_PRESETS) {
                          next = next.replace(p.text, '');
                        }
                        next = next
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .join('\n');
                        setField('Huong_dan_tang_cuong', next);
                      }}
                      className="px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                    >
                      Bỏ chọn mẫu
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50/60">
                  {HUONG_DAN_TANG_CUONG_PRESETS.map((preset) => {
                    const checked = String(form.Huong_dan_tang_cuong || '').includes(preset.text);
                    return (
                      <label
                        key={preset.label}
                        className={`flex items-start gap-2.5 p-2.5 cursor-pointer transition-colors ${
                          checked ? 'bg-blue-50/80' : 'hover:bg-slate-100/70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const cur = String(form.Huong_dan_tang_cuong || '');
                            if (e.target.checked) {
                              if (!cur.includes(preset.text)) {
                                const trimmed = cur.trim();
                                setField(
                                  'Huong_dan_tang_cuong',
                                  trimmed ? `${trimmed}\n${preset.text}` : preset.text
                                );
                              }
                            } else {
                              const cleaned = cur
                                .replace(preset.text, '')
                                .split('\n')
                                .map((line) => line.trim())
                                .filter(Boolean)
                                .join('\n');
                              setField('Huong_dan_tang_cuong', cleaned);
                            }
                          }}
                          className="mt-0.5 rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942] shrink-0"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              checked ? 'text-[#0f2942]' : 'text-slate-800'
                            }`}
                          >
                            {preset.label}
                          </p>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                            {preset.text.replace(/^-\s*/, '')}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Nội dung đưa vào biên bản (có thể chỉnh sửa hoặc nhập thêm bên dưới):
                  </label>
                  <textarea
                    rows={4}
                    value={form.Huong_dan_tang_cuong}
                    onChange={(e) => setField('Huong_dan_tang_cuong', e.target.value)}
                    placeholder="Tích chọn các mẫu hướng dẫn phía trên hoặc tự nhập nội dung..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>
              </div>
            </div>

            {/* Closing time & signatures */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0f2942]">
                  Thời gian kết thúc &amp; Thành phần ký biên bản
                </h3>
                {(leaderSigner || deputySigner) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">Chọn nhanh người ký đoàn KT:</span>
                    {leaderSigner && (
                      <button
                        type="button"
                        onClick={() => {
                          setField('Ho_ten_DD_doan_KT', leaderSigner.hoTen);
                          setField('Chuc_vu_DD_doan_KT', leaderSigner.chucVu);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-[#0f2942] bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Trưởng đoàn ({leaderSigner.hoTen})</span>
                      </button>
                    )}
                    {deputySigner && (
                      <button
                        type="button"
                        onClick={() => {
                          setField('Ho_ten_DD_doan_KT', deputySigner.hoTen);
                          setField('Chuc_vu_DD_doan_KT', deputySigner.chucVu);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Phó Trưởng đoàn ({deputySigner.hoTen})</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Giờ KT</label>
                  <input
                    type="text"
                    value={form.Gio_ket_thuc}
                    onChange={(e) => setField('Gio_ket_thuc', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phút KT</label>
                  <input
                    type="text"
                    value={form.Phut_ket_thuc}
                    onChange={(e) => setField('Phut_ket_thuc', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ngày</label>
                  <input
                    type="text"
                    value={form.Ngay_ket_thuc}
                    onChange={(e) => setField('Ngay_ket_thuc', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tháng</label>
                  <input
                    type="text"
                    value={form.Thang_ket_thuc}
                    onChange={(e) => setField('Thang_ket_thuc', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Năm</label>
                  <input
                    type="text"
                    value={form.Nam_ket_thuc}
                    onChange={(e) => setField('Nam_ket_thuc', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Số trang</label>
                  <input
                    type="text"
                    value={form.So_trang}
                    onChange={(e) => setField('So_trang', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Số bản</label>
                  <input
                    type="text"
                    value={form.So_ban}
                    onChange={(e) => setField('So_ban', e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Họ tên ĐD cơ sở (Ho_ten_DD_co_so)
                  </label>
                  <input
                    type="text"
                    value={form.Ho_ten_DD_co_so}
                    onChange={(e) => setField('Ho_ten_DD_co_so', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Họ tên ĐD đơn vị liên quan
                  </label>
                  <input
                    type="text"
                    value={form.Ho_ten_DD_don_vi_lien_quan}
                    onChange={(e) => setField('Ho_ten_DD_don_vi_lien_quan', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Họ tên ĐD đoàn kiểm tra
                  </label>
                  <input
                    type="text"
                    value={form.Ho_ten_DD_doan_KT}
                    onChange={(e) => setField('Ho_ten_DD_doan_KT', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chức vụ ĐD đoàn kiểm tra
                  </label>
                  <input
                    type="text"
                    value={form.Chuc_vu_DD_doan_KT}
                    onChange={(e) => setField('Chuc_vu_DD_doan_KT', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Stepper Controls */}
        <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1) as WizardStep)}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
          >
            ← Bước trước
          </button>

          <span className="text-xs text-slate-500 tabular-nums">Bước {step} / 4</span>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1) as WizardStep)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg"
            >
              <span>Bước tiếp theo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg"
            >
              <Eye className="w-4 h-4" />
              <span>Xem trước biên bản hoàn chỉnh</span>
            </button>
          )}
        </div>
      </div>

      <PC03PreviewModal open={previewOpen} record={form} onClose={() => setPreviewOpen(false)} />
    </div>
  );
}