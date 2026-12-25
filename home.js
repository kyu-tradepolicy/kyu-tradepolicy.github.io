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

  const graph = document.querySelector('.lineage-graph');
  if (!graph) return;

  const canvas = graph.querySelector('.lineage-links');
  const context = canvas.getContext('2d');
  if (!context) return;

  const people = Array.from(graph.querySelectorAll('[data-person]'));
  const links = people.flatMap(person => (person.dataset.teacher || '').split(' ').filter(Boolean).map(teacher => ({
    teacher, student: person.dataset.person, bend: Number(person.dataset.bend || 0.13)
  })));
  const highlightTilt = -0.15;
  let frame;

  function edgeOf(from, toward, padding) {
    const dx = toward.x - from.x;
    const dy = toward.y - from.y;
    const step = Math.min((from.width / 2 + padding) / Math.abs(dx), (from.height / 2 + padding) / Math.abs(dy), 0.46);
    return {x: from.x + dx * step, y: from.y + dy * step};
  }

  function strokeChalk(color, width) {
    context.strokeStyle = color;
    context.lineWidth = width + 1.25;
    context.globalAlpha = .22;
    context.stroke();
    context.lineWidth = width;
    context.globalAlpha = .85;
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawDegreeArrow(name, wilson, height, color) {
    // Keep the tip just outside the lower-left of the tilted name circle.
    const angle = 2;
    const offsetX = (name.width / 2 + 14) * Math.cos(angle);
    const offsetY = (name.height / 2 + 12) * Math.sin(angle);
    const tipX = name.x + offsetX * Math.cos(highlightTilt) - offsetY * Math.sin(highlightTilt);
    const tipY = name.y + offsetX * Math.sin(highlightTilt) + offsetY * Math.cos(highlightTilt);
    const bendX = Math.min(wilson.x - wilson.width / 2 - 12, tipX - 24);
    const bendY = wilson.y;
    const tailX = Math.min(name.x, bendX + 40);
    const tailY = height - 4;
    const approachX = tipX - 15;
    const approachY = tipY + 16;

    context.beginPath();
    context.moveTo(tailX, tailY);
    context.bezierCurveTo(bendX - 25, tailY - 10, bendX - 8, bendY + 16, bendX, bendY);
    context.bezierCurveTo(bendX + 6, bendY - wilson.height / 2 - 10, approachX, approachY, tipX, tipY);

    const direction = Math.atan2(tipY - approachY, tipX - approachX);
    const headLength = 10;
    context.moveTo(tipX - headLength * Math.cos(direction - .62), tipY - headLength * Math.sin(direction - .62));
    context.lineTo(tipX, tipY);
    context.lineTo(tipX - headLength * Math.cos(direction + .62), tipY - headLength * Math.sin(direction + .62));
    strokeChalk(color, 1.55);
  }

  function drawLineage() {
    const {left, top, width, height} = graph.getBoundingClientRect();
    const palette = getComputedStyle(graph);
    const chalk = palette.getPropertyValue('--chalk').trim();
    const accent = palette.getPropertyValue('--chalk-accent').trim();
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
      strokeChalk(chalk, 1.1);
    }

    const center = boxes.get('lee');
    context.beginPath();
    context.ellipse(center.x, center.y, center.width / 2 + 10, center.height / 2 + 7, highlightTilt, 0.4, Math.PI * 2 + 0.19);
    strokeChalk(chalk, 1.45);
    drawDegreeArrow(center, boxes.get('wilson'), height, accent);
  }

  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawLineage);
  });
  observer.observe(graph);
  for (const person of people) observer.observe(person);
})();
