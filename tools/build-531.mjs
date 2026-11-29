// Builds the 5/3/1 calculator pages, German and English, from one template:
//   531-rechner/index.html and 531-calculator/index.html
//
//   node tools/build-531.mjs
//
// The pages are never edited by hand. The tables are already filled in with the
// example values, so they can be read without scripts; the same functions that
// fill them here run in the page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://miggelschumacher-a11y.github.io/concept-coach-website/';
const PLAY = 'https://play.google.com/store/apps/details?id=com.coco.conceptcoach';

/* ---------- the calculation (copied into the page as it stands) ---------- */
const WEEKS = [
  [[65, '5'], [75, '5'], [85, '5+']],
  [[70, '3'], [80, '3'], [90, '3+']],
  [[75, '5'], [85, '3'], [95, '1+']],
  [[40, '5'], [50, '5'], [60, '5']],
];
// id, step per cycle in kg and in lbs, example 1RM in kg
const LIFTS = [
  ['squat', 5, 10, 120],
  ['bench', 2.5, 5, 90],
  ['deadlift', 5, 10, 150],
  ['press', 2.5, 5, 60],
];
function roundTo(weight, step) { return Math.round(weight / step) * step; }
// Training max of a cycle: a share of the 1RM, plus the step for every cycle already done.
function trainingMax(oneRm, share, cycle, stepPerCycle) { return (oneRm * share) / 100 + (cycle - 1) * stepPerCycle; }
function setsOf(tm, week, rounding) { return WEEKS[week].map(([percent, reps]) => ({ percent, reps, weight: roundTo((tm * percent) / 100, rounding) })); }
// The same estimate Concept Coach uses (Epley).
function estimate(weight, reps) { return weight > 0 && reps > 0 ? (reps === 1 ? weight : weight * (1 + reps / 30)) : 0; }
function tables(state, text) {
  const num = (n) => Number(Math.round(n * 100) / 100).toLocaleString(text.locale, { maximumFractionDigits: 2 });
  return WEEKS.map((week, w) => {
    const rows = LIFTS.map(([id, stepKg, stepLbs], i) => {
      const oneRm = state.max[i];
      if (!(oneRm > 0)) return '';
      const tm = trainingMax(oneRm, state.share, state.cycle, state.unit === 'lbs' ? stepLbs : stepKg);
      const cells = setsOf(tm, w, state.rounding)
        .map((s) => `<td><b>${num(s.weight)}</b> <span>× ${s.reps}</span></td>`).join('');
      return `<tr><th scope="row">${text.lifts[i]}<small>${text.tm} ${num(tm)} ${state.unit}</small></th>${cells}</tr>`;
    }).join('');
    const heads = week.map(([percent], i) => `<th scope="col">${text.set} ${i + 1}<small>${percent} %</small></th>`).join('');
    return `<section class="week"><h3>${text.weeks[w]}</h3><div class="scroll"><table><thead><tr><th scope="col">${text.lift} (${state.unit})</th>${heads}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }).join('');
}
const SHARED = [
  `const WEEKS = ${JSON.stringify(WEEKS)};`, `const LIFTS = ${JSON.stringify(LIFTS)};`,
  roundTo, trainingMax, setsOf, estimate, tables,
].map(String).join('\n');

/* ---------- the two languages ---------- */
const exampleState = { max: LIFTS.map((l) => l[3]), share: 90, cycle: 1, rounding: 2.5, unit: 'kg' };
const round = (tm, p) => roundTo((tm * p) / 100, 2.5);
const ex = (locale) => [65, 75, 85].map((p) => round(90, p).toLocaleString(locale));

const PAGES = {
  de: {
    dir: '531-rechner', home: '../', other: 'en', locale: 'de-DE', ogLocale: 'de_DE', image: 'social-preview.jpg',
    title: '5/3/1-Rechner: deine Gewichte für alle 4 Wochen',
    description: 'Kostenloser 5/3/1-Rechner nach Wendler: 1RM eingeben und Trainingsmax, Sätze und Gewichte für Kniebeuge, Bankdrücken, Kreuzheben und Schulterdrücken sehen.',
    text: { locale: 'de-DE', lifts: ['Kniebeuge', 'Bankdrücken', 'Kreuzheben', 'Schulterdrücken'], lift: 'Übung', set: 'Satz', tm: 'Trainingsmax',
      weeks: ['Woche 1: 5er-Woche', 'Woche 2: 3er-Woche', 'Woche 3: 5/3/1-Woche', 'Woche 4: Deload (Entlastung)'] },
    ui: { h1: '5/3/1-Rechner', lead: 'Trage dein Maximalgewicht für eine Wiederholung (1RM) ein. Der Rechner zeigt dir für jede der vier Wochen, welches Gewicht auf die Stange gehört.',
      inputs: 'Dein 1RM', unit: 'Einheit', share: 'Trainingsmax', share90: '90 % vom 1RM (empfohlen)', share85: '85 % vom 1RM (vorsichtig)', share100: '100 % (eingetragener Wert ist das Trainingsmax)',
      cycle: 'Zyklus', rounding: 'Runden auf', example: 'Vorbelegt sind Beispielwerte. Ersetze sie durch deine eigenen. Leere Felder werden ausgelassen.',
      estTitle: '1RM unbekannt? Aus einem Satz schätzen', estWeight: 'Gewicht', estReps: 'Wiederholungen', estFor: 'Für', estApply: 'Übernehmen', estResult: 'Geschätztes 1RM',
      print: 'Drucken', share_hint: 'Tipp: Speichere die Seite als Lesezeichen, dann bleiben deine Werte erhalten.', plus: '„+“ heißt: so viele saubere Wiederholungen wie möglich, mindestens die genannte Zahl.',
      switch: 'English', homeLink: 'Concept Coach', privacy: 'Datenschutz', imprint: 'Impressum' },
    article: () => {
      const [a, b, c] = ex('de-DE');
      return `<h2>So funktioniert 5/3/1</h2>
<p>5/3/1 ist ein Kraftprogramm von Jim Wendler. Ein Zyklus dauert vier Wochen: drei Wochen mit steigendem Gewicht und eine leichte Woche zur Erholung. Trainiert werden vier Hauptübungen, meist eine pro Trainingstag.</p>
<p>Gerechnet wird nicht mit dem echten Maximum, sondern mit dem <strong>Trainingsmax</strong>. Üblich sind 90 % des 1RM, manche starten mit 85 %. So bleibt in den ersten Zyklen Luft nach oben.</p>
<p>Die Tabellen zeigen die <strong>Arbeitssätze</strong>. Davor wärmst du dich auf, üblich sind 40, 50 und 60 % des Trainingsmax mit 5, 5 und 3 Wiederholungen. In der leichten Woche entfällt das meist, weil ihre Sätze selbst so leicht sind.</p>
<h2>Rechenbeispiel</h2>
<p>1RM beim Bankdrücken: 100 kg. Trainingsmax: 90 kg. In Woche 1 sind es 65, 75 und 85 % davon, gerundet auf 2,5 kg: <strong>${a} kg × 5, ${b} kg × 5 und ${c} kg × 5+</strong>.</p>
<h2>Nach den vier Wochen</h2>
<p>Das Trainingsmax steigt: um 2,5 kg bei Bankdrücken und Schulterdrücken, um 5 kg bei Kniebeuge und Kreuzheben. Wähle oben den nächsten Zyklus, dann ist die Steigerung eingerechnet. Schaffst du die geforderten Wiederholungen nicht mehr, senke das Trainingsmax und baue neu auf.</p>
<h2>Häufige Fehler</h2>
<ul><li><strong>Zu hohes Trainingsmax.</strong> Wer zu schwer beginnt, bleibt früh stecken.</li>
<li><strong>Bis zum Muskelversagen im letzten Satz.</strong> Höre auf, wenn die Technik leidet.</li>
<li><strong>Die leichte Woche auslassen.</strong> Sie gehört zum Plan.</li></ul>
<h2>5/3/1 in der App trainieren</h2>
<p>Concept Coach enthält den Plan als Vorlage und rechnet die Sätze aus deinem 1RM. Für dieselben Gewichte wie hier stelle in der Config die <strong>Berechnungsbasis</strong> auf 90 % (ab Version 1.0.43). Sie gilt für alle prozentbasierten Übungen.</p>
<p><a class="play" href="${PLAY}" target="_blank" rel="noopener">Concept Coach bei Google Play</a></p>
<p class="note">Trainiere mit sauberer Technik und sichere schwere Sätze ab. Der Rechner ersetzt keine Trainings- oder medizinische Beratung. „5/3/1“ ist eine Methode von Jim Wendler. Concept Coach ist eine unabhängige Umsetzung und steht in keiner Verbindung zu ihm.</p>`;
    },
  },
  en: {
    dir: '531-calculator', home: '../en/', other: 'de', locale: 'en-US', ogLocale: 'en_US', image: 'social-preview-en.jpg',
    title: '5/3/1 Calculator: Your Weights for All 4 Weeks',
    description: 'Free 5/3/1 calculator based on Wendler: enter your 1RM and get training max, sets and weights for squat, bench press, deadlift and overhead press.',
    text: { locale: 'en-US', lifts: ['Squat', 'Bench press', 'Deadlift', 'Overhead press'], lift: 'Lift', set: 'Set', tm: 'Training max',
      weeks: ['Week 1: fives', 'Week 2: threes', 'Week 3: 5/3/1', 'Week 4: deload'] },
    ui: { h1: '5/3/1 Calculator', lead: 'Enter your one-rep max (1RM). The calculator shows which weight goes on the bar in each of the four weeks.',
      inputs: 'Your 1RM', unit: 'Unit', share: 'Training max', share90: '90 % of 1RM (recommended)', share85: '85 % of 1RM (conservative)', share100: '100 % (the value entered is the training max)',
      cycle: 'Cycle', rounding: 'Round to', example: 'The fields hold example values. Replace them with your own. Empty fields are left out.',
      estTitle: 'Don’t know your 1RM? Estimate it from a set', estWeight: 'Weight', estReps: 'Reps', estFor: 'For', estApply: 'Apply', estResult: 'Estimated 1RM',
      print: 'Print', share_hint: 'Tip: bookmark the page to keep your numbers.', plus: '“+” means as many clean reps as possible, at least the number shown.',
      switch: 'Deutsch', homeLink: 'Concept Coach', privacy: 'Privacy', imprint: 'Legal notice' },
    article: () => {
      const [a, b, c] = ex('en-US');
      return `<h2>How 5/3/1 works</h2>
<p>5/3/1 is a strength programme by Jim Wendler. One cycle takes four weeks: three weeks of increasing weight and one light week to recover. There are four main lifts, usually one per training day.</p>
<p>The percentages are not taken from your true maximum but from a <strong>training max</strong>. 90 % of your 1RM is common, some start at 85 %. That leaves room to grow during the first cycles.</p>
<p>The tables show the <strong>working sets</strong>. Warm up before them: 40, 50 and 60 % of the training max for 5, 5 and 3 reps are common. In the light week this is usually skipped, because its sets are that light themselves.</p>
<h2>Worked example</h2>
<p>Bench press 1RM: 100 kg. Training max: 90 kg. Week 1 uses 65, 75 and 85 % of it, rounded to 2.5 kg: <strong>${a} kg × 5, ${b} kg × 5 and ${c} kg × 5+</strong>.</p>
<h2>After the four weeks</h2>
<p>The training max goes up: by 2.5 kg (5 lbs) for bench press and overhead press, by 5 kg (10 lbs) for squat and deadlift. Choose the next cycle above and the increase is included. If you can no longer hit the required reps, lower the training max and build up again.</p>
<h2>Common mistakes</h2>
<ul><li><strong>A training max that is too high.</strong> Starting too heavy means stalling early.</li>
<li><strong>Going to failure on the last set.</strong> Stop when your technique suffers.</li>
<li><strong>Skipping the light week.</strong> It is part of the programme.</li></ul>
<h2>Train 5/3/1 in the app</h2>
<p>Concept Coach includes the plan as a template and calculates the sets from your 1RM. To get the same weights as here, set the <strong>calculation basis</strong> in Config to 90 % (from version 1.0.43). It applies to all percentage-based exercises.</p>
<p><a class="play" href="${PLAY}" target="_blank" rel="noopener">Concept Coach on Google Play</a></p>
<p class="note">Train with good technique and use safeties on heavy sets. The calculator is no substitute for coaching or medical advice. 5/3/1 is a method by Jim Wendler. Concept Coach is an independent implementation and is not affiliated with him.</p>`;
    },
  },
};

const CSS = `
:root{color-scheme:light dark;--ground:#eef0f4;--card:#fff;--line:#d3d8e2;--ink:#141820;--muted:#535c6e;--accent:#c4105a;--accent2:#c62a0b}
@media (prefers-color-scheme:dark){:root{--ground:#14161c;--card:#1c1f27;--line:#30343f;--ink:#f1f2f5;--muted:#a7aebd;--accent:#ff5c9a;--accent2:#ff7a52}}
*{box-sizing:border-box}
body{margin:0;background:var(--ground);color:var(--ink);font:17px/1.6 'Barlow',system-ui,sans-serif}
main,header,footer{max-width:860px;margin:0 auto;padding:0 16px}
header{display:flex;justify-content:space-between;align-items:center;padding-top:16px;font-family:'Chakra Petch',sans-serif;font-weight:700}
a{color:var(--accent)}
header a{text-decoration:none;color:var(--ink)}
h1,h2,h3{font-family:'Chakra Petch',sans-serif;line-height:1.2;text-wrap:balance}
h1{font-size:clamp(2rem,6vw,2.8rem);margin:28px 0 8px}
h2{margin:36px 0 8px;font-size:1.45rem}
h3{margin:24px 0 8px;font-size:1.1rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
label{display:flex;flex-direction:column;gap:4px;font-size:.9rem;color:var(--muted)}
input,select,button{font:inherit;color:var(--ink);background:var(--ground);border:1px solid var(--line);border-radius:6px;padding:8px 10px;min-width:0;width:100%}
input{font-family:'IBM Plex Mono',monospace;text-align:right}
button{cursor:pointer;width:auto;font-weight:600}
button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.options{margin-top:14px}
.hint{font-size:.88rem;color:var(--muted);margin:10px 0 0}
details{margin-top:14px} summary{cursor:pointer;font-weight:600}
.est{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;align-items:end;margin-top:10px}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);font-variant-numeric:tabular-nums}
th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:right;white-space:nowrap}
th:first-child{text-align:left}
th small{display:block;font-weight:400;color:var(--muted);font-size:.78rem}
td b{font-family:'IBM Plex Mono',monospace;font-size:1.05rem}
td span{color:var(--muted);font-size:.9rem}
.play{display:inline-block;background:linear-gradient(100deg,#c4105a,#c62a0b);color:#fff;padding:12px 22px;border-radius:6px;font-weight:600;text-decoration:none}
.note{font-size:.85rem;color:var(--muted)}
footer{border-top:1px solid var(--line);margin-top:36px;padding-top:16px;padding-bottom:40px;font-size:.9rem}
@media (max-width:520px){th,td{padding:6px 5px;font-size:.85rem} th small{font-size:.7rem} td b{font-size:.92rem}}
@media print{header,footer,.card,article,.play,.hint{display:none} body{background:#fff;color:#000;font-size:12px} .week{break-inside:avoid} h1{margin-top:0}}
`;

const urlOf = (l) => SITE + PAGES[l].dir + '/';
for (const [lang, page] of Object.entries(PAGES)) {
  const u = page.ui;
  const t = page.text;
  const data = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: u.h1, url: urlOf(lang), description: page.description, inLanguage: lang,
    applicationCategory: 'HealthApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    author: { '@type': 'Person', name: 'Michael Schumacher' },
  };
  const option = (value, label, chosen) => `<option value="${value}"${chosen ? ' selected' : ''}>${label}</option>`;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<link rel="canonical" href="${urlOf(lang)}">
<link rel="alternate" hreflang="de" href="${urlOf('de')}">
<link rel="alternate" hreflang="en" href="${urlOf('en')}">
<link rel="alternate" hreflang="x-default" href="${urlOf('en')}">
<link rel="icon" type="image/png" sizes="192x192" href="../icon-192.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Concept Coach">
<meta property="og:locale" content="${page.ogLocale}">
<meta property="og:url" content="${urlOf(lang)}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:image" content="${SITE}${page.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data)}</script>
<link rel="stylesheet" href="../fonts/fonts.css">
<style>${CSS}</style>
</head>
<body>
<header><a href="${page.home}">${u.homeLink}</a><a href="../${PAGES[page.other].dir}/" id="switch" hreflang="${page.other}" lang="${page.other}">${u.switch}</a></header>
<main>
<h1>${u.h1}</h1>
<p>${u.lead}</p>
<form class="card" id="form">
<div class="grid">
${LIFTS.map(([id, , , value], i) => `<label>${t.lifts[i]} · ${u.inputs}<input type="number" inputmode="decimal" min="0" max="2000" step="0.5" id="${id}" value="${value}"></label>`).join('\n')}
</div>
<div class="grid options">
<label>${u.unit}<select id="unit">${option('kg', 'kg', true)}${option('lbs', 'lbs')}</select></label>
<label>${u.share}<select id="share">${option(90, u.share90, true)}${option(85, u.share85)}${option(100, u.share100)}</select></label>
<label>${u.cycle}<select id="cycle">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => option(n, n, n === 1)).join('')}</select></label>
<label>${u.rounding}<select id="rounding">${option(1, '1')}${option(2.5, (2.5).toLocaleString(page.locale), true)}${option(5, '5')}</select></label>
</div>
<p class="hint">${u.example}</p>
<details>
<summary>${u.estTitle}</summary>
<div class="est">
<label>${u.estFor}<select id="estLift">${LIFTS.map(([id], i) => option(id, t.lifts[i])).join('')}</select></label>
<label>${u.estWeight}<input type="number" inputmode="decimal" min="0" max="2000" step="0.5" id="estWeight"></label>
<label>${u.estReps}<input type="number" inputmode="numeric" min="1" max="15" step="1" id="estReps"></label>
<button type="button" id="estApply" disabled>${u.estApply}</button>
</div>
<p class="hint" aria-live="polite">${u.estResult}: <b id="estOut">–</b></p>
</details>
</form>
<p class="hint">${u.plus}</p>
<div id="plan">${tables(exampleState, t)}</div>
<p><button type="button" id="print">${u.print}</button></p>
<p class="hint">${u.share_hint}</p>
<article>
${page.article()}
</article>
</main>
<footer><a href="${page.home}">${u.homeLink}</a> · <a href="../datenschutz.html">${u.privacy}</a> · <a href="../impressum.html">${u.imprint}</a></footer>
<script>
(function () {
${SHARED}
const TEXT = ${JSON.stringify(t)};
const $ = (id) => document.getElementById(id);
const number = (id) => { const n = parseFloat($(id).value); return n > 0 ? Math.min(n, 2000) : 0; };
const read = () => ({ max: LIFTS.map(([id]) => number(id)), share: +$('share').value, cycle: +$('cycle').value, rounding: +$('rounding').value, unit: $('unit').value });
const FIELDS = LIFTS.map(([id]) => id).concat(['unit', 'share', 'cycle', 'rounding']);

// The values stand behind the # of the address: a bookmark keeps them, and nothing is sent or stored.
function restore() {
  const given = new URLSearchParams(location.hash.slice(1));
  for (const id of FIELDS) {
    if (!given.has(id)) continue;
    const field = $(id), before = field.value;
    field.value = given.get(id);
    if (field.tagName === 'SELECT' && field.value !== given.get(id)) field.value = before;
  }
}
function render() {
  $('plan').innerHTML = tables(read(), TEXT);
  $('switch').hash = location.hash;
}
function changed() {
  history.replaceState(null, '', '#' + new URLSearchParams(FIELDS.map((id) => [id, $(id).value])));
  render();
}
let estimated = 0;
function estimateNow() {
  const reps = Math.floor(number('estReps'));
  estimated = reps <= 15 ? Math.round(estimate(number('estWeight'), reps) * 10) / 10 : 0;
  $('estOut').textContent = estimated ? estimated.toLocaleString(TEXT.locale) + ' ' + $('unit').value : '–';
  $('estApply').disabled = !estimated;
}
for (const id of FIELDS) $(id).addEventListener('input', changed);
$('unit').addEventListener('input', () => { $('rounding').value = $('unit').value === 'lbs' ? '5' : '2.5'; changed(); estimateNow(); });
for (const id of ['estWeight', 'estReps']) $(id).addEventListener('input', estimateNow);
$('estApply').addEventListener('click', () => { $($('estLift').value).value = estimated; changed(); });
$('form').addEventListener('submit', (e) => e.preventDefault());
$('print').addEventListener('click', () => window.print());
window.addEventListener('hashchange', () => { restore(); render(); });
restore();
render();
})();
</script>
</body>
</html>
`;
  fs.mkdirSync(path.join(root, page.dir), { recursive: true });
  fs.writeFileSync(path.join(root, page.dir, 'index.html'), html);
  console.log(page.dir, html.length, 'bytes, title', page.title.length, 'description', page.description.length);
}
