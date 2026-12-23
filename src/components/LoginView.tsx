import React, { useState } from 'react';
import {
  CheckCircle2,
  Flame,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { IS_MOCK_MODE, pcccApi } from '../services/api';
import { AuthSession, RoleName } from '../types/pccc';

interface LoginViewProps {
  onSuccess: (session: AuthSession) => void;
}

type AuthTab = 'password' | 'email_otp' | 'register';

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
  const [tab, setTab] = useState<AuthTab>('password');

  // Password login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Email OTP / Register state
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [fullName, setFullName] = useState('');
  const [unit, setUnit] = useState('Đội CC&CNCH KV4');
  const [registerPassword, setRegisterPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setError('');
    setInfoMessage('');
    setOtpSent(false);
    setOtpCode('');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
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

  const handleSendOtp = async (purpose: 'login' | 'register') => {
    setError('');
    setInfoMessage('');
    if (!email.trim()) {
      setError('Vui lòng nhập địa chỉ email trước khi lấy mã OTP.');
      return;
    }
    setLoading(true);
    try {
      const res = await pcccApi.sendEmailOtp({
        email: email.trim(),
        purpose,
        fullName: purpose === 'register' ? fullName.trim() : undefined,
        unit: purpose === 'register' ? unit : undefined,
      });
      setOtpSent(true);
      setInfoMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi mã OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent, purpose: 'login' | 'register') => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const res = await pcccApi.verifyEmailOtp({
        email: email.trim(),
        code: otpCode.trim(),
        purpose,
        fullName: purpose === 'register' ? fullName.trim() : undefined,
        unit: purpose === 'register' ? unit : undefined,
        password: purpose === 'register' ? registerPassword : undefined,
      });
      if (res.pendingApproval) {
        setInfoMessage(
          res.message ||
            'Đã xác minh email thành công. Tài khoản đang chờ Admin phê duyệt để đăng nhập.'
        );
        setOtpSent(false);
        setOtpCode('');
        return;
      }
      if (res.token && res.user) {
        onSuccess({ token: res.token, user: res.user });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác minh mã OTP không thành công.');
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
              <p className="font-semibold text-white">Liên thông NĐ 106 &amp; NĐ 69</p>
              <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                Gợi ý trực tiếp hành vi vi phạm, khung phạt cá nhân/tổ chức và thẩm quyền CAND khi
                lập biên bản PC03.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Phân quyền chặt chẽ RBAC</p>
              <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                Hỗ trợ đăng nhập mật khẩu và xác minh OTP qua email; tài khoản tự đăng ký cần Admin
                duyệt.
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
              {tab === 'register' ? 'Đăng ký bằng Email' : 'Đăng nhập hệ thống'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {tab === 'password' && 'Nhập tên đăng nhập (hoặc email) và mật khẩu.'}
              {tab === 'email_otp' && 'Nhận mã xác minh 6 số gửi tự động tới email đã đăng ký.'}
              {tab === 'register' &&
                'Xác minh email bằng mã OTP. Sau khi xác minh, Admin sẽ kích hoạt quyền truy cập.'}
            </p>

            {/* Auth mode tabs */}
            <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchTab('password')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'password'
                    ? 'bg-white text-[#0f2942] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mật khẩu
              </button>
              <button
                type="button"
                onClick={() => switchTab('email_otp')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'email_otp'
                    ? 'bg-white text-[#0f2942] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Email OTP
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'register'
                    ? 'bg-white text-[#0f2942] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đăng ký
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{infoMessage}</span>
              </div>
            )}

            {/* TAB 1: USERNAME / PASSWORD */}
            {tab === 'password' && (
              <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Tên đăng nhập hoặc Email
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ví dụ: admin hoặc cbkt@gmail.com"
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
            )}

            {/* TAB 2: EMAIL OTP LOGIN */}
            {tab === 'email_otp' && (
              <form
                onSubmit={(e) => handleVerifyOtpSubmit(e, 'login')}
                className="mt-5 space-y-4"
              >
                <div>
                  <label
                    htmlFor="otp-email"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Địa chỉ Email đã đăng ký
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="otp-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ten.canbo@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 focus:border-[#0f2942]"
                      required
                    />
                  </div>
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleSendOtp('login')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{loading ? 'Đang gửi mã...' : 'Gửi mã OTP về Email'}</span>
                  </button>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="otp-code"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Mã xác minh (6 chữ số)
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="otp-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Nhập 6 số OTP"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 focus:border-[#0f2942]"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={loading || otpCode.length !== 6}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg transition-colors"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>{loading ? 'Đang kiểm tra...' : 'Xác minh & Đăng nhập'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSendOtp('login')}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                      >
                        Gửi lại
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

            {/* TAB 3: REGISTER WITH EMAIL OTP */}
            {tab === 'register' && (
              <form
                onSubmit={(e) => handleVerifyOtpSubmit(e, 'register')}
                className="mt-5 space-y-3.5"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Đơn vị công tác
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942] bg-white"
                  >
                    <option value="Đội CC&CNCH KV4">Đội CC&amp;CNCH KV4</option>
                    <option value="UBND P. Khánh Hội">UBND P. Khánh Hội</option>
                    <option value="UBND P. Vĩnh Hội">UBND P. Vĩnh Hội</option>
                    <option value="UBND P. Xóm Chiếu">UBND P. Xóm Chiếu</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Địa chỉ Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ten.canbo@gmail.com"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mật khẩu dự phòng (tùy chọn)
                  </label>
                  <input
                    type="password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="Dùng nếu muốn đăng nhập bằng mật khẩu"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleSendOtp('register')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] disabled:bg-slate-400 rounded-lg transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{loading ? 'Đang gửi mã...' : 'Gửi mã xác minh về Email'}</span>
                  </button>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Mã xác minh OTP (6 chữ số)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="Nhập 6 số OTP"
                        className="w-full px-3.5 py-2 text-sm font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2942]"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={loading || otpCode.length !== 6}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:bg-slate-400 rounded-lg transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{loading ? 'Đang xác minh...' : 'Hoàn tất đăng ký'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSendOtp('register')}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                      >
                        Gửi lại
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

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