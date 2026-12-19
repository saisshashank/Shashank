{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const desktop = $('#desktop');
  const phone = matchMedia('(max-width: 720px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const scrolling = () => root.classList.contains('scroll-view');
  let z = 10;

  /* ---------- windows ---------- */

  function place(win) {
    if (win.dataset.placed || phone.matches || scrolling()) return;
    const r = desktop.getBoundingClientRect();
    const w = Math.min(+win.dataset.w || 520, r.width - 32);
    win.style.width = w + 'px';
    const x = Math.min((+win.dataset.x / 100) * r.width, r.width - w - 16);
    const y = Math.min((+win.dataset.y / 100) * r.height, Math.max(16, r.height - win.offsetHeight - 16));
    win.style.left = Math.max(16, x) + 'px';
    win.style.top = Math.max(16, y) + 'px';
    win.dataset.placed = '1';
  }

  function front(win) {
    $$('.win.front').forEach(w => w.classList.remove('front'));
    win.classList.add('front');
    win.style.zIndex = ++z;
  }

  function open(id, quiet) {
    let win = document.getElementById(id);
    if (!win) return;
    if (scrolling()) {
      if (pages.includes(id)) { pushed = true; location.hash = 'project/' + id; return; }
      if (root.classList.contains('page-view')) leavePage();
      if (!quiet) win.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
      return;
    }
    const wasHidden = win.hidden;
    win.hidden = false;
    place(win);
    front(win);
    if (wasHidden && !still.matches) {
      win.classList.remove('opening'); void win.offsetWidth; win.classList.add('opening');
    }
    if (id === 'skills') requestAnimationFrame(drawThreads);
    if (!quiet) $('.close', win).focus({ preventScroll: true });
  }

  function close(win) {
    win.hidden = true;
    const top = $$('.win:not([hidden])').sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
    if (top) front(top);
  }

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) { open(opener.dataset.open); return; }
    const x = e.target.closest('.close');
    if (x) close(x.closest('.win'));
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || scrolling()) return;
    const win = e.target.closest?.('.win') || $('.win.front:not([hidden])');
    if (win) close(win);
  });

  $$('.win').forEach(win => {
    win.addEventListener('pointerdown', () => front(win));
    const bar = $('.bar', win);
    bar.addEventListener('pointerdown', e => {
      if (phone.matches || scrolling() || e.target.closest('button')) return;
      const r = desktop.getBoundingClientRect();
      const sx = e.clientX - win.offsetLeft, sy = e.clientY - win.offsetTop;
      win.classList.add('dragging');
      bar.setPointerCapture(e.pointerId);
      const move = m => {
        const x = Math.min(Math.max(m.clientX - sx, -win.offsetWidth + 80), r.width - 80);
        const y = Math.min(Math.max(m.clientY - sy, 0), r.height - 34);
        win.style.left = x + 'px';
        win.style.top = y + 'px';
        if (win.id === 'skills') drawThreads(false);
      };
      const up = () => {
        win.classList.remove('dragging');
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
    });
  });

  /* ---------- clock ---------- */

  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-IE', { timeZone: 'Europe/Dublin', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 15000);

  /* ---------- skills threads (draft links, to confirm together) ---------- */

  const proof = [
    { id: 'redrip', name: 're:drip', kind: 'Project' },
    { id: 'swiftly', name: 'Swiftly', kind: 'Project' },
    { id: 'prc', name: 'PRC Recruitment', kind: 'Experience' },
    { id: 'intro', name: 'Introlligent', kind: 'Experience' },
    { id: 'pres', name: 'Department president', kind: 'Leadership' },
    { id: 'claude', name: 'Claude group committee', kind: 'Leadership' },
    { id: 'msc', name: 'MSc, University College Cork', kind: 'Education' },
    { id: 'bsc', name: 'BSc Visual Communication', kind: 'Education' }
  ];
  const skills = [
    { name: 'AI Fluency', links: ['claude', 'msc', 'swiftly'] },
    { name: 'Business Strategy', links: ['redrip', 'msc', 'intro'] },
    { name: 'Communication', links: ['pres', 'prc', 'bsc'] },
    { name: 'Design Thinking', links: ['redrip', 'swiftly', 'bsc'] },
    { name: 'Business Operations', links: ['prc', 'intro', 'pres'] }
  ];

  const words = $('#words'), list = $('#proof'), svg = $('#threads'), body = $('#skills-body');
  words.innerHTML = skills.map((s, i) => `<button class="word" data-i="${i}" aria-describedby="proof">${s.name}</button>`).join('');
  list.innerHTML = proof.map(p => `<li data-id="${p.id}"><small>${p.kind}</small>${p.name}</li>`).join('');
  let active = 0; // show one skill's threads on open, so the idea is visible at once

  function drawThreads(animate = true) {
    svg.innerHTML = '';
    $$('.word', words).forEach(w => w.classList.toggle('on', +w.dataset.i === active));
    $$('li', list).forEach(li => li.classList.toggle('on', active !== null && skills[active].links.includes(li.dataset.id)));
    if (active === null || (body.closest('.win').hidden && !scrolling())) return;
    const b = body.getBoundingClientRect();
    const from = $(`.word[data-i="${active}"]`, words).getBoundingClientRect();
    const narrow = b.width < 560;
    skills[active].links.forEach(id => {
      const to = $(`li[data-id="${id}"]`, list).getBoundingClientRect();
      let d;
      if (narrow) {
        const x1 = from.left - b.left + 10, y1 = from.bottom - b.top + body.scrollTop;
        const x2 = to.left - b.left + 6, y2 = to.top - b.top + to.height / 2 + body.scrollTop;
        d = `M${x1},${y1} C${x1 - 30},${(y1 + y2) / 2} ${x2 - 40},${y2} ${x2},${y2}`;
      } else {
        const x1 = from.right - b.left + 6, y1 = from.top - b.top + from.height / 2 + body.scrollTop;
        const x2 = to.left - b.left - 4, y2 = to.top - b.top + to.height / 2 + body.scrollTop;
        const mx = (x1 + x2) / 2;
        d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
      }
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
      if (animate === true && !still.matches) {
        const len = p.getTotalLength();
        p.animate([{ strokeDashoffset: len, opacity: 0.2 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 450, easing: 'ease-out' });
      }
    });
  }

  const pick = e => {
    const w = e.target.closest('.word');
    if (!w) return;
    active = +w.dataset.i;
    drawThreads();
  };
  words.addEventListener('pointerover', pick);
  words.addEventListener('focusin', pick);
  words.addEventListener('click', pick);
  body.addEventListener('scroll', () => drawThreads(false));
  $('#skills').addEventListener('animationend', e => { if (e.target.id === 'skills') drawThreads(false); });
  list.addEventListener('transitionend', () => drawThreads(false));
  new ResizeObserver(() => drawThreads(false)).observe(body);

  /* ---------- copy email ---------- */

  $('#copy').addEventListener('click', async e => {
    try {
      await navigator.clipboard.writeText('saishashank5151@gmail.com');
      e.target.textContent = 'Copied';
    } catch {
      e.target.textContent = 'Select and copy';
    }
    setTimeout(() => { e.target.textContent = 'Copy'; }, 2000);
  });

  /* ---------- menubar: dark mode + desktop/scroll switch ---------- */

  const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const themeBtn = $('#theme'), viewBtn = $('#view');

  function showTheme() {
    const dark = root.dataset.theme === 'dark';
    themeBtn.title = dark ? 'Light mode' : 'Dark mode';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('theme', root.dataset.theme);
    showTheme();
  });

  function showView() {
    const scroll = scrolling();
    viewBtn.title = scroll ? 'Desktop view' : 'Scroll view';
    viewBtn.setAttribute('aria-label', scroll ? 'Switch to desktop view' : 'Switch to scroll view');
  }
  viewBtn.addEventListener('click', () => {
    const scroll = !scrolling();
    if (root.classList.contains('page-view')) leavePage();
    root.classList.toggle('scroll-view', scroll);
    save('view', scroll ? 'scroll' : 'desktop');
    showView();
    scrollTo(0, 0);
    if (!scroll) {
      $$('.win').forEach(w => { if (!w.hidden) place(w); });
      const top = $$('.win:not([hidden])').sort((x, y) => y.style.zIndex - x.style.zIndex)[0];
      top ? front(top) : open('welcome', true);
    }
    requestAnimationFrame(() => drawThreads(false));
  });
  showTheme();
  showView();

  /* ---------- projects: hover preview, and pages in scroll view ---------- */

  const pages = $$('.win.subpage').map(w => w.id);
  $$('.folder').forEach(folder => {
    const items = $$('.items .icon', folder), pv = $('.preview', folder);
    if (!pv) return;
    const preview = btn => {
      items.forEach(b => b.classList.toggle('on', b === btn));
      $('.pv-kind', pv).textContent = btn.dataset.kind;
      $('.pv-title', pv).textContent = $('span', btn).textContent;
      $('.pv-desc', pv).textContent = btn.dataset.desc;
    };
    items.forEach(b => ['pointerenter', 'focus'].forEach(ev => b.addEventListener(ev, () => preview(b))));
    preview(items[0]);
  });

  let pushed = false;
  function leavePage(toParent) {
    const cur = $('.win.current');
    root.classList.remove('page-view');
    pushed = false;
    $$('.win.current').forEach(w => w.classList.remove('current'));
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (toParent && cur) document.getElementById(cur.dataset.parent).scrollIntoView();
    requestAnimationFrame(() => drawThreads(false));
  }
  function route() {
    const m = location.hash.match(/^#project\/(\w+)$/);
    const id = m && pages.includes(m[1]) ? m[1] : null;
    if (!id) {
      if (root.classList.contains('page-view')) leavePage(true);
      return;
    }
    if (!scrolling()) { open(id, true); return; }
    $$('.win.current').forEach(w => w.classList.remove('current'));
    document.getElementById(id).classList.add('current');
    root.classList.add('page-view');
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-back]')) return;
    if (pushed) history.back(); else leavePage(true);
  });

  /* ---------- start: welcome window open ---------- */

  open('welcome', true);
  route();
  phone.addEventListener('change', () => $$('.win').forEach(w => { delete w.dataset.placed; w.removeAttribute('style'); if (!w.hidden) place(w); }));
}
