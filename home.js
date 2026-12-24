(() => {
  'use strict';
  const languages = document.querySelectorAll('[data-lang]');
  const copyButton = document.getElementById('copy');
  const email = document.getElementById('email');
  const tip = document.getElementById('msg');
  let timeout;
  for (const button of languages) {
    button.addEventListener('click', () => {
      const lang=button.dataset.lang;
      document.documentElement.lang=lang;
      for (const opt of languages) opt.setAttribute('aria-pressed',String(opt===button));
      copyButton.title=lang==='en'?'Copy email address':'이메일 주소 복사';
      copyButton.setAttribute('aria-label',copyButton.title);
      tip.textContent='';
    });
  }
  copyButton.addEventListener('click', async () => {
    const ko=document.documentElement.lang==='ko';
    let ok=false;
    try {
      await navigator.clipboard.writeText(email.textContent);
      ok=true;
    } catch {
      const selected=window.getSelection();
      selected.selectAllChildren(email);
      try { ok=document.execCommand('copy'); } catch {}
      if(ok) selected.removeAllRanges();
    }
    tip.textContent=ok?(ko?'복사했습니다':'Copied'):(ko?'선택한 주소를 복사하세요':'Copy the selected address');
    clearTimeout(timeout);
    timeout=setTimeout(()=>{tip.textContent=''},2600);
  });

  // Render the current homeOrder selection when the section is opened.
  // The links in the HTML remain usable if the request is unavailable.
  const list = document.getElementById('home-papers');
  const selection = list.closest('details');
  async function refreshSelection() {
    if (!selection.open) return;
    selection.removeEventListener('toggle', refreshSelection);
    try {
      const response = await fetch('publications.json', {cache: 'no-cache'});
      if (!response.ok) return;
      const papers = (await response.json()).filter(p => p.homeOrder)
        .sort((a, b) => a.homeOrder - b.homeOrder);
      if (!papers.length) return;
      const archive = document.querySelector('nav [data-goatcounter-click="nav-research"]');
      const items = papers.map(p => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'paper';
        link.href = archive.getAttribute('href') + '#' + encodeURIComponent(p.id);
        for (const lang of ['en', 'ko']) {
          const title = document.createElement('span');
          title.lang = lang;
          title.setAttribute('data-' + lang, '');
          title.textContent = lang === 'ko' ? p.originalTitle || p.title : p.englishTitle;
          link.append(title);
        }
        const time = document.createElement('time');
        time.textContent = String(p.year);
        link.append(time);
        li.append(link);
        return li;
      });
      if (items.map(li => li.outerHTML).join('') !== Array.from(list.children, li => li.outerHTML).join('')) {
        list.replaceChildren(...items);
      }
    } catch {
      // Fall back to the selected papers included with this page.
    }
  }
  selection.addEventListener('toggle', refreshSelection);
  if (selection.open) refreshSelection();

  const graph = document.querySelector('.lineage-graph');
  if (!graph) return;

  const canvas = graph.querySelector('.lineage-links');
  const context = canvas.getContext('2d');
  if (!context) return;

  const people = Array.from(graph.querySelectorAll('[data-person]'));
  const links = people.flatMap(person => (person.dataset.teacher || '').split(' ').filter(Boolean).map(teacher => ({
    teacher, student: person.dataset.person, bend: Number(person.dataset.bend || 0.13)
  })));
  let frame;

  function edgeOf(from, toward, padding) {
    const dx = toward.x - from.x;
    const dy = toward.y - from.y;
    const step = Math.min((from.width / 2 + padding) / Math.abs(dx), (from.height / 2 + padding) / Math.abs(dy), 0.46);
    return {x: from.x + dx * step, y: from.y + dy * step};
  }

  function drawLineage() {
    const {left, top, width, height} = graph.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = 'round';
    const boxes = new Map(people.map(person => {
      const box = person.getBoundingClientRect();
      return [person.dataset.person, {x: box.left + box.width / 2 - left, y: box.top + box.height / 2 - top, width: box.width, height: box.height}];
    }));

    for (const {teacher, student, bend} of links) {
      const start = boxes.get(teacher);
      const end = boxes.get(student);
      const from = edgeOf(start, end, 2);
      const to = edgeOf(end, start, student === 'lee' ? 10 : 2);
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo((from.x + to.x) / 2 - dy * bend, (from.y + to.y) / 2 + dx * bend, to.x, to.y);
      context.strokeStyle = '#91a1a8';
      context.lineWidth = 1.1;
      context.stroke();
    }

    const center = boxes.get('lee');
    context.beginPath();
    context.ellipse(center.x, center.y, center.width / 2 + 10, center.height / 2 + 7, -0.15, 0.4, Math.PI * 2 + 0.19);
    context.strokeStyle = '#8b293c';
    context.lineWidth = 1.45;
    context.stroke();
  }

  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawLineage);
  });
  observer.observe(graph);
  for (const person of people) observer.observe(person);
})();
