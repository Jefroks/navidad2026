(() => {
  'use strict';
  const config = window.XMAS;
  const $ = id => document.getElementById(id);
  const memories = config.memories;
  const key = 'xmasG:2026:memories:v1';
  const validIds = new Set(memories.map(m => m.id));
  let discovered = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) discovered = new Set(saved.filter(id => validIds.has(id)));
  } catch { /* Storage may be blocked (e.g. private mode). Continue in memory. */ }

  const buttons = new Map();
  const dialog = $('memory-dialog');
  const canOpen = () => !config.requireAll || discovered.size === memories.length;
  let opened = false, toastTimer, letterTimer;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function save() {
    try { localStorage.setItem(key, JSON.stringify([...discovered])); } catch { /* usable for this session */ }
  }
  function notify(message) {
    $('toast').textContent = message;
    $('toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3200);
  }
  function burst(element, heart = false) {
    if (reducedMotion.matches) return;
    const rect = element.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      p.setAttribute('aria-hidden','true');
      p.textContent = heart ? '♡' : '✦';
      p.style.left = rect.left + rect.width / 2 + 'px';
      p.style.top = rect.top + rect.height / 2 + 'px';
      p.style.setProperty('--dx', Math.cos(i * Math.PI / 5) * (35+Math.random()*55)+'px');
      p.style.setProperty('--dy', Math.sin(i * Math.PI / 5) * (35+Math.random()*55)+'px');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  }
  function photo({src,caption,alt,placeholder}) {
    const figure = document.createElement('figure'); figure.className = 'photo';
    const frame = document.createElement('div'); frame.className = 'photo-image';
    const image = document.createElement('img'); image.src = src; image.alt = alt || caption || ''; image.decoding = 'async';
    frame.append(image);
    if (placeholder) {
      image.alt = ''; image.setAttribute('aria-hidden','true');
      const overlay = document.createElement('div'); overlay.className = 'photo-placeholder';
      const heart = document.createElement('b'); heart.textContent = '♡';
      const label = document.createElement('span'); label.textContent = 'Un recuerdo por crear';
      overlay.append(heart,label); frame.append(overlay);
    }
    const figcaption = document.createElement('figcaption'); figcaption.textContent = caption || '';
    figure.append(frame,figcaption);
    return figure;
  }
  function refresh() {
    const n = discovered.size;
    $('count').textContent = n + ' / ' + memories.length;
    $('progress').max = memories.length || 1;
    $('progress').value = n;
    buttons.forEach((button,id) => {
      const seen = discovered.has(id);
      button.classList.toggle('discovered',seen);
      button.setAttribute('aria-label', button.dataset.label + (seen ? ', descubierto' : ', por descubrir'));
    });
    const ready = canOpen();
    $('progress-note').textContent = n === memories.length ? '¡Has descubierto todos los recuerdos!' :
      config.requireAll ? 'Descúbrelos todos para abrir mi carta.' : 'Puedes abrir mi carta cuando quieras.';
    $('tree-star').classList.toggle('ready',ready);
    $('tree-star').title = ready ? 'Abrir la carta' : 'Descubre todas las esferas primero';
    $('envelope').disabled = !ready;
    $('open-letter').disabled = !ready;
    $('open-letter').textContent = !ready ? 'Descubre las esferas primero' : opened ? 'Guardar la carta' : 'Romper el sello y abrir';
    $('letter-status').textContent = ready ? 'Hay algo que quiero decirte esta Navidad.' :
      'La carta te espera. Faltan ' + (memories.length-n) + ' recuerdos por descubrir.';
  }
  function showMemory(memory, button) {
    const wasReady = canOpen();
    discovered.add(memory.id); save(); refresh();
    if (!wasReady && canOpen()) notify('¡La estrella se ha iluminado! Tu carta está lista.');
    burst(button);
    $('memory-title').textContent = memory.title;
    const content = $('memory-content'); content.replaceChildren();
    if (memory.image) content.append(photo({src:memory.image, caption:memory.caption, alt:memory.alt}));
    const p = document.createElement('p'); p.textContent = memory.text; content.append(p);
    // Optional custom link (e.g., a song); safe http(s) URL only.
    if (memory.link) {
      try {
        const url = new URL(memory.link, location.href);
        if (['https:','http:'].includes(url.protocol)) {
          const a = document.createElement('a'); a.className = 'button secondary';
          a.href=url.href; a.target='_blank'; a.rel='noopener noreferrer';
          a.textContent = memory.linkLabel || 'Abrir sorpresa'; content.append(a);
        }
      } catch { /* invalid link */ }
    }
    $('next-memory').textContent = canOpen() && discovered.size===memories.length ? 'Volver al árbol ♡' : 'Seguir descubriendo ♡';
    dialog.showModal();
  }
  memories.forEach((memory,index) => {
    const button = document.createElement('button'); button.type = 'button';
    button.className = 'ornament'; button.dataset.label = 'Esfera '+(index+1);
    button.style.left = memory.x/499*100+'%'; button.style.top = memory.y/1018*100+'%';
    button.style.setProperty('--delay', -(index%6)*.45+'s');
    button.addEventListener('click',() => showMemory(memory,button));
    buttons.set(memory.id,button); $('ornaments').append(button);
  });
  $('close-memory').addEventListener('click',()=>dialog.close());
  $('next-memory').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click', e => { if(e.target===dialog) dialog.close(); });
  $('tree-star').addEventListener('click', () => {
    if (!canOpen()) { notify('Todavía faltan '+(memories.length-discovered.size)+' recuerdos ♡'); return; }
    $('carta').scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth'});
  });

  const letter = config.letter;
  $('letter-greeting').textContent = letter.greeting;
  letter.paragraphs.forEach(text => {
    const p=document.createElement('p'); p.textContent=text; $('letter-text').append(p);
  });
  $('letter-signature').textContent=letter.signature;
  letter.photos.forEach(item=>$('letter-photos').append(photo(item)));
  function toggleLetter(force) {
    if(!canOpen()) return;
    opened = typeof force === 'boolean' ? force : !opened;
    clearTimeout(letterTimer);
    $('envelope').classList.toggle('open',opened);
    $('envelope').setAttribute('aria-expanded', String(opened));
    $('open-letter').setAttribute('aria-expanded', String(opened));
    refresh();
    if (opened) {
      burst($('envelope'),true);
      letterTimer = setTimeout(() => {
        $('letter-paper').hidden=false;
        $('letter-paper').scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'start'});
      }, reducedMotion.matches ? 0 : 800);
    } else {
      $('letter-paper').hidden=true;
      $('envelope').scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'center'});
      $('open-letter').focus({preventScroll:true});
    }
  }
  $('envelope').addEventListener('click',()=>toggleLetter());
  $('open-letter').addEventListener('click',()=>toggleLetter());
  $('close-letter').addEventListener('click',()=>toggleLetter(false));
  document.querySelectorAll('.character').forEach(el=>{
    el.addEventListener('click',()=>{burst(el,true);notify(el.dataset.message);});
  });
  for(let i=0;i<25;i++){
    const bulb=document.createElement('span');
    bulb.className='bulb';
    const x=i/24; bulb.style.left=`calc(${x*100}% - 4px)`;
    bulb.style.top= (7+34*Math.sin(Math.PI*x))+'px';
    bulb.style.setProperty('--light',['#f5ecd9','#c4a36a','#b75262','#b0cfad'][i%4]);
    bulb.style.setProperty('--tilt',i%2?'12deg':'-12deg');
    bulb.style.setProperty('--delay',-(i%7)*.35+'s');
    $('lights').append(bulb);
  }
  refresh();
})();
