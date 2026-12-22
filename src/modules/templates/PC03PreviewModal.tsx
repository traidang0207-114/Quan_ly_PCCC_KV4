import React from 'react';
import { Printer, X } from 'lucide-react';
import { PC03_SECTION_21_ITEMS } from '../../config/templates/pc03';
import { PC03Record } from '../../types/pccc';

interface PC03PreviewModalProps {
  open: boolean;
  record: PC03Record;
  onClose: () => void;
}

export function PC03PreviewModal({ open, record, onClose }: PC03PreviewModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0f2942] text-white flex items-center justify-between shrink-0 no-print">
          <div>
            <h3 className="text-sm font-bold">
              Xem trước văn bản · Biên bản kiểm tra PCCC (Mẫu PC03)
            </h3>
            <p className="text-xs text-slate-300 mt-0.5 font-mono">
              {record.ID_BBKT || 'Bản nháp mới'} · {record.Ten_co_so || 'Chưa chọn cơ sở'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In xem trước</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Đóng xem trước"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable official document view */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-slate-100">
          <article className="max-w-3xl mx-auto bg-white border border-slate-300 shadow-xs p-8 sm:p-12 text-slate-900 text-sm leading-relaxed space-y-5 font-serif">
            {/* National Header */}
            <div className="grid grid-cols-12 gap-4 text-center">
              <div className="col-span-5">
                <p className="text-xs font-semibold">CÔNG AN TP. HỒ CHÍ MINH</p>
                <p className="text-xs font-bold">PHÒNG PC07 · ĐỘI CC&amp;CNCH KV4</p>
                <div className="w-24 h-px bg-slate-800 mx-auto mt-1" />
              </div>
              <div className="col-span-7">
                <p className="text-xs font-bold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
                <p className="text-xs font-bold">Độc lập - Tự do - Hạnh phúc</p>
                <div className="w-36 h-px bg-slate-800 mx-auto mt-1" />
                <p className="text-[11px] italic text-right mt-1">Mẫu số PC03</p>
              </div>
            </div>

            <div className="text-center pt-2">
              <h1 className="text-base font-bold">
                BIÊN BẢN KIỂM TRA VỀ PHÒNG CHÁY, CHỮA CHÁY VÀ CỨU NẠN, CỨU HỘ
              </h1>
              <p className="text-xs italic mt-1">
                Hồi {record.Gio_KT || '...'} giờ {record.Phut_KT || '...'} phút, ngày{' '}
                {record.Ngay_KT || '...'} tháng {record.Thang_KT || '...'} năm{' '}
                {record.Nam_KT || '...'}
              </p>
            </div>

            {/* Section I */}
            <div className="space-y-1.5">
              <p>
                <strong>Tại cơ sở:</strong> {record.Ten_co_so || '................................'}
              </p>
              <p>
                <strong>Địa chỉ:</strong> {record.Dia_chi_co_so || '................................'}
              </p>
              <p>
                <strong>Căn cứ kế hoạch:</strong> {record.Can_cu_ke_hoach || '—'}
              </p>
              <p>
                <strong>Thông báo kiểm tra:</strong> {record.Thong_bao_kiem_tra || '—'}
              </p>
              <p className="whitespace-pre-line">
                <strong>1. Thành phần đoàn kiểm tra:</strong>
                {'\n'}
                {record.Thanh_phan_doan_KT || '—'}
              </p>
              <p className="whitespace-pre-line">
                <strong>2. Đại diện cơ quan phối hợp:</strong>
                {record.Dai_dien_co_quan_phoi_hop &&
                record.Dai_dien_co_quan_phoi_hop.includes('\n')
                  ? `\n${record.Dai_dien_co_quan_phoi_hop}`
                  : ` ${record.Dai_dien_co_quan_phoi_hop || 'Không có'}`}
              </p>
              <p className="whitespace-pre-line">
                <strong>3. Đại diện cơ sở:</strong>
                {record.Dai_dien_co_so && record.Dai_dien_co_so.includes('\n')
                  ? `\n${record.Dai_dien_co_so}`
                  : ` ${record.Dai_dien_co_so || '—'}`}
                {record.Van_ban_uy_quyen ? `\n(Văn bản ủy quyền: ${record.Van_ban_uy_quyen})` : ''}
              </p>
            </div>

            {/* Section 1: Thông tin cơ sở */}
            <div className="space-y-1.5 pt-2">
              <h2 className="font-bold">I. TÌNH HÌNH ĐẶC ĐIỂM CƠ SỞ</h2>
              <p>
                - Lĩnh vực, phân loại cơ sở: {record.Linh_vuc_phan_loai || '—'} (
                {record.Nhom_co_so_PL2 || '—'}).
              </p>
              <p>- Thời gian hoạt động: {record.Thoi_gian_hoat_dong || '—'}.</p>
              <p>- Thông tin pháp lý doanh nghiệp: {record.Thong_tin_phap_ly_DN || '—'}.</p>
              <p>- Số người thường xuyên có mặt: {record.So_nguoi_thuong_xuyen || '—'}.</p>
              <p>- Quy mô xây dựng: {record.Quy_mo_xay_dung || '—'}.</p>
              <p>- Thẩm duyệt, nghiệm thu PCCC: {record.Tham_duyet_nghiem_thu_PCCC || '—'}.</p>
              <p>- Thay đổi so với thiết kế: {record.Thay_doi_so_voi_thiet_ke || '—'}.</p>
              <p>- Việc thực hiện kiến nghị cũ: {record.Thuc_hien_kien_nghi_cu || '—'}.</p>
            </div>

            {/* Section 2 */}
            <div className="space-y-2 pt-2">
              <h2 className="font-bold">II. NỘI DUNG VÀ KẾT QUẢ KIỂM TRA</h2>
              <h3 className="font-bold">2.1. Kiểm tra điều kiện an toàn về PCCC và CNCH</h3>
              {PC03_SECTION_21_ITEMS.map((item) => {
                const kqVal = String(record[item.kqKey] || '').trim();
                const ttVal = String(record[item.tonTaiKey] || '').trim();
                const extraVal = item.extraKey ? String(record[item.extraKey] || '').trim() : '';

                return (
                  <div key={item.code} className="pl-3 space-y-0.5">
                    <p>
                      <strong>{item.code})</strong> {item.title}:{' '}
                      <span>{kqVal || 'Chưa ghi nhận'}</span>
                    </p>
                    {extraVal && (
                      <p className="pl-3 text-slate-700">
                        <em>Trang bị Đội PCCC cơ sở:</em> {extraVal}
                      </p>
                    )}
                    {ttVal && (
                      <p className="pl-3 text-[#dc2626]">
                        <strong>Tồn tại / Vi phạm:</strong> {ttVal}
                      </p>
                    )}
                  </div>
                );
              })}

              <h3 className="font-bold pt-2">2.2. Khắc phục tồn tại, kiến nghị trước đó</h3>
              <p className="pl-3">{record.KQ_2_2_khac_phuc || '—'}</p>
              {record.Ton_tai_2_2 && (
                <p className="pl-3 text-[#dc2626]">
                  <strong>Tồn tại 2.2:</strong> {record.Ton_tai_2_2}
                </p>
              )}

              <h3 className="font-bold pt-2">2.3. Hệ thống, phương tiện PCCC và CNCH</h3>
              <div className="pl-3 space-y-1">
                <p>
                  <strong>a) Hệ thống báo cháy:</strong> {record.KQ_2_3_a || '—'}
                </p>
                {record.Ton_tai_2_3_a && (
                  <p className="text-[#dc2626] pl-3">Tồn tại: {record.Ton_tai_2_3_a}</p>
                )}
                <p>
                  <strong>b) Hệ thống chữa cháy:</strong> {record.KQ_2_3_b || '—'}
                </p>
                {record.Ton_tai_2_3_b && (
                  <p className="text-[#dc2626] pl-3">Tồn tại: {record.Ton_tai_2_3_b}</p>
                )}
                <p>
                  <strong>c) Phương tiện chữa cháy ban đầu:</strong> Nước: {record.KQ_2_3_c_nuoc || '—'};
                  Bột: {record.KQ_2_3_c_bot || '—'}; Khí: {record.KQ_2_3_c_khi || '—'}.
                </p>
                {record.Ton_tai_2_3_c && (
                  <p className="text-[#dc2626] pl-3">Tồn tại: {record.Ton_tai_2_3_c}</p>
                )}
                <p>
                  <strong>d) Hệ thống tăng áp, hút khói:</strong> {record.KQ_2_3_d || '—'}
                </p>
                {record.Ton_tai_2_3_d && (
                  <p className="text-[#dc2626] pl-3">Tồn tại: {record.Ton_tai_2_3_d}</p>
                )}
                <p>
                  <strong>e) Chiếu sáng sự cố, chỉ dẫn thoát nạn:</strong> {record.KQ_2_3_e || '—'}
                </p>
                {record.Ton_tai_2_3_e && (
                  <p className="text-[#dc2626] pl-3">Tồn tại: {record.Ton_tai_2_3_e}</p>
                )}
              </div>

              <h3 className="font-bold pt-2">2.4. Thiết bị truyền tin báo sự cố</h3>
              <p className="pl-3">{record.KQ_2_4_truyen_tin || '—'}</p>
              {record.Ton_tai_2_4 && (
                <p className="pl-3 text-[#dc2626]">
                  <strong>Tồn tại 2.4:</strong> {record.Ton_tai_2_4}
                </p>
              )}
            </div>

            {/* Section 3 */}
            <div className="space-y-2 pt-2">
              <h2 className="font-bold">III. ĐÁNH GIÁ, KIẾN NGHỊ VÀ KẾT THÚC</h2>
              <p>
                <strong>Đánh giá chung:</strong> {record.Danh_gia_chung || '—'}
              </p>
              <p className="whitespace-pre-line">
                <strong>Tổng hợp tồn tại, vi phạm:</strong>
                {'\n'}
                {record.Tong_hop_ton_tai_vi_pham || 'Không phát hiện tồn tại, vi phạm.'}
              </p>
              <p className="whitespace-pre-line">
                <strong>Nội dung kiến nghị:</strong>
                {'\n'}
                {record.Noi_dung_kien_nghi || '—'}
              </p>
              <p className="whitespace-pre-line">
                <strong>Hướng dẫn tăng cường công tác PCCC&amp;CNCH:</strong>
                {'\n'}
                {record.Huong_dan_tang_cuong || '—'}
              </p>
              <p className="italic pt-2">
                Biên bản kết thúc hồi {record.Gio_ket_thuc || '...'} giờ{' '}
                {record.Phut_ket_thuc || '...'} phút ngày {record.Ngay_ket_thuc || '...'} tháng{' '}
                {record.Thang_ket_thuc || '...'} năm {record.Nam_ket_thuc || '...'}, gồm{' '}
                {record.So_trang || '...'} trang, được lập thành {record.So_ban || '...'} bản có giá
                trị như nhau.
              </p>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-4 text-center pt-6">
              <div>
                <p className="font-bold text-xs">ĐẠI DIỆN CƠ SỞ</p>
                <p className="text-[11px] italic">(Ký, ghi rõ họ tên)</p>
                <p className="mt-14 font-semibold">{record.Ho_ten_DD_co_so || '................'}</p>
              </div>
              <div>
                <p className="font-bold text-xs">ĐẠI DIỆN ĐƠN VỊ LIÊN QUAN</p>
                <p className="text-[11px] italic">(Ký, ghi rõ họ tên)</p>
                <p className="mt-14 font-semibold">
                  {record.Ho_ten_DD_don_vi_lien_quan || '................'}
                </p>
              </div>
              <div>
                <p className="font-bold text-xs">ĐẠI DIỆN ĐOÀN KIỂM TRA</p>
                <p className="text-[11px] italic">{record.Chuc_vu_DD_doan_KT || '(Ký, ghi rõ họ tên)'}</p>
                <p className="mt-14 font-semibold">{record.Ho_ten_DD_doan_KT || '................'}</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
