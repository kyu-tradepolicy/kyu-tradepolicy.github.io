'use strict';

const byId = id => document.getElementById(id);
const topics = ['Industrial Policy', 'Trade Policy', 'Digital Trade', 'Data & AI', 'Trade Agreements', 'Applied Economics'];
const commissionedType = 'Commissioned work';
const isCommissioned = p => p.type === commissionedType;
const types = ['Journal Articles', 'Working Papers', 'Research Reports', 'Book Chapters', 'Policy Briefs', 'Commentary', commissionedType];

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
  ['워킹페이퍼', 'workingpapers'], ['기고', 'commentary'],
  ['수탁연구용역', '수탁연구', '수탁용역', 'commissionedwork']
];

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function searchIndex(p) {
  const fields = [p.title, p.originalTitle, p.englishTitle, p.homeTitle, p.searchTranslation,
    p.file, p.year, p.type, p.topic, p.publication, p.doi, p.kciId,
    p.video?.url && 'videos YouTube 동영상 비디오',
    p.video?.englishSubtitles && 'English subtitles 영어 자막 영문 자막',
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

function publicationLinks(p) {
  const group = element('span', '', 'publication-links');
  if (isCommissioned(p)) {
    group.append(element('span', commissionedType, 'commissioned-label'));
    return group;
  }
  const format = p.file ? 'PDF' : p.doi ? 'DOI' : 'Source';
  const source = paperLink(p, format, pdf(p) || doi(p) || p.publisherUrl);
  source.className = 'open-source' + (p.file ? ' document' : '');
  source.append(' ', element('span', p.language, 'qualifier'));
  source.setAttribute('aria-label', format + ' in ' + p.language + ' — ' + p.englishTitle);
  group.append(source);
  if (p.video?.url) {
    const video = link('Video', p.video.url);
    video.className = 'video';
    if (p.video.englishSubtitles) video.append(' ', element('span', 'EN subtitles', 'qualifier'));
    video.title = p.video.englishSubtitles ? 'Watch video with English subtitles' : 'Watch video';
    video.setAttribute('aria-label', video.title + ' — ' + p.englishTitle);
    group.append(video);
  }
  return group;
}

function record(p, records) {
  const article = element('article', '', isCommissioned(p) ? 'commissioned-work' : '');
  article.id = p.id;
  article.tabIndex = -1;
  article.append(element('h3', p.englishTitle));
  if (p.language === 'Korean' || (isCommissioned(p) && p.originalTitle)) {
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
  // The primary source and video remain visible above the expanded details.
  if (p.file && p.doi) actions.append(link('DOI', doi(p)));
  if ((p.file || p.doi) && p.publisherUrl) actions.append(link('Publisher', p.publisherUrl));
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
  if (p.video?.note) actions.after(element('p', p.video.note, 'video-note'));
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

function archive(data) {
  const features = JSON.parse(byId('focusdata').textContent).filter(f => data.some(p => p.id === f.id));
  const records=new Map(data.map(p=>[p.id,p]));
  const idx=new Map(data.map(p=>[p.id,searchIndex(p)]));
  // Keep the timeline and archive on the same research records.
  const dates = [...new Set(data.map(p => Number(p.year)))].sort((a,b) => a-b);
  const years = Array.from({length: dates[dates.length-1] - dates[0] + 1}, (_, i) => dates[0] + i);
  const ticks = byId('ticks');
  const columns = Math.min(years.length, 4);
  for (let i = 0; i < columns; ++i) {
    const col = Math.round(i * (years.length - 1) / Math.max(1, columns - 1));
    const marker = element('span', String(years[col]));
    marker.style.gridColumn = String(col + 1);
    ticks.append(marker);
  }
  byId('plot').style.setProperty('--years', String(years.length));
  byId('all').textContent = 'View all ' + data.length + ' →';

  const indexButtons=new Map();
  const inTopic=t=>data.filter(p=>p.topic===t);
  const linkedPaper = records.get(location.hash.slice(1));
  const form=byId('filters');
  let lang='en', active=linkedPaper?.topic || '', limit=6, chosen=features[0],last=[];
  const topicList = new Set([...features.map(f => records.get(f.id).topic), ...data.map(p => p.topic)]);
  for (const t of topicList) {
    const ps = inTopic(t);
    const btn=element('button','','topic');
    btn.type='button';
    btn.setAttribute('aria-controls','statement results');
    const band=element('span','','dots');
    const totals=[];
    for(const yr of years){
      const items = ps.filter(p => Number(p.year) === yr);
      const total = items.length;
      const commissioned = items.filter(isCommissioned).length;
      const spot = element('span'), point = element('i', '', total ? '' : 'none');
      const description = (total - commissioned) + ' published, ' + commissioned + ' commissioned';
      spot.title = t + ' · ' + yr + ' · ' + description;
      if (total) {
        totals.push(yr + ' (' + description + ')');
        point.style.setProperty('--d', String(Math.sqrt(total)));
        point.style.setProperty('--commissioned-share', (commissioned / total * 100) + '%');
      }
      spot.append(point);band.append(spot);
    }
    btn.setAttribute('aria-label', t + ', ' + ps.length + ' research items. ' + totals.join(', '));
    btn.append(element('span',t),band,element('span',String(ps.length),'total'));
    btn.addEventListener('click',()=>choose(t));
    byId('map').append(btn);
    indexButtons.set(t,btn);
    byId('topic').add(new Option(t,t));
  }
  for(const t of new Set([...types,...data.map(p=>p.type)]))byId('type').add(new Option(t,t));
  for(const yr of [...dates].reverse())byId('year').add(new Option(String(yr),String(yr)));
  function feature(){
    indexButtons.forEach((b,t) => b.setAttribute('aria-pressed', String(active === t)));
    chosen = active ? features.find(f => records.get(f.id).topic === active) : (chosen || features[0]);
    byId('finding').hidden = !chosen;
    if (!chosen) return;
    const p=records.get(chosen.id);
    byId('field').textContent=p.topic;
    byId('question').textContent=chosen[lang][0];
    byId('answer').textContent=chosen[lang][1];
    byId('question').lang=byId('answer').lang=lang;
    byId('lang').textContent=lang==='en'?'한국어':'English';
    byId('lang').lang=lang==='en'?'ko':'en';
    byId('source').textContent=chosen.source+' ↘';
    byId('source').href='#'+p.id;
    byId('source').title=p.englishTitle;
  }

  function forgetHash(){
    if(location.hash)try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
  }

  function choose(t){
    forgetHash();form.reset();active=t;byId('topic').value=t;
    limit=6;feature();render();
  }
  byId('lang').onclick=()=>{lang=lang==='en'?'ko':'en';feature()};
  byId('all').onclick=()=>choose('');

  function item(p){
    const article=record(p,records);
    const full=article.querySelector('h3');
    const label=element('button',p.englishTitle);
    label.type='button';
    full.replaceChildren(label);
    full.remove();
    const panel=element('div','','detail');panel.id=p.id+'-detail';
    panel.hidden=true;panel.append(...article.childNodes);
    const row=element('div','','row');
    const titleBox=element('div');
    const venueName=p.journalEnglish||p.journal||p.publication;
    const outlet=element('p','','venue');
    appendMixed(outlet,venueName);
    titleBox.append(full,outlet);
    row.append(element('span',String(p.year),'year'),titleBox,publicationLinks(p));
    label.setAttribute('aria-expanded','false');
    label.setAttribute('aria-controls',panel.id);
    label.onclick=()=>{
      panel.hidden=!panel.hidden;
      label.setAttribute('aria-expanded',String(!panel.hidden));
      if(panel.hidden&&location.hash==='#'+p.id)forgetHash();
    };
    article.append(row,panel);
    return article;
  }
  const nodes=new Map(data.map(p=>[p.id,item(p)]));
  function filtered(){
    const words=byId('search').value.trim().split(/\s+/).map(normalize).filter(Boolean);
    const q=words.join(''),order=byId('sort').value;
    const fields=['topic','type','year','language'].filter(key=>byId(key).value);
    const list=data.filter(p=>(!byId('external').checked||p.external)&&
      (!byId('withVideo').checked||p.video?.url)&&
      fields.every(k=>String(p[k])===byId(k).value)&&
      (!q||idx.get(p.id).includes(q)||words.every(w=>idx.get(p.id).includes(w))));
    return list.sort((a,b)=>{
      if(order==='featured'){
        const rank=(a.featuredOrder??1e5)-(b.featuredOrder??1e5);
        if(rank)return rank;
      }
      return (order==='asc'?a.year-b.year:b.year-a.year)||a.title.localeCompare(b.title);
    });
  }

  function render(){
    last=filtered();
    const size=last.length, shown=Math.min(limit,size), remain=size-shown;
    byId('scope').textContent=active?'Related research':'All research';
    byId('all').hidden=!active;
    byId('search').placeholder=active?'Search this topic':'Search all research';
    byId('count').textContent=!size?'No matching research':remain?'Showing '+shown+' of '+size+' items':size+(size===1?' item':' items');
    byId('commissioned').setAttribute('aria-pressed', String(byId('type').value === commissionedType));
    // Keep every matching record and its source links in the document.
    byId('results').replaceChildren(...last.map((p,i)=>{
      const node=nodes.get(p.id);
      node.hidden=i>=limit;
      return node;
    }));
    const applied=['type','year','language'].filter(k=>byId(k).value).length+
      ['external','withVideo'].filter(k=>byId(k).checked).length+Number(byId('sort').value!=='featured');
    byId('filterLabel').textContent=applied?'Filters ('+applied+')':'Filters';
    byId('clear').hidden=!applied&&!byId('search').value;
    byId('more').hidden=!remain;
    byId('more').textContent='Show '+Math.min(remain,6)+' more ↓';
  }

  function showPanel(){
    const id=location.hash.slice(1), node=nodes.get(id);
    if(!node)return;
    if(!last.some(p=>p.id===id)){
      form.reset();active=records.get(id).topic;byId('topic').value=active;feature();
    }
    const i=filtered().findIndex(p=>p.id===id);
    limit=Math.max(limit,i+1);render();
    const btn=node.querySelector('h3 button');
    if(btn.getAttribute('aria-expanded')!=='true')btn.click();
    node.focus({preventScroll:true});node.scrollIntoView({block:'start'});
  }
  byId('filterButton').onclick=()=>{
    byId('choices').hidden=!byId('choices').hidden;
    byId('filterButton').setAttribute('aria-expanded',String(!byId('choices').hidden));
  };
  byId('more').onclick=()=>{
    const next=last[limit];
    limit+=6;render();
    if(next)nodes.get(next.id).querySelector('h3 button').focus({preventScroll:true});
  };
  byId('clear').onclick=()=>{choose(active);byId('search').focus()};
  form.onsubmit=e=>e.preventDefault();
  form.oninput=()=>{
    forgetHash();limit=6;active=byId('topic').value;
    feature();render();
  };
  byId('commissioned').onclick=()=>{
    const type = byId('type');
    type.value = type.value === commissionedType ? '' : commissionedType;
    form.oninput();
  };
  document.addEventListener('click',e=>{
   const ref=e.target.closest('a');
   if(ref && ref.hash && ref.getAttribute('href')===location.hash && nodes.has(ref.hash.slice(1))){e.preventDefault();showPanel()}
  });
  window.addEventListener('hashchange',showPanel);
  form.reset();
  byId('topic').value = active;
  feature();
  render();
  for(const id of ['filters','plot','lang','commissioned']) byId(id).hidden=false;
  showPanel();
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
    // The HTML bibliography remains usable if the interactive data fails to load.
    if (byId('count') && !byId('results').querySelector('article')) {
      byId('count').textContent = 'Could not load research. Please reload the page.';
    }
  }
}
if (byId('selected') || byId('filters')) init();
