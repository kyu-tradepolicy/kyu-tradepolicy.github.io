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

// Only this handler tracks paper clicks. GoatCounter binds the menu and CV links.
function trackPaper(a, p) {
  a.addEventListener('click', () => {
    window.goatcounter?.count?.({path: 'paper-' + p.file, title: p.title, event: true});
  });
}

function paperLink(p, label, url) {
  const a = link(label, url);
  if (label.startsWith('PDF')) a.setAttribute('aria-label', label + ' — ' + p.englishTitle);
  if (p.file && url === pdf(p)) trackPaper(a, p);
  return a;
}

function home(papers) {
  const items = papers.filter(p => p.homeOrder).sort((a, b) => a.homeOrder - b.homeOrder);
  byId('selected').replaceChildren(...items.map(p => {
    const li = element('li');
    const url = pdf(p) || doi(p) || p.publisherUrl;
    const heading = p.homeTitle || p.englishTitle;
    li.append(url ? paperLink(p, heading, url) : heading);
    if (p.language === 'Korean') {
      const original = element('p', title(p), 'original');
      original.lang = 'ko';
      li.append(original);
    }
    li.append(metadata(p, false));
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
  const fields = [p.title, p.originalTitle, p.englishTitle, p.homeTitle, p.searchTranslation,
    p.file, p.year, p.type, p.topic, p.publication, p.doi, p.kciId,
    ...(p.authors || []), ...(p.displayAuthors || []), p.journalEnglish, ...(p.aliases || []), ...(p.keywords || []),
    ...Object.values(p.summary?.en || {}), ...Object.values(p.summary?.ko || {})];
  const content = fields.filter(Boolean).map(x => normalize(String(x))).join('|');
  const synonyms = equivalents.filter(group => group.some(term => content.includes(term)));
  return content + '|' + synonyms.flat().join('|');
}

function appendMixed(parent, text) {
  for (const part of text.split(/([가-힣]+(?: [가-힣]+)*)/u)) {
    if (!part) continue;
    if (/[가-힣]/u.test(part)) {
      const span = element('span', part);
      span.lang = 'ko';
      parent.append(span);
    } else parent.append(part);
  }
}

function venue(node, p, display = false) {
  if (p.journal) {
    const journal = element('i');
    appendMixed(journal, display && p.journalEnglish || p.journal);
    node.append(journal, ' ' + p.volume + '(' + p.issue + '), ' + p.pages);
  } else if (p.bookTitle) {
    const book = element('i', p.bookTitle);
    book.lang = 'ko';
    node.append('In ', book, ', Chapter ' + p.chapter + ', pp. ' + p.pages + ', KDI Research Report 2021-07');
  } else {
    appendMixed(node, p.publication);
  }
}

function metadata(p, showAuthors = true) {
  const row = element('div', '', 'meta');
  const people = p.displayAuthors || p.authors;
  const coauthors = people.filter(name => !['Kyu Yub Lee', 'Kyu Y. Lee', '이규엽'].includes(name));
  if (showAuthors && coauthors.length) {
    if (coauthors.length > 3) {
      const toggle = element('button');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      const short = 'with ' + coauthors.slice(0, 2).join(', ') + ' et al.';
      appendMixed(toggle, short);
      toggle.addEventListener('click', () => {
        const expand = toggle.getAttribute('aria-expanded') === 'false';
        toggle.setAttribute('aria-expanded', String(expand));
        toggle.replaceChildren();
        appendMixed(toggle, expand ? people.join(', ') : short);
      });
      row.append(toggle, ' · ');
    } else {
      appendMixed(row, 'with ' + coauthors.join(', ') + ' · ');
    }
  }
  venue(row, p, true);
  row.append(' (' + p.year + ')');
  return row;
}

function abstract(p) {
  const block = element('div', '', 'abstract');
  block.id = p.id + '-summary';
  const tools = element('div', '', 'summary-tools');
  tools.append(element('span', 'Editorial summary', 'note'));
  block.append(tools);
  const labels = {
    en: {question: 'Research Question', findings: 'Key Findings', message: 'Key Message'},
    ko: {question: '연구 질문', findings: '주요 결과', message: '핵심 메시지'}
  };
  const panels = [];
  function selectLanguage(lang) {
    for (const {panel, tab} of panels) {
      panel.hidden = panel.lang !== lang;
      tab.setAttribute('aria-pressed', String(!panel.hidden));
    }
  }
  for (const lang of ['en', 'ko']) {
    const content = p.summary[lang];
    if (!content) continue;
    const panel = element('div');
    panel.lang = lang;
    panel.id = block.id + '-' + lang;
    for (const [key, value] of Object.entries(content)) {
      const line = element('p');
      line.append(element('strong', labels[lang][key]), ' ', value);
      panel.append(line);
    }
    const tab = element('button', lang === 'en' ? 'English' : '한국어');
    tab.lang = lang;
    tab.type = 'button';
    tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => selectLanguage(lang));
    if (p.summary.ko) tools.append(tab);
    panels.push({tab, panel});
    block.append(panel);
  }
  selectLanguage('en');
  block.addEventListener('reveal', () => selectLanguage('en'));
  const source = p.summary.source || pdf(p);
  if (source) {
    const pages = p.summary.pages;
    const row = element('div', '', 'source');
    const href = pages ? source + '#page=' + parseInt(pages, 10) : source;
    const a = link(pages ? 'Source · PDF ' + pages : 'Source · Publisher', href);
    if (p.file && !p.summary.source) trackPaper(a, p);
    row.append(a);
    block.append(row);
  }
  return block;
}

function citation(p) {
  const block = element('div', '', 'citation');
  block.id = p.id + '-citation';
  const text = element('p');
  appendMixed(text, p.authors.join(', ') + ' (' + p.year + '). ');
  const original = element('span', title(p));
  original.lang = language(p);
  text.append(original);
  if (p.language === 'Korean') text.append(' [' + p.englishTitle + ']');
  text.append(/[.?!]$/.test(text.textContent) ? ' ' : '. ');
  venue(text, p);
  text.append('.');

  const tools = element('div', '', 'copy-tools');
  const copy = element('button', 'Copy citation');
  copy.type = 'button';
  const status = element('span');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      status.textContent = 'Citation copied.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(text);
      status.textContent = 'Citation selected. Use your device’s Copy command.';
    }
  });
  tools.append(copy, status);
  block.append(text, tools);
  return block;
}

function disclosure(label, p, block) {
  const button = element('button', label);
  button.type = 'button';
  button.setAttribute('aria-label', label + ' — ' + p.englishTitle);
  button.setAttribute('aria-controls', block.id);
  button.setAttribute('aria-expanded', 'false');
  block.hidden = true;
  button.addEventListener('click', () => {
    block.hidden = !block.hidden;
    button.setAttribute('aria-expanded', String(!block.hidden));
    if (!block.hidden) {
      block.dispatchEvent(new Event('reveal'));
      const status = block.querySelector('[role=status]');
      if (status) status.textContent = '';
    }
  });
  return button;
}

function record(p, records) {
  const article = element('article');
  article.id = p.id;
  article.tabIndex = -1;
  article.append(element('h3', p.englishTitle));
  if (p.language === 'Korean') {
    const original = element('p', title(p), 'original');
    original.lang = 'ko';
    if (p.englishTitleSource === 'translated') {
      const note = element('span', 'English translation', 'note');
      note.lang = 'en';
      original.append(note);
    }
    article.append(original);
  }
  const actions = element('div', '', 'actions');
  article.append(metadata(p), actions);
  if (p.file) actions.append(paperLink(p, p.language === 'Korean' ? 'PDF in Korean' : 'PDF', pdf(p)));
  if (p.doi) actions.append(link('DOI', doi(p)));
  if (p.publisherUrl) actions.append(link('Publisher', p.publisherUrl));
  if (p.summary?.en && Object.values(p.summary.en).some(Boolean)) {
    const block = abstract(p);
    actions.append(disclosure('Summary', p, block));
    article.append(block);
  }
  if (p.authors.length && p.year && p.publication && title(p)) {
    const block = citation(p);
    actions.append(disclosure('Cite', p, block));
    article.append(block);
  }
  if (p.video) {
    const video = link('Video', p.video.url);
    video.setAttribute('aria-label', 'Video — ' + p.englishTitle);
    const play = element('span', '▶', 'play');
    play.setAttribute('aria-hidden', 'true');
    video.prepend(play);
    const group = element('span', '', 'video');
    group.append(video);
    if (p.video.englishSubtitles) group.append(' (English subtitles)');
    actions.append(group);
    if (p.video.note) actions.after(element('p', p.video.note, 'video-note'));
  }
  for (const id of p.related || []) {
    const other = records.get(id);
    if (!other) continue;
    const row = element('span', 'Related versions · ', 'related');
    const a = element('a', (other.type === 'Research Reports' ? 'Report' : 'Policy brief') + ' (' + other.year + ')');
    a.href = '#' + id;
    a.setAttribute('aria-label', a.textContent + ' — ' + other.englishTitle);
    row.append(a);
    actions.append(row);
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
    byId('count').textContent = 'Showing ' + visible.length + ' of ' + papers.length + ' publications';
    byId('empty').hidden = visible.length !== 0;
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
  function clearFilters() {
    form.reset();
    update();
  }
  byId('clear-filters').addEventListener('click', clearFilters);
  byId('empty').querySelector('button').addEventListener('click', () => {
    clearFilters();
    byId('search').focus();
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
  } catch (error) {
    console.error(error);
    if (byId('count')) byId('count').textContent = 'Could not load publications. Please reload the page.';
  }
}
if (byId('selected') || byId('filters')) init();
