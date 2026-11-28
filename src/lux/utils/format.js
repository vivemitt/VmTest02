/**
 * Locale-aware formatting helpers. Calendar dates (YYYY-MM-DD) are formatted
 * at noon UTC with timeZone UTC so server and client render the same day.
 */
function locale() {
  if (typeof document !== 'undefined' && document.documentElement.lang) {
    return document.documentElement.lang;
  }
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return 'en-US';
}

const cache = new Map();
function dtf(opts) {
  const key = locale() + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat(locale(), {timeZone: 'UTC', ...opts}));
  return cache.get(key);
}

function toDate(iso) {
  return new Date(`${iso}T12:00:00Z`);
}

export function formatDate(iso, style = 'medium') {
  if (!iso) return '';
  const opts =
    style === 'short'
      ? {month: 'short', day: 'numeric'}
      : style === 'long'
        ? {weekday: 'long', month: 'long', day: 'numeric'}
        : {month: 'short', day: 'numeric', year: 'numeric'};
  return dtf(opts).format(toDate(iso));
}

export function dateParts(iso) {
  const d = toDate(iso);
  return {
    day: dtf({day: 'numeric'}).format(d),
    month: dtf({month: 'short'}).format(d),
    weekday: dtf({weekday: 'short'}).format(d)
  };
}

export function formatNumber(n, opts = {}) {
  return new Intl.NumberFormat(locale(), opts).format(n);
}

export function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat(locale(), {style: 'currency', currency, maximumFractionDigits: 0}).format(amount);
}

export function formatRelativeMinutes(minutes) {
  const rtf = new Intl.RelativeTimeFormat(locale(), {numeric: 'auto'});
  if (minutes < 60) return rtf.format(-Math.max(1, Math.round(minutes)), 'minute');
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), 'hour');
  return rtf.format(-Math.round(minutes / (60 * 24)), 'day');
}

export function todayLong() {
  return new Intl.DateTimeFormat(locale(), {weekday: 'long', month: 'long', day: 'numeric'}).format(new Date());
}

export function compareText(a, b) {
  return a.localeCompare(b, locale(), {sensitivity: 'base'});
}

/** Shared helper: prefers-reduced-motion (client only). */
export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
