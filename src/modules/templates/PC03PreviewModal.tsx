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

  const formatShortCode = (code: string) => {
    const cleaned = code.replace(/^2\.1\./, '').replace(/\)$/, '');
    return `${cleaned})`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4 pc03-modal-backdrop">
      <style>{`
        .pc03-doc {
          font-family: "Times New Roman", Times, serif !important;
          font-size: 13pt;
          line-height: 1.35;
          color: #000;
          width: 210mm;
          min-height: 297mm;
          padding: 20mm 20mm 20mm 30mm;
          box-sizing: border-box;
          background: #fff;
        }
        .pc03-doc p,
        .pc03-doc h1,
        .pc03-doc h2,
        .pc03-doc h3,
        .pc03-doc div,
        .pc03-doc span,
        .pc03-doc strong,
        .pc03-doc em {
          font-family: "Times New Roman", Times, serif !important;
        }
        .pc03-indent {
          text-indent: 1.25cm;
          text-align: justify;
        }
        .pc03-justify {
          text-align: justify;
        }
        .pc03-avoid-break {
          break-inside: avoid;
          page-break-inside: avoid;
        }

        @page {
          size: A4 portrait;
          margin: 20mm 20mm 20mm 30mm;
        }

        @media print {
          html,
          body {
            background: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          body * {
            visibility: hidden !important;
          }
          #pc03-print-sheet,
          #pc03-print-sheet * {
            visibility: visible !important;
          }
          .pc03-modal-backdrop,
          .pc03-modal-shell,
          .pc03-modal-scroll {
            position: static !important;
            inset: auto !important;
            max-width: none !important;
            max-height: none !important;
            width: 100% !important;
            height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            background: #fff !important;
            backdrop-filter: none !important;
          }
          .no-print {
            display: none !important;
          }
          #pc03-print-sheet {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            min-height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            font-size: 13pt !important;
            line-height: 1.35 !important;
            color: #000 !important;
          }
        }
      `}</style>

      <div className="w-full max-w-5xl max-h-[92vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden pc03-modal-shell">
        <div className="px-5 py-3.5 bg-[#0f2942] text-white flex items-center justify-between shrink-0 no-print">
          <div>
            <h3 className="text-sm font-bold">
              Xem trước văn bản · Biên bản kiểm tra PCCC (Mẫu PC03 — Times New Roman 13pt, A4)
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
              <span>In / Lưu PDF chuẩn A4</span>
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

        {/* Printable official A4 document view */}
        <div className="flex-1 overflow-auto p-6 bg-slate-200 pc03-modal-scroll">
          <article
            id="pc03-print-sheet"
            className="pc03-doc mx-auto border border-slate-300 shadow-sm"
          >
            {/* Top sample code */}
            <div style={{ textAlign: 'right', fontSize: '12pt', fontWeight: 700, marginBottom: '2mm' }}>
              Mẫu số PC03
            </div>

            {/* National Header */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '44% 56%',
                gap: '4mm',
                textAlign: 'center',
                marginBottom: '6mm',
              }}
            >
              <div>
                <p style={{ margin: 0, fontSize: '12pt' }}>CÔNG AN TP. HỒ CHÍ MINH</p>
                <p style={{ margin: 0, fontSize: '12pt', fontWeight: 700 }}>
                  PHÒNG CẢNH SÁT PCCC&amp;CNCH
                </p>
                <div
                  style={{
                    width: '32mm',
                    height: '0.8pt',
                    backgroundColor: '#000',
                    margin: '1.5mm auto 0',
                  }}
                />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '12pt', fontWeight: 700 }}>
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </p>
                <p style={{ margin: 0, fontSize: '13pt', fontWeight: 700 }}>
                  Độc lập - Tự do - Hạnh phúc
                </p>
                <div
                  style={{
                    width: '48mm',
                    height: '0.8pt',
                    backgroundColor: '#000',
                    margin: '1.5mm auto 0',
                  }}
                />
              </div>
            </div>

            {/* Document Title */}
            <div style={{ textAlign: 'center', marginBottom: '5mm' }}>
              <h1 style={{ margin: 0, fontSize: '14pt', fontWeight: 700 }}>
                BIÊN BẢN KIỂM TRA
              </h1>
              <p style={{ margin: '1mm 0 0', fontSize: '13pt', fontWeight: 700 }}>
                Về phòng cháy, chữa cháy
              </p>
            </div>

            {/* Opening */}
            <div style={{ marginBottom: '3mm' }}>
              <p className="pc03-indent" style={{ margin: '0 0 1.5mm' }}>
                Hồi {record.Gio_KT || '....'} giờ {record.Phut_KT || '....'} phút, ngày{' '}
                {record.Ngay_KT || '...'} tháng {record.Thang_KT || '...'} năm{' '}
                {record.Nam_KT || '....'} tại: {record.Ten_co_so || '................................'}
              </p>
              <p className="pc03-indent" style={{ margin: '0 0 1.5mm' }}>
                Địa chỉ: {record.Dia_chi_co_so || '................................'}
              </p>
              <p className="pc03-indent" style={{ margin: '0 0 1.5mm' }}>
                Chúng tôi gồm:
              </p>

              <p className="pc03-indent" style={{ margin: '0 0 1mm', fontWeight: 700 }}>
                Đại diện: Phòng Cảnh sát PCCC&amp;CNCH
              </p>
              <div style={{ paddingLeft: '1.25cm', whiteSpace: 'pre-line', marginBottom: '2mm' }}>
                {record.Thanh_phan_doan_KT || '—'}
              </div>

              {record.Dai_dien_co_quan_phoi_hop &&
                record.Dai_dien_co_quan_phoi_hop.trim() !== '' &&
                record.Dai_dien_co_quan_phoi_hop.trim().toLowerCase() !== 'không có' && (
                  <div style={{ marginBottom: '2mm' }}>
                    <p className="pc03-indent" style={{ margin: '0 0 1mm', fontWeight: 700 }}>
                      Đại diện cơ quan phối hợp (nếu có):
                    </p>
                    <div style={{ paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}>
                      {record.Dai_dien_co_quan_phoi_hop}
                    </div>
                  </div>
                )}

              <p className="pc03-indent" style={{ margin: '0 0 2mm' }}>
                Đã tiến hành kiểm tra về phòng cháy và chữa cháy đối với{' '}
                {record.Ten_co_so || '................................'} theo{' '}
                {record.Can_cu_ke_hoach || '................................'}
                {record.Thong_bao_kiem_tra ? ` và ${record.Thong_bao_kiem_tra}` : ''}.
              </p>

              <p className="pc03-indent" style={{ margin: '0 0 1mm', fontWeight: 700 }}>
                Đại diện: Cơ sở
              </p>
              <div style={{ paddingLeft: '1.25cm', whiteSpace: 'pre-line', marginBottom: '1mm' }}>
                {record.Dai_dien_co_so || '—'}
              </div>
              {record.Van_ban_uy_quyen && (
                <p
                  className="pc03-indent"
                  style={{ margin: '0 0 2mm', fontStyle: 'italic' }}
                >
                  (Văn bản ủy quyền: {record.Van_ban_uy_quyen})
                </p>
              )}
            </div>

            {/* I. Nội dung và kết quả kiểm tra như sau */}
            <h2 style={{ margin: '3mm 0 1.5mm', fontSize: '13pt', fontWeight: 700 }}>
              I. Nội dung và kết quả kiểm tra như sau:
            </h2>

            {/* 1. Phần trình bày của cơ sở */}
            <h3 style={{ margin: '2mm 0 1.5mm', fontSize: '13pt', fontWeight: 700 }}>
              1. Phần trình bày của cơ sở
            </h3>
            <div className="pc03-justify" style={{ paddingLeft: '0.8cm', marginBottom: '3mm' }}>
              <p style={{ margin: '0 0 1mm' }}>
                - Lĩnh vực, tính chất hoạt động: {record.Linh_vuc_phan_loai || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Phân loại cơ sở (Phụ lục II Nghị định số 105/2025/NĐ-CP):{' '}
                {record.Nhom_co_so_PL2 || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Thời gian đưa vào hoạt động: {record.Thoi_gian_hoat_dong || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Thông tin pháp lý (ĐKDN, mã số thuế, người đứng đầu):{' '}
                {record.Thong_tin_phap_ly_DN || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Số lượng người làm việc thường xuyên: {record.So_nguoi_thuong_xuyen || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Quy mô xây dựng, đặc điểm công trình: {record.Quy_mo_xay_dung || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Hồ sơ thẩm duyệt thiết kế, nghiệm thu về PCCC:{' '}
                {record.Tham_duyet_nghiem_thu_PCCC || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Thay đổi so với thiết kế được duyệt và duy trì công tác PCCC&amp;CNCH:{' '}
                {record.Thay_doi_so_voi_thiet_ke || '—'}.
              </p>
              <p style={{ margin: '0 0 1mm' }}>
                - Việc thực hiện những nội dung kiến nghị tại biên bản kiểm tra lần trước:{' '}
                {record.Thuc_hien_kien_nghi_cu || '—'}.
              </p>
            </div>

            {/* 2. Phần kiểm tra thực tế */}
            <h3 style={{ margin: '2mm 0 1.5mm', fontSize: '13pt', fontWeight: 700 }}>
              2. Phần kiểm tra thực tế
            </h3>

            {/* 2.1 */}
            <p
              className="pc03-justify"
              style={{ margin: '1.5mm 0 1.5mm', fontWeight: 700 }}
            >
              2.1. Kiểm tra việc thực hiện trách nhiệm của người đứng đầu cơ sở
            </p>
            <div className="pc03-justify" style={{ marginBottom: '3mm' }}>
              {PC03_SECTION_21_ITEMS.map((item) => {
                const kqVal = String(record[item.kqKey] || '').trim();
                const ttVal = String(record[item.tonTaiKey] || '').trim();
                const extraVal = item.extraKey ? String(record[item.extraKey] || '').trim() : '';

                return (
                  <div
                    key={item.code}
                    className="pc03-avoid-break"
                    style={{ marginBottom: '2mm' }}
                  >
                    <p style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                      <strong>{formatShortCode(item.code)}</strong> {item.title}:
                    </p>
                    <p style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}>
                      {kqVal || 'Chưa ghi nhận.'}
                    </p>
                    {extraVal && (
                      <p style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}>
                        - Việc trang bị phương tiện PCCC và CNCH cho Đội PCCC và CNCH cơ sở/chuyên
                        ngành: {extraVal}
                      </p>
                    )}
                    {ttVal && (
                      <p
                        style={{
                          margin: '0 0 0.8mm',
                          paddingLeft: '1.25cm',
                          whiteSpace: 'pre-line',
                          fontStyle: 'italic',
                        }}
                      >
                        <strong>* Tồn tại:</strong> {ttVal}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 2.2 */}
            <div className="pc03-avoid-break" style={{ marginBottom: '3mm' }}>
              <p className="pc03-justify" style={{ margin: '1.5mm 0 1mm', fontWeight: 700 }}>
                2.2. Kết quả kiểm tra việc khắc phục các tồn tại, vi phạm đã được cơ quan quản lý
                nhà nước về PCCC và CNCH kiến nghị hoặc tại báo cáo kết quả thực hiện công tác
                PCCC, CNCH của cơ sở
              </p>
              <p
                className="pc03-justify"
                style={{ margin: '0 0 1mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
              >
                {record.KQ_2_2_khac_phuc || '—'}
              </p>
              {record.Ton_tai_2_2 && (
                <p
                  className="pc03-justify"
                  style={{
                    margin: '0 0 1mm',
                    paddingLeft: '1.25cm',
                    whiteSpace: 'pre-line',
                    fontStyle: 'italic',
                  }}
                >
                  <strong>* Tồn tại:</strong> {record.Ton_tai_2_2}
                </p>
              )}
            </div>

            {/* 2.3 */}
            <div style={{ marginBottom: '3mm' }}>
              <p className="pc03-justify" style={{ margin: '1.5mm 0 1.5mm', fontWeight: 700 }}>
                2.3. Kiểm tra việc trang bị, duy trì hoạt động của phương tiện, hệ thống PCCC,
                CNCH, hệ thống điện phục vụ PCCC, nguồn nước chữa cháy đối với từng loại hình cơ sở
              </p>

              {/* 2.3.a */}
              <div className="pc03-avoid-break" style={{ marginBottom: '2mm' }}>
                <p className="pc03-justify" style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                  <strong>a)</strong> Kiểm tra trang bị phương tiện PCCC ban đầu, phương tiện, dụng
                  cụ CNCH, dụng cụ phá dỡ thô sơ:
                </p>
                <p
                  className="pc03-justify"
                  style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
                >
                  {record.KQ_2_3_a || '—'}
                </p>
                {record.Ton_tai_2_3_a && (
                  <p
                    className="pc03-justify"
                    style={{
                      margin: 0,
                      paddingLeft: '1.25cm',
                      whiteSpace: 'pre-line',
                      fontStyle: 'italic',
                    }}
                  >
                    <strong>* Tồn tại:</strong> {record.Ton_tai_2_3_a}
                  </p>
                )}
              </div>

              {/* 2.3.b */}
              <div className="pc03-avoid-break" style={{ marginBottom: '2mm' }}>
                <p className="pc03-justify" style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                  <strong>b)</strong> Hệ thống báo cháy tự động:
                </p>
                <p
                  className="pc03-justify"
                  style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
                >
                  {record.KQ_2_3_b || '—'}
                </p>
                {record.Ton_tai_2_3_b && (
                  <p
                    className="pc03-justify"
                    style={{
                      margin: 0,
                      paddingLeft: '1.25cm',
                      whiteSpace: 'pre-line',
                      fontStyle: 'italic',
                    }}
                  >
                    <strong>* Tồn tại:</strong> {record.Ton_tai_2_3_b}
                  </p>
                )}
              </div>

              {/* 2.3.c */}
              <div className="pc03-avoid-break" style={{ marginBottom: '2mm' }}>
                <p className="pc03-justify" style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                  <strong>c)</strong> Hệ thống chữa cháy (bằng nước, bằng bọt và bằng khí):
                </p>
                {(() => {
                  const isVisible23c = (val?: string) => {
                    const t = String(val || '').trim();
                    if (!t) return false;
                    const low = t.toLowerCase();
                    if (low.includes('không thuộc diện bắt buộc') || low.includes('không bắt buộc')) {
                      return false;
                    }
                    return true;
                  };
                  const showNuoc = isVisible23c(record.KQ_2_3_c_nuoc);
                  const showBot = isVisible23c(record.KQ_2_3_c_bot);
                  const showKhi = isVisible23c(record.KQ_2_3_c_khi);
                  if (!showNuoc && !showBot && !showKhi) {
                    return (
                      <div style={{ paddingLeft: '1.25cm' }}>
                        <p className="pc03-justify" style={{ margin: '0 0 0.8mm', fontStyle: 'italic' }}>
                          Không thuộc diện bắt buộc trang bị.
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div style={{ paddingLeft: '1.25cm' }}>
                      {showNuoc && (
                        <p className="pc03-justify" style={{ margin: '0 0 0.6mm', whiteSpace: 'pre-line' }}>
                          - <em>Hệ thống chữa cháy bằng nước:</em> {record.KQ_2_3_c_nuoc}
                        </p>
                      )}
                      {showBot && (
                        <p className="pc03-justify" style={{ margin: '0 0 0.6mm', whiteSpace: 'pre-line' }}>
                          - <em>Hệ thống chữa cháy tự động bằng bọt (Foam):</em> {record.KQ_2_3_c_bot}
                        </p>
                      )}
                      {showKhi && (
                        <p className="pc03-justify" style={{ margin: '0 0 0.8mm', whiteSpace: 'pre-line' }}>
                          - <em>Hệ thống chữa cháy bằng khí (FM-200, Nitơ, CO2...):</em> {record.KQ_2_3_c_khi}
                        </p>
                      )}
                    </div>
                  );
                })()}
                {record.Ton_tai_2_3_c && (
                  <p
                    className="pc03-justify"
                    style={{
                      margin: 0,
                      paddingLeft: '1.25cm',
                      whiteSpace: 'pre-line',
                      fontStyle: 'italic',
                    }}
                  >
                    <strong>* Tồn tại:</strong> {record.Ton_tai_2_3_c}
                  </p>
                )}
              </div>

              {/* 2.3.d */}
              <div className="pc03-avoid-break" style={{ marginBottom: '2mm' }}>
                <p className="pc03-justify" style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                  <strong>d)</strong> Phương tiện chiếu sáng sự cố và chỉ dẫn thoát nạn:
                </p>
                <p
                  className="pc03-justify"
                  style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
                >
                  {record.KQ_2_3_d || '—'}
                </p>
                {record.Ton_tai_2_3_d && (
                  <p
                    className="pc03-justify"
                    style={{
                      margin: 0,
                      paddingLeft: '1.25cm',
                      whiteSpace: 'pre-line',
                      fontStyle: 'italic',
                    }}
                  >
                    <strong>* Tồn tại:</strong> {record.Ton_tai_2_3_d}
                  </p>
                )}
              </div>

              {/* 2.3.đ */}
              <div className="pc03-avoid-break" style={{ marginBottom: '2mm' }}>
                <p className="pc03-justify" style={{ margin: '0 0 0.8mm', textIndent: '1.25cm' }}>
                  <strong>đ)</strong> Hệ thống điện phục vụ phòng cháy và chữa cháy:
                </p>
                <p
                  className="pc03-justify"
                  style={{ margin: '0 0 0.8mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
                >
                  {record.KQ_2_3_e || '—'}
                </p>
                {record.Ton_tai_2_3_e && (
                  <p
                    className="pc03-justify"
                    style={{
                      margin: 0,
                      paddingLeft: '1.25cm',
                      whiteSpace: 'pre-line',
                      fontStyle: 'italic',
                    }}
                  >
                    <strong>* Tồn tại:</strong> {record.Ton_tai_2_3_e}
                  </p>
                )}
              </div>
            </div>

            {/* 2.4 */}
            <div className="pc03-avoid-break" style={{ marginBottom: '3mm' }}>
              <p className="pc03-justify" style={{ margin: '1.5mm 0 1mm', fontWeight: 700 }}>
                2.4. Kiểm tra việc lắp đặt, duy trì hoạt động của thiết bị truyền tin báo cháy kết
                nối với hệ thống Cơ sở dữ liệu về PCCC, CNCH và truyền tin báo cháy; khai báo, cập
                nhật dữ liệu về PCCC, CNCH
              </p>
              <p
                className="pc03-justify"
                style={{ margin: '0 0 1mm', paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
              >
                {record.KQ_2_4_truyen_tin || '—'}
              </p>
              {record.Ton_tai_2_4 && (
                <p
                  className="pc03-justify"
                  style={{
                    margin: 0,
                    paddingLeft: '1.25cm',
                    whiteSpace: 'pre-line',
                    fontStyle: 'italic',
                  }}
                >
                  <strong>* Tồn tại:</strong> {record.Ton_tai_2_4}
                </p>
              )}
            </div>

            {/* 3. Đánh giá, nhận xét */}
            <div className="pc03-avoid-break" style={{ marginBottom: '3mm' }}>
              <h3 style={{ margin: '2mm 0 1mm', fontSize: '13pt', fontWeight: 700 }}>
                3. Đánh giá, nhận xét
              </h3>
              <p className="pc03-justify" style={{ margin: '0 0 1mm', paddingLeft: '0.8cm' }}>
                - Đánh giá chung, nhận xét: {record.Danh_gia_chung || '—'}
              </p>
              <p
                className="pc03-justify"
                style={{ margin: '0 0 1mm', paddingLeft: '0.8cm', whiteSpace: 'pre-line' }}
              >
                - Ghi nhận tồn tại, vi phạm (nếu có):{' '}
                {record.Tong_hop_ton_tai_vi_pham || 'Không phát hiện tồn tại, vi phạm.'}
              </p>
            </div>

            {/* II. KIẾN NGHỊ */}
            <h2 style={{ margin: '4mm 0 1.5mm', fontSize: '13pt', fontWeight: 700 }}>
              II. KIẾN NGHỊ
            </h2>

            <div className="pc03-avoid-break" style={{ marginBottom: '3mm' }}>
              <h3 style={{ margin: '1.5mm 0 1mm', fontSize: '13pt', fontWeight: 700 }}>
                1. Kiến nghị
              </h3>
              <p className="pc03-indent" style={{ margin: '0 0 1mm' }}>
                Căn cứ kết quả kiểm tra tại Mục I, Đoàn kiểm tra kiến nghị cơ sở thực hiện các nội
                dung sau:
              </p>
              <p
                className="pc03-justify"
                style={{ margin: 0, paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
              >
                {record.Noi_dung_kien_nghi || '—'}
              </p>
            </div>

            <div className="pc03-avoid-break" style={{ marginBottom: '4mm' }}>
              <h3 style={{ margin: '1.5mm 0 1mm', fontSize: '13pt', fontWeight: 700 }}>
                2. Hướng dẫn tăng cường công tác PCCC và CNCH
              </h3>
              <p
                className="pc03-justify"
                style={{ margin: 0, paddingLeft: '1.25cm', whiteSpace: 'pre-line' }}
              >
                {record.Huong_dan_tang_cuong || '—'}
              </p>
            </div>

            {/* Closing */}
            <div className="pc03-avoid-break">
              <p className="pc03-indent" style={{ margin: '4mm 0 6mm' }}>
                Biên bản lập xong hồi {record.Gio_ket_thuc || '....'} giờ{' '}
                {record.Phut_ket_thuc || '....'} phút ngày {record.Ngay_ket_thuc || '...'} tháng{' '}
                {record.Thang_ket_thuc || '...'} năm {record.Nam_ket_thuc || '....'}, gồm{' '}
                {record.So_trang || '....'} trang được lập thành {record.So_ban || '...'} bản, mỗi
                bên liên quan giữ 01 bản, đã đọc lại cho mọi người cùng nghe, công nhận theo nội
                dung biên bản và nhất trí ký tên dưới đây./.
              </p>

              {/* Signatures */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '4mm',
                  textAlign: 'center',
                  marginTop: '4mm',
                }}
              >
                <div>
                  <p style={{ margin: 0, fontSize: '12pt', fontWeight: 700 }}>ĐẠI DIỆN CƠ SỞ</p>
                  <p style={{ margin: '0.5mm 0 0', fontSize: '11pt', fontStyle: 'italic' }}>
                    (ký, ghi rõ họ tên, đóng dấu)
                  </p>
                  <p style={{ margin: '22mm 0 0', fontSize: '13pt', fontWeight: 700 }}>
                    {record.Ho_ten_DD_co_so || ''}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '12pt', fontWeight: 700 }}>
                    ĐẠI DIỆN
                    <br />
                    ĐƠN VỊ LIÊN QUAN
                  </p>
                  <p style={{ margin: '0.5mm 0 0', fontSize: '11pt', fontStyle: 'italic' }}>
                    (ký, ghi rõ họ tên)
                  </p>
                  <p style={{ margin: '16mm 0 0', fontSize: '13pt', fontWeight: 700 }}>
                    {record.Ho_ten_DD_don_vi_lien_quan || ''}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '12pt', fontWeight: 700 }}>
                    ĐẠI DIỆN
                    <br />
                    ĐOÀN KIỂM TRA
                  </p>
                  <p style={{ margin: '0.5mm 0 0', fontSize: '11pt', fontStyle: 'italic' }}>
                    (ký, ghi rõ họ tên, chức vụ)
                  </p>
                  <p style={{ margin: '16mm 0 0', fontSize: '13pt', fontWeight: 700 }}>
                    {record.Ho_ten_DD_doan_KT || ''}
                  </p>
                  {record.Chuc_vu_DD_doan_KT && (
                    <p style={{ margin: '1mm 0 0', fontSize: '12pt' }}>
                      {record.Chuc_vu_DD_doan_KT}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}