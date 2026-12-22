import React, { useState } from 'react';
import { Flame, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { IS_MOCK_MODE, pcccApi } from '../services/api';
import { AuthSession, RoleName } from '../types/pccc';

interface LoginViewProps {
  onSuccess: (session: AuthSession) => void;
}

const QUICK_ROLES: { role: RoleName; summary: string }[] = [
  {
    role: 'Admin',
    summary: 'Toàn quyền 6 phân hệ, quản trị danh mục & tài khoản',
  },
  {
    role: 'Cán bộ kiểm tra',
    summary: 'Tổng quan, cơ sở, hồ sơ, soạn/xuất PC03 & chuyển trạng thái',
  },
  {
    role: 'Cán bộ hồ sơ / Văn thư',
    summary: 'Tổng quan, quản lý cơ sở, hồ sơ văn bản & xuất biểu mẫu',
  },
  {
    role: 'Chỉ xem báo cáo',
    summary: 'Chỉ truy cập Tổng quan & Thống kê, tự động ẩn các tab khác',
  },
];

export function LoginView({ onSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await pcccApi.login({ username, password });
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRoleLogin = async (role: RoleName) => {
    setError('');
    setLoading(true);
    try {
      const session = await pcccApi.login({ quickRole: role });
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập nhanh.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col lg:flex-row">
      {/* Left institutional panel */}
      <div className="lg:w-[46%] bg-[#0f2942] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#dc2626] flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-300">
                ĐỘI CẢNH SÁT PCCC &amp; CNCH KHU VỰC 4
              </p>
              <p className="text-base font-bold tracking-tight text-white">
                HỆ THỐNG QUẢN LÝ PCCC - KV4
              </p>
            </div>
          </div>

          <div className="mt-14 max-w-lg">
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white [text-wrap:balance]">
              Quản lý cơ sở, hồ sơ nghiệp vụ và biểu mẫu kiểm tra PCCC
            </h1>
            <p className="mt-4 text-sm lg:text-base text-slate-300 leading-relaxed">
              Nền tảng tập trung phục vụ công tác quản lý địa bàn các phường Xóm Chiếu, Khánh Hội và
              Vĩnh Hội; tổng hợp thống kê định kỳ PC07 và chuẩn hóa xuất biên bản kiểm tra Mẫu PC03.
            </p>
          </div>

          <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="font-semibold text-white">Đồng bộ 9 bảng nghiệp vụ</p>
              <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                Liên thông trực tiếp danh sách cơ sở, hồ sơ quản lý, biểu mẫu PC03 và danh mục chuẩn.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Phân quyền chặt chẽ RBAC</p>
              <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                Ẩn hoàn toàn phân hệ và thao tác ngoài phạm vi phụ trách của từng tài khoản cán bộ.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Đội CC&amp;CNCH KV4 · Phòng PC07</span>
          <span>{IS_MOCK_MODE ? 'Chế độ dữ liệu mẫu' : 'Kết nối máy chủ GAS'}</span>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="bg-white border border-slate-200 rounded-xl p-7 lg:p-8 shadow-sm">
            <div className="flex items-center gap-2.5 text-[#0f2942] mb-1">
              <ShieldCheck className="w-5 h-5 text-[#dc2626]" />
              <span className="text-xs font-semibold text-slate-500">Xác thực cán bộ</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Đăng nhập hệ thống
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Nhập tài khoản được cấp để truy cập các phân hệ thuộc quyền quản lý.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Tên đăng nhập
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ví dụ: cbkt.hoang"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 focus:border-[#0f2942]"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 focus:border-[#0f2942]"
                    required={!IS_MOCK_MODE}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Đang xác thực...' : 'Đăng nhập'}</span>
              </button>
            </form>

            {IS_MOCK_MODE && (
              <div className="mt-7 pt-6 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-700">
                  Chọn nhanh vai trò kiểm thử (Chế độ dữ liệu mẫu)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Biến <code className="font-mono text-slate-700">VITE_GAS_API_URL</code> đang để
                  trống. Chọn vai trò để kiểm tra phân quyền thực tế:
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {QUICK_ROLES.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickRoleLogin(item.role)}
                      className="text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0f2942] hover:bg-slate-50 transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-[#0f2942]">
                          {item.role}
                        </span>
                        <span className="text-xs font-medium text-[#ea580c] whitespace-nowrap shrink-0">
                          Vào ngay →
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{item.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
