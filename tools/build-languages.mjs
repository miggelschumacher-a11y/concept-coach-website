// Gives every language its own address: builds <lang>/index.html from index.html (German, the source)
// and i18n.js, and writes the language links into index.html and sitemap.xml.
//
//   node tools/build-languages.mjs
//
// Run it after every change to index.html or i18n.js. The folders it builds are never edited by hand.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://miggelschumacher-a11y.github.io/concept-coach-website/';
const SOURCE = 'de';
const FALLBACK = 'en'; // for visitors whose language has no page (hreflang="x-default")

// Title and description of each page, as search results and link previews show them.
const META = {
  de: ['de_DE', 'Concept Coach – Krafttraining-App mit 5/3/1, 5x5 und GZCLP', 'Trainingstagebuch für Kraftsport auf Android: Sätze protokollieren, Gewichte automatisch steigern und mit 12 Plänen wie 5/3/1, 5x5 und GZCLP trainieren.'],
  en: ['en_US', 'Concept Coach – Strength Training App: 5/3/1, 5x5, GZCLP', 'Workout log for strength training on Android: record your sets, let the weights progress automatically and train with 12 plans such as 5/3/1, 5x5 and GZCLP.'],
  es: ['es_ES', 'Concept Coach – App de fuerza con 5/3/1, 5x5 y GZCLP', 'Diario de entrenamiento de fuerza para Android: registra tus series, sube peso automáticamente y entrena con 12 planes como 5/3/1, 5x5 y GZCLP.'],
  pt: ['pt_PT', 'Concept Coach – App de musculação com 5/3/1, 5x5 e GZCLP', 'Diário de treino de força para Android: regista as tuas séries, aumenta as cargas automaticamente e treina com 12 planos como 5/3/1, 5x5 e GZCLP.'],
  it: ['it_IT', 'Concept Coach – App per la forza: 5/3/1, 5x5 e GZCLP', 'Diario di allenamento per la forza su Android: registra le serie, aumenta i carichi automaticamente e allenati con 12 piani come 5/3/1, 5x5 e GZCLP.'],
  nl: ['nl_NL', 'Concept Coach – Krachttraining-app met 5/3/1, 5x5, GZCLP', 'Trainingsdagboek voor krachttraining op Android: leg je sets vast, laat de gewichten automatisch stijgen en train met 12 schema’s zoals 5/3/1, 5x5 en GZCLP.'],
  pl: ['pl_PL', 'Concept Coach – aplikacja siłowa: 5/3/1, 5x5 i GZCLP', 'Dziennik treningu siłowego na Androida: zapisuj serie, zwiększaj ciężary automatycznie i trenuj według 12 planów, takich jak 5/3/1, 5x5 i GZCLP.'],
  ru: ['ru_RU', 'Concept Coach – силовые тренировки: 5/3/1, 5x5, GZCLP', 'Дневник силовых тренировок для Android: записывайте подходы, увеличивайте веса автоматически и тренируйтесь по 12 программам, среди них 5/3/1, 5x5 и GZCLP.'],
  hu: ['hu_HU', 'Concept Coach – erőedző app: 5/3/1, 5x5 és GZCLP', 'Erőedzés-napló Androidra: rögzítsd a sorozataidat, növeld automatikusan a súlyokat, és eddz 12 tervvel, például 5/3/1, 5x5 és GZCLP.'],
  da: ['da_DK', 'Concept Coach – styrketræningsapp: 5/3/1, 5x5 og GZCLP', 'Træningsdagbog til styrketræning på Android: registrér dine sæt, lad vægtene stige automatisk, og træn med 12 programmer som 5/3/1, 5x5 og GZCLP.'],
  no: ['nb_NO', 'Concept Coach – styrketreningsapp: 5/3/1, 5x5 og GZCLP', 'Treningsdagbok for styrketrening på Android: loggfør settene, la vektene øke automatisk, og tren med 12 programmer som 5/3/1, 5x5 og GZCLP.'],
  sv: ['sv_SE', 'Concept Coach – styrketräningsapp: 5/3/1, 5x5 och GZCLP', 'Träningsdagbok för styrketräning på Android: logga dina set, låt vikterna öka automatiskt och träna med 12 program som 5/3/1, 5x5 och GZCLP.'],
  fi: ['fi_FI', 'Concept Coach – voimaharjoittelu: 5/3/1, 5x5 ja GZCLP', 'Voimaharjoittelun päiväkirja Androidille: kirjaa sarjat, anna painojen nousta automaattisesti ja treenaa 12 ohjelmalla, kuten 5/3/1, 5x5 ja GZCLP.'],
  cs: ['cs_CZ', 'Concept Coach – silový trénink: 5/3/1, 5x5 a GZCLP', 'Deník silového tréninku pro Android: zapisujte série, nechte váhy automaticky růst a trénujte podle 12 plánů, například 5/3/1, 5x5 a GZCLP.'],
  tr: ['tr_TR', 'Concept Coach – Kuvvet antrenmanı: 5/3/1, 5x5, GZCLP', 'Android için kuvvet antrenmanı günlüğü: setlerini kaydet, ağırlıklar otomatik artsın ve 5/3/1, 5x5, GZCLP gibi 12 programla antrenman yap.'],
  ar: ['ar_AR', 'Concept Coach – تطبيق تمارين القوة: 5/3/1 و5x5 وGZCLP', 'سجلّ تمارين القوة على أندرويد: دوّن مجموعاتك ودع الأوزان تزيد تلقائيًا وتدرّب وفق 12 خطة مثل 5/3/1 و5x5 وGZCLP.'],
  zh: ['zh_CN', 'Concept Coach – 力量训练应用：5/3/1、5x5、GZCLP', 'Android 力量训练日志：记录每一组，重量自动递增，并按 5/3/1、5x5、GZCLP 等 12 个计划训练。'],
  ja: ['ja_JP', 'Concept Coach – 筋トレアプリ：5/3/1・5x5・GZCLP', 'Android向け筋力トレーニング記録アプリ。セットを記録すると重量が自動で進み、5/3/1、5x5、GZCLPなど12のプログラムで練習できます。'],
  el: ['el_GR', 'Concept Coach – εφαρμογή δύναμης: 5/3/1, 5x5, GZCLP', 'Ημερολόγιο προπόνησης δύναμης για Android: καταγράψτε τα σετ, αφήστε τα κιλά να ανεβαίνουν αυτόματα και προπονηθείτε με 12 προγράμματα όπως 5/3/1, 5x5 και GZCLP.'],
};

const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, text) => {
  fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
  fs.writeFileSync(path.join(root, f), text);
};
global.window = {};
createRequire(import.meta.url)(path.join(root, 'i18n.js'));
const { CC_I18N: dict, CC_LANGS: langs } = global.window;
for (const l of langs) if (!META[l]) throw new Error('no title and description for ' + l);

const urlOf = (l) => (l === SOURCE ? SITE : `${SITE}${l}/`);
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const alternates = [...langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlOf(l)}">`), `<link rel="alternate" hreflang="x-default" href="${urlOf(FALLBACK)}">`];

// The part of the head that differs from page to page stands between two markers.
const START = '<!-- language:start (built by tools/build-languages.mjs) -->';
const END = '<!-- language:end -->';
const block = (l) => [START, `<script>window.CC_PAGE_LANG='${l}';window.CC_ROOT='${l === SOURCE ? './' : '../'}';</script>`, ...alternates, END].join('\n');

let source = read('index.html');
const nl = source.includes('\r\n') ? '\r\n' : '\n';
source = source.replace(/\r\n/g, '\n');
if (source.includes(START)) {
  source = source.slice(0, source.indexOf(START)) + block(SOURCE) + source.slice(source.indexOf(END) + END.length);
} else {
  const anchor = `<link rel="canonical" href="${SITE}">`;
  if (source.split(anchor).length !== 2) throw new Error('canonical link not found in index.html');
  source = source.replace(anchor, () => `${anchor}\n${block(SOURCE)}`);
}
write('index.html', source.replace(/\n/g, nl));

// Everything outside <script> and <style>: only there are tags to translate.
const outsideCode = (html, change) =>
  html.split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/).map((part, i) => (i % 2 ? part : change(part))).join('');

// Replaces what stands inside every element carrying the attribute (as the page's own script does).
const fill = (html, attribute, content) => {
  const open = new RegExp(`<([a-zA-Z][a-zA-Z0-9]*)\\b[^<>]*?\\s${attribute}="([^"]+)"[^<>]*>`, 'g');
  let out = '';
  let done = 0;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const value = content(m[2]);
    if (value == null) continue;
    const tags = new RegExp(`<(/?)${m[1]}\\b[^<>]*>`, 'g');
    tags.lastIndex = open.lastIndex;
    let depth = 1;
    let close;
    while (depth && (close = tags.exec(html))) depth += close[1] ? -1 : 1;
    if (depth) throw new Error(`no end of <${m[1]}> with ${attribute}="${m[2]}"`);
    out += html.slice(done, open.lastIndex) + value;
    done = close.index;
    open.lastIndex = close.index;
  }
  return out + html.slice(done);
};

// Pictures inside the page become files, so that the 18 built pages do not each carry a copy.
const pictures = new Map();
const outsource = (html) =>
  html.replace(/(src|href)="data:image\/(png|jpe?g|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)"/g, (m, a, type, data) => {
    const bytes = Buffer.from(data, 'base64');
    const name = `img/${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${type.replace('jpeg', 'jpg').replace('svg+xml', 'svg')}`;
    if (!pictures.has(name)) pictures.set(name, bytes);
    return `${a}="../${name}"`;
  });

const [, , sourceDescription] = META[SOURCE];
for (const l of langs.filter((x) => x !== SOURCE)) {
  const [locale, title, description] = META[l];
  const texts = dict[l];
  let html = source.slice(0, source.indexOf(START)) + block(l) + source.slice(source.indexOf(END) + END.length);
  html = outsideCode(html, (part) => {
    part = fill(part, 'data-i18n', (key) => (typeof texts[key] === 'string' ? texts[key] : null));
    part = fill(part, 'data-i18n-list', (key) => (Array.isArray(texts[key]) ? texts[key].map((v) => `<span>${v}</span>`).join('') : null));
    return part.replace(/<[^<>]*\sdata-i18n-attr="([^":]+):([^"]+)"[^<>]*>/g, (tag, name, key) =>
      texts[key] == null ? tag : tag.replace(new RegExp(`(\\s${name}=")[^"]*(")`), (m, a, b) => a + attr(texts[key]) + b));
  });
  const once = (from, to) => {
    if (!html.includes(from)) throw new Error(`${l}: not found: ${from.slice(0, 60)}`);
    html = html.replace(from, () => to);
  };
  once('<html lang="de">', `<html lang="${l}">`);
  once(`<title>${META[SOURCE][1]}</title>`, `<title>${title}</title>`);
  once(`<meta name="description" content="${sourceDescription}">`, `<meta name="description" content="${attr(description)}">`);
  once(`<link rel="canonical" href="${SITE}">`, `<link rel="canonical" href="${urlOf(l)}">`);
  once('<meta property="og:locale" content="de_DE">', `<meta property="og:locale" content="${locale}">`);
  once(`<meta property="og:url" content="${SITE}">`, `<meta property="og:url" content="${urlOf(l)}">`);
  once(`<meta property="og:title" content="${META[SOURCE][1]}">`, `<meta property="og:title" content="${attr(title)}">`);
  once(`<meta property="og:description" content="${sourceDescription}">`, `<meta property="og:description" content="${attr(description)}">`);
  once(`<meta property="og:image" content="${SITE}social-preview.jpg">`, `<meta property="og:image" content="${SITE}social-preview-en.jpg">`);
  once('<meta property="og:image:alt" content="Concept Coach: Jeder Satz zählt. Jedes Kilo auch.">', '<meta property="og:image:alt" content="Concept Coach">');
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, json, b) =>
    a + JSON.stringify({ ...JSON.parse(json), description, url: urlOf(l), inLanguage: l }) + b);
  once('href="531-rechner/"', 'href="531-calculator/"'); // checks that it is there ...
  html = html.replaceAll('href="531-rechner/"', 'href="531-calculator/"'); // ... and takes the other places along
  // The pages lie one folder down.
  html = outsideCode(html, (part) => outsource(part).replace(/(\s(?:href|src))="(?!https?:|mailto:|tel:|data:|#|\.\.\/|\/)([^"]+)"/g, '$1="../$2"'));
  html = html.replace('<link rel="stylesheet" href="fonts/fonts.css">', '<link rel="stylesheet" href="../fonts/fonts.css">').replace('<script src="i18n.js"></script>', '<script src="../i18n.js"></script>');
  if (/(href|src)="(fonts\/|i18n\.js|datenschutz\.html|impressum\.html|icon-|531-)/.test(html)) throw new Error(l + ': a link still points into the folder itself');
  write(`${l}/index.html`, html.replace(/\n/g, nl));
}
for (const [name, bytes] of pictures) write(name, bytes);

const day = new Date().toISOString().slice(0, 10);
const entry = (loc, extra = '') => `  <url><loc>${loc}</loc><lastmod>${day}</lastmod>${extra}</url>\n`;
// The calculator pages (tools/build-531.mjs), German and English.
const calculators = { de: `${SITE}531-rechner/`, en: `${SITE}531-calculator/`, 'x-default': `${SITE}531-calculator/` };
const calculatorLinks = Object.entries(calculators).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join('');
const links = [...langs.map((l) => [l, urlOf(l)]), ['x-default', urlOf(FALLBACK)]].map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join('');
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
  + langs.map((l) => entry(urlOf(l), links)).join('') + entry(calculators.de, calculatorLinks) + entry(calculators.en, calculatorLinks) + entry(SITE + 'datenschutz.html') + entry(SITE + 'impressum.html') + '</urlset>\n');
console.log(`${langs.length - 1} language pages, ${pictures.size} pictures`);
