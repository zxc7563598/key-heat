// 本地日期工具：日期键统一使用 YYYY-MM-DD 字符串
// 注意：不要用 new Date("YYYY-MM-DD") 或 toISOString()，避免 UTC 跨日问题

export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function formatDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export function todayKey() {
  return formatDateKey(new Date());
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function formatDateLabel(key) {
  const date = parseDateKey(key);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`;
}

export function formatMonthLabel(date) {
  return `${date.getMonth() + 1}月`;
}

export function formatShortDate(key) {
  const date = parseDateKey(key);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}
