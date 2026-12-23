'use strict';

const byId = id => document.getElementById(id);
const topics = ['Industrial Policy', 'Trade Policy', 'Digital Trade', 'Data & AI', 'Trade Agreements', 'Applied Economics'];
const types = ['Journal Articles', 'Working Papers', 'Research Reports', 'Book Chapters', 'Policy Briefs', 'Commentary'];

// Do not send preview traffic or test clicks to GoatCounter.
if (location.hostname === 'kyu-tradepolicy.github.io') {
  const script = document.createElement('script');
  script.dataset.goatcounter = 'https://kyu.goatcounter.com/count';
  script.src = 'https://gc.zgo.at/count.js';
  script.async = true;
  document.head.append(script);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, href) {
  const a = element('a', text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

const pdf = p => p.file ? 'papers/' + encodeURIComponent(p.file) : null;
const doi = p => p.doi ? 'https://doi.org/' + p.doi : null;
const title = p => p.originalTitle || p.title;
const language = p => p.language === 'Korean' ? 'ko' : 'en';

function paperLink(p, label, url) {
  const a = link(label, url);
  a.setAttribute('aria-label', label === 'PDF' ? 'PDF — ' + title(p) : label);
  if (p.file && url === pdf(p)) {
    a.dataset.goatcounterClick = 'paper-' + p.file;
    a.dataset.goatcounterTitle = p.title;
  }
  return a;
}

function home(papers) {
  const items = papers.filter(p => p.homeOrder).sort((a, b) => a.homeOrder - b.homeOrder);
  byId('selected').replaceChildren(...items.map(p => {
    const li = element('li');
    const url = pdf(p) || doi(p) || p.publisherUrl;
    li.append(url ? paperLink(p, p.title, url) : p.title);
    li.append(element('span', p.publication + ',\u00a0' + p.year, 'meta'));
    return li;
  }));
}

const equivalents = [
  ['산업정책', 'industrialpolicy', 'industrialpolicies'],
  ['관세', 'tariff', 'tariffs'],
  ['디지털무역', '디지털통상', 'digitaltrade'],
  ['전자상거래', '디지털상거래', 'ecommerce'],
  ['개인정보보호', '프라이버시', 'privacy'],
  ['데이터현지화', '데이터지역화', 'datalocalization', 'datalocalisation'],
  ['무역정책', '통상정책', 'tradepolicy'],
  ['무역협정', '통상협정', 'tradeagreement'],
  ['응용경제학', 'appliedeconomics'],
  ['이규엽', 'kyuyublee', 'kyuylee', 'leekyuyub'],
  ['황운중', 'unjungwhang'], ['조문희', 'moonheecho'], ['박현', 'hyunpark'],
  ['학술지', 'journalarticles'], ['연구보고서', 'researchreports'],
  ['워킹페이퍼', 'workingpapers'], ['기고', 'commentary']
];

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function searchIndex(p) {
  const fields = [p.title, p.originalTitle, p.englishTitle, p.searchTranslation,
    p.file, p.year, p.type, p.topic, p.publication, p.doi, p.kciId,
    ...p.authors, ...(p.aliases || []), ...(p.keywords || []),
    ...Object.values(p.summary?.en || {}), ...Object.values(p.summary?.ko || {})];
  const content = fields.filter(Boolean).map(x => normalize(String(x))).join('|');
  const synonyms = equivalents.filter(group => group.some(term => content.includes(term)));
  return content + '|' + synonyms.flat().join('|');
}

function abstract(p) {
  const block = element('div', '', 'abstract');
  block.id = p.id + '-summary';
  const labels = {
    en: {question: 'Research Question', findings: 'Key Findings', message: 'Key Message'},
    ko: {question: '연구 질문', findings: '주요 결과', message: '핵심 메시지'}
  };
  for (const lang of ['en', 'ko']) {
    for (const [key, text] of Object.entries(p.summary[lang] || {})) {
      const row = element('p');
      row.lang = lang;
      row.append(element('strong', labels[lang][key]), ' ', text);
      block.append(row);
    }
  }
  const source = p.summary.source || pdf(p);
  if (source) {
    const pages = p.summary.pages;
    const row = element('p', '', 'source');
    const href = pages ? source + '#page=' + parseInt(pages, 10) : source;
    row.append(link(pages ? 'Source · PDF ' + pages : 'Source · Publisher', href));
    block.append(row);
  }
  return block;
}

function disclosure(label, p, block) {
  const button = element('button', label);
  button.type = 'button';
  button.setAttribute('aria-label', label + ' — ' + title(p));
  button.setAttribute('aria-controls', block.id);
  button.setAttribute('aria-expanded', 'false');
  block.hidden = true;
  button.addEventListener('click', () => {
    block.hidden = !block.hidden;
    button.setAttribute('aria-expanded', String(!block.hidden));
  });
  return button;
}

function record(p, records) {
  const article = element('article');
  article.id = p.id;
  article.tabIndex = -1;
  const heading = element('h3', title(p));
  heading.lang = language(p);
  article.append(heading);
  if (p.englishTitle) article.append(element('p', p.englishTitle, 'translation'));
  if (p.authors.length > 6) {
    const list = element('details', '', 'authors');
    list.append(element('summary', 'All authors (' + p.authors.length + ')'), p.authors.join(', '));
    article.append(list);
  } else {
    article.append(element('p', p.authors.join(', '), 'authors'));
  }
  article.append(element('p', p.publication + ', ' + p.year, 'meta'));
  const actions = element('div', '', 'actions');
  article.append(actions);
  if (p.file) actions.append(paperLink(p, 'PDF', pdf(p)));
  if (p.doi) actions.append(link('DOI', doi(p)));
  if (p.publisherUrl) actions.append(link('Publisher', p.publisherUrl));
  if (p.summary?.en || p.summary?.ko) {
    const block = abstract(p);
    actions.append(disclosure('Summary', p, block));
    article.append(block);
  }
  const citation = element('p', '', 'citation');
  citation.id = p.id + '-citation';
  const reference = doi(p) || p.publisherUrl || (p.file ? new URL(pdf(p), 'https://kyu-tradepolicy.github.io/').href : '');
  citation.textContent = p.authors.join(', ') + ' (' + p.year + '). ' + title(p) +
    (/[.?!]$/.test(title(p)) ? ' ' : '. ') + p.publication + '. ' + reference;
  actions.append(disclosure('Cite', p, citation));
  article.append(citation);
  for (const id of p.related || []) {
    const other = records.get(id);
    if (!other) continue;
    const row = element('div', 'Related versions', 'related');
    const a = element('a', (other.type === 'Research Reports' ? 'Report' : 'Policy brief') + ' (' + other.year + ')');
    a.href = '#' + id;
    a.setAttribute('aria-label', a.textContent + ' — ' + title(other));
    row.append(a);
    article.append(row);
  }
  return article;
}

function archive(papers) {
  const form = byId('filters');
  const records = new Map(papers.map(p => [p.id, p]));
  const indexes = new Map(papers.map(p => [p.id, searchIndex(p)]));
  const nodes = new Map(papers.map(p => [p.id, record(p, records)]));
  for (const t of topics) byId('topic').add(new Option(t, t));
  for (const t of types) {
    const n = papers.filter(p => p.type === t).length;
    byId('type').add(new Option(t + ' (' + n + ')', t));
  }
  for (const y of [...new Set(papers.map(p => p.year))].sort((a,b) => b - a)) {
    byId('year').add(new Option(y, y));
  }
  function render() {
    const query = byId('search').value.trim();
    const q = normalize(query);
    const words = query.split(/\s+/).map(normalize);
    const sort = byId('sort').value;
    const fields = ['topic', 'type', 'year', 'language'].filter(key => byId(key).value);
    const visible = papers.filter(p =>
      (!byId('external').checked || p.external) &&
      fields.every(key => String(p[key]) === byId(key).value) &&
      (!q || indexes.get(p.id).includes(q) || words.every(word => indexes.get(p.id).includes(word)))
    );
    visible.sort((a,b) => {
      if (sort === 'featured') {
        const rank = (a.featuredOrder ?? Number.MAX_SAFE_INTEGER) - (b.featuredOrder ?? Number.MAX_SAFE_INTEGER);
        if (rank) return rank;
      }
      return (sort === 'asc' ? a.year - b.year : b.year - a.year) || a.title.localeCompare(b.title);
    });
    byId('count').textContent = visible.length
      ? 'Showing ' + visible.length + ' of ' + papers.length + ' publications'
      : 'No matching publications.';
    byId('results').replaceChildren(...visible.map(p => nodes.get(p.id)));
  }
  function update() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    render();
  }
  function followVersion() {
    const target = nodes.get(location.hash.slice(1));
    if (!target) return;
    if (!target.isConnected) {
      form.reset();
      render();
    }
    target.focus({preventScroll: true});
    target.scrollIntoView();
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', update);
  byId('clear-filters').addEventListener('click', () => {
    form.reset();
    update();
  });
  window.addEventListener('hashchange', followVersion);
  render();
  followVersion();
}

async function init() {
  try {
    const response = await fetch('publications.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const papers = await response.json();
    if (byId('selected')) home(papers);
    else archive(papers);
    window.goatcounter?.bind_events?.();
  } catch (error) {
    console.error(error);
    if (byId('count')) byId('count').textContent = 'Could not load publications. Please reload the page.';
  }
}
init();
