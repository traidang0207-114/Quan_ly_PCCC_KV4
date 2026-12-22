import { ActionPermission, ModuleKey, UserAccount } from '../types/pccc';

export const ORDERED_MODULES: ModuleKey[] = [
  'dashboard',
  'facilities',
  'documents',
  'templates',
  'catalogs',
  'admin',
];

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: 'Tổng quan & Thống kê',
  facilities: 'Quản lý cơ sở',
  documents: 'Hồ sơ quản lý',
  templates: 'Kho biểu mẫu & PC03',
  catalogs: 'Danh mục dùng chung',
  admin: 'Quản trị phân quyền',
};

export function canAccessModule(user: UserAccount | null, module: ModuleKey): boolean {
  if (!user) return false;
  const perms = user.permissions?.[module];
  return Array.isArray(perms) && perms.includes('view');
}

export function hasPermission(
  user: UserAccount | null,
  module: ModuleKey,
  action: ActionPermission
): boolean {
  if (!user) return false;
  const perms = user.permissions?.[module];
  return Array.isArray(perms) && perms.includes(action);
}

export function getPermittedModules(user: UserAccount | null): ModuleKey[] {
  if (!user) return [];
  return ORDERED_MODULES.filter((mod) => canAccessModule(user, mod));
}

export function getFirstPermittedModule(user: UserAccount | null): ModuleKey | null {
  const list = getPermittedModules(user);
  return list.length > 0 ? list[0] : null;
}
