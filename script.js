// Bezelwright, a Compass Digital concept page.
// Replace CONFIG before a real launch (see PROJECT-HANDOVER.md).
const CONFIG = {
  brand: 'Bezelwright',
  whatsapp: '94763651998',
  whatsappDisplay: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  phone: '+94 76 365 1998',
  phoneHref: '+94763651998',
  city: 'Colombo, Sri Lanka',
};

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const CHAPTERS = 6;

// ---------- contacts ----------
function fillContacts() {
  document.querySelectorAll('[data-contact]').forEach((el) => {
    const kind = el.dataset.contact;
    if (kind === 'whatsapp') { el.href = `https://wa.me/${CONFIG.whatsapp}`; el.textContent = CONFIG.whatsappDisplay; }
    if (kind === 'email') { el.href = `mailto:${CONFIG.email}`; el.textContent = CONFIG.email; }
    if (kind === 'phone') { el.href = `tel:${CONFIG.phoneHref}`; el.textContent = CONFIG.phone; }
    if (kind === 'city') el.textContent = CONFIG.city;
  });
}

// ---------- lens ticks ----------
function drawLensTicks() {
  const g = document.querySelector('.lens-ticks');
  if (!g) return;
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r1 = 98, r2 = major ? 91 : 95;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', (100 + Math.cos(a) * r1).toFixed(2));
    line.setAttribute('y1', (100 + Math.sin(a) * r1).toFixed(2));
    line.setAttribute('x2', (100 + Math.cos(a) * r2).toFixed(2));
    line.setAttribute('y2', (100 + Math.sin(a) * r2).toFixed(2));
    if (major) line.setAttribute('class', 'major');
    g.appendChild(line);
  }
}

// ---------- the ruler and its loupe ----------
const ruler = (() => {
  const nav = document.querySelector('.ruler');
  const links = nav ? [...nav.querySelectorAll('.ruler-stops a')] : [];
  const loupe = nav ? nav.querySelector('.loupe') : null;
  const label = loupe ? loupe.querySelector('.loupe-label') : null;
  const track = nav ? nav.querySelector('.ruler-track') : null;
  const names = {
    Ring: 'The finished ring', Melt: 'Melting the grain', Cast: 'Casting the band', Set: 'Setting the stone',
    Polish: 'Polishing', Light: 'The light', Tray: 'The tray', Bench: 'The bench', Box: 'The box', Contact: 'Contact',
  };
  let targets = [];
  let current = -1;
  let dragging = false;

  function placeStops() {
    const n = links.length;
    links.forEach((a, i) => { a.parentElement.style.left = `${(i / (n - 1)) * 100}%`; });
  }

  function measure() {
    const story = document.querySelector('.story');
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const motion = root.classList.contains('motion');
    const storyTop = story.getBoundingClientRect().top + window.scrollY;
    const run = story.offsetHeight - window.innerHeight;
    let prev = -1;
    targets = links.map((a) => {
      let y;
      const k = a.dataset.k;
      if (k !== undefined && motion) {
        y = k === '0' ? 0 : storyTop + ((Number(k) + 0.3) / CHAPTERS) * run;
      } else {
        const el = document.querySelector(a.getAttribute('href'));
        y = el ? el.getBoundingClientRect().top + window.scrollY - 70 : 0;
        if (a.dataset.k === '0') y = 0;
      }
      y = Math.min(max, Math.max(0, y));
      if (y <= prev) y = prev + 1;
      prev = y;
      return y;
    });
    update();
  }

  // scroll position -> position along the ruler (0..1), piecewise between stops
  function fraction(y) {
    const n = targets.length;
    if (!n) return 0;
    if (y <= targets[0]) return 0;
    for (let i = 0; i < n - 1; i++) {
      if (y <= targets[i + 1]) return (i + (y - targets[i]) / (targets[i + 1] - targets[i])) / (n - 1);
    }
    return 1;
  }
  function scrollFor(f) {
    const n = targets.length;
    const x = Math.min(1, Math.max(0, f)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(x));
    return targets[i] + (targets[i + 1] - targets[i]) * (x - i);
  }

  function update() {
    if (!loupe || !targets.length) return;
    const f = fraction(window.scrollY);
    loupe.style.left = `${f * 100}%`;
    const idx = Math.round(f * (links.length - 1));
    loupe.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    if (idx !== current) {
      current = idx;
      const text = links[idx].textContent.trim();
      label.textContent = text;
      loupe.setAttribute('aria-valuetext', names[text] || text);
      links.forEach((a, i) => a.setAttribute('aria-current', i === idx ? 'true' : 'false'));
    }
  }

  function go(i, focusTarget) {
    i = Math.max(0, Math.min(links.length - 1, i));
    const behavior = reduceMotion.matches ? 'auto' : 'smooth';
    window.scrollTo({ top: targets[i], behavior });
    if (focusTarget) {
      const a = links[i];
      const el = a.dataset.k !== undefined ? document.querySelector(`${a.getAttribute('href')} h1, ${a.getAttribute('href')} h2`)
        : document.querySelector(`${a.getAttribute('href')} h2`);
      if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    }
  }

  function init() {
    if (!nav) return;
    placeStops();
    links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); go(i, true); }));

    loupe.addEventListener('keydown', (e) => {
      const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (e.key in map) { e.preventDefault(); go(current + map[e.key]); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(links.length - 1); }
    });

    const fromPointer = (e) => {
      const r = track.getBoundingClientRect();
      return (e.clientX - r.left) / r.width;
    };
    loupe.addEventListener('pointerdown', (e) => {
      dragging = true;
      loupe.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    loupe.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      window.scrollTo({ top: scrollFor(fromPointer(e)), behavior: 'auto' });
    });
    const end = () => { dragging = false; };
    loupe.addEventListener('pointerup', end);
    loupe.addEventListener('pointercancel', end);

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    measure();
  }

  return { init, measure };
})();

// ---------- the jewellery box ----------
function initBox() {
  const form = document.getElementById('jbox');
  if (!form) return;
  const drawers = [...form.querySelectorAll('.drawer')];
  const slip = document.getElementById('slip');
  const slipText = document.getElementById('slip-text');
  const status = document.getElementById('box-status');
  const sendWa = document.getElementById('send-wa');
  const sendMail = document.getElementById('send-mail');
  const dateInput = document.getElementById('f-date');

  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  dateInput.min = iso(today);

  const val = (name) => {
    const el = form.elements[name];
    if (!el) return '';
    return (el.value || '').trim();
  };
  const setErr = (id, msg, field) => {
    const p = document.getElementById(id);
    if (p) p.textContent = msg;
    if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };

  function prettyDate(v) {
    if (!v) return '';
    const d = new Date(`${v}T12:00:00`);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // returns the first invalid element, or null
  function check(step) {
    if (step === 1) {
      const ok = !!val('piece');
      setErr('err-piece', ok ? '' : 'Choose the kind of piece to go on.');
      return ok ? null : form.querySelector('input[name="piece"]');
    }
    if (step === 2) {
      const ok = !!val('metal');
      setErr('err-metal', ok ? '' : 'Choose a metal, or pick "Not sure yet".');
      return ok ? null : form.querySelector('input[name="metal"]');
    }
    if (step === 3) {
      const ok = !!val('budget');
      setErr('err-budget', ok ? '' : 'Choose how you think about the budget.');
      return ok ? null : form.querySelector('input[name="budget"]');
    }
    if (step === 4) {
      let bad = null;
      const d = val('date');
      if (d && d < dateInput.min) { setErr('err-visit', 'Pick a day from today onwards, or leave the date empty.', dateInput); bad = dateInput; }
      else if (!val('visit')) { setErr('err-visit', 'Choose when you could talk it through.', dateInput); dateInput.setAttribute('aria-invalid', 'false'); bad = form.querySelector('input[name="visit"]'); }
      else setErr('err-visit', '', dateInput);
      return bad;
    }
    if (step === 5) {
      let bad = null;
      const name = form.elements.name, phone = form.elements.phone, email = form.elements.email;
      if (val('name').length < 2) { setErr('err-name', 'Enter your name so we know who to reply to.', name); bad = bad || name; } else setErr('err-name', '', name);
      const digits = val('phone').replace(/\D/g, '');
      if (digits.length < 9 || digits.length > 15) { setErr('err-phone', 'Enter a phone or WhatsApp number with 9 to 15 digits.', phone); bad = bad || phone; } else setErr('err-phone', '', phone);
      const em = val('email');
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setErr('err-email', 'Check the email address, or leave it empty.', email); bad = bad || email; } else setErr('err-email', '', email);
      return bad;
    }
    return null;
  }

  function summary(step) {
    if (step === 1) return val('piece');
    if (step === 2) return val('metal');
    if (step === 3) return val('budget');
    if (step === 4) return [val('date') ? `By ${prettyDate(val('date'))}` : '', val('visit')].filter(Boolean).join(', ');
    if (step === 5) return val('name');
    return '';
  }

  function refreshFront(step) {
    const drawer = drawers[step - 1];
    const s = summary(step);
    drawer.querySelector('.drawer-val').textContent = s || (step === 5 ? 'Not filled in yet' : 'Not chosen yet');
    drawer.classList.toggle('is-filled', !!s);
  }

  function open(i, focus) {
    drawers.forEach((d, j) => {
      const on = j === i;
      d.classList.toggle('is-open', on);
      d.querySelector('.drawer-front').setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (focus && drawers[i]) {
      const first = drawers[i].querySelector('.drawer-inner input:checked, .drawer-inner input, .drawer-inner textarea');
      if (first) first.focus({ preventScroll: true });
      drawers[i].scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
  }

  drawers.forEach((d, i) => {
    d.querySelector('.drawer-front').addEventListener('click', () => {
      open(d.classList.contains('is-open') ? -1 : i, false);
    });
    d.querySelectorAll('[data-next]').forEach((b) => b.addEventListener('click', () => {
      const bad = check(i + 1);
      refreshFront(i + 1);
      if (bad) { bad.focus(); return; }
      open(i + 1, true);
    }));
    d.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => open(i - 1, true)));
  });

  form.addEventListener('change', (e) => {
    const d = e.target.closest('.drawer');
    if (!d) return;
    const step = Number(d.dataset.step);
    refreshFront(step);
    if (e.target.type === 'radio') {
      const errId = { piece: 'err-piece', metal: 'err-metal', budget: 'err-budget', visit: 'err-visit' }[e.target.name];
      if (errId) setErr(errId, '');
    }
  });
  form.addEventListener('input', (e) => {
    const d = e.target.closest('.drawer');
    if (d && d.dataset.step === '5') refreshFront(5);
  });

  function noteText() {
    const lines = [
      `Hello Compass Digital, I'd like to ask about a piece through the ${CONFIG.brand} concept page.`,
      '',
      `Piece: ${val('piece')}`,
      `Metal: ${val('metal')}`,
      `Budget: ${val('budget')}`,
      `Wanted by: ${val('date') ? prettyDate(val('date')) : 'No set date'}`,
      `To talk it through: ${val('visit')}`,
      `Name: ${val('name')}`,
      `Phone: ${val('phone')}`,
    ];
    if (val('email')) lines.push(`Email: ${val('email')}`);
    if (val('note')) lines.push(`Note: ${val('note')}`);
    return lines.join('\n');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    for (let s = 1; s <= drawers.length; s++) {
      const bad = check(s);
      refreshFront(s);
      if (bad) {
        open(s - 1, false);
        bad.focus();
        status.textContent = `One drawer still needs something: ${drawers[s - 1].querySelector('.drawer-name').textContent}.`;
        return;
      }
    }
    status.textContent = '';
    const text = noteText();
    slipText.textContent = text;
    sendWa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    sendMail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`${CONFIG.brand} enquiry: ${val('piece')}`)}&body=${encodeURIComponent(text)}`;
    open(-1, false);
    form.classList.add('is-closed');
    slip.hidden = false;
    slip.focus({ preventScroll: true });
    slip.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    ruler.measure();
  });

  document.getElementById('reopen').addEventListener('click', () => {
    slip.hidden = true;
    form.classList.remove('is-closed');
    open(0, true);
    ruler.measure();
  });

  open(0, false);
}

// ---------- tray and bench, tied to scroll ----------
function initScrollPieces() {
  const tray = document.querySelector('.tray');
  const benchA = document.querySelector('.bench-a');
  const benchB = document.querySelector('.bench-b');
  if (reduceMotion.matches || !window.gsap || !window.ScrollTrigger) return;
  window.gsap.registerPlugin(window.ScrollTrigger);
  if (tray) {
    window.gsap.fromTo(tray, { '--tilt': '38deg' }, {
      '--tilt': '6deg', ease: 'none',
      scrollTrigger: { trigger: '.tray-wrap', start: 'top bottom', end: 'center 55%', scrub: 0.5 },
    });
  }
  if (benchA && benchB) {
    window.gsap.fromTo(benchA, { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.bench', start: 'top bottom', end: 'bottom top', scrub: true } });
    window.gsap.fromTo(benchB, { y: 90 }, { y: -60, ease: 'none', scrollTrigger: { trigger: '.bench', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
}

// ---------- the story: one ring, scrubbed by scroll ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function octagon(cx, cy, r, turn) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = turn + (i / 8) * Math.PI * 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)}px ${(cy + Math.sin(a) * r).toFixed(1)}px`);
  }
  return `polygon(${pts.join(',')})`;
}

function stopStory(ring) {
  if (ring) ring.dispose();
  root.classList.remove('motion');
  root.classList.remove('ready');
  ruler.measure();
}

async function startStory() {
  if (!root.classList.contains('motion')) return;
  if (!window.gsap || !window.ScrollTrigger) { stopStory(); return; }
  let mod, ring;
  try {
    mod = await import('./assets/js/scene.min.js');
    if (!mod.webglOK()) { stopStory(); return; }
    ring = mod.createRing(document.querySelector('.scene'), { small: window.innerWidth < 760 });
  } catch (err) {
    stopStory(ring);
    return;
  }

  const gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  root.classList.add('ready');

  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const chapters = [...story.querySelectorAll('.chapter')];
  const iris = story.querySelector('.iris');
  const irisImg = iris.querySelector('img');
  const lens = story.querySelector('.lens');
  const pause = story.querySelector('.pause');
  const photos = chapters.map((c) => {
    const img = c.querySelector('.chapter-photo img');
    return img ? { src: img.getAttribute('src'), srcset: img.getAttribute('srcset') } : null;
  });
  // the last two photos (polished ring, stones) stay in colour, the workshop is in black and white
  const colour = [false, false, false, false, true, true];
  let shownPhoto = -1;

  // warm the cache so the iris never opens on an empty frame
  photos.forEach((p) => { if (p) { const im = new Image(); im.srcset = p.srcset; im.src = p.src; } });

  function setPhoto(k) {
    if (k === shownPhoto || !photos[k]) return;
    shownPhoto = k;
    irisImg.srcset = photos[k].srcset;
    irisImg.sizes = '100vw';
    irisImg.src = photos[k].src;
    iris.classList.toggle('is-colour', colour[k]);
  }

  function render(c) {
    ring.setProgress(c);
    const k = Math.min(CHAPTERS - 1, Math.floor(c));
    const u = c - k;

    // captions: chapter j shows from late in segment j-1 (as the photo closes) until its photo opens
    chapters.forEach((el, j) => {
      const inStart = j === 0 ? -1 : j - 1 + 0.8;
      const fadeIn = j === 0 ? 1 : smooth(inStart, inStart + 0.12, c);
      const fadeOut = 1 - smooth(j + 0.5, j + 0.58, c);
      const o = Math.min(fadeIn, fadeOut);
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translateY(${((1 - o) * 18).toFixed(1)}px)`;
      el.classList.toggle('is-on', o > 0.01);
    });

    // iris: an eight-bladed aperture opens on the real photo of what the scene just showed
    const w = stage.clientWidth, h = stage.clientHeight;
    const cx = w * 0.5, cy = h * (w < 760 ? 0.36 : 0.47);
    const full = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.12;
    const opening = smooth(0.58, 0.72, u);
    const closing = k === CHAPTERS - 1 ? 0 : smooth(0.82, 0.94, u);
    const amount = opening * (1 - closing);
    if (amount > 0.001) {
      setPhoto(k);
      iris.style.visibility = 'visible';
      iris.style.clipPath = octagon(cx, cy, full * amount, amount * 0.9);
      irisImg.style.transform = `scale(${(1.02 + smooth(0.58, 0.94, u) * 0.16).toFixed(4)})`;
    } else {
      iris.style.visibility = 'hidden';
      iris.style.clipPath = octagon(cx, cy, 0, 0);
    }

    // the loupe ring widens as you step in, and lets go once the light chapter opens
    const widen = smooth(0, 0.5, c);
    const leave = smooth(5.1, 5.5, c);
    lens.style.transform = `scale(${(1 + widen * 0.45 + leave * 0.6).toFixed(3)})`;
    lens.style.opacity = (1 - leave).toFixed(3);
  }

  const state = { c: 0 };
  gsap.to(state, {
    c: CHAPTERS, ease: 'none',
    scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    onUpdate: () => render(state.c),
  });
  render(0);

  // drag to turn, pointer to lean
  const canvas = story.querySelector('.scene');
  let lastX = null;
  canvas.addEventListener('pointerdown', (e) => { lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (lastX !== null) { ring.dragBy(e.clientX - lastX); lastX = e.clientX; }
  });
  const release = () => { lastX = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    ring.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  pause.addEventListener('click', () => {
    const on = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', on ? 'true' : 'false');
    pause.textContent = on ? 'Resume turning' : 'Pause turning';
    ring.setTurning(!on);
  });

  // draw only while the stage is on screen and the tab is visible
  let onScreen = true;
  const run = () => { if (onScreen && !document.hidden) ring.start(); else ring.stop(); };
  new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);
  window.addEventListener('resize', () => { ring.resize(); render(state.c); });
  reduceMotion.addEventListener('change', (e) => { if (e.matches) { window.ScrollTrigger.getAll().forEach((t) => t.kill()); stopStory(ring); } });

  window.ScrollTrigger.addEventListener('refresh', ruler.measure);
  window.ScrollTrigger.refresh();
  run();
}

// ---------- start: kept last, after every const above ----------
fillContacts();
drawLensTicks();
ruler.init();
initBox();
initScrollPieces();
startStory();
