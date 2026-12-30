import type { ShareCard } from '../data/recap';
export type CardTheme = 'Signal' | 'Midnight' | 'Paper';
export type CardFormat = 'Story' | 'Post';
export type CardCustomization = {
  name?: string;
  headline?: string;
  caption?: string;
  metricLabels?: string[];
};
const escapeXml = (value: string) =>
  value.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!,
  );
function titleLines(value: string) {
  const words = value.trim().toUpperCase().split(/\s+/),
    lines = [''];
  for (const word of words) {
    const last = lines.length - 1;
    if ((lines[last] + ' ' + word).trim().length > 21 && last === 0 && lines[last])
      lines.push(word);
    else lines[last] = (lines[last] + ' ' + word).trim();
  }
  return lines.map((line) => (line.length > 28 ? `${line.slice(0, 27)}…` : line));
}
export function recapSvg(
  card: ShareCard,
  theme: CardTheme,
  format: CardFormat,
  showMetrics = true,
  custom: CardCustomization = {},
) {
  const height = format === 'Story' ? 1920 : 1350,
    tall = format === 'Story';
  const colors =
    theme === 'Signal'
      ? { bg: '#E43B49', ink: '#FFF7EB', soft: '#F7BAC0', art: '#A51C2D' }
      : theme === 'Midnight'
        ? { bg: '#141416', ink: '#F5EFE6', soft: '#ADAAA5', art: '#FF515F' }
        : { bg: '#F4EDDF', ink: '#232326', soft: '#6C655F', art: '#CF2E40' };
  const text = (
    x: number,
    y: number,
    value: string,
    size: number,
    fill = colors.ink,
    weight = 700,
    spacing = 0,
  ) =>
    `<text x="${x}" y="${y}" font-family="Helvetica,Arial,sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${fill}">${escapeXml(value)}</text>`;
  const heroY = tall ? 990 : 690,
    metricY = tall ? 1270 : 835,
    graphY = tall ? 1590 : 1067;
  const max = Math.max(1, ...card.bars);
  const metrics = custom.metricLabels
    ? card.metrics.filter((m) => custom.metricLabels!.includes(m.label))
    : card.metrics;
  const metricWidth = 920 / Math.max(1, metrics.length);
  const headlines = custom.headline?.trim()
    ? titleLines(custom.headline.slice(0, 48))
    : card.headline;
  const caption = (custom.caption?.trim() || card.caption).slice(0, 62);
  const section = card.section || 'all';
  const artY = tall ? 710 : 490;
  const motif =
    section === 'gym'
      ? `<g transform="translate(825 ${artY}) rotate(-28)" fill="none" stroke="${colors.art}" stroke-width="34"><rect x="-260" y="-370" width="520" height="740" rx="230"/><rect x="-170" y="-290" width="340" height="580" rx="155"/><path d="M0 -500V500M-320 -120V120M320 -120V120"/></g>`
      : section === 'focus'
        ? `<g fill="none" stroke="${colors.art}" stroke-width="28">${[140, 245, 350, 455].map((r) => `<circle cx="900" cy="${artY}" r="${r}"/>`).join('')}<path d="M460 ${artY}h880M900 ${artY - 480}v960" stroke-width="5"/></g>`
        : ['habits', 'calendar'].includes(section)
          ? `<g fill="none" stroke="${colors.art}" stroke-width="35" transform="translate(860 ${artY}) rotate(-12)">${[0, 1, 2].map((i) => `<path d="M-270 ${-220 + i * 210}l140 140 280 -280"/>`).join('')}</g>`
          : section === 'gaming'
            ? `<g fill="none" stroke="${colors.art}" stroke-width="35" transform="translate(870 ${artY}) rotate(12)"><path d="M-210 -360h420v720h-420zM-300 -270h600v540h-600zM-380 -180h760v360h-760z"/></g>`
            : section === 'activities' || section.startsWith('tracker:')
              ? `<g fill="none" stroke="${colors.art}" stroke-width="38" transform="translate(720 ${artY}) rotate(-18)">${[0, 1, 2].map((i) => `<path d="M${i * 130 - 200} -400l260 400 -260 400"/>`).join('')}</g>`
              : `<g fill="none" stroke="${colors.art}" stroke-width="40" transform="translate(820 ${artY}) rotate(-24)"><ellipse rx="300" ry="520"/><ellipse rx="210" ry="430"/><ellipse rx="120" ry="340"/></g>`;
  const annual = !!card.days && card.days.length > 31;
  let chart = '';
  if (annual && card.days) {
    const first = new Date(`${card.days[0].date}T12:00:00`);
    const offset = (first.getDay() + 6) % 7;
    const columns = Math.ceil((card.days.length + offset) / 7);
    const step = Math.min(21, 920 / columns),
      side = step - 4;
    const top = graphY - 7 * step;
    chart = card.days
      .map((day, i) => {
        const col = Math.floor((i + offset) / 7),
          row = (i + offset) % 7;
        return `<rect x="${80 + col * step}" y="${top + row * step}" width="${side}" height="${side}" rx="2" fill="${colors.ink}" opacity="${day.active ? '.95' : '.15'}"/>`;
      })
      .join('');
    chart += card.days
      .filter((d) => d.date.endsWith('-01'))
      .map((day) => {
        const i = card.days!.findIndex((d) => d.date === day.date);
        const label = new Date(`${day.date}T12:00:00`)
          .toLocaleDateString('en-US', { month: 'short' })
          .toUpperCase();
        return text(
          80 + Math.floor((i + offset) / 7) * step,
          top - 20,
          label,
          16,
          colors.soft,
          600,
          1,
        );
      })
      .join('');
  } else
    chart = card.bars
      .map((bar, i) => {
        const w = 920 / card.bars.length,
          h = 8 + (bar / max) * (tall ? 130 : 70);
        return `<rect x="${80 + i * w}" y="${graphY - h}" width="${w - 9}" height="${h}" rx="3" fill="${colors.ink}" opacity="${bar ? '.9' : '.2'}"/>`;
      })
      .join('');
  const chartLabel = annual
    ? `EVERY DOT, A DAY.  ${card.days!.filter((d) => d.active).length} / ${card.days!.length} ACTIVE`
    : card.bars.length
      ? 'YOUR RHYTHM, ON RECORD'
      : 'DO IT. DOCUMENT IT.';
  const name = custom.name?.trim().slice(0, 26).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}">
    <rect width="1080" height="${height}" fill="${colors.bg}"/>
    <g opacity="${theme === 'Signal' ? '.4' : '.22'}">${motif}</g>
    ${text(80, 118, 'doc.it', 58)}
    ${name ? `<text x="1000" y="113" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="23" font-weight="700" letter-spacing="2" fill="${colors.ink}">${escapeXml(name)}</text>` : ''}
    ${text(80, 198, `${(card.sectionLabel || '').toUpperCase().slice(0, 24)}${card.sectionLabel ? ' / ' : ''}${card.eyebrow}`, 21, colors.ink, 600, 3)}
    <path d="M80 237H1000" stroke="${colors.ink}" stroke-width="2" opacity=".4"/>
    ${headlines.map((line, i) => text(72, (tall ? 390 : 345) + i * 112, line, Math.min(104, Math.floor(1260 / Math.max(1, line.length))), colors.ink, 900, -4)).join('')}
    ${text(68, heroY, card.hero, card.hero.length > 6 ? 170 : tall ? 270 : 200, colors.ink, 900, -12)}
    ${text(82, heroY + 60, card.unit, 25, colors.ink, 600, 3)}
    ${showMetrics ? metrics.map((metric, i) => `<g>${text(80 + i * metricWidth, metricY, metric.value.slice(0, 14), metric.value.length > 9 ? 36 : 58)}${text(80 + i * metricWidth, metricY + 40, metric.label.toUpperCase().slice(0, 20), 16, colors.soft, 600, 1)}</g>`).join('') : ''}
    ${chart}
    ${text(80, graphY + 47, chartLabel, 18, colors.soft, 600, 2)}
    <path d="M80 ${height - 210}H1000" stroke="${colors.ink}" stroke-width="2" opacity=".4"/>
    ${text(80, height - 145, card.period, 26, colors.ink, 500)}
    ${text(80, height - 83, caption, caption.length > 50 ? 22 : 26, colors.soft, 500)}
    <path d="M940 ${height - 160}h56v56m0 -56l-60 60" fill="none" stroke="${colors.ink}" stroke-width="7"/>
  </svg>`;
}
