import { CBKTRecord, TenPhuong } from '../../types/pccc';

export type InspectionRole = 'Trưởng đoàn' | 'Phó Trưởng đoàn' | 'Thành viên';
export type DanhXung = 'Ông' | 'Bà';

export interface TeamMemberRow {
  uid: string;
  cbktId: string;
  capBac: string;
  hoTen: string;
  chucVu: string;
  vaiTro: InspectionRole;
}

export interface FacilityRepRow {
  uid: string;
  danhXung: DanhXung;
  hoTen: string;
  chucVu: string;
}

export interface CoopAgencyRepRow {
  uid: string;
  danhXung: DanhXung;
  hoTen: string;
  chucVu: string;
  donVi: string;
}

export interface WardTeamPresetMember {
  hoTen: string;
  capBac: string;
  chucVu: string;
  vaiTro: InspectionRole;
}

export const WARD_INSPECTION_TEAM_PRESETS: Record<TenPhuong, WardTeamPresetMember[]> = {
  'Vĩnh Hội': [
    {
      capBac: 'Trung tá',
      hoTen: 'Phạm Minh Tráng',
      chucVu: 'Phó Đội trưởng',
      vaiTro: 'Trưởng đoàn',
    },
    {
      capBac: 'Thiếu tá',
      hoTen: 'Ngô Văn Thơ',
      chucVu: 'Cán bộ',
      vaiTro: 'Phó Trưởng đoàn',
    },
    {
      capBac: 'Đại úy',
      hoTen: 'Nguyễn Thanh Thanh',
      chucVu: 'Cán bộ',
      vaiTro: 'Thành viên',
    },
  ],
  'Khánh Hội': [
    {
      capBac: 'Thiếu tá',
      hoTen: 'Mai Văn Đại',
      chucVu: 'Phó Đội trưởng',
      vaiTro: 'Trưởng đoàn',
    },
    {
      capBac: 'Đại úy',
      hoTen: 'Nguyễn Phương Nam',
      chucVu: 'Cán bộ',
      vaiTro: 'Phó Trưởng đoàn',
    },
    {
      capBac: 'Trung tá',
      hoTen: 'Phan Đình Duy Chinh',
      chucVu: 'Cán bộ',
      vaiTro: 'Thành viên',
    },
  ],
  'Xóm Chiếu': [
    {
      capBac: 'Trung tá',
      hoTen: 'Phạm Minh Tráng',
      chucVu: 'Phó Đội trưởng',
      vaiTro: 'Trưởng đoàn',
    },
    {
      capBac: 'Thiếu tá',
      hoTen: 'Bùi Văn Sơn',
      chucVu: 'Cán bộ',
      vaiTro: 'Phó Trưởng đoàn',
    },
    {
      capBac: 'Trung úy',
      hoTen: 'Vũ Anh Dũng',
      chucVu: 'Cán bộ',
      vaiTro: 'Thành viên',
    },
  ],
};

export function makeRowUid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function inferDanhXung(fullName: string): DanhXung {
  const lower = ` ${fullName.toLowerCase()} `;
  const femaleHints = [
    ' thị ',
    ' ngọc ',
    ' mỹ ',
    ' kim ',
    ' thảo ',
    ' hạnh ',
    ' nhung ',
    ' cúc ',
    ' oanh ',
    ' mai ',
    ' lan ',
    ' phương ',
  ];
  return femaleHints.some((hint) => lower.includes(hint)) ? 'Bà' : 'Ông';
}

export function buildWardTeamRows(ward: TenPhuong, cbktList: CBKTRecord[]): TeamMemberRow[] {
  const preset = WARD_INSPECTION_TEAM_PRESETS[ward] || [];
  return preset.map((m) => {
    const matched = cbktList.find(
      (c) =>
        (c['Họ tên'] || c['Tên CBKT']).trim().toLowerCase() === m.hoTen.trim().toLowerCase()
    );
    return {
      uid: makeRowUid('team'),
      cbktId: matched?.ID_CBKT || '',
      capBac: matched?.['Cấp bậc'] || m.capBac,
      hoTen: matched?.['Họ tên'] || matched?.['Tên CBKT'] || m.hoTen,
      chucVu: matched?.['Chức vụ'] || m.chucVu,
      vaiTro: m.vaiTro,
    };
  });
}

export function formatInspectionTeam(rows: TeamMemberRow[]): string {
  const valid = rows.filter((r) => r.hoTen.trim().length > 0);
  if (valid.length === 0) return '';
  return valid
    .map((r, idx) => {
      const rankAndName = ['Đ/c', r.capBac.trim(), r.hoTen.trim()].filter(Boolean).join(' ');
      const suffix = [r.chucVu.trim(), r.vaiTro.trim()].filter(Boolean).join(' – ');
      const endPunct = idx === valid.length - 1 ? '.' : ';';
      return `${idx + 1}. ${rankAndName}${suffix ? ` (${suffix})` : ''}${endPunct}`;
    })
    .join('\n');
}

export function formatFacilityReps(rows: FacilityRepRow[]): string {
  const valid = rows.filter((r) => r.hoTen.trim().length > 0);
  if (valid.length === 0) return '';
  return valid
    .map((r, idx) => {
      const namePart = `${r.danhXung} ${r.hoTen.trim()}`;
      const posPart = r.chucVu.trim() ? ` – ${r.chucVu.trim()}` : '';
      const endPunct = idx === valid.length - 1 ? '.' : ';';
      return `${idx + 1}. ${namePart}${posPart}${endPunct}`;
    })
    .join('\n');
}

export function formatCoopAgencyReps(rows: CoopAgencyRepRow[]): string {
  const valid = rows.filter((r) => r.hoTen.trim().length > 0 || r.donVi.trim().length > 0);
  if (valid.length === 0) return '';
  return valid
    .map((r, idx) => {
      const person = r.hoTen.trim() ? `${r.danhXung} ${r.hoTen.trim()}` : '';
      const parts = [person, r.chucVu.trim(), r.donVi.trim()].filter(Boolean);
      const endPunct = idx === valid.length - 1 ? '.' : ';';
      return `${idx + 1}. ${parts.join(' – ')}${endPunct}`;
    })
    .join('\n');
}

export function parseInspectionTeamText(text: string, cbktList: CBKTRecord[]): TeamMemberRow[] {
  const raw = (text || '').trim();
  if (!raw) return [];
  const lines = raw
    .split(/\n+/)
    .map((l) => l.trim().replace(/^\d+\.\s*/, '').replace(/[;.]$/, '').trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const matchedOfficer = cbktList.find((c) => {
      const name = (c['Họ tên'] || c['Tên CBKT'] || '').trim();
      return name && line.toLowerCase().includes(name.toLowerCase());
    });

    let vaiTro: InspectionRole = idx === 0 ? 'Trưởng đoàn' : 'Thành viên';
    if (/phó trưởng đoàn/i.test(line)) vaiTro = 'Phó Trưởng đoàn';
    else if (/trưởng đoàn/i.test(line)) vaiTro = 'Trưởng đoàn';
    else if (/thành viên/i.test(line)) vaiTro = 'Thành viên';

    if (matchedOfficer) {
      return {
        uid: makeRowUid('team'),
        cbktId: matchedOfficer.ID_CBKT,
        capBac: matchedOfficer['Cấp bậc'] || '',
        hoTen: matchedOfficer['Họ tên'] || matchedOfficer['Tên CBKT'],
        chucVu: matchedOfficer['Chức vụ'] || '',
        vaiTro,
      };
    }

    // Fallback parse for legacy/custom lines
    const cleaned = line.replace(/^Đ\/c\s+/i, '').trim();
    const parenMatch = cleaned.match(/^([^(]+)\(([^)]+)\)$/);
    if (parenMatch) {
      const left = parenMatch[1].trim();
      const rightParts = parenMatch[2].split(/[–-]/).map((s) => s.trim());
      const rankMatch = left.match(/^(Thượng tá|Trung tá|Thiếu tá|Đại úy|Thượng úy|Trung úy|Thiếu úy)\s+(.+)$/i);
      return {
        uid: makeRowUid('team'),
        cbktId: '',
        capBac: rankMatch ? rankMatch[1] : '',
        hoTen: rankMatch ? rankMatch[2] : left,
        chucVu: rightParts[0] || 'Cán bộ',
        vaiTro,
      };
    }

    const dashParts = cleaned.split(/[–-]/).map((s) => s.trim());
    const left = dashParts[0] || cleaned;
    const rankMatch = left.match(/^(Thượng tá|Trung tá|Thiếu tá|Đại úy|Thượng úy|Trung úy|Thiếu úy)\s+(.+)$/i);
    return {
      uid: makeRowUid('team'),
      cbktId: '',
      capBac: rankMatch ? rankMatch[1] : '',
      hoTen: rankMatch ? rankMatch[2] : left,
      chucVu: dashParts[1] || 'Cán bộ',
      vaiTro,
    };
  });
}

export function parseFacilityRepsText(text: string): FacilityRepRow[] {
  const raw = (text || '').trim();
  if (!raw) return [];
  const lines = raw
    .split(/\n+/)
    .map((l) => l.trim().replace(/^\d+\.\s*/, '').replace(/[;.]$/, '').trim())
    .filter(Boolean);

  return lines.map((line) => {
    const parts = line.split(/\s*[–-]\s*/);
    const first = parts[0] || '';
    const chucVu = parts.slice(1).join(' - ').trim();
    const isBa = /^Bà\s+/i.test(first);
    const isOng = /^Ông\s+/i.test(first);
    const hoTen = first.replace(/^(Ông|Bà)\s+/i, '').trim();
    const danhXung: DanhXung = isBa ? 'Bà' : isOng ? 'Ông' : inferDanhXung(hoTen);
    return {
      uid: makeRowUid('frep'),
      danhXung,
      hoTen,
      chucVu,
    };
  });
}

export function parseCoopAgencyRepsText(text: string): {
  hasCoop: boolean;
  rows: CoopAgencyRepRow[];
} {
  const raw = (text || '').trim();
  if (!raw || /^không(\s+có)?\.?$/i.test(raw)) {
    return { hasCoop: false, rows: [] };
  }
  const lines = raw
    .split(/\n+/)
    .map((l) => l.trim().replace(/^\d+\.\s*/, '').replace(/[;.]$/, '').trim())
    .filter(Boolean);

  const rows: CoopAgencyRepRow[] = lines.map((line) => {
    const parts = line.split(/\s*[–-]\s*/);
    const first = parts[0] || '';
    const isBa = /^Bà\s+/i.test(first);
    const isOng = /^Ông\s+/i.test(first);
    const hoTen = first.replace(/^(Ông|Bà)\s+/i, '').trim();
    const danhXung: DanhXung = isBa ? 'Bà' : isOng ? 'Ông' : inferDanhXung(hoTen);

    if (parts.length >= 3) {
      return {
        uid: makeRowUid('coop'),
        danhXung,
        hoTen,
        chucVu: parts[1] || '',
        donVi: parts.slice(2).join(' - '),
      };
    }
    return {
      uid: makeRowUid('coop'),
      danhXung,
      hoTen,
      chucVu: parts[1] || '',
      donVi: '',
    };
  });

  return { hasCoop: rows.length > 0, rows };
}

export function getSignerFromTeam(rows: TeamMemberRow[], preferRole: InspectionRole = 'Trưởng đoàn') {
  const match =
    rows.find((r) => r.vaiTro === preferRole && r.hoTen.trim()) ||
    rows.find((r) => r.vaiTro === 'Trưởng đoàn' && r.hoTen.trim()) ||
    rows.find((r) => r.hoTen.trim());
  if (!match) return null;
  const chucVuFull = [match.capBac.trim(), match.chucVu.trim()].filter(Boolean).join(' – ');
  return {
    hoTen: match.hoTen.trim(),
    chucVu: chucVuFull ? `${chucVuFull} (${match.vaiTro})` : match.vaiTro,
  };
}
