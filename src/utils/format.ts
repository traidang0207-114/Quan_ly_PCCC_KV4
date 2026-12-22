export function formatVND(value: number | string | undefined | null): string {
  const num = Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(num) || num === 0) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(value: number | string | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('vi-VN').format(num);
}

export function maskPhoneNumber(phone: string | undefined | null): string {
  const raw = String(phone ?? '').trim();
  if (!raw) return '—';
  const clean = raw.replace(/\s+/g, '');
  if (clean.length <= 6) return `${clean.slice(0, 2)}***`;
  return `${clean.slice(0, 4)} *** ${clean.slice(-3)}`;
}

export function formatDateVN(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const trimmed = String(dateStr).trim();
  if (!trimmed) return '—';
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const [y, m, d] = trimmed.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  return trimmed;
}

export function daysUntil(dateStr: string | undefined | null): number | null {
  if (!dateStr) return null;
  const trimmed = String(dateStr).trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  parsed.setHours(0, 0, 0, 0);
  const diffMs = parsed.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function nowDateTimeVN(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function buildFacilityAddress(f: {
  'Số nhà'?: string;
  'Tên đường'?: string;
  'Khu phố'?: string;
  'Tên phường'?: string;
}): string {
  const parts = [
    [f['Số nhà'], f['Tên đường']].filter(Boolean).join(' '),
    f['Khu phố'],
    f['Tên phường'] ? `P. ${f['Tên phường']}` : '',
    'TP.HCM',
  ].filter(Boolean);
  return parts.join(', ');
}
