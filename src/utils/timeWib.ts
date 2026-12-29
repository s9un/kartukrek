// Lightweight GMT+7 (Asia/Jakarta) date helpers matching sgun-core rules

export function getTodayWib(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getTimeUntilWibMidnight(): string {
  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const nextMidnight = new Date(wibNow);
  nextMidnight.setUTCHours(24, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - wibNow.getTime());
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hours}j ${mins}m`;
}
