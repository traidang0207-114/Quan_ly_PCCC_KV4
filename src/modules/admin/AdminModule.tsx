import React, { useState } from 'react';
import { Edit3, Plus, RotateCcw, Save, Shield, Trash2, X } from 'lucide-react';
import { ROLE_DEFAULT_PERMISSIONS } from '../../data/mockData';
import { IS_MOCK_MODE, ManageUsersPayload } from '../../services/api';
import {
  ActionPermission,
  DonViQuanLy,
  ModuleKey,
  ModulePermissions,
  RoleName,
  UserAccount,
} from '../../types/pccc';
import { MODULE_LABELS, ORDERED_MODULES } from '../../utils/permissions';
import { ConfirmDialog } from '../../components/ConfirmDialog';

interface AdminModuleProps {
  users: UserAccount[];
  currentUserId: string;
  canCreate: boolean;
  canEdit: boolean;
  onManageUsers: (payload: ManageUsersPayload) => Promise<void>;
  onResetMockData?: () => void;
}

const ACTION_LABELS: Record<ActionPermission, string> = {
  view: 'Xem',
  create: 'Thêm mới',
  edit: 'Sửa / Xóa',
  export: 'Xuất file',
  change_status: 'Đổi trạng thái',
};

const MODULE_AVAILABLE_ACTIONS: Record<ModuleKey, ActionPermission[]> = {
  dashboard: ['view', 'export'],
  facilities: ['view', 'create', 'edit', 'export', 'change_status'],
  documents: ['view', 'create', 'edit', 'export'],
  templates: ['view', 'create', 'edit', 'export'],
  catalogs: ['view', 'create', 'edit'],
  admin: ['view', 'create', 'edit'],
};

function createEmptyUser(): UserAccount {
  return {
    id: '',
    username: '',
    fullName: '',
    role: 'Cán bộ kiểm tra',
    unit: 'Đội CC&CNCH KV4',
    officerName: '',
    email: '',
    active: true,
    permissions: structuredClone(ROLE_DEFAULT_PERMISSIONS['Cán bộ kiểm tra']),
  };
}

export function AdminModule({
  users,
  currentUserId,
  canCreate,
  canEdit,
  onManageUsers,
  onResetMockData,
}: AdminModuleProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [form, setForm] = useState<UserAccount>(createEmptyUser);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  const openCreate = () => {
    setEditingUser(null);
    setForm(createEmptyUser());
    setNewPassword('');
    setModalOpen(true);
  };

  const openEdit = (user: UserAccount) => {
    setEditingUser(user);
    setForm(structuredClone(user));
    setNewPassword('');
    setModalOpen(true);
  };

  const handleRoleChange = (role: RoleName) => {
    setForm((prev) => ({
      ...prev,
      role,
      permissions: structuredClone(ROLE_DEFAULT_PERMISSIONS[role]),
    }));
  };

  const togglePermission = (mod: ModuleKey, action: ActionPermission) => {
    setForm((prev) => {
      const current = new Set(prev.permissions[mod] || []);
      if (current.has(action)) {
        current.delete(action);
        // Removing 'view' removes all other actions in that module
        if (action === 'view') {
          current.clear();
        }
      } else {
        current.add(action);
        // Granting any action automatically requires 'view'
        current.add('view');
      }
      const nextPermissions: ModulePermissions = {
        ...prev.permissions,
        [mod]: Array.from(current),
      };
      return { ...prev, permissions: nextPermissions };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username.trim() || !form.fullName.trim()) return;
    setSaving(true);
    try {
      await onManageUsers({
        operation: editingUser ? 'update' : 'create',
        user: {
          ...form,
          username: form.username.trim(),
          fullName: form.fullName.trim(),
          ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
        },
      });
      setModalOpen(false);
      setEditingUser(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await onManageUsers({ operation: 'delete', id: deleteTarget.id });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Quản trị tài khoản &amp; Phân quyền (RBAC)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Phân quyền chi tiết theo từng phân hệ và thao tác — tự động ẩn hoàn toàn tab/nút ngoài
            phạm vi được cấp.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {IS_MOCK_MODE && onResetMockData && (
            <button
              type="button"
              onClick={onResetMockData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục dữ liệu mẫu</span>
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm tài khoản</span>
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tài khoản · Họ tên</th>
                <th className="py-3 px-4">Vai trò · Đơn vị</th>
                <th className="py-3 px-4">Phân hệ được cấp quyền</th>
                <th className="py-3 px-4">Trạng thái</th>
                {canEdit && <th className="py-3 px-4 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const enabledMods = ORDERED_MODULES.filter((m) =>
                  u.permissions[m]?.includes('view')
                );
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        {u.username} · {u.email}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#0f2942]">{u.role}</p>
                      <p className="text-slate-500 mt-0.5">{u.unit}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-md">
                      {enabledMods.map((m) => MODULE_LABELS[m]).join(' · ') || 'Chưa cấp quyền'}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          u.active ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {u.active ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                      {u.lastLogin && (
                        <p className="text-slate-400 font-mono mt-0.5">{u.lastLogin}</p>
                      )}
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          title="Chỉnh sửa phân quyền"
                          className="p-2 text-slate-600 hover:text-[#0f2942] hover:bg-slate-100 rounded-lg"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {u.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            title="Xóa tài khoản"
                            className="p-2 text-slate-500 hover:text-[#dc2626] hover:bg-red-50 rounded-lg ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit User & Permissions Matrix Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#0f2942] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-[#ea580c]" />
                <div>
                  <h2 className="text-base font-bold">
                    {editingUser ? `Phân quyền tài khoản · ${editingUser.username}` : 'Tạo tài khoản mới'}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Chọn vai trò mẫu và tùy chỉnh chi tiết quyền từng phân hệ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-300 hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tên đăng nhập *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                    placeholder="cbkt.nguyenvana"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Họ và tên cán bộ *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Đại úy Nguyễn Văn A"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Vai trò mặc định *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => handleRoleChange(e.target.value as RoleName)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Cán bộ kiểm tra">Cán bộ kiểm tra</option>
                    <option value="Cán bộ hồ sơ / Văn thư">Cán bộ hồ sơ / Văn thư</option>
                    <option value="Chỉ xem báo cáo">Chỉ xem báo cáo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value as DonViQuanLy }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Đội CC&CNCH KV4">Đội CC&amp;CNCH KV4</option>
                    <option value="UBND P. Xóm Chiếu">UBND P. Xóm Chiếu</option>
                    <option value="UBND P. Khánh Hội">UBND P. Khánh Hội</option>
                    <option value="UBND P. Vĩnh Hội">UBND P. Vĩnh Hội</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {editingUser ? 'Đặt lại mật khẩu (để trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Gửi trực tiếp về máy chủ GAS"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                  className="rounded border-slate-300 text-[#0f2942]"
                />
                <span>Kích hoạt tài khoản</span>
              </label>

              {/* Permission Matrix */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#0f2942]">
                  Ma trận phân quyền từng phân hệ &amp; thao tác
                </h3>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-3.5">Phân hệ</th>
                        {(['view', 'create', 'edit', 'export', 'change_status'] as ActionPermission[]).map(
                          (act) => (
                            <th key={act} className="py-2.5 px-2 text-center">
                              {ACTION_LABELS[act]}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ORDERED_MODULES.map((mod) => {
                        const allowed = MODULE_AVAILABLE_ACTIONS[mod];
                        return (
                          <tr key={mod} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3.5 font-semibold text-slate-800">
                              {MODULE_LABELS[mod]}
                            </td>
                            {(
                              ['view', 'create', 'edit', 'export', 'change_status'] as ActionPermission[]
                            ).map((act) => {
                              const supported = allowed.includes(act);
                              const checked = Boolean(form.permissions[mod]?.includes(act));
                              return (
                                <td key={act} className="py-2.5 px-2 text-center">
                                  {supported ? (
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => togglePermission(mod, act)}
                                      className="rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942]"
                                    />
                                  ) : (
                                    <span className="text-slate-300">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0f2942] hover:bg-[#1e3a5f] rounded-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Đang lưu...' : 'Lưu tài khoản & phân quyền'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản người dùng?"
        description={`Bạn có chắc muốn xóa tài khoản "${deleteTarget?.username}" (${deleteTarget?.fullName}) khỏi hệ thống?`}
        confirmLabel="Xóa tài khoản"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
