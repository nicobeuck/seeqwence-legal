// Builds the static legal site (GitHub Pages): /<lang>/<page>.html for the 11 app languages.
// Usage: node legal-site/build.mjs <output folder>
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const LANGUAGES = ['fr', 'en', 'es', 'pt', 'de', 'it', 'ar', 'hi', 'zh-Hans', 'ja', 'ru'];
export const PAGES = ['privacy', 'legal', 'terms', 'support'];
export const CONTACT = { name: 'Nicolas Isenboeck', email: 'contactnicolas.tellmemore@gmail.com' };

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = text => escape(text).replaceAll('{name}', escape(CONTACT.name))
  .replaceAll('{email}', '<a href="mailto:' + CONTACT.email + '">' + CONTACT.email + '</a>');

const STYLE = `body{margin:0;background:#131416;color:#f0f0f2;font:16px/1.55 -apple-system,system-ui,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:28px 20px 60px}a{color:#d4bfed}h1{font-size:26px;line-height:1.25;margin:18px 0 6px}
h2{font-size:17px;margin:26px 0 6px}.brand{font:700 18px ui-monospace,Menlo,monospace;letter-spacing:.04em}
.muted{color:#a8a8b3;font-size:14px}nav{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:15px;margin-top:10px}
nav a[aria-current]{color:#f0f0f2;text-decoration:none;font-weight:600}.langs{margin-top:34px;font-size:14px;line-height:2}
hr{border:0;border-top:1px solid #4a4a54;margin:20px 0}`;

export function renderPage(code, page, content, all) {
  const data = content.pages[page];
  const nav = PAGES.map(key => '<a href="' + key + '.html"' + (key === page ? ' aria-current="page"' : '') + '>' + escape(content.nav[key]) + '</a>').join('');
  const langs = LANGUAGES.map(other => '<a lang="' + other + '" href="../' + other + '/' + page + '.html">' + escape(all[other].name) + '</a>').join(' · ');
  const sections = data.sections.map(([title, paragraphs]) => '<h2>' + escape(title) + '</h2>' + paragraphs.map(text => '<p>' + fill(text) + '</p>').join('')).join('');
  return '<!doctype html><html lang="' + code + '" dir="' + (code === 'ar' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>SEEQWENCE · ' + escape(data.title) + '</title>' +
    '<style>' + STYLE + '</style></head><body><main><div class="brand">SEEQWENCE</div><nav>' + nav + '</nav><hr>' +
    '<h1>' + escape(data.title) + '</h1><p class="muted">' + escape(content.updated) + '</p>' +
    (content.prevails ? '<p class="muted">' + escape(content.prevails) + '</p>' : '') +
    (data.intro ? '<p>' + fill(data.intro) + '</p>' : '') + sections +
    '<hr><p class="muted">' + fill('{email}') + '</p><div class="langs">' + escape(content.languages) + ' : ' + langs + '</div></main></body></html>';
}

const INDEX = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SEEQWENCE · Informations légales</title><style>${STYLE}</style><script>
const codes=${JSON.stringify(LANGUAGES)};const page=(new URLSearchParams(location.search).get('page')||'privacy').replace(/[^a-z]/g,'');
const pref=(navigator.languages||[navigator.language||'fr']).map(l=>l.startsWith('zh')?'zh-Hans':l.slice(0,2));
const code=pref.find(l=>codes.includes(l))||'fr';location.replace(code+'/'+(${JSON.stringify(PAGES)}.includes(page)?page:'privacy')+'.html');
</script></head><body><main><div class="brand">SEEQWENCE</div><p><a href="fr/privacy.html">Confidentialité</a> · <a href="en/privacy.html">Privacy</a></p></main></body></html>`;

export async function build(output, all) {
  for (const code of LANGUAGES) {
    await mkdir(join(output, code), { recursive: true });
    for (const page of PAGES) await writeFile(join(output, code, page + '.html'), renderPage(code, page, all[code], all));
  }
  await writeFile(join(output, 'index.html'), INDEX);
  await writeFile(join(output, '.nojekyll'), '');
}

if (process.argv[2]) {
  const all = {};
  for (const code of LANGUAGES) all[code] = (await import('./content/' + code + '.mjs')).default;
  await build(process.argv[2], all);
  console.log('Pages générées :', LANGUAGES.length * PAGES.length);
}
