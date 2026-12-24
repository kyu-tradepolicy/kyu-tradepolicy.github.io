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
})();
