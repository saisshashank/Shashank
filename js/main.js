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
    const hadFocus = win.contains(document.activeElement);
    win.hidden = true;
    const top = $$('.win:not([hidden])').sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
    if (top) front(top);
    if (!hadFocus) return;
    // hand keyboard focus back to whatever opened the window, else the next window, else the desktop icons
    const back = win._from && win._from.offsetParent ? win._from : top ? $('.close', top) : $('.icons .icon');
    if (back) back.focus({ preventScroll: true });
  }

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      const w = document.getElementById(opener.dataset.open);
      if (w && !w.contains(opener)) w._from = opener;
      open(opener.dataset.open); return;
    }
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

  /* ---------- skills terminal: groups are folders, each skill shows where it was used ---------- */

  const places = {
    swiftly: { name: 'Swiftly', open: 'swiftly' },
    intro: { name: 'Introlligent', open: 'introlligent' },
    orbit: { name: 'Orbit', open: 'orbit' },
    sing: { name: 'Singularity', open: 'singularity' },
    redrip: { name: 're:drip', open: 'redrip' },
    prc: { name: 'PRC', open: 'prc' },
    agentos: { name: 'Agent OS', open: 'agentos' },
    claude: { name: 'Claude Builders Club', open: 'claudegroup' },
    media: { name: 'Media Club', open: 'president' },
    bsc: { name: 'BSc Visual Communication', open: 'about' },
    echo: { name: 'Echo Spark', href: 'https://echospark.vercel.app' },
    cert: { name: 'Anthropic AI Fluency certificate' }
  };
  const groups = [
    { dir: 'research', skills: [
      ['Market sizing & competitor mapping', ['swiftly', 'intro']],
      ['Business cases & financial projections', ['swiftly', 'orbit', 'sing']],
      ['Value Proposition & Lean Canvas', ['swiftly', 'redrip']]
    ] },
    { dir: 'operations', skills: [
      ['RevOps & CRM pipeline setup', ['prc']],
      ['Data validation & quality control', ['prc']],
      ['Service blueprinting & process design', ['redrip', 'prc']]
    ] },
    { dir: 'ai', skills: [
      ['AI agent workflows', ['prc', 'agentos']],
      ['AI Fluency & prompt engineering', ['prc', 'claude', 'cert']],
      ['AI-assisted app building (React, Python, Cursor, Vercel)', ['agentos', 'swiftly', 'echo']]
    ] },
    { dir: 'people', skills: [
      ['Workshops & teaching AI', ['claude']],
      ['Leading teams & events', ['media', 'swiftly']],
      ['Storytelling & pitching', ['bsc', 'swiftly']]
    ] }
  ];

  const words = $('#words'), out = $('#term-out'), body = $('#skills-body');
  words.innerHTML = groups.map((g, i) => `<button class="word" data-i="${i}"><span class="num">[${i + 1}]</span> ${g.dir}/</button>`).join('');
  let run = 0, active = null;
  const wait = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));
  const line = (html, cls = '') => {
    const p = document.createElement('p');
    p.className = 'tl ' + cls;
    p.innerHTML = html;
    out.appendChild(p);
    return p;
  };
  const link = id => {
    const p = places[id];
    if (p.open) return `<button class="hit" data-open="${p.open}">${p.name}</button>`;
    if (p.href) return `<a class="hit" href="${p.href}" target="_blank" rel="noopener">${p.name}<span class="sr"> (opens in new tab)</span></a>`;
    return `<span class="dim">${p.name}</span>`;
  };

  async function where(i) {
    if (i === active) return;
    active = i;
    const me = ++run, g = groups[i];
    $$('.word', words).forEach(w => { const on = +w.dataset.i === i; w.classList.toggle('on', on); w.setAttribute('aria-pressed', on); });
    out.innerHTML = '';
    const cmd = line('<span class="ps">shashank@os:~$</span> <span class="cmd"></span><span class="caret"></span>');
    const typed = `cd skills/${g.dir} && ls`, c = $('.cmd', cmd);
    for (let k = 1; k <= typed.length; k++) {
      if (me !== run) return;
      c.textContent = typed.slice(0, k);
      await wait(22);
    }
    $('.caret', cmd).remove();
    for (const [name, links] of g.skills) {
      await wait(160);
      if (me !== run) return;
      line(`<span class="sk">${name}</span>`, 'skill');
      line(`  └─ ${links.map(link).join('<span class="dim"> · </span>')}`, 'where');
    }
    await wait(120);
    if (me !== run) return;
    line(`<span class="ps">shashank@os:~/skills/${g.dir}$</span> <span class="caret"></span>`);
  }

  const pick = e => {
    const w = e.target.closest('.word');
    if (w) where(+w.dataset.i);
  };
  words.addEventListener('click', pick);
  words.addEventListener('focusin', pick);
  words.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') pick(e); });
  $('#skills').addEventListener('keydown', e => {
    const n = +e.key;
    if (n >= 1 && n <= groups.length && !e.metaKey && !e.ctrlKey && !e.altKey) where(n - 1);
  });
  const drawThreads = () => { if (active === null) where(0); };
  if (scrolling()) where(0); // scroll view shows the terminal at once, so run the first listing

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
    const go = $('.pv-go', pv), goText = go ? go.textContent : '';
    const preview = btn => {
      if (go) { const t = btn.dataset.go ?? goText; go.textContent = t; go.hidden = !t; }
      items.forEach(b => b.classList.toggle('on', b === btn));
      $('.pv-kind', pv).textContent = btn.dataset.kind;
      $('.pv-title', pv).textContent = $('span', btn).textContent;
      $('.pv-desc', pv).textContent = btn.dataset.desc;
    };
    items.forEach(b => ['pointerenter', 'focus'].forEach(ev => b.addEventListener(ev, () => preview(b))));
    preview(items[0]);
  });

  let pushed = false;
  const baseTitle = document.title;
  function leavePage(toParent) {
    const cur = $('.win.current');
    root.classList.remove('page-view');
    pushed = false;
    $$('.win.current').forEach(w => w.classList.remove('current'));
    $$('[data-was-h2]').forEach(h => { h.removeAttribute('aria-level'); h.removeAttribute('data-was-h2'); });
    document.title = baseTitle;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (toParent && cur) document.getElementById(cur.dataset.parent).scrollIntoView();
    requestAnimationFrame(() => drawThreads(false));
  }
  function route() {
    const m = location.hash.match(/^#project\/([\w-]+)$/);
    const id = m && pages.includes(m[1]) ? m[1] : null;
    if (!id) {
      if (root.classList.contains('page-view')) leavePage(true);
      return;
    }
    if (!scrolling()) { open(id, true); return; }
    $$('.win.current').forEach(w => w.classList.remove('current'));
    const pg = document.getElementById(id);
    pg.classList.add('current');
    root.classList.add('page-view');
    const h = $('h2', pg);
    if (h) {
      // standalone page: its title is the page's top heading, so lift every heading in it one level
      $$('h2, h3, h4', pg).forEach(x => { x.setAttribute('aria-level', x.tagName[1] - 1); x.dataset.wasH2 = ''; });
      document.title = h.textContent.split(': ')[0].trim() + ' · ' + baseTitle;
    }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-back]')) return;
    if (pushed) history.back(); else leavePage(true);
  });

  /* ---------- start: welcome window open ---------- */

  /* ---------- portal: drag on empty desktop to peek at another world ---------- */
  desktop.addEventListener('pointerdown', e => {
    if (e.target !== desktop || e.button !== 0 || e.pointerType !== 'mouse' || scrolling() || phone.matches) return;
    e.preventDefault();
    const r = desktop.getBoundingClientRect();
    const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
    const box = document.createElement('div');
    box.className = 'portal';
    box.setAttribute('aria-hidden', 'true');
    desktop.prepend(box);
    const size = ev => {
      const x = Math.max(0, Math.min(ev.clientX - r.left, r.width)), y = Math.max(0, Math.min(ev.clientY - r.top, r.height));
      Object.assign(box.style, { left: Math.min(x, x0) + 'px', top: Math.min(y, y0) + 'px', width: Math.abs(x - x0) + 'px', height: Math.abs(y - y0) + 'px' });
    };
    size(e);
    const move = ev => size(ev);
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (still.matches) return box.remove();
      box.classList.add('closing');
      setTimeout(() => box.remove(), 450);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });

  open('welcome', true);
  route();
  phone.addEventListener('change', () => $$('.win').forEach(w => { delete w.dataset.placed; w.removeAttribute('style'); if (!w.hidden) place(w); }));
}
