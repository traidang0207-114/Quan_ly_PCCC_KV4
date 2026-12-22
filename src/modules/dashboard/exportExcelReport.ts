import * as XLSX from 'xlsx';
import { DocumentRecord, FacilityRecord, PC03Record } from '../../types/pccc';
import { buildFacilityAddress, todayISO } from '../../utils/format';

export function exportPC07ExcelReport(params: {
  facilities: FacilityRecord[];
  documents: DocumentRecord[];
  pc03Records: PC03Record[];
  filterSummary: string;
}) {
  const { facilities, documents, pc03Records, filterSummary } = params;

  const validFacilities = facilities.filter(
    (f) => f['Phân loại quản lý'] !== 'Cơ sở bị trùng, không tính'
  );
  const activeFacilities = validFacilities.filter(
    (f) => f['Phân loại quản lý'] !== 'Cơ sở ngưng hoạt động, giải thể'
  );

  const pc03FacilitySet = new Set(pc03Records.map((r) => r.ID_coso));
  const docsByFacility = new Map<string, DocumentRecord[]>();
  for (const doc of documents) {
    const list = docsByFacility.get(doc.ID_coso) || [];
    list.push(doc);
    docsByFacility.set(doc.ID_coso, list);
  }

  const wb = XLSX.utils.book_new();

  // Sheet 1: Tổng hợp theo phường / đơn vị quản lý
  const unitWardMap = new Map<
    string,
    {
      phuong: string;
      donVi: string;
      tong: number;
      daCoHS: number;
      ubndPhuong: number;
      ngungHD: number;
      biTrung: number;
      nhom1: number;
      nhom2: number;
      ngoaiPL2: number;
      daKiemTraPC03: number;
      daSoHoa: number;
    }
  >();

  for (const f of facilities) {
    const key = `${f['Tên phường']}__${f['Đơn vị quản lý']}`;
    if (!unitWardMap.has(key)) {
      unitWardMap.set(key, {
        phuong: f['Tên phường'],
        donVi: f['Đơn vị quản lý'],
        tong: 0,
        daCoHS: 0,
        ubndPhuong: 0,
        ngungHD: 0,
        biTrung: 0,
        nhom1: 0,
        nhom2: 0,
        ngoaiPL2: 0,
        daKiemTraPC03: 0,
        daSoHoa: 0,
      });
    }
    const row = unitWardMap.get(key)!;
    if (f['Phân loại quản lý'] === 'Cơ sở bị trùng, không tính') {
      row.biTrung += 1;
      continue;
    }
    row.tong += 1;
    if (f['Phân loại quản lý'] === 'Cơ sở đã có hồ sơ quản lý') row.daCoHS += 1;
    if (f['Phân loại quản lý'] === 'Cơ sở thuộc UBND phường quản lý') row.ubndPhuong += 1;
    if (f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể') row.ngungHD += 1;

    if (f['Phân loại cấp quản lý'] === 'Nhóm 1 - Phụ lục II') row.nhom1 += 1;
    else if (f['Phân loại cấp quản lý'] === 'Nhóm 2 - Phụ lục II') row.nhom2 += 1;
    else row.ngoaiPL2 += 1;

    if (pc03FacilitySet.has(f.ID_coso)) row.daKiemTraPC03 += 1;
    const fDocs = docsByFacility.get(f.ID_coso) || [];
    if (fDocs.length > 0 && fDocs.every((d) => String(d['File lưu'] || '').trim().length > 0)) {
      row.daSoHoa += 1;
    }
  }

  const sheet1Rows = Array.from(unitWardMap.values()).map((r, idx) => ({
    STT: idx + 1,
    'Tên phường': r.phuong,
    'Đơn vị quản lý': r.donVi,
    'Tổng cơ sở (không tính trùng)': r.tong,
    'Đã có hồ sơ quản lý': r.daCoHS,
    'Thuộc UBND phường': r.ubndPhuong,
    'Ngưng hoạt động / Giải thể': r.ngungHD,
    'Bị trùng (không tính)': r.biTrung,
    'Nhóm 1 - PL II': r.nhom1,
    'Nhóm 2 - PL II': r.nhom2,
    'Ngoài PL II': r.ngoaiPL2,
    'Đã có BBKT PC03': r.daKiemTraPC03,
    'Đã số hóa đủ file': r.daSoHoa,
  }));

  const ws1 = XLSX.utils.json_to_sheet(
    sheet1Rows.length > 0
      ? sheet1Rows
      : [{ 'Ghi chú': `Không có dữ liệu phù hợp (${filterSummary})` }]
  );
  XLSX.utils.book_append_sheet(wb, ws1, 'Tong_hop_Phuong_DonVi');

  // Sheet 2: Thống kê theo lĩnh vực
  const fieldMap = new Map<
    string,
    {
      linhVuc: string;
      tong: number;
      nhom1: number;
      nhom2: number;
      ngoaiPL2: number;
      thamDuyet: number;
      bhcnbb: number;
      truoc2001: number;
      tonTai2025: number;
    }
  >();

  for (const f of validFacilities) {
    const lv = f['Lĩnh vực hoạt động'] || 'Chưa phân loại';
    if (!fieldMap.has(lv)) {
      fieldMap.set(lv, {
        linhVuc: lv,
        tong: 0,
        nhom1: 0,
        nhom2: 0,
        ngoaiPL2: 0,
        thamDuyet: 0,
        bhcnbb: 0,
        truoc2001: 0,
        tonTai2025: 0,
      });
    }
    const row = fieldMap.get(lv)!;
    row.tong += 1;
    if (f['Phân loại cấp quản lý'] === 'Nhóm 1 - Phụ lục II') row.nhom1 += 1;
    else if (f['Phân loại cấp quản lý'] === 'Nhóm 2 - Phụ lục II') row.nhom2 += 1;
    else row.ngoaiPL2 += 1;
    if (f['Thuộc diện thẩm duyệt, thẩm định về PCCC'] === 'Có') row.thamDuyet += 1;
    if (f['Thuộc diện mua bảo hiểm cháy, nổ bắt buộc'] === 'Có') row.bhcnbb += 1;
    if (f['Cơ sở không đảm bảo an toàn PCCC hoạt động trước Luật PCCC năm 2001'] === 'Có')
      row.truoc2001 += 1;
    if (
      f[
        'Cơ sở tồn tại vi phạm không có khả năng khắc phục hoạt động trước Luật PCCC&CNCH trước 01/7/2025'
      ] === 'Có'
    )
      row.tonTai2025 += 1;
  }

  const sheet2Rows = Array.from(fieldMap.values())
    .sort((a, b) => b.tong - a.tong)
    .map((r, idx) => ({
      STT: idx + 1,
      'Lĩnh vực hoạt động': r.linhVuc,
      'Tổng cơ sở': r.tong,
      'Nhóm 1 - PL II': r.nhom1,
      'Nhóm 2 - PL II': r.nhom2,
      'Ngoài PL II': r.ngoaiPL2,
      'Diện thẩm duyệt PCCC': r.thamDuyet,
      'Diện mua BHCNBB': r.bhcnbb,
      'Trước Luật 2001': r.truoc2001,
      'Tồn tại trước 01/7/2025': r.tonTai2025,
    }));
  const ws2 = XLSX.utils.json_to_sheet(
    sheet2Rows.length > 0 ? sheet2Rows : [{ 'Ghi chú': 'Không có dữ liệu' }]
  );
  XLSX.utils.book_append_sheet(wb, ws2, 'Thong_ke_Linh_vuc');

  // Sheet 3: Danh sách chưa có BBKT PC03
  const noPc03Rows = activeFacilities
    .filter((f) => !pc03FacilitySet.has(f.ID_coso))
    .map((f, idx) => ({
      STT: idx + 1,
      ID_coso: f.ID_coso,
      'Số hồ sơ': f['Số hồ sơ'] || 'Chưa có',
      'Tên cơ sở': f['Tên cơ sở'],
      'Địa chỉ': buildFacilityAddress(f),
      'Tên phường': f['Tên phường'],
      'Đơn vị quản lý': f['Đơn vị quản lý'],
      'Cán bộ quản lý': f['Cán bộ quản lý'],
      'Phân loại cấp quản lý': f['Phân loại cấp quản lý'],
    }));
  const ws3 = XLSX.utils.json_to_sheet(
    noPc03Rows.length > 0 ? noPc03Rows : [{ 'Ghi chú': '100% cơ sở đã có BBKT PC03' }]
  );
  XLSX.utils.book_append_sheet(wb, ws3, 'Chua_co_BBKT_PC03');

  // Sheet 4: Danh sách chưa số hóa hồ sơ
  const notDigitizedRows = activeFacilities
    .filter((f) => {
      const fDocs = docsByFacility.get(f.ID_coso) || [];
      return fDocs.length === 0 || fDocs.some((d) => !String(d['File lưu'] || '').trim());
    })
    .map((f, idx) => {
      const fDocs = docsByFacility.get(f.ID_coso) || [];
      const missingCount = fDocs.filter((d) => !String(d['File lưu'] || '').trim()).length;
      return {
        STT: idx + 1,
        ID_coso: f.ID_coso,
        'Tên cơ sở': f['Tên cơ sở'],
        'Số hồ sơ': f['Số hồ sơ'] || 'Chưa có',
        'Tên phường': f['Tên phường'],
        'Cán bộ quản lý': f['Cán bộ quản lý'],
        'Số tài liệu trong HS_quanly': fDocs.length,
        'Số tài liệu thiếu File lưu': missingCount,
        'Tình trạng':
          fDocs.length === 0 ? 'Chưa có đầu tài liệu nào' : `Thiếu ${missingCount} link file`,
      };
    });
  const ws4 = XLSX.utils.json_to_sheet(
    notDigitizedRows.length > 0 ? notDigitizedRows : [{ 'Ghi chú': '100% hồ sơ đã được số hóa' }]
  );
  XLSX.utils.book_append_sheet(wb, ws4, 'Chua_so_hoa_ho_so');

  // Sheet 5: Danh sách thiếu thông tin hồ sơ
  const missingInfoRows = validFacilities
    .map((f) => {
      const issues: string[] = [];
      if (!String(f['Số tài khoản'] || '').trim()) issues.push('Chưa định danh (thiếu Số tài khoản)');
      if (
        f['Phân loại quản lý'] !== 'Cơ sở ngưng hoạt động, giải thể' &&
        (!String(f['Số hồ sơ'] || '').trim() || !String(f['Ngày lập hồ sơ'] || '').trim())
      ) {
        issues.push('Thiếu Số hồ sơ hoặc Ngày lập hồ sơ');
      }
      if (
        f['Phân loại quản lý'] === 'Cơ sở ngưng hoạt động, giải thể' &&
        (!String(f['Số lưu trữ'] || '').trim() || !String(f['Ngày kết thúc hồ sơ'] || '').trim())
      ) {
        issues.push('Ngưng hoạt động nhưng thiếu Số lưu trữ / Ngày kết thúc hồ sơ');
      }
      return { f, issues };
    })
    .filter((item) => item.issues.length > 0)
    .map((item, idx) => ({
      STT: idx + 1,
      ID_coso: item.f.ID_coso,
      'Tên cơ sở': item.f['Tên cơ sở'],
      'Phân loại quản lý': item.f['Phân loại quản lý'],
      'Số tài khoản': item.f['Số tài khoản'] || 'Trống',
      'Số hồ sơ': item.f['Số hồ sơ'] || 'Trống',
      'Ngày lập hồ sơ': item.f['Ngày lập hồ sơ'] || 'Trống',
      'Số lưu trữ': item.f['Số lưu trữ'] || 'Trống',
      'Ngày kết thúc hồ sơ': item.f['Ngày kết thúc hồ sơ'] || 'Trống',
      'Cán bộ quản lý': item.f['Cán bộ quản lý'],
      'Nội dung cần bổ sung': item.issues.join('; '),
    }));

  const ws5 = XLSX.utils.json_to_sheet(
    missingInfoRows.length > 0 ? missingInfoRows : [{ 'Ghi chú': 'Không có cơ sở thiếu thông tin' }]
  );
  XLSX.utils.book_append_sheet(wb, ws5, 'Thieu_thong_tin_ho_so');

  XLSX.writeFile(wb, `Bao_cao_PC07_KV4_${todayISO()}.xlsx`);
}
