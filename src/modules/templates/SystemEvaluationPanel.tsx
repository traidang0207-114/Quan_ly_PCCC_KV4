import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FileCheck2,
  History,
  Layers,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  FacilityRecord,
  HangMucCongTrinhRecord,
  KetQuaKTHTRecord,
  ND106ViolationRecord,
  SystemConclusion,
  SystemEvaluationStatus,
  SystemGroupKey,
  TieuChuanPCCCRecord,
} from '../../types/pccc';
import {
  computeSystemOutcome,
  createEmptyEvaluationState,
  evaluateRequiredSystems,
  EvaluatedSystemPlan,
  suggestND106ForSystem,
  SystemEvaluationState,
} from '../../utils/pcccRuleEngine';
import { nowDateTimeVN } from '../../utils/format';

export interface PC03PushPatch {
  fieldUpdates: Record<string, string>;
  defectFieldsToExpand: string[];
  summaryCount: {
    passed: number;
    failed: number;
    unobservable: number;
  };
}

interface SystemEvaluationPanelProps {
  facility: FacilityRecord;
  idBBKT: string;
  currentOfficerName: string;
  rules: TieuChuanPCCCRecord[];
  hangMucList: HangMucCongTrinhRecord[];
  historyList: KetQuaKTHTRecord[];
  nd106List: ND106ViolationRecord[];
  onSaveHistory?: (records: KetQuaKTHTRecord[]) => Promise<void>;
  onSaveHangMuc?: (record: HangMucCongTrinhRecord) => Promise<HangMucCongTrinhRecord>;
  onPushToPC03: (patch: PC03PushPatch) => void;
}

const CONCLUSION_META: Record<SystemConclusion, { label: string; badgeClass: string }> = {
  Dat: { label: 'Đạt', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  KhongDat: { label: 'Không đạt', badgeClass: 'bg-red-100 text-red-800 border-red-200' },
  KhongTheKT: {
    label: 'Không thể KT thực tế',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  DatTheoHoSo: {
    label: 'Đạt theo hồ sơ',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  ChuaDanhGia: {
    label: 'Chưa đánh giá',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function SystemEvaluationPanel({
  facility,
  idBBKT,
  currentOfficerName,
  rules,
  hangMucList,
  historyList,
  nd106List,
  onSaveHistory,
  onSaveHangMuc,
  onPushToPC03,
}: SystemEvaluationPanelProps) {
  const [panelOpen, setPanelOpen] = useState(true);
  const [selectedHangMucId, setSelectedHangMucId] = useState<string>('TONG_THE');
  const [showAddHangMuc, setShowAddHangMuc] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [savingHangMuc, setSavingHangMuc] = useState(false);

  const [newHm, setNewHm] = useState<Partial<HangMucCongTrinhRecord>>({
    'Tên hạng mục': '',
    'Nhóm công năng': 'Nhà sản xuất / Kho',
    'Hạng nguy hiểm cháy': 'C',
    'Bậc chịu lửa': 'III',
    'Số tầng nổi': facility['Số tầng nổi'] || 1,
    'Số tầng hầm': facility['Số tầng hầm'] || 0,
    'Tổng diện tích sàn (m2)': facility['Tổng diện tích sàn m2'] || '',
    'Khối tích (m3)': facility['Khối tích m3'] || '',
  });

  const facilityItems = useMemo(
    () => hangMucList.filter((h) => h.ID_coso === facility.ID_coso),
    [hangMucList, facility.ID_coso]
  );

  const selectedItem = useMemo(
    () =>
      selectedHangMucId === 'TONG_THE'
        ? null
        : facilityItems.find((h) => h.ID_hang_muc === selectedHangMucId) || null,
    [facilityItems, selectedHangMucId]
  );

  const facilityHistory = useMemo(
    () => historyList.filter((h) => h.ID_coso === facility.ID_coso),
    [historyList, facility.ID_coso]
  );

  const plans = useMemo(
    () => evaluateRequiredSystems(facility, rules, selectedItem),
    [facility, rules, selectedItem]
  );

  const [evalStates, setEvalStates] = useState<Record<SystemGroupKey, SystemEvaluationState>>({
    vach_tuong: createEmptyEvaluationState('vach_tuong'),
    bao_chay: createEmptyEvaluationState('bao_chay'),
    sprinkler: createEmptyEvaluationState('sprinkler'),
    chua_chay_bot: createEmptyEvaluationState('chua_chay_bot'),
    chua_chay_khi: createEmptyEvaluationState('chua_chay_khi'),
    thoat_nan: createEmptyEvaluationState('thoat_nan'),
    pt_ban_dau: createEmptyEvaluationState('pt_ban_dau'),
    dien_pccc: createEmptyEvaluationState('dien_pccc'),
    truyen_tin: createEmptyEvaluationState('truyen_tin'),
  });

  const updateState = (
    key: SystemGroupKey,
    updater: (prev: SystemEvaluationState) => SystemEvaluationState
  ) => {
    setEvalStates((prev) => ({
      ...prev,
      [key]: updater(prev[key]),
    }));
  };

  const getEffectiveStatus = (plan: EvaluatedSystemPlan): SystemEvaluationStatus =>
    evalStates[plan.groupKey].statusOverride || plan.defaultStatus;

  const computedList = useMemo(
    () =>
      plans.map((plan) => {
        const st = evalStates[plan.groupKey];
        const status = st.statusOverride || plan.defaultStatus;
        const outcome = computeSystemOutcome(plan, st);
        return { plan, state: st, status, outcome };
      }),
    [plans, evalStates]
  );

  const stats = useMemo(() => {
    const active = computedList.filter((x) => x.status !== 'MienTru');
    return {
      required: active.length,
      exempt: computedList.length - active.length,
      passed: active.filter(
        (x) => x.outcome.finalConclusion === 'Dat' || x.outcome.finalConclusion === 'DatTheoHoSo'
      ).length,
      failed: active.filter((x) => x.outcome.finalConclusion === 'KhongDat').length,
      unobservable: active.filter((x) => x.outcome.finalConclusion === 'KhongTheKT').length,
    };
  }, [computedList]);

  const handleCreateHangMuc = async () => {
    if (!onSaveHangMuc || !newHm['Tên hạng mục']?.trim()) return;
    setSavingHangMuc(true);
    try {
      const created = await onSaveHangMuc({
        ID_hang_muc: '',
        ID_coso: facility.ID_coso,
        'Tên hạng mục': String(newHm['Tên hạng mục'] || '').trim(),
        'Nhóm công năng': String(newHm['Nhóm công năng'] || ''),
        'Loại hạng mục': String(newHm['Loại hạng mục'] || ''),
        'Bậc chịu lửa': String(newHm['Bậc chịu lửa'] || ''),
        'Hạng nguy hiểm cháy': String(newHm['Hạng nguy hiểm cháy'] || ''),
        'Cấp kết cấu': String(newHm['Cấp kết cấu'] || 'S0'),
        'Số tầng nổi': newHm['Số tầng nổi'] || 1,
        'Số tầng hầm': newHm['Số tầng hầm'] || 0,
        'Chiều cao PCCC (m)': newHm['Chiều cao PCCC (m)'] || '',
        'Diện tích sàn/tầng (m2)': newHm['Diện tích sàn/tầng (m2)'] || '',
        'Tổng diện tích sàn (m2)': newHm['Tổng diện tích sàn (m2)'] || '',
        'Khối tích (m3)': newHm['Khối tích (m3)'] || '',
        'Hệ thống nước CC': '',
        'Ghi chú thực tế': '',
      });
      setSelectedHangMucId(created.ID_hang_muc);
      setShowAddHangMuc(false);
      setNewHm((prev) => ({ ...prev, 'Tên hạng mục': '' }));
    } finally {
      setSavingHangMuc(false);
    }
  };

  const handleSaveToHistory = async () => {
    if (!onSaveHistory) return;
    setSavingHistory(true);
    try {
      const nowStr = nowDateTimeVN();
      const targetName = selectedItem
        ? selectedItem['Tên hạng mục']
        : 'Toàn thể công trình (Tầng 1)';
      const records: KetQuaKTHTRecord[] = computedList.map(({ plan, state, status, outcome }) => ({
        ID_danh_gia: '',
        Thoi_gian_KT: nowStr,
        ID_coso: facility.ID_coso,
        Ten_co_so: facility['Tên cơ sở'],
        ID_hang_muc: selectedItem ? selectedItem.ID_hang_muc : 'TONG_THE',
        Ten_hang_muc: targetName,
        ID_BBKT: idBBKT || '',
        Can_bo_KT: currentOfficerName || '',
        Ma_nhom_HT: plan.groupKey,
        Ten_nhom_HT: plan.groupName,
        Trang_thai_bat_buoc: status,
        Ket_luan: status === 'MienTru' ? 'ChuaDanhGia' : outcome.finalConclusion,
        Ly_do_khong_the_KT: state.lyDoKhongTheKT || '',
        Chi_tiet_JSON: JSON.stringify({
          criteria: outcome.criteria,
          thresholds: plan.thresholds,
          ghiChu: state.ghiChuThucTe,
        }),
        Ghi_chu_loi_ND106: state.selectedND106Ids.join(', '),
      }));
      await onSaveHistory(records);
    } finally {
      setSavingHistory(false);
    }
  };

  const handlePush = () => {
    const fieldUpdates: Record<string, string> = {};
    const defectFieldsToExpand: string[] = [];

    computedList.forEach(({ plan, state, status, outcome }) => {
      const isOptional23c =
        plan.pc03ResultField === 'KQ_2_3_c_nuoc' ||
        plan.pc03ResultField === 'KQ_2_3_c_bot' ||
        plan.pc03ResultField === 'KQ_2_3_c_khi';
      if (status === 'MienTru') {
        if (isOptional23c) {
          // Để trống để bản xem trước tự ẩn hệ thống không bắt buộc
          if (!fieldUpdates[plan.pc03ResultField]) {
            fieldUpdates[plan.pc03ResultField] = '';
          }
        } else {
          const prevRes = fieldUpdates[plan.pc03ResultField] || '';
          const msg = `${plan.groupName}: Không thuộc diện bắt buộc lắp đặt theo quy định (${plan.exemptionReason}).`;
          fieldUpdates[plan.pc03ResultField] = prevRes ? `${prevRes}\n${msg}` : msg;
        }
        return;
      }
      if (outcome.pc03SummaryText) {
        const prevRes = fieldUpdates[plan.pc03ResultField] || '';
        fieldUpdates[plan.pc03ResultField] = prevRes
          ? `${prevRes}\n${outcome.pc03SummaryText}`
          : outcome.pc03SummaryText;
      }
      if (outcome.finalConclusion === 'KhongDat') {
        const pickedViolations = nd106List.filter((v) => state.selectedND106Ids.includes(v.ID_loi));
        const violationLine = pickedViolations.length
          ? '\n- Căn cứ xử lý dự kiến: ' +
            pickedViolations
              .map(
                (v) =>
                  `${v['Điều, khoản, điểm']} (${v['Tóm tắt nội dung lỗi']}; Phạt CN: ${v['Mức phạt tối thiểu (VNĐ)']}–${v['Mức phạt tối đa (VNĐ)']}đ)`
              )
              .join('; ')
          : '';
        const prev = fieldUpdates[plan.pc03DefectField] || '';
        fieldUpdates[plan.pc03DefectField] =
          (prev ? `${prev}\n` : '') + outcome.pc03DefectText + violationLine;
        defectFieldsToExpand.push(plan.pc03DefectField);
      }
    });

    onPushToPC03({
      fieldUpdates,
      defectFieldsToExpand: Array.from(new Set(defectFieldsToExpand)),
      summaryCount: {
        passed: stats.passed,
        failed: stats.failed,
        unobservable: stats.unobservable,
      },
    });
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setPanelOpen((v) => !v)}
        className="w-full px-4 py-3 bg-[#0f2942] text-white flex items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <div>
            <div className="text-sm font-bold">
              Đánh giá hệ thống PCCC theo quy định (Tự động lọc Tầng 1 / Tầng 2)
            </div>
            <div className="text-[11px] text-slate-300">
              {stats.required} bắt buộc · {stats.exempt} miễn trừ (ẩn form) · {stats.passed} đạt ·{' '}
              {stats.failed} không đạt · {stats.unobservable} không thể KT thực tế
            </div>
          </div>
        </div>
        {panelOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
      </button>

      {panelOpen && (
        <div className="p-4 space-y-4">
          {/* Tier 1 / Tier 2 selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Layers className="w-4 h-4 text-[#0f2942]" />
              <span className="font-semibold text-slate-700">Phạm vi đánh giá:</span>
              <button
                type="button"
                onClick={() => setSelectedHangMucId('TONG_THE')}
                className={`px-2.5 py-1 rounded-md border font-medium ${
                  selectedHangMucId === 'TONG_THE'
                    ? 'bg-[#0f2942] text-white border-[#0f2942]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 inline mr-1" />
                Tầng 1: Toàn thể công trình
              </button>
              {facilityItems.map((item) => (
                <button
                  key={item.ID_hang_muc}
                  type="button"
                  onClick={() => setSelectedHangMucId(item.ID_hang_muc)}
                  className={`px-2.5 py-1 rounded-md border font-medium ${
                    selectedHangMucId === item.ID_hang_muc
                      ? 'bg-[#0f2942] text-white border-[#0f2942]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {item['Tên hạng mục']}
                </button>
              ))}
              {onSaveHangMuc && (
                <button
                  type="button"
                  onClick={() => setShowAddHangMuc((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-dashed border-sky-400 text-sky-700 hover:bg-sky-50 font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm hạng mục Tầng 2
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <History className="w-3.5 h-3.5" />
                Lịch sử ({facilityHistory.length})
              </button>
            </div>
          </div>

          {/* Add Tier 2 quick form */}
          {showAddHangMuc && (
            <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 space-y-2.5 text-xs">
              <div className="font-semibold text-sky-900">
                Thêm hạng mục công trình riêng (Tầng 2) — bỏ qua nếu áp dụng chung Tầng 1
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input
                  type="text"
                  placeholder="Tên hạng mục (vd: Nhà xưởng A)"
                  value={newHm['Tên hạng mục'] || ''}
                  onChange={(e) => setNewHm((p) => ({ ...p, 'Tên hạng mục': e.target.value }))}
                  className="px-2.5 py-1.5 bg-white border border-sky-300 rounded-md"
                />
                <select
                  value={newHm['Nhóm công năng'] || ''}
                  onChange={(e) => setNewHm((p) => ({ ...p, 'Nhóm công năng': e.target.value }))}
                  className="px-2.5 py-1.5 bg-white border border-sky-300 rounded-md"
                >
                  <option value="Nhà sản xuất / Kho">Nhà sản xuất / Kho</option>
                  <option value="Nhà ở / Chung cư / Nhà trọ">Nhà ở / Chung cư / Nhà trọ</option>
                  <option value="Công cộng / Thương mại / Văn phòng">Công cộng / Thương mại / Văn phòng</option>
                  <option value="Gara / Bãi giữ xe">Gara / Bãi giữ xe</option>
                  <option value="Xăng dầu / Khí đốt">Xăng dầu / Khí đốt</option>
                </select>
                <input
                  type="number"
                  placeholder="Số tầng nổi"
                  value={newHm['Số tầng nổi'] ?? ''}
                  onChange={(e) => setNewHm((p) => ({ ...p, 'Số tầng nổi': e.target.value }))}
                  className="px-2.5 py-1.5 bg-white border border-sky-300 rounded-md"
                />
                <input
                  type="number"
                  placeholder="Khối tích (m³)"
                  value={newHm['Khối tích (m3)'] ?? ''}
                  onChange={(e) => setNewHm((p) => ({ ...p, 'Khối tích (m3)': e.target.value }))}
                  className="px-2.5 py-1.5 bg-white border border-sky-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddHangMuc(false)}
                  className="px-3 py-1 border border-slate-300 rounded-md bg-white text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={savingHangMuc || !newHm['Tên hạng mục']?.trim()}
                  onClick={handleCreateHangMuc}
                  className="px-3 py-1 rounded-md bg-[#0f2942] text-white font-semibold disabled:opacity-50"
                >
                  {savingHangMuc ? 'Đang lưu...' : 'Lưu hạng mục'}
                </button>
              </div>
            </div>
          )}

          {/* Evaluation History Drawer */}
          {showHistory && (
            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
              <div className="font-semibold text-slate-800">
                Lịch sử kiểm tra hệ thống PCCC của cơ sở ({facilityHistory.length} bản ghi)
              </div>
              {facilityHistory.length === 0 ? (
                <div className="text-slate-500 italic">Chưa có lịch sử lưu trong sheet Ket_qua_KT_HT.</div>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                  {facilityHistory.slice(0, 20).map((h) => (
                    <div key={h.ID_danh_gia} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-800">{h.Ten_nhom_HT}</span>{' '}
                        <span className="text-slate-500">({h.Ten_hang_muc})</span>
                        {h.Ly_do_khong_the_KT && (
                          <div className="text-[11px] text-amber-800">Lý do: {h.Ly_do_khong_the_KT}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">{h.Thoi_gian_KT}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                            CONCLUSION_META[h.Ket_luan]?.badgeClass || 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {CONCLUSION_META[h.Ket_luan]?.label || h.Ket_luan}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* System Cards */}
          <div className="space-y-3">
            {computedList.map(({ plan, state, status, outcome }) => {
              const isExempt = status === 'MienTru';
              const suggestedND106 =
                outcome.finalConclusion === 'KhongDat'
                  ? suggestND106ForSystem(plan, nd106List)
                  : [];

              // Nếu không bắt buộc -> ẩn hoàn toàn form đánh giá, chỉ hiện 1 dòng miễn trừ thu gọn
              if (isExempt) {
                return (
                  <div
                    key={plan.groupKey}
                    className="bg-white/70 border border-dashed border-slate-300 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"
                  >
                    <div>
                      <span className="font-semibold text-slate-700">{plan.groupName}</span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                        Không bắt buộc
                      </span>
                      <span className="ml-2 text-slate-500">{plan.exemptionReason}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState(plan.groupKey, (s) => ({ ...s, statusOverride: 'TuTrangBi' }))
                      }
                      className="text-sky-700 hover:underline font-medium whitespace-nowrap"
                    >
                      + Cơ sở tự trang bị (mở đánh giá)
                    </button>
                  </div>
                );
              }

              const meta = CONCLUSION_META[outcome.finalConclusion];
              return (
                <div
                  key={plan.groupKey}
                  className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3 shadow-sm"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0f2942]">{plan.groupName}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">
                          {status === 'TuTrangBi'
                            ? 'Tự trang bị'
                            : status === 'ApDungQCVNCu'
                              ? 'QCVN cũ'
                              : 'Bắt buộc'}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1">
                        <b>Yêu cầu:</b> {plan.thresholds.yeuCauText} —{' '}
                        <span className="italic">{plan.thresholds.canCuPhapLy}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <select
                        value={status}
                        onChange={(e) =>
                          updateState(plan.groupKey, (s) => ({
                            ...s,
                            statusOverride: e.target.value as SystemEvaluationStatus,
                          }))
                        }
                        className="px-2 py-1 border border-slate-300 rounded bg-slate-50 text-slate-700"
                      >
                        <option value="BatBuoc">Bắt buộc</option>
                        <option value="TuTrangBi">Tự trang bị</option>
                        <option value="ApDungQCVNCu">Áp dụng QCVN cũ</option>
                        <option value="MienTru">Miễn trừ (ẩn form)</option>
                      </select>
                    </div>
                  </div>

                  {/* Specific Form Fields per Group */}
                  {plan.groupKey === 'vach_tuong' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Tình trạng bơm & vận hành</span>
                        <select
                          value={state.vachTuong.tinhTrangBom}
                          onChange={(e) =>
                            updateState('vach_tuong', (s) => ({
                              ...s,
                              vachTuong: { ...s.vachTuong, tinhTrangBom: e.target.value as typeof s.vachTuong.tinhTrangBom },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Bình thường">Bình thường</option>
                          <option value="Lỗi/Hỏng">Lỗi/Hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-700">
                            Dung tích bể thực tế (≥ {plan.thresholds.beNuocMinM3} m³)
                          </span>
                          <label className="inline-flex items-center gap-1 text-[11px] text-amber-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(state.vachTuong.beNuocNgamKhongQuanSat)}
                              onChange={(e) =>
                                updateState('vach_tuong', (s) => ({
                                  ...s,
                                  vachTuong: { ...s.vachTuong, beNuocNgamKhongQuanSat: e.target.checked },
                                }))
                              }
                            />
                            Bể ngầm
                          </label>
                        </div>
                        {state.vachTuong.beNuocNgamKhongQuanSat ? (
                          <input
                            type="text"
                            placeholder="Lý do (vd: bể ngầm không có nắp kiểm tra)"
                            value={state.vachTuong.lyDoBeNuoc || ''}
                            onChange={(e) =>
                              updateState('vach_tuong', (s) => ({
                                ...s,
                                vachTuong: { ...s.vachTuong, lyDoBeNuoc: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 border border-amber-300 bg-amber-50 rounded-md"
                          />
                        ) : (
                          <input
                            type="number"
                            step="0.1"
                            placeholder="Nhập số m³ (bỏ trống nếu không đo)"
                            value={state.vachTuong.dungTichBeThucTe || ''}
                            onChange={(e) =>
                              updateState('vach_tuong', (s) => ({
                                ...s,
                                vachTuong: { ...s.vachTuong, dungTichBeThucTe: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-700">
                            Áp suất tĩnh (MPa)
                          </span>
                          <label className="inline-flex items-center gap-1 text-[11px] text-amber-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(state.vachTuong.duongOngNgamKhongQuanSat)}
                              onChange={(e) =>
                                updateState('vach_tuong', (s) => ({
                                  ...s,
                                  vachTuong: { ...s.vachTuong, duongOngNgamKhongQuanSat: e.target.checked },
                                }))
                              }
                            />
                            Ống ngầm
                          </label>
                        </div>
                        {state.vachTuong.duongOngNgamKhongQuanSat ? (
                          <input
                            type="text"
                            placeholder="Lý do (vd: đường ống đi ngầm dưới nền)"
                            value={state.vachTuong.lyDoDuongOng || ''}
                            onChange={(e) =>
                              updateState('vach_tuong', (s) => ({
                                ...s,
                                vachTuong: { ...s.vachTuong, lyDoDuongOng: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 border border-amber-300 bg-amber-50 rounded-md"
                          />
                        ) : (
                          <input
                            type="number"
                            step="0.01"
                            placeholder="vd: 0.35 (bỏ trống nếu không đo)"
                            value={state.vachTuong.apSuatDoDuocMPa || ''}
                            onChange={(e) =>
                              updateState('vach_tuong', (s) => ({
                                ...s,
                                vachTuong: { ...s.vachTuong, apSuatDoDuocMPa: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                          />
                        )}
                      </div>

                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">
                          Số họng/tầng (ước tính ≥ {plan.thresholds.soHongUocTinhMoiTang})
                        </span>
                        <input
                          type="number"
                          placeholder="Nhập số họng thực tế"
                          value={state.vachTuong.soHongThucTe || ''}
                          onChange={(e) =>
                            updateState('vach_tuong', (s) => ({
                              ...s,
                              vachTuong: { ...s.vachTuong, soHongThucTe: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">
                          Chiều cao tia nước đặc (≥ {plan.thresholds.tiaNuocDacMinM} m)
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          placeholder="Nhập số mét thực tế"
                          value={state.vachTuong.tiaNuocDacThucTeM || ''}
                          onChange={(e) =>
                            updateState('vach_tuong', (s) => ({
                              ...s,
                              vachTuong: { ...s.vachTuong, tiaNuocDacThucTeM: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Van, cuộn vòi, lăng phun</span>
                        <select
                          value={state.vachTuong.tinhTrangVanCuonVoi}
                          onChange={(e) =>
                            updateState('vach_tuong', (s) => ({
                              ...s,
                              vachTuong: { ...s.vachTuong, tinhTrangVanCuonVoi: e.target.value as typeof s.vachTuong.tinhTrangVanCuonVoi },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đầy đủ, tốt">Đầy đủ, tốt</option>
                          <option value="Thiếu/Hư hỏng">Thiếu/Hư hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'bao_chay' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Tủ trung tâm</span>
                        <select
                          value={state.baoChay.tuTrungTam}
                          onChange={(e) =>
                            updateState('bao_chay', (s) => ({
                              ...s,
                              baoChay: { ...s.baoChay, tuTrungTam: e.target.value as typeof s.baoChay.tuTrungTam },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Hoạt động bình thường">Hoạt động bình thường</option>
                          <option value="Báo lỗi/Tắt nguồn">Báo lỗi/Tắt nguồn</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Nguồn dự phòng</span>
                        <select
                          value={state.baoChay.nguonDuPhong}
                          onChange={(e) =>
                            updateState('bao_chay', (s) => ({
                              ...s,
                              baoChay: { ...s.baoChay, nguonDuPhong: e.target.value as typeof s.baoChay.nguonDuPhong },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đảm bảo">Đảm bảo</option>
                          <option value="Hỏng/Hết bình">Hỏng/Hết bình</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Đầu báo, nút ấn, chuông</span>
                        <select
                          value={state.baoChay.dauBaoNutAnChuong}
                          onChange={(e) =>
                            updateState('bao_chay', (s) => ({
                              ...s,
                              baoChay: { ...s.baoChay, dauBaoNutAnChuong: e.target.value as typeof s.baoChay.dauBaoNutAnChuong },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đầy đủ, hoạt động tốt">Đầy đủ, hoạt động tốt</option>
                          <option value="Thiếu/Hư hỏng">Thiếu/Hư hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'sprinkler' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Cụm van, bơm tự động</span>
                        <select
                          value={state.sprinkler.cumVanBom}
                          onChange={(e) =>
                            updateState('sprinkler', (s) => ({
                              ...s,
                              sprinkler: { ...s.sprinkler, cumVanBom: e.target.value as typeof s.sprinkler.cumVanBom },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Hoạt động bình thường">Hoạt động bình thường</option>
                          <option value="Lỗi/Khóa van">Lỗi/Khóa van</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Áp lực đường ống</span>
                        <select
                          value={state.sprinkler.apLucOng}
                          onChange={(e) =>
                            updateState('sprinkler', (s) => ({
                              ...s,
                              sprinkler: { ...s.sprinkler, apLucOng: e.target.value as typeof s.sprinkler.apLucOng },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đạt ngưỡng">Đạt ngưỡng</option>
                          <option value="Tụt áp">Tụt áp</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Đầu phun Sprinkler</span>
                        <select
                          value={state.sprinkler.dauPhun}
                          onChange={(e) =>
                            updateState('sprinkler', (s) => ({
                              ...s,
                              sprinkler: { ...s.sprinkler, dauPhun: e.target.value as typeof s.sprinkler.dauPhun },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Thông thoáng, tốt">Thông thoáng, tốt</option>
                          <option value="Bị sơn/Che khuất/Hỏng">Bị sơn/Che khuất/Hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'chua_chay_bot' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Bộ trộn bọt (Foam)</span>
                        <select
                          value={state.chuaChayBot.boTronBot}
                          onChange={(e) =>
                            updateState('chua_chay_bot', (s) => ({
                              ...s,
                              chuaChayBot: { ...s.chuaChayBot, boTronBot: e.target.value as typeof s.chuaChayBot.boTronBot },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Hoạt động bình thường">Hoạt động bình thường</option>
                          <option value="Lỗi/Hỏng">Lỗi/Hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Bồn chứa chất tạo bọt</span>
                        <select
                          value={state.chuaChayBot.bonChuaBot}
                          onChange={(e) =>
                            updateState('chua_chay_bot', (s) => ({
                              ...s,
                              chuaChayBot: { ...s.chuaChayBot, bonChuaBot: e.target.value as typeof s.chuaChayBot.bonChuaBot },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đủ lượng bọt, còn hạn">Đủ lượng bọt, còn hạn</option>
                          <option value="Thiếu/Hết hạn">Thiếu/Hết hạn</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Đầu phun/lăng phun bọt</span>
                        <select
                          value={state.chuaChayBot.dauPhunLangBot}
                          onChange={(e) =>
                            updateState('chua_chay_bot', (s) => ({
                              ...s,
                              chuaChayBot: { ...s.chuaChayBot, dauPhunLangBot: e.target.value as typeof s.chuaChayBot.dauPhunLangBot },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Thông thoáng, tốt">Thông thoáng, tốt</option>
                          <option value="Thiếu/Hư hỏng">Thiếu/Hư hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'chua_chay_khi' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Cụm bình khí</span>
                        <select
                          value={state.chuaChayKhi.cumBinhKhi}
                          onChange={(e) =>
                            updateState('chua_chay_khi', (s) => ({
                              ...s,
                              chuaChayKhi: { ...s.chuaChayKhi, cumBinhKhi: e.target.value as typeof s.chuaChayKhi.cumBinhKhi },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đủ áp suất, niêm phong tốt">Đủ áp suất, niêm phong tốt</option>
                          <option value="Tụt áp/Thiếu bình">Tụt áp/Thiếu bình</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Hệ thống điều khiển xả khí</span>
                        <select
                          value={state.chuaChayKhi.heThongDieuKhien}
                          onChange={(e) =>
                            updateState('chua_chay_khi', (s) => ({
                              ...s,
                              chuaChayKhi: { ...s.chuaChayKhi, heThongDieuKhien: e.target.value as typeof s.chuaChayKhi.heThongDieuKhien },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Hoạt động bình thường">Hoạt động bình thường</option>
                          <option value="Báo lỗi/Hỏng">Báo lỗi/Hỏng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Độ kín không gian bảo vệ</span>
                        <select
                          value={state.chuaChayKhi.doKinKhongGian}
                          onChange={(e) =>
                            updateState('chua_chay_khi', (s) => ({
                              ...s,
                              chuaChayKhi: { ...s.chuaChayKhi, doKinKhongGian: e.target.value as typeof s.chuaChayKhi.doKinKhongGian },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đảm bảo kín, an toàn">Đảm bảo kín, an toàn</option>
                          <option value="Hở/Chưa đảm bảo">Hở/Chưa đảm bảo</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'thoat_nan' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">
                          Số lối thoát nạn (≥ {plan.thresholds.soLoiThoatNanMin})
                        </span>
                        <input
                          type="number"
                          placeholder="Nhập số lối thực tế"
                          value={state.thoatNan.soLoiThucTe || ''}
                          onChange={(e) =>
                            updateState('thoat_nan', (s) => ({
                              ...s,
                              thoatNan: { ...s.thoatNan, soLoiThucTe: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Tình trạng lối thoát nạn</span>
                        <select
                          value={state.thoatNan.tinhTrangLoi}
                          onChange={(e) =>
                            updateState('thoat_nan', (s) => ({
                              ...s,
                              thoatNan: { ...s.thoatNan, tinhTrangLoi: e.target.value as typeof s.thoatNan.tinhTrangLoi },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Thông thoáng, mở dễ">Thông thoáng, mở dễ</option>
                          <option value="Bị khóa/Chặn đồ">Bị khóa/Chặn đồ</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Đèn Exit & chiếu sáng sự cố</span>
                        <select
                          value={state.thoatNan.denExitSuCo}
                          onChange={(e) =>
                            updateState('thoat_nan', (s) => ({
                              ...s,
                              thoatNan: { ...s.thoatNan, denExitSuCo: e.target.value as typeof s.thoatNan.denExitSuCo },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Sáng đủ khi cắt điện">Sáng đủ khi cắt điện</option>
                          <option value="Thiếu/Cháy bóng/Hỏng pin">Thiếu/Cháy bóng/Hỏng pin</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'pt_ban_dau' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">
                          Số bình chữa cháy (ước tính ≥ {plan.thresholds.soBinhCCMin})
                        </span>
                        <input
                          type="number"
                          placeholder="Nhập số lượng bình thực tế"
                          value={state.ptBanDau.soBinhThucTe || ''}
                          onChange={(e) =>
                            updateState('pt_ban_dau', (s) => ({
                              ...s,
                              ptBanDau: { ...s.ptBanDau, soBinhThucTe: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Hạn sử dụng & áp suất</span>
                        <select
                          value={state.ptBanDau.hanSuDungApSuat}
                          onChange={(e) =>
                            updateState('pt_ban_dau', (s) => ({
                              ...s,
                              ptBanDau: { ...s.ptBanDau, hanSuDungApSuat: e.target.value as typeof s.ptBanDau.hanSuDungApSuat },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Còn hạn, kim xanh">Còn hạn, kim xanh</option>
                          <option value="Hết hạn/Tụt áp/Thiếu">Hết hạn/Tụt áp/Thiếu</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Vị trí bố trí</span>
                        <select
                          value={state.ptBanDau.boTriViTri}
                          onChange={(e) =>
                            updateState('pt_ban_dau', (s) => ({
                              ...s,
                              ptBanDau: { ...s.ptBanDau, boTriViTri: e.target.value as typeof s.ptBanDau.boTriViTri },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Dễ thấy, dễ lấy">Dễ thấy, dễ lấy</option>
                          <option value="Bị che khuất/Khó lấy">Bị che khuất/Khó lấy</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'dien_pccc' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Nguồn điện ưu tiên</span>
                        <select
                          value={state.dienPccc.nguonUuTien}
                          onChange={(e) =>
                            updateState('dien_pccc', (s) => ({
                              ...s,
                              dienPccc: { ...s.dienPccc, nguonUuTien: e.target.value as typeof s.dienPccc.nguonUuTien },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đủ ≥ 02 nguồn">Đủ ≥ 02 nguồn</option>
                          <option value="Chỉ 01 nguồn/Thiếu">Chỉ 01 nguồn/Thiếu</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Chuyển mạch & liên động</span>
                        <select
                          value={state.dienPccc.chuyenMachTuDong}
                          onChange={(e) =>
                            updateState('dien_pccc', (s) => ({
                              ...s,
                              dienPccc: { ...s.dienPccc, chuyenMachTuDong: e.target.value as typeof s.dienPccc.chuyenMachTuDong },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Tự động/Liên động tốt">Tự động/Liên động tốt</option>
                          <option value="Lỗi/Không tự chuyển">Lỗi/Không tự chuyển</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Cấp điện bơm chữa cháy</span>
                        <select
                          value={state.dienPccc.capDienBomPccc}
                          onChange={(e) =>
                            updateState('dien_pccc', (s) => ({
                              ...s,
                              dienPccc: { ...s.dienPccc, capDienBomPccc: e.target.value as typeof s.dienPccc.capDienBomPccc },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Cấp đủ điện dự phòng">Cấp đủ điện dự phòng</option>
                          <option value="Không cấp điện bơm">Không cấp điện bơm</option>
                          <option value="Không áp dụng">Không áp dụng</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {plan.groupKey === 'truyen_tin' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Thiết bị truyền tin báo cháy</span>
                        <select
                          value={state.truyenTin.thietBiTruyenTin}
                          onChange={(e) =>
                            updateState('truyen_tin', (s) => ({
                              ...s,
                              truyenTin: { ...s.truyenTin, thietBiTruyenTin: e.target.value as typeof s.truyenTin.thietBiTruyenTin },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đã lắp đặt, hoạt động">Đã lắp đặt, hoạt động</option>
                          <option value="Chưa lắp (lộ trình 01/7/2027)">Chưa lắp (lộ trình 01/7/2027)</option>
                          <option value="Hư hỏng/Mất kết nối">Hư hỏng/Mất kết nối</option>
                          <option value="Không kiểm tra được">Không kiểm tra được</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Niêm yết quy trình vận hành</span>
                        <select
                          value={state.truyenTin.quyTrinhVanHanh}
                          onChange={(e) =>
                            updateState('truyen_tin', (s) => ({
                              ...s,
                              truyenTin: { ...s.truyenTin, quyTrinhVanHanh: e.target.value as typeof s.truyenTin.quyTrinhVanHanh },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đã niêm yết">Đã niêm yết</option>
                          <option value="Chưa niêm yết">Chưa niêm yết</option>
                          <option value="Không áp dụng">Không áp dụng</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-slate-700">Khai báo CSDL PCCC&amp;CNCH</span>
                        <select
                          value={state.truyenTin.khaiBaoCSDL}
                          onChange={(e) =>
                            updateState('truyen_tin', (s) => ({
                              ...s,
                              truyenTin: { ...s.truyenTin, khaiBaoCSDL: e.target.value as typeof s.truyenTin.khaiBaoCSDL },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                        >
                          <option value="">-- Chọn --</option>
                          <option value="Đã khai báo đầy đủ">Đã khai báo đầy đủ</option>
                          <option value="Chưa đầy đủ/Chậm cập nhật">Chưa đầy đủ/Chậm cập nhật</option>
                          <option value="Chưa khai báo">Chưa khai báo</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {/* Override cho hạng mục ngầm / không quan sát được thực tế */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 font-medium">Chốt nhanh kết luận:</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateState(plan.groupKey, (s) => ({
                          ...s,
                          manualConclusion: s.manualConclusion === 'DatTheoHoSo' ? undefined : 'DatTheoHoSo',
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border ${
                        state.manualConclusion === 'DatTheoHoSo'
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-sky-700 border-sky-200 hover:bg-sky-50'
                      }`}
                    >
                      <FileCheck2 className="w-3 h-3" />
                      Đạt theo hồ sơ / hiện trạng
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState(plan.groupKey, (s) => ({
                          ...s,
                          manualConclusion: s.manualConclusion === 'KhongTheKT' ? undefined : 'KhongTheKT',
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border ${
                        state.manualConclusion === 'KhongTheKT'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      <EyeOff className="w-3 h-3" />
                      Không thể KT thực tế (ngầm/khuất)
                    </button>
                    {state.manualConclusion === 'KhongTheKT' && (
                      <input
                        type="text"
                        placeholder="Tự nhập lý do (vd: đường ống ngầm dưới sàn, bể nước âm)..."
                        value={state.lyDoKhongTheKT}
                        onChange={(e) =>
                          updateState(plan.groupKey, (s) => ({ ...s, lyDoKhongTheKT: e.target.value }))
                        }
                        className="flex-1 min-w-[220px] px-2.5 py-1 border border-amber-300 bg-amber-50 rounded"
                      />
                    )}
                  </div>

                  {/* Cảnh báo sai lệch & Gợi ý lỗi NĐ106 */}
                  {outcome.criteria.some((c) => c.gapText) && (
                    <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2 text-xs text-red-800 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                      <div>
                        <b>Chênh lệch so với tiêu chuẩn:</b>{' '}
                        {outcome.criteria
                          .filter((c) => c.gapText)
                          .map((c) => `${c.label} (${c.gapText})`)
                          .join(' · ')}
                      </div>
                    </div>
                  )}

                  {suggestedND106.length > 0 && (
                    <div className="bg-red-50/70 border border-red-200 rounded-md p-2.5 space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-red-800">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Gợi ý điều khoản xử phạt NĐ 106/2025 (chọn để đưa kèm vào biên bản):
                      </div>
                      <div className="space-y-1">
                        {suggestedND106.map((v) => {
                          const checked = state.selectedND106Ids.includes(v.ID_loi);
                          return (
                            <label
                              key={v.ID_loi}
                              className="flex items-start gap-2 p-1.5 rounded bg-white border border-red-100 cursor-pointer hover:border-red-300"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  updateState(plan.groupKey, (s) => ({
                                    ...s,
                                    selectedND106Ids: checked
                                      ? s.selectedND106Ids.filter((id) => id !== v.ID_loi)
                                      : [...s.selectedND106Ids, v.ID_loi],
                                  }))
                                }
                                className="mt-0.5"
                              />
                              <div>
                                <span className="font-semibold text-slate-900">{v['Điều, khoản, điểm']}</span>
                                {' — '}
                                <span className="text-slate-700">{v['Tóm tắt nội dung lỗi']}</span>
                                <span className="ml-2 text-[11px] text-red-700 font-medium">
                                  (CN: {v['Mức phạt tối thiểu (VNĐ)']}–{v['Mức phạt tối đa (VNĐ)']}đ |{' '}
                                  {v['Thẩm quyền xử phạt (Công an nhân dân)']})
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            {onSaveHistory && (
              <button
                type="button"
                disabled={savingHistory}
                onClick={handleSaveToHistory}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {savingHistory ? 'Đang lưu lịch sử...' : 'Lưu lịch sử KT (Ket_qua_KT_HT)'}
              </button>
            )}
            <button
              type="button"
              onClick={handlePush}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              Đưa kết quả vào Biên bản PC03
            </button>
          </div>
        </div>
      )}
    </div>
  );
}