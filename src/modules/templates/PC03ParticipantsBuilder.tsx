import React from 'react';
import { Building2, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { CBKTRecord, TenPhuong } from '../../types/pccc';
import {
  CoopAgencyRepRow,
  DanhXung,
  FacilityRepRow,
  InspectionRole,
  makeRowUid,
  TeamMemberRow,
} from './pc03StructuredHelpers';

interface PC03ParticipantsBuilderProps {
  cbktList: CBKTRecord[];
  facilityWard?: TenPhuong;
  // 1. Thành phần đoàn kiểm tra
  teamRows: TeamMemberRow[];
  teamPreviewText: string;
  onSelectWardPreset: (ward: TenPhuong) => void;
  onChangeTeamRows: (rows: TeamMemberRow[]) => void;
  // 2. Đại diện cơ sở
  facilityRepRows: FacilityRepRow[];
  facilityRepPreviewText: string;
  isAuthorizedWork: boolean;
  vanBanUyQuyen: string;
  onChangeFacilityRepRows: (rows: FacilityRepRow[]) => void;
  onToggleAuthorizedWork: (checked: boolean) => void;
  onChangeVanBanUyQuyen: (val: string) => void;
  // 3. Đại diện cơ quan phối hợp
  hasCoopAgency: boolean;
  coopRows: CoopAgencyRepRow[];
  coopPreviewText: string;
  onToggleCoopAgency: (hasCoop: boolean) => void;
  onChangeCoopRows: (rows: CoopAgencyRepRow[]) => void;
}

const WARDS: TenPhuong[] = ['Vĩnh Hội', 'Khánh Hội', 'Xóm Chiếu'];
const QUICK_COOP_UNITS = [
  'UBND P. Vĩnh Hội',
  'UBND P. Khánh Hội',
  'UBND P. Xóm Chiếu',
  'Công an phường',
];

export function PC03ParticipantsBuilder({
  cbktList,
  facilityWard,
  teamRows,
  teamPreviewText,
  onSelectWardPreset,
  onChangeTeamRows,
  facilityRepRows,
  facilityRepPreviewText,
  isAuthorizedWork,
  vanBanUyQuyen,
  onChangeFacilityRepRows,
  onToggleAuthorizedWork,
  onChangeVanBanUyQuyen,
  hasCoopAgency,
  coopRows,
  coopPreviewText,
  onToggleCoopAgency,
  onChangeCoopRows,
}: PC03ParticipantsBuilderProps) {
  // Team repeater handlers
  const handleAddTeamMember = () => {
    const usedIds = new Set(teamRows.map((r) => r.cbktId));
    const nextOfficer = cbktList.find((c) => !usedIds.has(c.ID_CBKT)) || cbktList[0];
    onChangeTeamRows([
      ...teamRows,
      {
        uid: makeRowUid('team'),
        cbktId: nextOfficer?.ID_CBKT || '',
        capBac: nextOfficer?.['Cấp bậc'] || '',
        hoTen: nextOfficer?.['Họ tên'] || nextOfficer?.['Tên CBKT'] || '',
        chucVu: nextOfficer?.['Chức vụ'] || 'Cán bộ',
        vaiTro: teamRows.length === 0 ? 'Trưởng đoàn' : 'Thành viên',
      },
    ]);
  };

  const handleSelectOfficer = (uid: string, cbktId: string) => {
    const officer = cbktList.find((c) => c.ID_CBKT === cbktId);
    onChangeTeamRows(
      teamRows.map((r) =>
        r.uid === uid
          ? {
              ...r,
              cbktId,
              capBac: officer?.['Cấp bậc'] || '',
              hoTen: officer?.['Họ tên'] || officer?.['Tên CBKT'] || '',
              chucVu: officer?.['Chức vụ'] || 'Cán bộ',
            }
          : r
      )
    );
  };

  const handleChangeRole = (uid: string, vaiTro: InspectionRole) => {
    onChangeTeamRows(teamRows.map((r) => (r.uid === uid ? { ...r, vaiTro } : r)));
  };

  const handleRemoveTeamMember = (uid: string) => {
    onChangeTeamRows(teamRows.filter((r) => r.uid !== uid));
  };

  // Facility rep repeater handlers
  const handleAddFacilityRep = () => {
    onChangeFacilityRepRows([
      ...facilityRepRows,
      {
        uid: makeRowUid('frep'),
        danhXung: 'Ông',
        hoTen: '',
        chucVu: '',
      },
    ]);
  };

  const handleUpdateFacilityRep = <K extends keyof FacilityRepRow>(
    uid: string,
    key: K,
    value: FacilityRepRow[K]
  ) => {
    onChangeFacilityRepRows(
      facilityRepRows.map((r) => (r.uid === uid ? { ...r, [key]: value } : r))
    );
  };

  const handleRemoveFacilityRep = (uid: string) => {
    onChangeFacilityRepRows(facilityRepRows.filter((r) => r.uid !== uid));
  };

  // Coop agency repeater handlers
  const handleAddCoopRow = (prefillUnit = '') => {
    onChangeCoopRows([
      ...coopRows,
      {
        uid: makeRowUid('coop'),
        danhXung: 'Ông',
        hoTen: '',
        chucVu: prefillUnit.startsWith('UBND')
          ? 'Công chức'
          : prefillUnit.startsWith('Công an')
            ? 'Cán bộ'
            : '',
        donVi: prefillUnit,
      },
    ]);
  };

  const handleUpdateCoopRow = <K extends keyof CoopAgencyRepRow>(
    uid: string,
    key: K,
    value: CoopAgencyRepRow[K]
  ) => {
    onChangeCoopRows(coopRows.map((r) => (r.uid === uid ? { ...r, [key]: value } : r)));
  };

  const handleRemoveCoopRow = (uid: string) => {
    onChangeCoopRows(coopRows.filter((r) => r.uid !== uid));
  };

  const applyQuickCoopUnit = (unitLabel: string) => {
    const resolvedUnit =
      unitLabel === 'Công an phường' && facilityWard ? `Công an P. ${facilityWard}` : unitLabel;

    if (coopRows.length === 0) {
      handleAddCoopRow(resolvedUnit);
      return;
    }

    // Fill the last row if its unit is empty, else update the last row's unit or append if filled
    const emptyIdx = coopRows.findIndex((r) => !r.donVi.trim());
    if (emptyIdx >= 0) {
      const target = coopRows[emptyIdx];
      handleUpdateCoopRow(target.uid, 'donVi', resolvedUnit);
    } else {
      handleAddCoopRow(resolvedUnit);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. THÀNH PHẦN ĐOÀN KIỂM TRA */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Users className="w-4 h-4 text-[#0f2942] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#0f2942]">
                Thành phần Đoàn kiểm tra (Thanh_phan_doan_KT)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chọn nhanh theo phường phụ trách hoặc tùy chỉnh cán bộ từ danh mục CBKT. Tự động
                điền người ký Trưởng đoàn.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddTeamMember}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm cán bộ</span>
          </button>
        </div>

        {/* Ward Quick-Select Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Đoàn kiểm tra theo phường:</span>
          {WARDS.map((ward) => {
            const isSuggested = facilityWard === ward;
            return (
              <button
                key={ward}
                type="button"
                onClick={() => onSelectWardPreset(ward)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  isSuggested
                    ? 'bg-[#dc2626] text-white border-[#dc2626] hover:bg-[#b91c1c]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#0f2942] hover:text-[#0f2942]'
                }`}
              >
                {isSuggested ? `Đoàn P. ${ward} (Gợi ý)` : `Đoàn P. ${ward}`}
              </button>
            );
          })}
        </div>

        {/* Dynamic Repeater */}
        {teamRows.length === 0 ? (
          <div className="text-xs text-slate-500 bg-white border border-dashed border-slate-300 rounded-lg p-4 text-center">
            Chưa có cán bộ nào trong đoàn kiểm tra. Chọn nút <strong>Đoàn theo phường</strong> ở
            trên hoặc bấm <strong>Thêm cán bộ</strong>.
          </div>
        ) : (
          <div className="space-y-2">
            {teamRows.map((row, idx) => (
              <div
                key={row.uid}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center bg-white border border-slate-200 rounded-lg p-2.5"
              >
                <div className="md:col-span-6 flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-400 w-5 text-center shrink-0">
                    {idx + 1}.
                  </span>
                  <select
                    value={row.cbktId}
                    onChange={(e) => handleSelectOfficer(row.uid, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  >
                    <option value="">
                      {row.hoTen
                        ? `Đ/c ${[row.capBac, row.hoTen].filter(Boolean).join(' ')} (Tùy chỉnh)`
                        : '-- Chọn cán bộ từ danh mục CBKT --'}
                    </option>
                    {cbktList.map((cb) => {
                      const label = `Đ/c ${[cb['Cấp bậc'], cb['Họ tên'] || cb['Tên CBKT']]
                        .filter(Boolean)
                        .join(' ')} — ${cb['Chức vụ'] || 'Cán bộ'}`;
                      return (
                        <option key={cb.ID_CBKT} value={cb.ID_CBKT}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="md:col-span-2 text-xs text-slate-500 truncate px-1">
                  {row.chucVu || '—'}
                </div>

                <div className="md:col-span-3">
                  <select
                    value={row.vaiTro}
                    onChange={(e) => handleChangeRole(row.uid, e.target.value as InspectionRole)}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  >
                    <option value="Trưởng đoàn">Trưởng đoàn</option>
                    <option value="Phó Trưởng đoàn">Phó Trưởng đoàn</option>
                    <option value="Thành viên">Thành viên</option>
                  </select>
                </div>

                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveTeamMember(row.uid)}
                    className="p-1.5 text-slate-400 hover:text-[#dc2626] hover:bg-red-50 rounded-lg transition-colors"
                    title="Xóa cán bộ khỏi đoàn"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Administrative Preview */}
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] font-semibold text-slate-500 mb-1">
            Xem trước chuỗi chuẩn hành chính lưu vào Thanh_phan_doan_KT:
          </p>
          <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
            {teamPreviewText || '— Chưa có thành viên —'}
          </pre>
        </div>
      </div>

      {/* 2. ĐẠI DIỆN CƠ SỞ */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-[#0f2942] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#0f2942]">
                Đại diện cơ sở (Dai_dien_co_so)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tự điền sẵn dòng 1 từ người đứng đầu cơ sở trong DS_coso và đồng bộ sang
                Ho_ten_DD_co_so.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddFacilityRep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm người đại diện</span>
          </button>
        </div>

        {facilityRepRows.length === 0 ? (
          <div className="text-xs text-slate-500 bg-white border border-dashed border-slate-300 rounded-lg p-3.5 text-center">
            Chọn cơ sở ở trên để tự điền đại diện pháp luật hoặc bấm <strong>Thêm người đại diện</strong>.
          </div>
        ) : (
          <div className="space-y-2">
            {facilityRepRows.map((row, idx) => (
              <div
                key={row.uid}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-lg p-2.5"
              >
                <div className="sm:col-span-2 flex items-center gap-1.5">
                  <span className="text-xs font-mono font-semibold text-slate-400 w-5 text-center shrink-0">
                    {idx + 1}.
                  </span>
                  <select
                    value={row.danhXung}
                    onChange={(e) =>
                      handleUpdateFacilityRep(row.uid, 'danhXung', e.target.value as DanhXung)
                    }
                    className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Ông">Ông</option>
                    <option value="Bà">Bà</option>
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <input
                    type="text"
                    value={row.hoTen}
                    onChange={(e) => handleUpdateFacilityRep(row.uid, 'hoTen', e.target.value)}
                    placeholder="Họ và tên đại diện cơ sở"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={row.chucVu}
                    onChange={(e) => handleUpdateFacilityRep(row.uid, 'chucVu', e.target.value)}
                    placeholder="Chức vụ (Giám đốc / Trưởng BQL...)"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveFacilityRep(row.uid)}
                    className="p-1.5 text-slate-400 hover:text-[#dc2626] hover:bg-red-50 rounded-lg"
                    title="Xóa dòng"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Authorization Checkbox */}
        <div className="pt-1 space-y-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAuthorizedWork}
              onChange={(e) => onToggleAuthorizedWork(e.target.checked)}
              className="rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942]"
            />
            <span>Làm việc qua ủy quyền</span>
          </label>

          {isAuthorizedWork && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Văn bản ủy quyền (Van_ban_uy_quyen)
              </label>
              <input
                type="text"
                value={vanBanUyQuyen}
                onChange={(e) => onChangeVanBanUyQuyen(e.target.value)}
                placeholder="Ví dụ: Giấy ủy quyền số 12/GUQ ngày 05/01/2026 của Giám đốc Công ty..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
              />
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] font-semibold text-slate-500 mb-1">
            Xem trước chuỗi lưu vào Dai_dien_co_so:
          </p>
          <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
            {facilityRepPreviewText || '— Chưa nhập đại diện cơ sở —'}
          </pre>
        </div>
      </div>

      {/* 3. ĐẠI DIỆN CƠ QUAN PHỐI HỢP */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Building2 className="w-4 h-4 text-[#0f2942] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#0f2942]">
                Đại diện cơ quan phối hợp (Dai_dien_co_quan_phoi_hop)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tự ghép chuỗi hành chính và điền đại diện đầu tiên vào Ho_ten_DD_don_vi_lien_quan.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onToggleCoopAgency(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                !hasCoopAgency
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Không có cơ quan phối hợp
            </button>
            <button
              type="button"
              onClick={() => onToggleCoopAgency(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                hasCoopAgency
                  ? 'bg-[#0f2942] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Có cơ quan phối hợp
            </button>
          </div>
        </div>

        {hasCoopAgency && (
          <>
            {/* Quick unit chips */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-600">Chọn nhanh đơn vị:</span>
                {QUICK_COOP_UNITS.map((u) => {
                  const matchesWard = facilityWard && u.includes(facilityWard);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => applyQuickCoopUnit(u)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        matchesWard
                          ? 'bg-[#0f2942] text-white border-[#0f2942]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-[#0f2942]'
                      }`}
                    >
                      + {u === 'Công an phường' && facilityWard ? `Công an P. ${facilityWard}` : u}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleAddCoopRow('')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm đại diện phối hợp</span>
              </button>
            </div>

            {coopRows.length === 0 ? (
              <div className="text-xs text-slate-500 bg-white border border-dashed border-slate-300 rounded-lg p-3.5 text-center">
                Bấm chọn nhanh đơn vị ở trên hoặc <strong>Thêm đại diện phối hợp</strong>.
              </div>
            ) : (
              <div className="space-y-2">
                {coopRows.map((row, idx) => (
                  <div
                    key={row.uid}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-lg p-2.5"
                  >
                    <div className="md:col-span-2 flex items-center gap-1.5">
                      <span className="text-xs font-mono font-semibold text-slate-400 w-5 text-center shrink-0">
                        {idx + 1}.
                      </span>
                      <select
                        value={row.danhXung}
                        onChange={(e) =>
                          handleUpdateCoopRow(row.uid, 'danhXung', e.target.value as DanhXung)
                        }
                        className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-lg"
                      >
                        <option value="Ông">Ông</option>
                        <option value="Bà">Bà</option>
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={row.hoTen}
                        onChange={(e) => handleUpdateCoopRow(row.uid, 'hoTen', e.target.value)}
                        placeholder="Họ và tên"
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={row.chucVu}
                        onChange={(e) => handleUpdateCoopRow(row.uid, 'chucVu', e.target.value)}
                        placeholder="Chức vụ (Công chức / Cán bộ)"
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={row.donVi}
                        onChange={(e) => handleUpdateCoopRow(row.uid, 'donVi', e.target.value)}
                        placeholder="Đơn vị công tác"
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveCoopRow(row.uid)}
                        className="p-1.5 text-slate-400 hover:text-[#dc2626] hover:bg-red-50 rounded-lg"
                        title="Xóa dòng"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] font-semibold text-slate-500 mb-1">
                Xem trước chuỗi lưu vào Dai_dien_co_quan_phoi_hop:
              </p>
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                {coopPreviewText || '— Chưa nhập đại diện phối hợp —'}
              </pre>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
