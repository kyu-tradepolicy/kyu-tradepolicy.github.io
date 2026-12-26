// Run after editing publications.json or the featured questions in research.html.
// The committed HTML works on GitHub Pages without a build service or JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const page = new URL('../research.html', import.meta.url);
const html = readFileSync(page, 'utf8');
const papers = JSON.parse(readFileSync(new URL('../publications.json', import.meta.url), 'utf8'));
const feature = JSON.parse(html.match(/<script type="application\/json" id="focusdata">([\s\S]*?)<\/script>/)[1])[0];
const selected = papers.find(p => p.id === feature.id);
assert(selected && papers.length === new Set(papers.map(p => p.id)).size);
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const labels = {
  en: {question: 'Research Question', findings: 'Key Findings', message: 'Key Message'},
  ko: {question: '연구 질문', findings: '주요 결과', message: '핵심 메시지'}
};
function summary(p) {
  const lines = [];
  for (const lang of ['en', 'ko']) {
    for (const [key, value] of Object.entries(p.summary?.[lang] || {})) {
      assert(labels[lang][key]);
      lines.push(`<p lang="${lang}"><strong>${labels[lang][key]}</strong> ${escape(value)}</p>`);
    }
  }
  return lines.length ? '<details class="abstract"><summary>Summary</summary>' + lines.join('') + '</details>' : '';
}

function article(p) {
  assert(/^[a-z0-9-]+$/i.test(p.id) && p.englishTitle && p.year && p.publication);
  const commissioned = p.type === 'Commissioned work';
  const links = [];
  if (p.file) links.push(['PDF in ' + p.language, 'papers/' + encodeURIComponent(p.file)]);
  if (p.doi) links.push(['DOI', 'https://doi.org/' + p.doi]);
  if (p.publisherUrl) links.push(['Publisher', p.publisherUrl]);
  assert(commissioned ? !links.length && !p.video?.url : links.length);
  if (p.video?.url) links.push([p.video.englishSubtitles ? 'Video (English subtitles)' : 'Video', p.video.url]);
  const sources = links.map(([label, url]) => {
    assert(/^(https:\/\/|papers\/)/.test(url));
    return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
  }).join(' · ');
  const original = p.language === 'Korean' || (commissioned && p.originalTitle)
    ? `<p lang="ko" class="original">${escape(p.originalTitle || p.title)}${p.englishTitleSource === 'translated' ? '<span class="note" lang="en">English translation</span>' : ''}</p>` : '';
  const byline = commissioned ? p.year : escape(p.authors.join(', ')) + ' (' + p.year + ')';
  const access = commissioned ? '<span class="commissioned-label">Commissioned work</span>' : sources;
  return `      <article id="${p.id}"${commissioned ? ' class="commissioned-work"' : ''}>
        <h3>${escape(p.englishTitle)}</h3>${original}
        <p class="meta">${byline} · ${escape(p.publication)}</p>
        ${access}${summary(p)}
      </article>`;
}

// Match the initial Featured order in site.js.
papers.sort((a,b) => (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity)
  || b.year - a.year || a.title.localeCompare(b.title, 'en'));
const entries = papers.map(article).join('\n');
let output = html;
function update(pattern, replacement) {
  assert(pattern.test(output), 'Missing research template marker ' + pattern);
  output = output.replace(pattern, () => replacement);
}
update(/<b id="field">.*?<\/b>/, `<b id="field">${escape(selected.topic)}</b>`);
update(/<h1 id="question">.*?<\/h1>/, `<h1 id="question">${escape(feature.en[0])}</h1>`);
update(/<p id="answer">.*?<\/p>/, `<p id="answer">${escape(feature.en[1])}</p>`);
update(/<a id="source"[^>]*>.*?<\/a>/, `<a id="source" href="#${selected.id}">${escape(feature.source)} ↘</a>`);
update(/<span role="status" id="count">.*?<\/span>/, `<span role="status" id="count">${papers.length} items</span>`);
update(/<!-- Generated from publications\.json [^>]*-->[\s\S]*?<!-- End publications -->/,
  `<!-- Generated from publications.json by node _tools/render-research.mjs -->\n${entries}\n      <!-- End publications -->`);
if (process.argv.includes('--check')) {
  assert(output === html, 'Run node _tools/render-research.mjs to refresh the bibliography');
} else if (output !== html) {
  writeFileSync(page, output);
}
console.log(`Verified ${papers.length} research items`);
