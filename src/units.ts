// Parse and format tape-measure values. Canonical storage is decimal inches.

/** Accepts 12' 6 1/2", 12'6", 12 6.5, 150.5", 150.5 (inches), 3.2m, 320cm. Returns inches or null. */
export function parseLength(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!s) return null;
  const metric = s.match(/^([\d.]+)\s*(m|cm|mm)$/);
  if (metric) {
    const v = parseFloat(metric[1]);
    const mm = metric[2] === 'm' ? v * 1000 : metric[2] === 'cm' ? v * 10 : v;
    return round(mm / 25.4);
  }
  const frac = (t: string) => {
    // "6 1/2" | "6.5" | "1/2"
    const parts = t.trim().split(' ');
    let total = 0;
    for (const p of parts) {
      if (p.includes('/')) {
        const [n, d] = p.split('/').map(Number);
        if (!d) return NaN;
        total += n / d;
      } else if (p) total += parseFloat(p);
    }
    return total;
  };
  const ftIn = s.match(/^([\d.]+)\s*(?:'|ft|feet)\s*(?:([\d./ ]+)\s*(?:"|in|inches)?)?$/);
  if (ftIn) {
    const inches = ftIn[2] ? frac(ftIn[2]) : 0;
    const v = parseFloat(ftIn[1]) * 12 + inches;
    return Number.isFinite(v) ? round(v) : null;
  }
  const inOnly = s.match(/^([\d./ ]+)\s*(?:"|in|inches)?$/);
  if (inOnly) {
    const v = frac(inOnly[1]);
    return Number.isFinite(v) ? round(v) : null;
  }
  return null;
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** 150.5 -> 12' 6 1/2" (nearest 1/16") */
export function formatLength(inches: number): string {
  const sixteenths = Math.round(inches * 16);
  const ft = Math.floor(sixteenths / (12 * 16));
  let rem = sixteenths - ft * 12 * 16;
  const whole = Math.floor(rem / 16);
  rem -= whole * 16;
  let fracStr = '';
  if (rem) {
    let n = rem, d = 16;
    while (n % 2 === 0) { n /= 2; d /= 2; }
    fracStr = ` ${n}/${d}`;
  }
  return ft ? `${ft}' ${whole}${fracStr}"` : `${whole}${fracStr}"`;
}

export const formatArea = (sqIn: number) => `${(sqIn / 144).toFixed(1)} sq ft`;
