/** Accepts "12,5" as well as "12.5"; returns null when the text is not a number. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '') return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** "22,5" — the number alone, for tables whose column already says kg. */
export function formatNumber(value: number) {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export function formatWeight(weight: number) {
  return `${formatNumber(weight)} kg`;
}

export function isToday(iso: string) {
  return localDayKey(iso) === localDayKey(new Date().toISOString());
}

/** Calendar day in the device's local time, e.g. "2026-12-16", used to group sets. */
export function localDayKey(iso: string) {
  const d = new Date(iso);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function formatDay(iso: string) {
  const key = localDayKey(iso);
  const today = localDayKey(new Date().toISOString());
  const yesterday = localDayKey(new Date(Date.now() - 86_400_000).toISOString());
  if (key === today) return 'Hoje';
  if (key === yesterday) return 'Ontem';
  const date = new Date(iso);
  if (date.getFullYear() !== new Date().getFullYear()) {
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
}
