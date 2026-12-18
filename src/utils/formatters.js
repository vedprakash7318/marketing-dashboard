const INR_CONFIG = { locale: 'en-IN', currency: 'INR', symbol: '₹' };

export function formatCurrency(value, _currencyCode = 'INR', compact = false) {
  const num = Number(value || 0);
  if (compact && Math.abs(num) >= 1000) {
    return new Intl.NumberFormat(INR_CONFIG.locale, {
      style: 'currency',
      currency: INR_CONFIG.currency,
      notation: 'compact',
      maximumFractionDigits: Math.abs(num) >= 10000000 ? 2 : 1,
    }).format(num);
  }
  return new Intl.NumberFormat(INR_CONFIG.locale, {
    style: 'currency',
    currency: INR_CONFIG.currency,
    minimumFractionDigits: Math.abs(num) < 100 && num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: Math.abs(num) < 100 && num % 1 !== 0 ? 2 : 0,
  }).format(num);
}

export function formatCurrencyExact(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat(INR_CONFIG.locale, {
    style: 'currency',
    currency: INR_CONFIG.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value, compact = false) {
  const num = Number(value || 0);
  if (compact && Math.abs(num) >= 1000) {
    return new Intl.NumberFormat('en-IN', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(num);
  }
  return new Intl.NumberFormat('en-IN').format(Math.round(num));
}

export function formatDecimal(value, digits = 1) {
  const num = Number(value || 0);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPercent(value, showSign = true) {
  const num = Number(value || 0);
  const formatted = Math.abs(num).toFixed(1) + '%';
  if (!showSign) return (num < 0 ? '-' : '') + formatted;
  if (num > 0) return `+${formatted}`;
  if (num < 0) return `-${formatted}`;
  return '0.0%';
}

export function formatDate(date, withTime = false) {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  if (withTime) {
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeDays(days) {
  if (days === null || days === undefined) return 'Never';
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return '1 mo ago';
  if (months < 12) return `${months} mo ago`;
  const years = Math.floor(months / 12);
  return years === 1 ? '1 yr ago' : `${years} yr ago`;
}

export function calcGrowthPct(current, previous) {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev === 0 && cur === 0) return 0;
  if (prev === 0) return 100;
  return ((cur - prev) / Math.abs(prev)) * 100;
}
