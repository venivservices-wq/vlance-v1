/* ─── Vlance — main JS ─── */

// Reveal the floating navigation only after the entire hero has scrolled away.
const siteMenu = document.querySelector('.vl-menu');
const siteHero = document.querySelector('.home-hero');
if (siteMenu && siteHero) {
  const toggle = siteMenu.querySelector('.vl-menu-toggle');
  const links = siteMenu.querySelector('.vl-menu-links');
  const sections = [...links.querySelectorAll('a')].map(link => ({
    link, section: document.querySelector(link.hash)
  }));
  const closeMenu = () => {
    if (toggle.getAttribute('aria-expanded') === 'true') toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', event => {
    if (!siteMenu.contains(event.target) || event.target.closest('a')) closeMenu();
  });
  siteMenu.addEventListener('focusout', event => {
    if (event.relatedTarget && !siteMenu.contains(event.relatedTarget)) closeMenu();
  });
  siteMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });

  // Slide one highlight between links without moving the labels.
  for (const { link } of sections) {
    const highlight = () => {
      links.style.setProperty('--pill-x', link.offsetLeft + 'px');
      links.style.setProperty('--pill-width', link.offsetWidth + 'px');
    };
    link.addEventListener('pointerenter', highlight);
    link.addEventListener('focus', highlight);
  }

  let current;
  function markSection() {
    if (siteMenu.hidden) return;
    const line = Math.max(100, window.innerHeight * 0.28);
    const active = sections.find(({ section }) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    });
    if (current === active) return;
    current?.link.removeAttribute('aria-current');
    active?.link.setAttribute('aria-current', 'location');
    current = active;
  }
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
  // On phones it waits until "How it works" is over too, so the clip and its options get the whole screen.
  const phoneLayout = matchMedia('(max-width: 900px), (max-width: 960px) and (max-height: 560px)');
  const siteFeatures = document.querySelector('#features');
  const placeMenu = () => {
    const above = phoneLayout.matches && siteFeatures ? siteFeatures : siteHero;
    siteMenu.hidden = above.getBoundingClientRect().bottom > 2;      // 2px of slack: "How it works" stops exactly where the hero ends
    if (siteMenu.hidden) closeMenu();
    else markSection();
  };
  const menuWatch = new IntersectionObserver(placeMenu, { rootMargin: '-2px 0px 0px' });
  menuWatch.observe(siteHero);
  if (siteFeatures) menuWatch.observe(siteFeatures);
  phoneLayout.addEventListener('change', placeMenu);
}

// ─── Smooth scroll (anchor links) ─────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const id = link.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  });
});


// ─── CSS marquee (under-nav bar) ──────────────────────────────────────────────
function initCSSMarquee() {
  document.querySelectorAll('[data-css-marquee]').forEach(wrap => {
    const dur = wrap.getAttribute('style')?.match(/animation-duration:\s*([\d.]+s)/)?.[1] || '30s';
    wrap.querySelectorAll('[data-css-marquee-list]').forEach(list => {
      list.style.animationDuration = dur;
    });
  });
}

// ─── Stats section scroll animations ──────────────────────────────────────────
function initStatsAnimations() {
  const section = document.getElementById('stats');
  if (!section || typeof ScrollTrigger === 'undefined') return;

  const eyebrow = section.querySelector('.vl-stats__eyebrow');
  const cards   = Array.from(section.querySelectorAll('.vl-stat-card'));
  const counts  = Array.from(section.querySelectorAll('.vl-stat-count'));

  // ── Count-up / count-down ─────────────────────────────────────────────────
  function countEl(el, dir) {
    const to     = parseFloat(el.dataset.to);
    const suffix = el.dataset.suffix || '';
    const comma  = el.dataset.comma === 'true';
    const proxy  = { val: dir === 'up' ? 0 : to };
    gsap.killTweensOf(proxy);
    gsap.to(proxy, {
      val: dir === 'up' ? to : 0,
      duration: dir === 'up' ? (to > 100 ? 1.1 : 0.55) : 0.28,
      ease: dir === 'up' ? 'power2.out' : 'power2.in',
      overwrite: true,
      onUpdate() {
        const n = Math.round(proxy.val);
        el.textContent = (comma ? n.toLocaleString('en-US') : n) + suffix;
      },
      onComplete() {
        el.textContent = dir === 'up'
          ? (comma ? to.toLocaleString('en-US') : to) + suffix
          : '0' + suffix;
      }
    });
  }

  // ── Visual reveal: cards slide in from alternating sides ─────────────────
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 80%',
      end: 'bottom top',
      toggleActions: 'play none play reverse'
    }
  });

  if (eyebrow) {
    tl.from(eyebrow, { opacity: 0, y: 12, duration: 0.5, ease: 'power3.out' });
  }

  cards.forEach((card, i) => {
    tl.from(card, {
      opacity: 0,
      x: i % 2 === 1 ? 70 : -70,
      duration: 0.8,
      ease: 'power3.out'
    }, (eyebrow ? 0.35 : 0) + i * 0.45);
  });

  // ── Count-up: single section trigger so all counts finish before contact ──
  ScrollTrigger.create({
    trigger: section,
    start: 'top 65%',
    onEnter:     () => counts.forEach(c => countEl(c, 'up')),
    onEnterBack: () => counts.forEach(c => countEl(c, 'up')),
    onLeaveBack: () => counts.forEach(c => countEl(c, 'down'))
  });
}



// ─── UGC cloud parallax (clouds drift, red bg stays stationary) ──────────────
function initUGCClouds() {
  const section = document.querySelector('.vl-ugc-section');
  if (!section || typeof ScrollTrigger === 'undefined') return;

  const isMobile = window.innerWidth <= 768;
  // Desktop clouds are <g> nested inside the shared #ugc-svg canvas (SVG
  // user-unit transforms); mobile clouds are standalone root <svg> elements
  // positioned by CSS (plain CSS-pixel transforms) — different coordinate
  // systems, so their drift amounts are tuned separately.
  const cloudRight = isMobile
    ? document.querySelector('.vl-ugc-cloud--right')
    : document.getElementById('ugc-cloud-right');
  const cloudLeft = isMobile
    ? document.querySelector('.vl-ugc-cloud--left')
    : document.getElementById('ugc-cloud-left');
  if (!cloudRight || !cloudLeft) return;

  const trig = { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 1.5 };
  const [rightFrom, rightTo] = isMobile ? [35, -50] : [160, -240];
  const [leftFrom, leftTo]   = isMobile ? [25, -40] : [130, -200];

  gsap.fromTo(cloudRight, { y: rightFrom }, { y: rightTo, ease: 'none', scrollTrigger: trig });
  gsap.fromTo(cloudLeft,  { y: leftFrom },  { y: leftTo,  ease: 'none', scrollTrigger: trig });
}

// ─── Client roster helpers (clients.js) ────────────────────────────────────
// Everything below that needs client photos/names/handles reads them from
// window.VLANCE_CLIENTS (see clients.js) instead of hand-written markup —
// the hero badge pool, the carousel cards and the "Trusted by N+" count all
// come from that one list.

// Paths in clients.js are plain, human-editable strings (e.g. "png/clients/
// chico pfp.png"); encode them for use in a src/href attribute.
function encodeClientPhoto(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

// One <a> (clickable, has a profile url) or <div> (no url yet) client card,
// used by buildClientsCarousel().
function buildClientCard(client) {
  const el = document.createElement(client.url ? 'a' : 'div');
  el.className = 'vl-clients-card';
  if (client.url) {
    el.href = client.url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  }

  const frame = document.createElement('div');
  frame.className = 'vl-clients-card__frame';
  const img = document.createElement('img');
  img.className = 'vl-clients-card__photo';
  img.src = encodeClientPhoto(client.photo);
  img.alt = client.name;
  img.loading = 'lazy';
  frame.appendChild(img);

  const body = document.createElement('div');
  body.className = 'vl-clients-card__body';
  const name = document.createElement('p');
  name.className = 'vl-clients-card__name';
  name.textContent = client.name;
  body.appendChild(name);
  if (client.handle) {
    const handle = document.createElement('p');
    handle.className = 'vl-clients-card__handle';
    handle.textContent = client.handle;
    body.appendChild(handle);
  }

  el.appendChild(frame);
  el.appendChild(body);
  return el;
}

// How many copies of the client list each carousel row repeats to fill a
// seamless loop (see the "Row is N duplicated sets" comment in
// initClientsRow below — both need to agree on this number).
const CLIENTS_CAROUSEL_REPEATS = 3;

// Builds the two carousel rows from clients.js. Deliberately has no GSAP
// dependency and runs unconditionally in the boot sequence, so the wall of
// faces still renders even if the GSAP CDN fails to load; initClientsCarousel()
// below layers the auto-scroll/drag motion on top once GSAP is ready.
function buildClientsCarousel() {
  const carousel = document.querySelector('.vl-clients-carousel');
  const clients  = window.VLANCE_CLIENTS;
  if (!carousel || !Array.isArray(clients) || !clients.length) return;

  const topTrack    = carousel.querySelector('.vl-clients-track--top');
  const bottomTrack = carousel.querySelector('.vl-clients-track--bottom');
  if (!topTrack || !bottomTrack) return;

  // The roster is split between the rows (every other client), so no creator
  // is ever in both rows — the rows scroll in opposite directions, so a
  // shared list would always bring the same face past in both at some point.
  // A very short roster (under 8) can't fill two rows, so both get everyone.
  const rowOrders = clients.length < 8
    ? [clients, clients]
    : [clients.filter((_, i) => i % 2 === 0), clients.filter((_, i) => i % 2 === 1)];

  [topTrack, bottomTrack].forEach((track, i) => {
    track.innerHTML = '';
    for (let r = 0; r < CLIENTS_CAROUSEL_REPEATS; r++) {
      rowOrders[i].forEach(client => track.appendChild(buildClientCard(client)));
    }
  });
}

// ─── "Trusted by N+ creators" — count comes straight from clients.js ──────
function initCreatorCount() {
  const clients = window.VLANCE_CLIENTS;
  if (!Array.isArray(clients) || !clients.length) return;
  const count = clients.length;

  // Hero badge: compact single-line pill, plain text.
  const badgeLabel = document.querySelector('.vl-trusted__label');
  if (badgeLabel) badgeLabel.textContent = `Trusted by ${count}+ creators`;

  // Header stat (next to "Built Around TikTok Shop Creators."): two lines,
  // right-aligned, matching the layout the heading also breaks onto.
  const statLabel = document.querySelector('.vl-clients-stat__label');
  if (statLabel) statLabel.innerHTML = `Trusted by<br>${count}+ creators`;
}

// ─── Trusted-by badge: cycle the avatars through a larger pool ────────────────
// Only 4 faces are on screen at once, but the pool (clients.js) is bigger, so
// one slot at a time swaps to a face that isn't currently showing. Each swap
// is a vertical slide inside the slot's circle (old face slides up and out,
// new one slides in from below), and it pauses while the badge is off-screen.
function initTrustedAvatars() {
  const badge = document.querySelector('.vl-trusted');
  if (!badge || typeof gsap === 'undefined') return;

  const slotEls = Array.from(badge.querySelectorAll('.vl-trusted__slot'));
  const current = slotEls.map(el => el.querySelector('img'));
  if (!current.length || current.some(img => !img)) return;

  const pool = (window.VLANCE_CLIENTS || []).map(c => ({ src: encodeClientPhoto(c.avatar || c.photo), alt: c.name }));
  // Nothing to rotate through if the pool can't beat what's already shown
  if (pool.length <= slotEls.length) return;

  // Someone who's asked for less motion gets the static badge
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Pool index currently displayed in each slot
  const shown = current.map(img => {
    const i = pool.findIndex(p => img.getAttribute('src') === p.src);
    return i === -1 ? 0 : i;
  });

  const SWAP_EVERY = 2200; // ms between swaps
  const FIRST_SWAP = 900;  // ms — after the hero entrance has settled
  let turn = 0;            // round-robin, so every slot gets its turn
  let visible = true;

  const swap = () => {
    if (!visible || document.hidden) return;
    const slot = turn++ % slotEls.length;

    // Only faces that aren't on screen, so the same creator never shows twice
    const candidates = pool.map((_, i) => i).filter(i => shown.indexOf(i) === -1);
    if (!candidates.length) return;

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const old  = current[slot];
    const next = old.cloneNode();
    next.alt = pool[pick].alt || '';
    current[slot] = next;
    shown[slot] = pick;

    // Parked fully below the circle (yPercent > 100 covers the scale-up too)
    // before it's in the DOM, and only slid up once the photo has decoded —
    // so it never appears half-loaded at the bottom of the circle.
    gsap.set(next, { yPercent: 120, scale: 1.1 });
    next.src = pool[pick].src;
    const play = () => {
      slotEls[slot].appendChild(next);
      gsap.timeline({ onComplete: () => old.remove() })
        .to(old,  { yPercent: -120, scale: 0.9, duration: 0.8, ease: 'expo.inOut' }, 0)
        .to(next, { yPercent: 0,    scale: 1,   duration: 0.8, ease: 'expo.inOut' }, 0);
    };
    (next.decode ? next.decode() : Promise.resolve()).then(play, play);
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(badge);
  }

  setTimeout(() => {
    swap();
    setInterval(swap, SWAP_EVERY);
  }, FIRST_SWAP);
}

// ─── Client carousel: auto-scroll + drag to go faster ─────────────────────────
// Two rows, each running independently in its own direction (data-dir="-1"
// scrolls left, "1" scrolls right). Each row drags on its own.
function initClientsCarousel() {
  const carousel = document.querySelector('.vl-clients-carousel');
  if (!carousel || typeof gsap === 'undefined') return;
  carousel.querySelectorAll('.vl-clients-track').forEach(initClientsRow);
}

function initClientsRow(track) {
  const dir = Number(track.dataset.dir) || -1;

  const SPEED = 40; // px/sec auto-scroll
  let x        = 0;
  let loopW    = 0;
  let dragging = false;
  let lastX    = 0;

  // Track is CLIENTS_CAROUSEL_REPEATS duplicated sets of cards, built by
  // buildClientsCarousel(); one set's width is exactly one seamless loop.
  const measure = () => { loopW = track.scrollWidth / CLIENTS_CAROUSEL_REPEATS; };
  measure();
  window.addEventListener('resize', measure);

  const wrap = () => {
    if (loopW <= 0) return;
    x = ((x % loopW) + loopW) % loopW - loopW; // keep in (-loopW, 0]
  };

  // Stagger the rows by half a card so the two rows sit in a brick pattern
  // instead of sharing columns — cards are then never exactly stacked on one
  // another, which is what would make a repeated client obvious.
  if (track.dataset.stagger === 'half') {
    const card = track.querySelector('.vl-clients-card');
    if (card) x -= card.offsetWidth / 2;
    wrap();
  }

  gsap.ticker.add((time, deltaTime) => {
    if (!dragging) {
      x += dir * SPEED * (deltaTime / 1000);
      wrap();
      gsap.set(track, { x });
    }
  });

  // Cards are <a> links now (TikTok profiles) — a plain click still needs to
  // navigate, but a drag that happens to end over a card must not. Track
  // total displacement from press and swallow the click only if it moved.
  let pressX = 0;
  let dragged = false;

  const start = clientX => {
    dragging = true;
    dragged  = false;
    pressX   = clientX;
    lastX    = clientX;
    track.classList.add('is-dragging');
  };
  const move = clientX => {
    if (!dragging) return;
    if (Math.abs(clientX - pressX) > 5) dragged = true;
    x += clientX - lastX;
    lastX = clientX;
    wrap();
    gsap.set(track, { x });
  };
  const end = () => {
    dragging = false;
    track.classList.remove('is-dragging');
  };

  // Touch: axis-locked, so a single gesture commits to EITHER dragging the
  // carousel OR scrolling the page, never both at once. Previously every
  // touch dragged the track sideways AND scrolled the page vertically at
  // the same time — that's what made it feel laggy/fighting-you on mobile.
  // touch-action: pan-y on .vl-clients-track (vlance.css) keeps the browser
  // from also trying to handle either axis natively while this decides.
  let axis   = null; // null until the gesture commits: 'x' (carousel) or 'y' (page)
  let startX = 0;
  let startY = 0;

  const touchStart = e => {
    const t = e.touches[0];
    start(t.clientX);
    startX = t.clientX;
    startY = t.clientY;
    axis = null;
  };
  const touchMove = e => {
    const t = e.touches[0];
    if (axis === null) {
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; // ignore jitter
      axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (axis === 'y') { end(); return; } // hand this gesture to the page entirely
    }
    if (axis !== 'x') return;
    e.preventDefault(); // own the gesture now — stop the page moving with it
    move(t.clientX);
  };

  track.addEventListener('touchstart', touchStart, { passive: true });
  track.addEventListener('touchmove',  touchMove,  { passive: false });
  track.addEventListener('touchend',    end);
  track.addEventListener('touchcancel', end);

  track.addEventListener('mousedown', e => { start(e.clientX); e.preventDefault(); });
  window.addEventListener('mousemove', e => move(e.clientX));
  window.addEventListener('mouseup',   end);

  track.addEventListener('click', e => {
    if (dragged) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}

// ─── Footer video marquee: same clips as "Our Work", continuous auto-scroll ───
function initFooterVideoMarquee() {
  const track = document.querySelector('.vlance-footer-videos__track');
  if (!track || typeof gsap === 'undefined') return;

  const SPEED = 25; // px/sec — slower than the client carousel, this is background texture
  let x     = 0;
  let loopW = 0;

  // Track is 6 duplicated sets of the 4 clips (see markup comment); one
  // set's width is exactly one seamless loop. Needs enough sets that at
  // least (N-1) sets' worth of width covers the widest realistic viewport —
  // otherwise the track runs out of video before reaching the edge and a
  // gap becomes visible partway through the scroll cycle.
  const measure = () => { loopW = track.scrollWidth / 6; };
  measure();
  window.addEventListener('resize', measure);

  gsap.ticker.add((time, deltaTime) => {
    if (loopW <= 0) return;
    x -= SPEED * (deltaTime / 1000);
    x = ((x % loopW) + loopW) % loopW - loopW; // keep in (-loopW, 0]
    gsap.set(track, { x });
  });
}

// ─── FAQ accordion ──────────────────────────────────────────────────────────
// Interaction modeled on the Evander Media reference: click a question,
// its answer expands and every other open answer closes. Rebuilt cleanly
// here rather than ported as-is — the reference mixed an inline `.style.
// height` write with a CSS `max-height` transition, which only "worked" by
// coincidence (a fixed max-height guess big enough for its own short
// answers). This drives max-height from the real scrollHeight instead, so
// it animates correctly no matter how long an answer is.
function initFaqAccordion() {
  const items = [...document.querySelectorAll('.vl-faq-item')];
  const set = (item, open) => {
    item.classList.toggle('is-open', open);
    item.querySelector('.vl-faq-toggle').setAttribute('aria-expanded', String(open));
  };
  // One open at a time. The old one closes while the new one opens, both in CSS and in the same time; the page itself is not scrolled.
  items.forEach(item => {
    const toggle = item.querySelector('.vl-faq-toggle');
    toggle.addEventListener('click', () => {
      const opening = !item.classList.contains('is-open');
      const old = items.find(other => other !== item && other.classList.contains('is-open'));
      if (old && items.indexOf(old) < items.indexOf(item)) {
        // only when a long answer closing above would carry the pressed question off the top of the screen
        const top = toggle.getBoundingClientRect().top - old.querySelector('.vl-faq-answer').offsetHeight - 96;
        if (top < 0) window.scrollBy({ top, behavior: 'smooth' });
      }
      if (old) set(old, false);
      set(item, opening);
    });
    // an answer opened or closed: the scroll animations below measure again
    item.querySelector('.vl-faq-answer').addEventListener('transitionend', e => {
      if (e.propertyName === 'grid-template-rows' && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    });
  });
}

// ─── Pricing: one ribbon of thin lines through the four tiles ─────────────────
// It starts as a thread in the free trial and opens wider with every plan. It stands still and stays faint, behind the text.
function initPriceTiles() {
  const tiles = [...document.querySelectorAll('.vl-price-tile')].map(box => ({ box, canvas: box.querySelector('canvas'), w: 0, h: 0 }));
  if (!tiles.length) return;
  const LINES = 30;
  function draw() {
    tiles.forEach(({ box, canvas, w, h }, i) => {
      if (!w) return;
      const ctx = canvas.getContext('2d'), rgb = box.classList.contains('vl-price-tile--top') ? '255, 255, 255' : '92, 82, 58';
      ctx.clearRect(0, 0, w, h);
      for (let n = 0; n < LINES; n++) {
        const side = n / (LINES - 1) * 2 - 1;
        ctx.strokeStyle = `rgba(${rgb}, ${0.24 - 0.1 * Math.abs(side)})`;
        ctx.beginPath();
        for (let x = -4; x <= w + 8; x += 6) {
          const u = (i + x / w) / tiles.length;      // 0 at the left edge of the first tile, 1 at the right edge of the last
          const middle = 0.39 - 0.1 * Math.sin(u * 11 + 0.4);
          const wide = 0.015 + 0.4 * u ** 1.25;
          ctx.lineTo(x, h * (middle + wide * Math.sin(side * 1.45 + u * 8.5)));
        }
        ctx.stroke();
      }
    });
  }
  function measure() {
    const sharp = Math.min(2, devicePixelRatio || 1);
    for (const tile of tiles) {
      tile.w = tile.box.clientWidth; tile.h = tile.box.clientHeight;
      tile.canvas.width = tile.w * sharp; tile.canvas.height = tile.h * sharp;
      tile.canvas.getContext('2d').setTransform(sharp, 0, 0, sharp, 0, 0);
    }
    draw();
  }
  measure();
  new ResizeObserver(measure).observe(document.querySelector('.vl-pricing-grid'));
}

// ─── Pricing on phones: the arrow that shows there are more plans to the right ───
function initPriceSwipe() {
  const grid = document.querySelector('.vl-pricing-grid'), next = document.querySelector('.vl-price-next');
  if (!grid || !next) return;
  const mark = () => next.classList.toggle('is-end', grid.scrollLeft > grid.scrollWidth - grid.clientWidth - 8);
  next.addEventListener('click', () => {
    const step = grid.children[1].offsetLeft - grid.children[0].offsetLeft;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    grid.scrollBy({ left: step, behavior: calm ? 'instant' : 'smooth' });
  });
  grid.addEventListener('scroll', mark, { passive: true });
  new ResizeObserver(mark).observe(grid);
}

// ─── Pricing: the full details that open below the cards ──────────────────────
function initPricingDetails() {
  const details = document.querySelector('.vl-details');
  if (!details) return;
  const toggle = details.querySelector('.vl-details-toggle'), body = details.querySelector('.vl-details-body');
  const planHeaders = body.querySelectorAll(':is(.vl-table--plans, .vl-table--included) thead');
  const mobile = window.matchMedia('(max-width: 768px)');
  let scrollFrame = 0;

  // Only cover the space above a header once it has moved down over its own rows.
  function updatePlanHeaders() {
    scrollFrame = 0;
    const openOnMobile = mobile.matches && details.classList.contains('is-open');
    for (const header of planHeaders) {
      const pinned = openOnMobile &&
        header.getBoundingClientRect().top > header.parentElement.getBoundingClientRect().top + 0.5;
      header.classList.toggle('is-pinned', pinned);
    }
  }

  window.addEventListener('scroll', () => {
    if (mobile.matches && details.classList.contains('is-open') && !scrollFrame) {
      scrollFrame = requestAnimationFrame(updatePlanHeaders);
    }
  }, { passive: true });
  window.addEventListener('resize', updatePlanHeaders);
  toggle.addEventListener('click', () => {
    const open = details.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstChild.textContent = open ? 'Hide full details' : 'See full details';
    updatePlanHeaders();
  });
  // everything below has moved, so the scroll animations there measure again
  body.addEventListener('transitionend', e => {
    if (e.target !== body || e.propertyName !== 'grid-template-rows') return;
    updatePlanHeaders();
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  });
}

// ─── A few other customers around the two quotes ──────────────────────────────
// Two ribbons of thin lines weave behind the cards. Each ribbon narrows to a knot at every photo, so the lines tie the photos together.
// Everything only breathes: a few pixels, very slowly, by itself. The people are the ones who take longest to come round in the hero's scroller.
function initQuoteFaces() {
  const box = document.querySelector('.vl-faces');
  if (!box || !window.VLANCE_CLIENTS) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const cards = box.parentNode.querySelector('.vl-featured-testimonial__grid');
  // each ribbon is a list of points: [across %, down %] is only a bend, [across %, down %, name, width in rem, tilt] is a photo
  const WIDE = [
    [[-6, 42], [8, 23, 'Taylor', 8.25, -7], [31, 10.5, 'Courtney Sabot', 6.25, 6], [50, 50], [68, 89.5, 'Leah', 6.25, -5], [91.5, 77, 'Candylocs', 8.25, 7], [106, 56]],
    [[-6, 60], [8.5, 76, 'Savannah', 8.25, 6], [33, 90, 'Andrew', 6.25, -6], [50, 50], [70, 10, 'Heidilynwhite', 6.25, 5], [92, 24, 'Daisydorn', 8.25, -6], [106, 44]],
  ];
  const PHONE = [
    [[-12, 13], [17, 7, 'Taylor', 5.25, -7], [50, 11.5, 'Candylocs', 4.75, 5], [83, 6.5, 'Daisydorn', 5.25, -5], [112, 12]],
    [[-12, 88], [17, 93.5, 'Savannah', 5.25, 6], [50, 89, 'Courtney Sabot', 4.75, -5], [83, 93.5, 'Heidilynwhite', 5.25, 6], [112, 87]],
  ];
  const STRANDS = 9, PIECES = 26;
  const faces = {};
  for (const [, , name] of WIDE.flat()) {
    const client = name && window.VLANCE_CLIENTS.find(c => c.name === name);
    if (!client) continue;
    const img = faces[name] = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.src = encodeClientPhoto(client.photo);
    box.append(img);
  }

  let w = 0, h = 0, ribbons = WIDE, frame = 0, band = 0;
  function measure() {
    w = box.clientWidth; h = box.clientHeight;
    const sharp = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * sharp; canvas.height = h * sharp;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ribbons = innerWidth <= 768 ? PHONE : WIDE;
    band = (h - cards.offsetHeight) / 2;
    for (const img of Object.values(faces)) img.style.display = 'none';
    for (const [, , name, size] of ribbons.flat()) if (faces[name]) { faces[name].style.display = ''; faces[name].style.width = size + 'rem'; }
    draw(calm ? 0 : performance.now());
  }

  function draw(time) {
    const s = time / 1000;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ribbons.forEach((ribbon, r) => {
      const points = ribbon.map(([x, y, name, , tilt], k) => {
        // On phones the portraits sit in the padding above and below variable-length quotes.
        const row = r ? h - band * (100 - y) / 18 : band * y / 18;
        const px = w * x / 100 + 3 * Math.sin(s * 0.42 + k * 2.1 + r);
        const py = (ribbons === PHONE ? row : h * y / 100) + 5 * Math.sin(s * 0.55 + k * 1.7 + r * 2.6);
        if (faces[name]) faces[name].style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%) rotate(${tilt + 0.8 * Math.sin(s * 0.38 + k * 1.3 + r)}deg)`;
        return [px, py];
      });
      // the middle of the ribbon: one smooth curve through the points, and the direction square to it
      const path = [];
      for (let k = 0; k < points.length - 1; k++) {
        const b = points[k], c = points[k + 1], a = points[k - 1] || b, d = points[k + 2] || c;
        for (let q = 0; q < PIECES; q++) {
          const u = q / PIECES, uu = u * u;
          const at = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * uu + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * uu * u);
          const by = n => 0.5 * (c[n] - a[n] + 2 * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u + 3 * (3 * b[n] - a[n] - 3 * c[n] + d[n]) * uu);
          const dx = by(0), dy = by(1), len = Math.hypot(dx, dy) || 1;
          const wide = Math.min(62, Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.2) * (1 + 0.14 * Math.sin(s * 0.5 + k * 1.9 + r));
          path.push([at(0), at(1), -dy / len, dx / len, Math.sin(Math.PI * (k + u)) * wide]);
        }
      }
      for (let n = 0; n < STRANDS; n++) {
        const side = n / (STRANDS - 1) * 2 - 1;
        ctx.strokeStyle = `rgba(92, 82, 58, ${0.34 - 0.16 * Math.abs(side)})`;
        ctx.beginPath();
        for (const [x, y, nx, ny, wide] of path) ctx.lineTo(x + nx * wide * side, y + ny * wide * side);
        ctx.stroke();
      }
    });
    ctx.clearRect(cards.offsetLeft + 4, cards.offsetTop + 24, cards.offsetWidth - 8, cards.offsetHeight - 48);      // no crossing lines in the gap between the cards
  }

  measure();
  new ResizeObserver(measure).observe(box);
  if (calm) return;
  const loop = time => { draw(time); frame = requestAnimationFrame(loop); };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(loop);
  }).observe(box);
}

// ─── Features: one clip, edited step by step ──────────────────────────────────
// The step nearest the middle of the screen is "on"; .vf-body[data-step] tells the
// CSS which edits show. Everything timed (zooms, captions, tags) follows the clip's own clock.
// the sound: ONE filled shape rising from the bottom edge, speech in bursts with quiet between (a seeded shape, the same on every load)
const waveUri = (seed, wide) => {
  const n = Math.max(24, Math.round(wide * 6));
  let r = seed * 9301 + 49297;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  let d = 'M0 20';
  let burst = 0.6;
  for (let i = 0; i <= n; i++) {
    if (i % 7 === 0) burst = 0.15 + rand() * 0.85;
    const peak = Math.min(1, burst * (0.45 + rand() * 0.75));
    d += ` L${i} ${(20 - 1 - Math.pow(peak, 0.8) * 16).toFixed(1)}`;
  }
  d += ` L${n} 20 Z`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${n} 20' preserveAspectRatio='none'><path d='${d}' fill='%23767470' fill-opacity='0.75'/></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
};

function initFeatures() {
  const body = document.querySelector('.vf-body');
  if (!body) return;
  const $ = s => body.querySelector(s);
  const video = $('.vf-video'), cap = $('.vf-cap').getContext('2d');
  const progress = $('.vf-progress i');
  const now = $('.vf-now'), tags = $('.vf-tags');
  const steps = [...body.querySelectorAll('.vf-step')], looks = [...body.querySelectorAll('.vf-looks button')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOMENT = 4.5;                       // the second Anna's message points at

  // what Anna says, with the time each word starts
  const WORDS = [['Listen,', 0], ['if', 0.44], ['you', 0.54], ['need', 0.64], ['an', 0.8], ['excuse', 0.94], ['to', 1.32], ['satisfy', 1.88],
    ['your', 2.4], ['sweet', 2.66], ['tooth,', 2.96], ['these', 3.44], ['are', 3.8], ['the', 4.3], ['viral', 4.8], ['sticky', 5.46], ['gummies', 6.12]];
  // cut into captions as the app does it (timeline.build_captions): at most 3 words and 18 letters, a new one after a sentence ends
  const LINES = [];
  for (const w of WORDS) {
    const line = LINES[LINES.length - 1];
    const letters = line ? line.reduce((n, [t]) => n + t.length + 1, 0) + w[0].length : 0;
    if (!line || line.length >= 3 || letters > 18 || /[.?!]$/.test(line[line.length - 1][0])) LINES.push([w]);
    else line.push(w);
  }
  // the app's caption styles (CAPTION_TEMPLATES in its app.js), value for value
  const classic = { style: 'outline', size: 62, font_scale: 0.95, text_color: '#f4f4f4', highlight_color: '#f4f4f4', outline_color: '#000000', outline_width: 3,
    line_gap: 2.5, box_pad_y: 11, drop_x: 0.5, drop_y: 2, drop_blur: 0.2, drop_spread: 2.9, drop_opacity: 100 };
  const box = { style: 'box', box_joined: true, size: 45, font_scale: 0.95, text_color: '#000000', highlight_color: '#000000', box_color: '#ffffff', box_radius: 20,
    line_gap: 2.5, box_pad_x: 25, box_pad_y: 19 };
  const LOOKS = {
    classic, box,
    'yellow-box': { ...box, box_color: '#ffd93d', box_radius: 8 },
    yellow: { ...classic, text_color: '#ffd93d', highlight_color: '#ffd93d' },
    'gray-box': { ...box, text_color: '#ffffff', highlight_color: '#ffffff', box_color: '#a3a3a3', box_radius: 8 },
    white: { style: 'plain', size: 62, font_scale: 0.95, text_color: '#ffffff', highlight_color: '#ffffff', line_gap: 2.5, box_pad_y: 11 },
    spotlight: { ...classic, highlight_color: '#ffe814', active_mode: 'color', active_color: '#ffe814' },
  };
  const FONT = 'TikTok Sans';
  let look = 'classic', fontReady = false, capShown = '';
  const paint = (words, id, active, w, h) => CaptionPictures.draw({ tl_in: 0, tl_out: 1, words: words.map(t => ({ t })) }, { ...CaptionPictures.DEFAULTS, ...LOOKS[id] }, w, h, LOOKS[id].active_mode ? active : null, FONT);
  document.fonts.load(`20px "${FONT}"`).then(() => {
    fontReady = true;
    for (const button of looks) {                 // each style's card: the caption itself, all at the same scale
      const { canvas, box: [x0, y0, x1, y1] } = paint(['Caption', 'style'], button.dataset.look, 1, 1080, 1920);
      const card = document.createElement('canvas');
      card.width = x1 - x0;
      card.height = y1 - y0;
      card.style.width = card.width / 4.6 + '%';
      card.getContext('2d').drawImage(canvas, -x0, -y0);
      button.firstElementChild.replaceChildren(card);
    }
  }).catch(e => console.error('The captions could not be drawn', e));

  body.querySelectorAll('.vf-lane--clip s').forEach((s, k) => { s.style.backgroundImage = waveUri(k + 3, 9); });

  // step 2 follows the scroll, both ways: tags slide in around the clip, sink into it, and the clip starts again with all its edits on.
  // [what, name in the app, x and y in % of the phone, size]
  const ICONS = {
    zoom: '<svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.4"/><path d="m10.2 10.2 3 3M4.8 7h4.4M7 4.8v4.4"/></svg>',
    cap: '<svg viewBox="0 0 16 16"><rect x="2" y="3.5" width="12" height="9" rx="2"/><path d="M4.5 9.5h4M10.5 9.5h1"/></svg>',
    sound: '<svg viewBox="0 0 16 16"><path d="M2.5 6.5v3M5.5 4v8M8.5 6v4M11.5 3v10M14 6.5v3"/></svg>',
  };
  const TAGS = [
    ['zoom', 'Zoom In', -20, 15, 1.1], ['sound', 'Cash register 2', 120, 10, 1], ['cap', 'Spotlight', -2, 34, 1], ['zoom', 'Pinch Zoom', 104, 29, 1.1],
    ['sound', 'Shining sound 2', -24, 53, 1], ['cap', 'Yellow box', 124, 47, 1], ['cap', 'Captions', -4, 72, 1.1], ['sound', 'Sound effects', 102, 66, 1.1],
    ['sound', 'Coin drop', -22, 90, 1], ['sound', 'Bass drop', 122, 85, 1],
  ];
  const compactTags = [
    ['zoom', 'Zoom In', 0, 14, 1], ['sound', 'Coin drop', 100, 23, 1],
    ['cap', 'Spotlight', 0, 45, 1], ['zoom', 'Pinch Zoom', 100, 55, 1],
    ['cap', 'Captions', 0, 76, 1], ['sound', 'Bass drop', 100, 87, 1],
  ];
  let activeTags, tagEls;
  function layoutTags(small) {
    const next = small ? compactTags : TAGS;
    if (next === activeTags) return;
    activeTags = next;
    tags.innerHTML = next.map(([kind, name, x, y, size]) => `<span style="--x:${x};--y:${y};--s:${size};">${ICONS[kind]}${name}</span>`).join('');
    tagEls = [...tags.children];
  }

  // ---- all the movement. One frame: read where the page is once, work out how far along each part is, then only move and fade things.
  // Nothing is pinned and nothing runs by itself, so it goes forwards and backwards exactly with the scroll.
  const pic = $('.vf-pic'), blurs = [...body.querySelectorAll('.vf-pic img')], screen = $('.vf-screen');
  const up = $('.vf-up'), ring = $('.vf-up circle:nth-child(2)'), upNumber = $('.vf-up b'), upWord = $('.vf-up span'), capBox = $('.vf-cap');
  const phone = $('.vf-phone'), stage = $('.vf-stage'), talk = $('.vf-talk'), title = $('.vf-talk h2'), slot = $('.vf-slot'), scrub = $('.vf-scrub');
  const play = $('.vf-play'), clock = $('.vf-keys time');
  const span = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const soft = q => q * q * (3 - 2 * q), out = q => 1 - (1 - q) ** 3;

  // sizes and places, measured only when the layout changes
  let m = null, settledTop = null;
  function measure() {
    settledTop = null;
    const b = body.getBoundingClientRect(), t = talk.getBoundingClientRect(), s = slot.getBoundingClientRect();
    const small = !!getComputedStyle(body).getPropertyValue('--stage-height');
    const stacked = getComputedStyle(body).display === 'block';
    const h = small ? t.height : stage.offsetHeight;
    layoutTags(small);
    m = {
      h, small, stacked, stageH: stage.offsetHeight,
      tagSpace: Math.max(0, (stage.clientWidth - phone.offsetWidth) / 2 - 8),
      two: steps[1].getBoundingClientRect().top - b.top, five: steps[4].getBoundingClientRect().top - b.top,
      w: phone.offsetWidth, ph: phone.offsetHeight, x: phone.offsetLeft, y: phone.offsetTop,
      slotX: talk.offsetLeft + s.left - t.left, slotY: talk.offsetTop + s.top - t.top, slotW: s.width,
      over: Math.min(0, h - talk.offsetHeight),      // the chat is a little taller than the screen
    };
  }

  // how far along: the upload, the tags and edits, the clip on its way into the chat. Each trails the scroll by about a tenth of a second.
  let load = 0, flood = 0, dock = 0, last = 0, edit = 0, docked = false, playing = false, visible = false;
  function move(time) {
    const top = body.getBoundingClientRect().top, { h, small } = m;
    // Once the scroll animation settles only the video and its captions need updates.
    if (top === settledTop) { last = time; return; }
    const ease = calm || !last ? 1 : 1 - Math.exp(-Math.min(200, time - last) / 90);
    last = time;
    settledTop = top;
    const follow = (v, to) => {
      if (ease === 1 || Math.abs(to - v) < 0.0005) return to;
      settledTop = null;
      return v + (to - v) * ease;
    };
    const two = top + m.two, five = top + m.five;
    load = follow(load, span(-top, -0.55 * h, small ? 0 : 0.1 * h));
    flood = follow(flood, m.stacked ? span(-two, -0.84 * h, -0.3 * h) : span(-two, -0.62 * h, 0.08 * h));
    // Let the final project card clear the preview before bringing in the chat.
    const dockStart = m.stacked ? m.stageH : small ? 0.35 * h : 0.85 * h;
    dock = follow(dock, span(-five, -dockStart, (small ? -0.04 : -0.1) * h));

    // the upload: from blurred to sharp (two ready-made blurred pictures over the clip), the ring fills, then the tick
    const lift = span(-two, (m.stacked ? -0.98 : -0.82) * h, (m.stacked ? -0.86 : -0.66) * h), percent = Math.round(load * 100);
    blurs[1].style.opacity = 1 - span(load, 0, 0.6);
    blurs[0].style.opacity = 1 - span(load, 0.45, 1);
    up.style.opacity = 1 - lift;
    ring.style.strokeDashoffset = 100 - load * 100;
    if (upNumber.textContent !== percent + '%') {
      upNumber.textContent = percent + '%';
      upWord.textContent = percent === 100 ? 'Sent to editor' : 'Uploading';
      up.classList.toggle('is-done', percent === 100);
    }
    // it plays once the upload is out of the way; going back up, it returns to its first picture behind the blur
    const run = visible && lift > 0.5 && !calm;
    if (run !== playing) { playing = run; play.classList.toggle('is-on', run); if (run) video.play().catch(() => {}); else video.pause(); }
    if (!run && load < 0.45 && video.currentTime > 0 && !video.seeking) video.currentTime = 0;

    // the edits: tags fly in from the sides, rest a moment, and are pulled into the clip; color, captions and zooms come on with the last ones
    edit = calm ? 1 : span(flood, 0.66, 0.92);
    pic.style.filter = edit === 1 ? 'none' : `saturate(${0.5 + 0.5 * edit}) contrast(${0.8 + 0.2 * edit}) brightness(${0.92 + 0.08 * edit})`;
    capBox.style.opacity = edit;
    progress.parentNode.style.opacity = lift * (1 - span(dock, 0, 0.15));
    tagEls.forEach((el, k) => {
      const start = k * 0.405 / (activeTags.length - 1);
      const u = calm ? 0 : span(flood, start, start + 0.595), [, , x, y] = activeTags[k];
      if (u <= 0 || u >= 1) { el.style.visibility = 'hidden'; return; }
      const come = out(span(u, 0, 0.42)), go = soft(span(u, 0.55, 1)), side = x < 50 ? -1 : 1;
      const dx = small
        ? side * (Math.min(m.tagSpace - 54, 16) - go * m.w * 0.27)
        : side * m.w * 0.22 * (1 - come) + (50 - x) / 100 * m.w * 0.62 * go;
      const dy = m.ph * (0.09 * (1 - come) + (50 - y) / 100 * 0.35 * go) - m.ph * 0.03 * u;
      el.style.visibility = 'visible';
      el.style.opacity = Math.min(span(u, 0, 0.2), 1 - span(u, 0.82, 1));
      el.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${(0.8 + 0.2 * come) * (1 - 0.5 * go)})`;
    });

    // the chat comes up with the page like any other section, and the clip glides into its player on the way
    const y = small ? 0 : Math.max(m.over, five), k = soft(dock), near = five < h * 1.05;
    body.classList.toggle('is-flying', near);
    docked = dock > 0.6;
    screen.classList.toggle('is-docked', docked);
    if (near) {
      const shown = span(dock, small ? 0.76 : 0.55, 0.95);
      talk.style.opacity = small ? span(dock, 0.15, 0.8) : '';
      talk.style.transform = `translateY(${y}px)`;
      title.style.opacity = shown;
      title.style.transform = small ? '' : `translateY(${(1 - out(shown)) * 28}px)`;
    }
    const size = (0.95 + 0.05 * out(load)) * (1 - k) + (m.slotW / m.w) * k;      // it also grows the last bit while it uploads
    const inset = 0.05 * (1 - out(load)) * (1 - k) / 2;
    phone.style.transform = `translate(${(m.slotX - m.x) * k + inset * m.w}px, ${(m.slotY + y - m.y) * k + inset * m.ph}px) scale(${size})`;
    screen.style.borderRadius = `${5.5 * (1 - k)}% / ${3.1 * (1 - k)}%`;
  }

  // the app's zooms, on the app's levels: Pinch Zoom = 150% at once, held for its chip; Zoom In = glides to 128% over 2 s, into the cut
  function cut(t) {
    if (docked && t >= MOMENT && t < MOMENT + 1.47) return 1.5;      // the closer shot Veni asked for
    if (t < 1.44) return 1.5;
    if (t < 3.44) { const q = (t - 1.44) / 2; return 1 + 0.28 * (0.5 * q + 0.5 * q * q); }
    return 1;
  }

  function draw() {
    const t = video.currentTime;
    pic.style.transform = `scale(${1 + (calm ? 0 : (cut(t) - 1) * edit)})`;
    pic.style.transformOrigin = docked && t >= MOMENT ? '30% 45%' : '50% 50%';
    progress.style.transform = `scaleX(${t / (video.duration || 6.9)})`;
    if (dock > 0) {
      const time = `0:0${(Math.floor(t * 10) / 10).toFixed(1)}`;
      if (now.textContent !== time) { now.textContent = time; clock.textContent = `${time} / 0:06.9`; }
      scrub.style.setProperty('--at', t / (video.duration || 6.9));
    }

    let line = LINES.length - 1;
    while (line > 0 && t < LINES[line][0]?.[1]) line--;
    let word = LINES[line].length - 1;
    while (word > 0 && t < LINES[line][word][1]) word--;
    const words = LINES[line].map(w => w[0]), key = `${look} ${LOOKS[look].active_mode ? word : ''} ${words.join(' ')}`;
    if (fontReady && key !== capShown) {
      capShown = key;
      cap.clearRect(0, 0, 720, 1280);
      if (words.length) cap.drawImage(paint(words, look, word, 720, 1280).canvas, 0, 0);
    }
  }

  looks.forEach(button => button.addEventListener('click', () => {
    look = button.dataset.look;
    looks.forEach(b => b.setAttribute('aria-pressed', b === button));
  }));

  // The clip is downloaded whole and played from memory: iPhones refuse a video that the server can't send in pieces, and Cloudflare doesn't.
  function loadClip() {
    const file = video.dataset.src;
    if (!file) return;
    delete video.dataset.src;
    const use = src => { video.src = src; if (playing) video.play().catch(() => {}); };
    fetch(file).then(r => (r.ok ? r.blob() : Promise.reject())).then(clip => use(URL.createObjectURL(clip)), () => use(file));
  }

  let frame = 0;
  const loop = time => { move(time); draw(); frame = requestAnimationFrame(loop); };
  body.classList.add('is-live');
  measure();
  const layout = new ResizeObserver(measure);
  [body, stage, slot].forEach(element => layout.observe(element));
  document.fonts.ready.then(measure);
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    visible = entry.isIntersecting;
    if (visible) { loadClip(); last = 0; settledTop = null; frame = requestAnimationFrame(loop); }
    else {
      playing = false;
      play.classList.remove('is-on');
      video.pause();
    }
  }).observe(body);
}

// ─── Contact + Footer scroll animations ───────────────────────────────────────
function initContactFooterAnimations() {
  if (typeof ScrollTrigger === 'undefined') return;

  // Contact buttons are revealed at the end of the pin timeline in initContactReveal

  // ── Footer ────────────────────────────────────────────────────────────────
  const footer = document.querySelector('.vlance-footer');
  if (footer) {
    const logo     = footer.querySelector('.vlance-footer-logo');
    const copy     = footer.querySelector('.vlance-footer-inner .eyebrow');
    const navLinks = footer.querySelectorAll('.vlance-footer-nav a');
    const videos   = footer.querySelector('.vlance-footer-videos');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: footer,
        start: 'top 90%',
        end: 'bottom top',
        toggleActions: 'play none play reverse'
      }
    });

    // Just a fade — the marquee is already in continuous motion once it's
    // visible, so it doesn't need its own entrance flourish on top of that.
    if (videos) {
      tl.from(videos, { opacity: 0, duration: 0.5, ease: 'power2.out' });
    }

    const footerItems = [logo, copy, ...navLinks].filter(Boolean);
    if (footerItems.length) {
      tl.from(footerItems, {
        opacity: 0,
        y: 14,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.09
      });
    }
  }
}


// ─── FAQ → contact colour hand-off ──────────────────────────────────────
// Scrubs the red dome at the foot of the FAQ section up out of the contact
// section, so the panel colour gives way to brand red as the section arrives
// rather than meeting it at a hard edge. Scaled on the Y axis only, from a
// bottom origin, so it reads as the red rising rather than sliding in.
function initContactTransition() {
  if (typeof ScrollTrigger === 'undefined') return;

  const swell   = document.querySelector('.vl-red-swell');
  const contact = document.querySelector('.vlance-contact-section');
  if (!swell || !contact) return;

  // Reduced motion still needs the colour hand-off, just not the movement.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(swell, { scaleY: 1 });
    return;
  }

  gsap.fromTo(swell,
    { scaleY: 0.05 },
    {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: contact,
        start: 'top bottom',   // contact section first touches the viewport
        end:   'top 62%',      // fully risen before it settles
        scrub: 1
      }
    }
  );
}


// ─── Hero description word-by-word reveal ─────────────────────────────────────
function initHeroDesc() {
  const desc = document.querySelector('.home-hero__description-p');
  if (!desc) return;

  // Split text nodes into individual word <span>s, preserve highlight spans
  const nodes = Array.from(desc.childNodes);
  desc.innerHTML = '';
  let hasContent = false;

  nodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const words = node.textContent.split(/\s+/).filter(Boolean);
      words.forEach(word => {
        if (hasContent) desc.appendChild(document.createTextNode(' '));
        const s = document.createElement('span');
        s.className = 'vl-word';
        s.textContent = word;
        desc.appendChild(s);
        hasContent = true;
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      if (hasContent) desc.appendChild(document.createTextNode(' '));
      desc.appendChild(node);
      hasContent = true;
    }
  });

  // Every animatable unit: individual words + highlight spans
  const units = Array.from(desc.querySelectorAll('.vl-word, .home-hero__description-highlight'));
  gsap.set(units, { opacity: 0.15 });

  // Mobile: the UGC section is tall (portrait), so the default end point spreads
  // the fill over a long scroll. Pull the end in and tighten the per-word
  // stagger so the whole thing fills in over noticeably less scrolling.
  const isMobile = window.innerWidth <= 768;

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.vl-ugc-section',
      start: isMobile ? 'top 82%' : 'top 75%',
      end:   isMobile ? 'center 62%' : 'bottom 60%',
      scrub: 0.8
    }
  });

  const step = isMobile ? 0.11 : 0.18;
  units.forEach((unit, i) => {
    tl.to(unit, { opacity: 1, ease: 'power1.out', duration: 0.4 }, i * step);
  });
}


// ─── SVG background parallax ──────────────────────────────────────────────────
function initSvgParallax() {
  if (typeof ScrollTrigger === 'undefined') return;



  // Monkey — floats up slightly as hero scrolls away
  const monkey = document.querySelector('.vl-monkey-wrap');
  if (monkey) {
    gsap.to(monkey, {
      yPercent: -25,
      ease: 'none',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1.5
      }
    });
  }

  // Numbers section background SVG
  const statsBck = document.querySelector('.vl-stats-bck');
  if (statsBck) {
    gsap.to(statsBck, {
      yPercent: -15,
      ease: 'none',
      scrollTrigger: {
        trigger: '.vl-stats',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.2
      }
    });
  }

}

// ─── Hero cloud parallax ──────────────────────────────────────────────────────
function initClouds() {
  const isMobile = window.innerWidth <= 768;
  const suffix = isMobile ? 'mobile' : 'desktop';
  const cloudRight = document.getElementById(`hero-cloud-right--${suffix}`);
  const cloudLeft  = document.getElementById(`hero-cloud-left--${suffix}`);
  if (!cloudRight || !cloudLeft || typeof ScrollTrigger === 'undefined') return;

  const trig = { trigger: '#hero', start: 'top top', end: 'bottom top' };
  // Start pushed further down (below the visible crop, so no bottom edge shows
  // on load) and drift upward as the hero scrolls past. Mobile's viewBox is
  // ~0.28x the scale of desktop's, so its offsets are scaled down to match.
  const [rightFrom, rightTo] = isMobile ? [70, -45] : [220, -160];
  const [leftFrom, leftTo]   = isMobile ? [55, -30]  : [170, -100];

  // Right cloud moves faster (feels closer); left cloud slower (feels further away)
  gsap.fromTo(cloudRight, { y: rightFrom }, { y: rightTo, ease: 'none', scrollTrigger: { ...trig, scrub: 1 } });
  gsap.fromTo(cloudLeft,  { y: leftFrom },  { y: leftTo,  ease: 'none', scrollTrigger: { ...trig, scrub: 1.8 } });
}


// ─── Monkey peek ──────────────────────────────────────────────────────────────
function initMonkey() {
  const wrap   = document.querySelector('.vl-monkey-wrap');
  const svg    = document.querySelector('.vl-monkey-svg');
  if (!wrap || !svg) return;

  const lIn  = svg.querySelector('#mk-leye-in');
  const rIn  = svg.querySelector('#mk-reye-in');
  const lOut = svg.querySelector('#mk-leye-out');
  const rOut = svg.querySelector('#mk-reye-out');
  if (!lIn || !rIn) return;

  const LC = { x: 701.188, y: 507.938 };
  const RC = { x: 980.19,  y: 506.938 };
  const MAX_TRAVEL = 26;

  // ── Orient: 160° = upside-down + 20° angle, pivot at head top ──────────
  // Body swings above the screen edge; face hangs down into the hero corner.
  gsap.set(wrap, { rotation: 160, transformOrigin: '50% 20%' });

  // ── Float (y travels in parent space, combines with rotation above) ──────
  gsap.to(wrap, {
    y: -14,
    duration: 3.6,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1
  });

  // ── Sway: oscillate ±3° around 160° ──────────────────────────────────────
  gsap.to(wrap, {
    rotation: 157,
    duration: 5.1,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1
  });

  // ── Eye tracking via getScreenCTM — correct even when element is rotated ─
  function movePupils(clientX, clientY) {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt  = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const sp = pt.matrixTransform(ctm.inverse());

    [{ el: lIn, c: LC }, { el: rIn, c: RC }].forEach(({ el, c }) => {
      const dx   = sp.x - c.x;
      const dy   = sp.y - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      const t    = Math.min(dist, MAX_TRAVEL) / dist;
      gsap.to(el, {
        attr: { cx: c.x + dx * t, cy: c.y + dy * t },
        duration: 0.2,
        ease: 'power2.out',
        overwrite: true
      });
    });
  }

  document.addEventListener('mousemove', e => movePupils(e.clientX, e.clientY));

  document.addEventListener('mouseleave', () => {
    [{ el: lIn, c: LC }, { el: rIn, c: RC }].forEach(({ el, c }) => {
      gsap.to(el, { attr: { cx: c.x, cy: c.y }, duration: 0.5, ease: 'power2.out' });
    });
  });

  // ── Random blink ─────────────────────────────────────────────────────────
  const blinkEls = [lOut, lIn, rOut, rIn].filter(Boolean);

  function scheduleBlink() {
    const delay = 1600 + Math.random() * 4200;
    setTimeout(() => {
      gsap.to(blinkEls, {
        scaleY: 0,
        duration: 0.06,
        ease: 'power3.in',
        transformOrigin: 'center',
        overwrite: true,
        onComplete() {
          gsap.to(blinkEls, {
            scaleY: 1,
            duration: 0.1,
            ease: 'power2.out',
            transformOrigin: 'center',
            overwrite: true,
            onComplete() {
              gsap.set(blinkEls, { clearProps: 'scaleY,transformOrigin' });
              scheduleBlink();
            }
          });
        }
      });
    }, delay);
  }
  scheduleBlink();
}


// ─── Contact flags wave ───────────────────────────────────────────────────────
function initContactFlags() {
  const flags = document.querySelector('.vl-contact-flags');
  if (!flags) return;

  // Establish base state: vertically centred + 30° clockwise tilt
  gsap.set(flags, { yPercent: -50, rotation: 30, transformOrigin: 'center bottom' });

  // Wave: oscillates ±7° around the 30° base
  gsap.fromTo(flags,
    { rotation: 23 },
    { rotation: 37, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }
  );

  // Skew for billowing feel
  gsap.fromTo(flags,
    { skewX: -4 },
    { skewX: 4, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.5 }
  );
}


// ─── Contact monkey ───────────────────────────────────────────────────────────
function initContactMonkey() {
  const wrap = document.querySelector('.vl-contact-monkey');
  if (!wrap) return;
  const svg = wrap.querySelector('svg');
  if (!svg) return;

  const lIn  = svg.querySelector('#cm-leye-in');
  const rIn  = svg.querySelector('#cm-reye-in');
  const lOut = svg.querySelector('#cm-leye-out');
  const rOut = svg.querySelector('#cm-reye-out');
  if (!lIn || !rIn) return;

  const LC = { x: 701.188, y: 507.938 };
  const RC = { x: 980.19,  y: 506.938 };
  const MAX_TRAVEL = 26;

  // Align monkey center with the heading's vertical center
  const section = wrap.closest('.vlance-contact-section');
  const heading = section && section.querySelector('.h-l');
  gsap.set(wrap, { yPercent: -50, rotation: -120 });
  function alignMonkey() {
    if (!section || !heading) return;
    const secRect  = section.getBoundingClientRect();
    const headRect = heading.getBoundingClientRect();
    const relTop   = headRect.top - secRect.top + headRect.height / 2;
    gsap.set(wrap, { top: relTop });
  }
  alignMonkey();
  window.addEventListener('resize', alignMonkey);

  // Subtle left/right sway (peek in and out from right edge)
  gsap.to(wrap, {
    x: 14,
    duration: 3.2,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1
  });

  // Gentle lean
  gsap.to(wrap, {
    rotation: -123,
    duration: 16,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1
  });

  // Eye tracking
  function movePupils(clientX, clientY) {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const sp = pt.matrixTransform(ctm.inverse());
    [{ el: lIn, c: LC }, { el: rIn, c: RC }].forEach(({ el, c }) => {
      const dx   = sp.x - c.x;
      const dy   = sp.y - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      const t    = Math.min(dist, MAX_TRAVEL) / dist;
      gsap.to(el, {
        attr: { cx: c.x + dx * t, cy: c.y + dy * t },
        duration: 0.2,
        ease: 'power2.out',
        overwrite: true
      });
    });
  }

  document.addEventListener('mousemove', e => movePupils(e.clientX, e.clientY));
  document.addEventListener('mouseleave', () => {
    [{ el: lIn, c: LC }, { el: rIn, c: RC }].forEach(({ el, c }) => {
      gsap.to(el, { attr: { cx: c.x, cy: c.y }, duration: 0.5, ease: 'power2.out' });
    });
  });

  // Random blink
  const blinkEls = [lOut, lIn, rOut, rIn].filter(Boolean);
  function scheduleBlink() {
    const delay = 1600 + Math.random() * 4200;
    setTimeout(() => {
      gsap.to(blinkEls, {
        scaleY: 0,
        duration: 0.06,
        ease: 'power3.in',
        transformOrigin: 'center',
        overwrite: true,
        onComplete() {
          gsap.to(blinkEls, {
            scaleY: 1,
            duration: 0.1,
            ease: 'power2.out',
            transformOrigin: 'center',
            overwrite: true,
            onComplete() {
              gsap.set(blinkEls, { clearProps: 'scaleY,transformOrigin' });
              scheduleBlink();
            }
          });
        }
      });
    }, delay);
  }
  scheduleBlink();
}




// ─── Contact: headline, button, then the big logo, moved by the scroll itself ───
function initContactReveal() {
  const contact = document.querySelector('.vlance-contact-section');
  if (!contact || typeof ScrollTrigger === 'undefined') return;

  // Mobile shows the heading and buttons outright — no fade-in on scroll.
  if (window.innerWidth <= 768 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Two separate <h2> lines ("Stop editing." / "Start posting."), not one
  // <br>-joined heading — querySelectorAll so both get word-split and both
  // take part in the same staggered reveal.
  const headings = Array.from(contact.querySelectorAll('.h-l'));
  if (!headings.length) return;

  const wordEls = [];
  headings.forEach(heading => {
    const words = heading.textContent.trim().split(/\s+/);
    heading.innerHTML = words
      .map(w => `<span class="vl-reveal-word">${w}</span>`)
      .join(' ');
    wordEls.push(...heading.querySelectorAll('.vl-reveal-word'));
  });
  const buttons = Array.from(contact.querySelectorAll('.vlance-contact-icon-btn, .vlance-contact-btn'));
  const letters = contact.querySelectorAll('.vl-end-mark span');

  gsap.set(wordEls, { opacity: 0, y: 60 });
  gsap.set(letters, { yPercent: 100 });
  gsap.set(buttons, { opacity: 0 });

  // One timeline from the section coming in to the end of the page: faster scroll, faster entrance, and the order can't change.
  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: contact, start: 'top 85%', end: 'bottom bottom', scrub: 0.25 }
  });
  tl.to(wordEls, { opacity: 1, y: 0, duration: 0.18, stagger: 0.07 }, 0);
  tl.to(buttons, { opacity: 1, duration: 0.12 }, 0.36);
  tl.to(letters, { yPercent: 0, duration: 0.26, stagger: 0.035 }, 0.48);
  tl.to({}, { duration: 0.03 });      // done a little before the very end of the page
}


// ─── Star parallax ────────────────────────────────────────────────────────────
function initStarParallax() {
  const stars = document.querySelectorAll('.vl-star');
  if (!stars.length || typeof ScrollTrigger === 'undefined') return;

  // Each star gets a unique y travel and rotation — varied scrub speeds add depth
  const configs = [
    { yEnd: -130, rotEnd:  48, scrub: 1.2 },
    { yEnd:  -70, rotEnd: -62, scrub: 1.9 },
    { yEnd: -105, rotEnd:  75, scrub: 1.4 },
    { yEnd:  -55, rotEnd: -40, scrub: 2.1 },
    { yEnd:  -90, rotEnd:  58, scrub: 1.6 },
    { yEnd:  -65, rotEnd: -85, scrub: 1.3 },
    { yEnd:  -80, rotEnd:  42, scrub: 1.8 },
    { yEnd:  -45, rotEnd: -55, scrub: 2.3 },
  ];

  stars.forEach((star, i) => {
    const cfg     = configs[i % configs.length];
    const section = star.closest('section, footer') || document.body;

    gsap.fromTo(star,
      { y: 0, rotation: 0 },
      {
        y:        cfg.yEnd,
        rotation: cfg.rotEnd,
        ease:     'none',
        scrollTrigger: {
          trigger: section,
          start:   'top bottom',
          end:     'bottom top',
          scrub:   cfg.scrub,
        }
      }
    );
  });
}


// ─── Hero timeline panel: fill each lane with clips ──────────────────────────
// Copied from the real editor's timeline: three lanes (overlay, zoom, captions), then the clip with its picture on top and its sound
// under it. Fixed, hand-tuned widths (in rem) rather than random, so the panel looks the same on every load. A negative number is an
// empty gap. Every lane is padded to the same LOOP length (a multiple of the 4rem ruler tile) and written twice, so all lanes scroll
// at one speed and the CSS -50% loop is seamless.
function buildHeroTimeline() {
  const timeline = document.querySelector('.vl-hero-timeline');
  if (!timeline) return;

  const CLIP_GAP = 0.3; // rem between neighbouring video clips
  const PATTERNS = {
    overlay: [-5, 9, -16, 7, -11, 10, -8],
    zoom:    [-14, 7, -12, 6, -10, 8, -9],
    caps:    [-3, 3.6, 3.2, 3.8, 3.4, -8, 3.2, 3.6, 3.4, -5, 3.8, 3.2, 3.6, 3.4, -9, 3.4, 3.8, -6],
    video:   [9, 5.5, 12, 7, 4.5, 10, 6.5, 14, 8, 5, 11],
  };
  const WORDS = ['i', 'wo', 'mone', 'was', 'so', 'good', 'try', 'it', 'now', 'link', 'in', 'bio', 'for', 'you', 'real', 'quick', 'deal', 'love'];
  const ICON = {
    overlay: '<svg viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="9" rx="2"/><circle cx="6" cy="7" r="1"/><path d="m3 12 3.5-3 2.5 2 2-1.5 2 2"/></svg>',
    zoom: '<svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3M5 7h4M7 5v4"/></svg>',
  };
  const LABEL = { overlay: 'Image', zoom: 'Zoom in' };

  const photos = (window.VLANCE_CLIENTS || []).map(c => encodeClientPhoto(c.photo));

  const gapAfter = kind => (kind === 'caps' ? 0.2 : CLIP_GAP);
  const lengthOf = (p, kind) => p.reduce((sum, w) => sum + Math.abs(w) + (w > 0 ? gapAfter(kind) : 0), 0);
  const longest = Math.max(...Object.entries(PATTERNS).map(([k, p]) => lengthOf(p, k)));
  const LOOP = Math.ceil(longest / 4) * 4;

  const gap = w => {
    const el = document.createElement('span');
    el.className = 'vl-tl-gap';
    el.style.width = w + 'rem';
    return el;
  };

  timeline.querySelectorAll('.vl-tl-track[data-kind]').forEach(track => {
    const kind = track.dataset.kind;
    const pattern = PATTERNS[kind];
    if (!pattern) return;
    const frag = document.createDocumentFragment();
    let photo = 5; // start a few faces in, away from the hero cards' faces
    let word = 0;

    for (let copy = 0; copy < 2; copy++) {
      pattern.forEach((w, i) => {
        if (w < 0) { frag.appendChild(gap(-w)); return; }
        const clip = document.createElement('span');
        clip.className = 'vl-tl-clip';
        clip.style.width = w + 'rem';
        if (kind === 'video') {
          const pic = document.createElement('i');
          pic.className = 'vl-tl-pic';
          if (photos.length) pic.style.backgroundImage = `url("${photos[photo++ % photos.length]}")`;
          const snd = document.createElement('i');
          snd.className = 'vl-tl-snd';
          snd.style.backgroundImage = waveUri(i + 3, w);
          clip.append(pic, snd);
        } else if (kind === 'caps') {
          clip.textContent = WORDS[word++ % WORDS.length];
        } else {
          clip.innerHTML = ICON[kind] + '<span>' + LABEL[kind] + '</span>';
        }
        frag.appendChild(clip);
        frag.appendChild(gap(gapAfter(kind)));
      });
      frag.appendChild(gap(LOOP - lengthOf(pattern, kind)));
    }
    track.appendChild(frag);
  });

  const ruler = timeline.querySelector('.vl-tl-ruler');
  if (ruler) {
    ruler.style.width = LOOP * 2 + 'rem';
    // time labels (00:02, 00:04 ...) like the real ruler; they repeat every LOOP so the scroll loop has no jump
    const n = Math.max(1, Math.round(LOOP / 8)), step = LOOP / n;
    for (let i = 0; i < n * 2; i++) {
      const mark = document.createElement('span');
      mark.className = 'vl-tl-mark';
      mark.style.left = (i * step) + 'rem';
      mark.textContent = '00:' + String(((i % n) + 1) * 2).padStart(2, '0');
      ruler.appendChild(mark);
    }
  }
}

// ─── Hero entrance ──────────────────────────────────────────────────────────
function initHeroEntrance() {
  if (typeof gsap === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.home-hero');
  if (!hero) return;

  const lines   = Array.from(hero.querySelectorAll('.vl-ht-line'));
  const rest = hero.querySelectorAll('.vl-hero-sub, .vl-hero-cta');

  gsap.set(rest, { opacity: 0, y: 18 });
  gsap.set(lines, { opacity: 0, y: 46 });

  const tl = gsap.timeline({ delay: 0.15 });
  tl.to(lines, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', stagger: 0.09 }, 0);
  tl.to(rest, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, '-=0.45');
}

// ─── Generic scroll reveal: [data-reveal] fades/slides up, [data-reveal-group]
//     staggers its direct children — one mechanism reused across sections ─────
function initScrollReveal() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

  document.querySelectorAll('[data-reveal]').forEach(el => {
    gsap.set(el, { opacity: 0, y: 36 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      onEnter:     () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }),
      onEnterBack: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }),
    });
  });

  document.querySelectorAll('[data-reveal-group]').forEach(group => {
    const items = Array.from(group.children);
    if (!items.length) return;
    gsap.set(items, { opacity: 0, y: 30 });
    ScrollTrigger.create({
      trigger: group,
      start: 'top 85%',
      onEnter:     () => gsap.to(items, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
      onEnterBack: () => gsap.to(items, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
    });
  });
}

// ─── Our work: a strip of videos with our own player ──────────────────────────
// Nothing loads until someone presses play. The videos live in Cloudflare R2; on this computer they come from media/work.
const WORK_VIDEOS = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'media/work/' : 'https://videos.vlanceagency.com/work/';
function initWork() {
  const strip = document.querySelector('.work-strip');
  if (!strip) return;
  const cards = [...strip.children], arrows = [...document.querySelectorAll('.work .work-arrows button')];

  // the strip: arrows, and dragging with a mouse (touch and trackpads scroll it by themselves)
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const mark = () => {
    arrows[0].disabled = strip.scrollLeft < 8;
    arrows[1].disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8;
  };
  arrows.forEach(b => b.addEventListener('click', () => {
    const page = Math.max(1, Math.floor(strip.clientWidth / step()) - 1);
    strip.scrollBy({ left: b.dataset.dir * page * step(), behavior: 'smooth' });
  }));
  strip.addEventListener('scroll', mark, { passive: true });
  new ResizeObserver(mark).observe(strip);
  let drag = null, dragged = false;
  strip.addEventListener('pointerdown', e => {
    dragged = false;
    if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('.pc-bar, .pc-big')) drag = { x: e.clientX, left: strip.scrollLeft };
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 6) return;
    dragged = true;
    strip.classList.add('is-dragging');
    strip.scrollLeft = drag.left - dx;
  });
  const drop = () => {
    if (drag && dragged) {
      strip.scrollTo({ left: Math.round(strip.scrollLeft / step()) * step(), behavior: 'smooth' });
      setTimeout(() => strip.classList.remove('is-dragging'), 400);
    }
    drag = null;
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  strip.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

  // The player: Cutly's own, copied from its website (Cutly AI Website/public/script.js, the example videos). Same markup, icons and behaviour.
  // One thing differs: only one video holds its file at a time. A paused, half-loaded one keeps the shared connection full, and after three
  // of them the next video never started. A video that is let go leaves its picture and its place behind.
  const ico = (cls, d) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const playerBar = `<button type="button" class="pc-big" aria-label="Play">${ico('', 'M9 6.5v11l9-5.500z')}</button><div class="pc-bar">
    <input class="pc-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Move through the video">
    <div class="pc-row">
      <div class="pc-pill pc-pill-play"><button type="button" class="pc-play" aria-label="Play">${ico('i-play', 'M8 5.5v13a1 1 0 0 0 1.5.86l10.500-6.500a1 1 0 0 0 0-1.720L9.500 4.640A1 1 0 0 0 8 5.500z')}${ico('i-pause', 'M7.700 5h1.600a1.200 1.200 0 0 1 1.200 1.200v11.600A1.200 1.200 0 0 1 9.300 19H7.700a1.200 1.200 0 0 1-1.200-1.200V6.200A1.200 1.200 0 0 1 7.700 5zm7 0h1.600a1.200 1.200 0 0 1 1.200 1.200v11.600a1.200 1.200 0 0 1-1.200 1.200h-1.600a1.200 1.200 0 0 1-1.200-1.200V6.200A1.200 1.200 0 0 1 14.700 5z')}</button></div>
      <div class="pc-pill pc-pill-time"><span class="pc-time">0:00 / 0:00</span></div>
      <span class="pc-sp"></span>
      <div class="pc-pill pc-pill-tools">
        <input class="pc-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Volume">
        <button type="button" class="pc-ib pc-mute" aria-label="Mute"><svg class="pc-spk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="v-w1" d="M15.500 9.200a4 4 0 0 1 0 5.600"/><path class="v-w2" d="M18.200 6.800a7.500 7.500 0 0 1 0 10.400"/><path class="v-off" d="m15.500 9.500 5 5m0-5-5 5"/></svg></button>
        <button type="button" class="pc-ib pc-full" aria-label="Full screen"><svg class="i-big" viewBox="0 0 16 16" aria-hidden="true"><path d="M9.500 2.500h4v4M13.500 2.500l-4.500 4.500M6.500 13.500h-4v-4M2.500 13.500L7 9"/></svg><svg class="i-small" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.500 2.500 9.500 6.500M9.500 3.500v3h3M2.500 13.500l4-4M3.500 9.500h3v3"/></svg></button>
      </div>
    </div>
  </div>`;
  const videos = [];
  cards.forEach(figure => {
    const card = figure.querySelector('.product-card'), frame = figure.querySelector('.pc-frame');
    frame.insertAdjacentHTML('beforeend', '<canvas hidden></canvas><video playsinline></video>' + playerBar);
    const $c = sel => card.querySelector(sel);
    const v = $c('video'), still = $c('canvas');
    const seek = $c('.pc-seek'), vol = $c('.pc-vol'), time = $c('.pc-time');
    const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    let left = 0, length = 0;      // where it was let go, and how long it is
    v.addEventListener('loadedmetadata', () => {
      if (v.videoWidth) card.style.setProperty('--ar', v.videoWidth / v.videoHeight);
      if (left) v.currentTime = left;
      length = v.duration;
    });
    const paint = () => {
      const at = v.readyState ? v.currentTime : left;
      const p = length ? at / length : 0;
      seek.value = Math.round(p * 1000);
      seek.style.setProperty('--p', p * 100 + '%');
      card.classList.toggle('is-playing', !v.paused);
      card.classList.toggle('is-muted', v.muted || !v.volume);
      time.textContent = `${clock(at)} / ${clock(length)}`;
      vol.value = v.muted ? 0 : Math.round(v.volume * 100);
      vol.style.setProperty('--v', vol.value + '%');
      $c('.pc-play').setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      $c('.pc-mute').setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute');
    };
    ['loadedmetadata', 'timeupdate', 'play', 'pause', 'ended', 'volumechange'].forEach(t => v.addEventListener(t, paint));
    let rest = 0;
    const settle = () => { clearTimeout(rest); if (v.paused) rest = setTimeout(() => card.classList.remove('is-active'), 3000); };
    v.addEventListener('play', () => { clearTimeout(rest); card.classList.add('is-active'); });
    ['pause', 'ended', 'seeking', 'volumechange'].forEach(t => v.addEventListener(t, settle));
    paint();

    const empty = () => { v.removeAttribute('src'); v.load(); paint(); settle(); };
    v.letGo = () => {
      if (!v.hasAttribute('src')) return;
      if (v.readyState) left = v.currentTime;
      if (v.readyState > 1) {
        still.width = v.videoWidth;
        still.height = v.videoHeight;
        still.getContext('2d').drawImage(v, 0, 0);
        still.hidden = false;
      }
      v.pause();
      empty();
    };
    v.addEventListener('error', () => { if (v.hasAttribute('src')) empty(); });      // pressing play tries again
    const toggle = () => {
      if (!v.paused) { v.pause(); return; }
      videos.forEach(o => { if (o !== v) o.letGo(); });      // one with sound at a time
      if (!v.hasAttribute('src')) v.src = `${WORK_VIDEOS}${figure.dataset.video}.mp4`;
      v.play().catch(() => {});
    };
    $c('.pc-play').addEventListener('click', toggle);
    $c('.pc-big').addEventListener('click', toggle);
    $c('.pc-mute').addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && !v.volume) v.volume = 1; });
    vol.addEventListener('input', () => { v.volume = vol.value / 100; v.muted = !v.volume; });
    $c('.pc-full').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (card.requestFullscreen) card.requestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone: only the video itself can go full screen
    });
    seek.addEventListener('input', () => {
      const to = seek.value / 1000 * length;
      if (v.readyState) v.currentTime = to; else left = to;
      paint();
    });
    // a tap on the picture plays or pauses; a drag of the row of cards does not
    let x0 = 0;
    v.addEventListener('pointerdown', e => { x0 = e.clientX; });
    v.addEventListener('click', e => { if (Math.abs(e.clientX - x0) < 6) toggle(); });
    videos.push(v);
  });
  // slid or scrolled out of view: stop the sound
  const gone = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && !document.fullscreenElement) e.target.pause(); }));
  videos.forEach(v => gone.observe(v));
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
// This script runs at the end of the body, before deferred GSAP scripts.
buildClientsWall();

document.addEventListener('DOMContentLoaded', () => {
  const isMobile = window.innerWidth <= 768;

  // No GSAP dependency, so these run regardless of whether the CDN below
  // loads — the creator count, the contact-section avatars,
  // and the FAQ accordion shouldn't depend on it.
  buildClientsCarousel();
  buildHeroTimeline();
  initCreatorCount();
  initFaqAccordion();
  initPriceTiles();
  initPriceSwipe();
  initPricingDetails();
  initFeatures();
  initQuoteFaces();
  initWork();

  initCSSMarquee();
  if (typeof gsap !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ limitCallbacks: true, syncInterval: 40 });
    initHeroDesc();
    initSvgParallax();
    initClouds();
    initMonkey();
    initContactMonkey();
    initContactFlags();
    initStarParallax();
    initContactFooterAnimations();
    initContactTransition();
    initContactReveal();
    initUGCClouds();
    initTrustedAvatars();
    initClientsCarousel();
    initFooterVideoMarquee();
    initHeroEntrance();
    initScrollReveal();
    if (!isMobile) {
      initStatsAnimations();
    }
  }
});

// Re-measure everything once fonts and images are fully loaded so pin
// spacers and scroll triggers use the correct final layout dimensions.
window.addEventListener('load', () => {
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
});


// ─── Creator tunnel ────────────────────────────────────────────────────────
// The track is measured in card intervals. Project both edges onto the same
// curve so the gap stays open even as a portrait turns toward the viewer.
function tunnelEdge(t, zoom) {
  // The track runs past the viewport before its perspective asymptote.
  t = Math.max(-9, Math.min(9, t));
  const x = 33 * t + 22 * Math.atan(t) + 0.245 * t ** 3 / (1 - (t / 9.75) ** 2);
  const height = 51 + 0.74 * (Math.hypot(x, 380) - 380);
  // On phones, crop the track and bring the vanishing point closer.
  return { x: x * zoom / 1280, h: height * (1 + 1.55 * (zoom - 1)) / 1280 };
}

function buildClientsWall() {
  const wall = document.querySelector('.vl-wall');
  // one card per PERSON: an entry marked sameAs is another picture of someone already in the list, so it is left out
  const clients = (window.VLANCE_CLIENTS || []).filter(c => !c.sameAs);
  if (!wall || !clients.length) return;
  const stage = wall.querySelector('.vl-wall__stage');

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // One card per creator, each shown once (the track loops, nothing is repeated), so two pictures of the same person can never be
  // on screen together. At the start Dayne is exactly in the middle, Anna just left of him, then Olivia, Maze and Chico to his right,
  // and Susan a bit further out on the left. Card i sits at offset i + position (position starts at 0), so the last cards of the list
  // are the ones left of the middle.
  const by = n => clients.find(c => c.name === n);
  const named = ['Dayne', 'Anna', 'Susan', 'Olivia Amitrano', 'Maze', 'Chico'].map(by).filter(Boolean);
  const rest = clients.filter(c => !named.includes(c));
  const filler = rest.pop();                        // takes the spot between Susan and Anna
  const ordered = [by('Dayne'), by('Olivia Amitrano'), by('Maze'), by('Chico'), ...rest, by('Susan'), filler, by('Anna')].filter(Boolean);
  const length = ordered.length;
  const portraits = ordered.map((client, i) => {
    const img = new Image();
    img.className = 'vl-wall__card';
    img.alt = client.name;
    img.draggable = false;
    img.decoding = 'async';
    // The opening view wraps across both ends of the roster.
    if (Math.min(i, length - i) > 8) img.fetchPriority = 'low';
    img.src = encodeClientPhoto(client.photo);
    return img;
  });

  let width, height, zoom, step;
  let position = 0, velocity = 0, fold = 0, pending = 0;
  let visible = false, pointer = null;
  let lastX, lastMove, lastFrame = 0, request = 0;
  let view = tunnelCSS(stage, portraits);

  // The photos are drawn, not elements, so the photo under the mouse is worked out from the edges it was last drawn with.
  // Its creator's TikTok shows in the photo's bottom corner, and a click opens it.
  const edges = [];
  let mouse = null, hovered = -1, press = null;
  const tag = document.createElement('div');
  tag.className = 'vl-wall__tag';
  tag.setAttribute('aria-hidden', 'true');
  tag.innerHTML = '<svg viewBox="0 0 24 24"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59c0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.65 0 3.33 2.76 5.69 5.69 5.69 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"/></svg><span></span>';
  wall.append(tag);
  function photoAt(clientX, clientY) {
    const box = stage.getBoundingClientRect();
    const x = (clientX - box.left) / width - 0.5, y = Math.abs(clientY - box.top - height / 2) / width;
    return edges.findIndex(e => e && x >= e.l.x && x <= e.r.x && y <= (e.l.h + (e.r.h - e.l.h) * (x - e.l.x) / (e.r.x - e.l.x)) / 2);
  }
  function showTag() {
    const i = mouse && pointer === null ? photoAt(mouse.x, mouse.y) : -1;
    if (i !== hovered) {
      hovered = i;
      stage.classList.toggle('is-link', i >= 0);
      tag.classList.toggle('is-on', i >= 0);
      if (i >= 0) tag.lastChild.textContent = ordered[i].handle;
    }
    if (i < 0) return;
    const { l, r } = edges[i], w = tag.offsetWidth, gap = 8;
    const from = (l.x + 0.5) * width, to = (r.x + 0.5) * width;
    // in the left corner; a photo narrower than the name gets it in its middle
    let x = to - from >= w + 2 * gap ? Math.max(from, 0) + gap : (from + to - w) / 2;
    x = Math.max(gap, Math.min(width - w - gap, x));
    const bottom = at => (l.h + (r.h - l.h) * Math.max(0, Math.min(1, (at - from) / (to - from)))) * width / 2;
    const y = height / 2 + Math.min(bottom(x), bottom(x + w)) - tag.offsetHeight - gap;
    tag.style.transform = `translate(${x}px, ${Math.min(y, height - tag.offsetHeight - gap)}px)`;
  }

  function invalidate() {
    if (!request) request = requestAnimationFrame(frame);
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    // Keep faces recognizable on narrow screens, easing back to the full wall on tablets.
    zoom = Math.max(1, Math.min(3.4, 1250 / width, 1 + (810 - width) / 160));
    step = Math.max(52, width * zoom * 0.068);
    view.resize(width, height, zoom);
    invalidate();
  }

  function frame(now) {
    request = 0;
    if (!width || !height) return;
    // Paint the opening view as textures arrive. Scrolling into the tunnel
    // can then start the animation without waiting for the first GPU upload.
    if (!visible) return draw();
    const dt = lastFrame ? Math.min(0.064, (now - lastFrame) / 1000) : 1 / 60;
    lastFrame = now;
    // Limit how quickly the nearest faces pass on wide screens.
    const cruise = motion.matches || hovered >= 0 ? 0 :      // it waits while someone is on a photo
       Math.min(0.13, 182 / width);
    if (pointer !== null) {
      // A held pointer should let the fold relax before release.
      if (now - lastMove > 55) velocity *= Math.exp(-dt * 20);
    } else {
      const friction = 6;
      const decay = Math.exp(-dt * friction);
      position += cruise * dt + (velocity - cruise) * (1 - decay) / friction;
      velocity = cruise + (velocity - cruise) * decay;
    }
    const travel = pending * (1 - Math.exp(-dt * 10));
    position += travel;
    pending -= travel;
    position %= length;

    const speed = velocity + travel / dt;
    const target = motion.matches ? 0 :
      Math.sign(speed) * Math.min(1, Math.max(0, (Math.abs(speed) - 0.5) / 8));
    fold += (target - fold) * (1 - Math.exp(-dt * 10));
    if (Math.abs(fold) < 0.001 && !target) fold = 0;
    if (Math.abs(velocity) < 0.001 && !cruise) velocity = 0;
    if (Math.abs(pending) < 0.0001) { position += pending; pending = 0; }

    draw();
    if (velocity || pending || fold || cruise) invalidate();
    else lastFrame = 0;
  }

  function draw() {
    for (let i = 0; i < length; i++) {
      const offset = i + position;
      const t = offset - Math.round(offset / length) * length;
      edges[i] = null;
      if (Math.abs(t) > 8.5) { view.hide(i); continue; }

      // Fast travel turns the trailing panels edge-on, opening seams on
      // that side while the opposite side closes up. Reverse with the drag.
      const turn = fold * Math.tanh(t) * Math.exp(-(((Math.abs(t) - 4.25) / 2.35) ** 2));
      const half = 0.469 + Math.min(0, turn) * 0.26 + Math.max(0, turn) * 0.03;
      const left = tunnelEdge(t - half, zoom);
      const right = tunnelEdge(t + half, zoom);
      if (left.x >= 0.5 || right.x <= -0.5) { view.hide(i); continue; }
      view.place(i, left, right);
      edges[i] = { l: left, r: right };
    }
    view.draw();
    showTag();
  }

  motion.addEventListener('change', () => {
    velocity = pending = fold = 0;
    invalidate();
  });

  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || pointer !== null) return;
    press = { x: e.clientX, y: e.clientY, photo: photoAt(e.clientX, e.clientY) };
    pointer = e.pointerId;
    lastX = e.clientX;
    lastMove = e.timeStamp;
    velocity = pending = 0;
    stage.setPointerCapture(pointer);
    stage.classList.add('is-drag');
    invalidate();
  });
  stage.addEventListener('click', e => {
    const client = press && ordered[press.photo];
    if (client && client.url && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) window.open(client.url.split('?')[0], '_blank', 'noopener');
    press = null;
  });
  stage.addEventListener('pointerleave', () => { mouse = null; invalidate(); });
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; invalidate(); }
    if (pointer !== e.pointerId) return;
    const delta = (e.clientX - lastX) / step;
    const dt = Math.max(0.008, (e.timeStamp - lastMove) / 1000);
    position += delta;
    const speed = Math.max(-10, Math.min(10, delta / dt));
    velocity += (speed - velocity) * (1 - Math.exp(-dt * 30));
    lastX = e.clientX;
    lastMove = e.timeStamp;
    invalidate();
  });
  function release(e) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    if (motion.matches || e.type === 'pointercancel' || e.timeStamp - lastMove > 100) velocity = 0;
    stage.classList.remove('is-drag');
    invalidate();
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);

  function nudge(delta) {
    if (motion.matches) position += delta;
    else pending += delta;
    invalidate();
  }
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1;
    nudge(-e.deltaX * unit / step);
  }, { passive: false });
  stage.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    nudge(e.key === 'ArrowRight' ? -1 : 1);
  });

  resize();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastFrame = 0;
    if (visible) invalidate();
  }).observe(stage);

  // Start with CSS perspective, including on file://. Enhance the same
  // moving track once the GPU renderer is ready, without resetting it.
  if (location.protocol !== 'file:') {
    import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js')
      .then(THREE => {
        view = tunnelWebGL(THREE, stage, portraits, invalidate);
        resize();
      })
      .catch(() => { /* CSS remains interactive without WebGL or the CDN. */ });
  }
}

// Project a unit rectangle using the reciprocal height at each edge as
// the perspective divisor. This gives CSS and WebGL identical silhouettes.
function tunnelCSS(stage, portraits) {
  stage.replaceChildren(...portraits);
  let width, size;
  return {
    resize(w, h, zoom) {
      width = w;
      size = Math.ceil(w * zoom * 0.28);
      for (const img of portraits) {
        img.hidden = true;
        img.style.width = img.style.height = size + 'px';
        img.style.marginTop = -size / 2 + 'px';
      }
    },
    hide(i) { portraits[i].hidden = true; },
    place(i, l, r) {
      const img = portraits[i];
      img.hidden = false;
      const a = size / (width * l.h), b = size / (width * r.h);
      const x = l.x * width * a, dx = r.x * width * b - x;
      img.style.transform = `matrix3d(${dx / size},0,0,${(b - a) / size}, 0,1,0,0, 0,0,1,0, ${x},0,0,${a})`;
    },
    draw() {},
  };
}

function tunnelWebGL(THREE, stage, portraits, invalidate) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(1, 1);
  const aspect = { value: 1 };
  const vertexShader = `
    uniform vec4 edges;
    uniform float aspect;
    varying vec2 screen;
    void main() {
      float x = mix(edges.x, edges.y, uv.x);
      float h = mix(edges.z, edges.w, uv.x);
      screen = vec2(x, (uv.y - 0.5) * h);
      gl_Position = vec4(2.0 * screen * vec2(1.0, aspect), 0.0, 1.0);
    }`;
  const fragmentShader = `
    uniform sampler2D portrait;
    uniform vec4 edges;
    uniform vec2 crop;
    varying vec2 screen;

    void main() {
      float t = (screen.x - edges.x) / (edges.y - edges.x);
      float h = mix(edges.z, edges.w, t);
      vec2 p = vec2(t * edges.w / h - 0.5, screen.y / h);
      vec2 q = abs(p) - 0.46;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04;
      float aa = max(fwidth(d) * 0.6, 0.0001);
      float alpha = 1.0 - smoothstep(-aa, aa, d);
      // Crop into the narrow panels so the portraits keep their proportions.
      vec2 photo = p * crop;
      float ratio = (edges.y - edges.x) / sqrt(edges.z * edges.w);
      photo.x *= mix(1.0, clamp(ratio, 0.55, 1.0), 0.8);
      photo += 0.5;
      vec3 color = texture2D(portrait, photo).rgb;
      gl_FragColor = vec4(color * alpha, alpha);
    }`;
  const cards = portraits.map(img => {
    const texture = new THREE.Texture(img);
    const crop = new THREE.Vector2(1, 1);
    function ready() {
      if (!img.naturalWidth) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      crop.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
      texture.needsUpdate = true;
      invalidate();
    }
    if (img.complete) ready();
    else img.addEventListener('load', ready, { once: true });
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true,
      premultipliedAlpha: true, depthTest: false, depthWrite: false,
      uniforms: {
        aspect, portrait: { value: texture }, crop: { value: crop },
        edges: { value: new THREE.Vector4() },
      },
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  stage.replaceChildren(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextrestored', invalidate);
  return {
    resize(w, h) {
      aspect.value = w / h;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
    },
    hide(i) { cards[i].visible = false; },
    place(i, left, right) {
      const card = cards[i];
      card.visible = !!portraits[i].naturalWidth;
      const u = card.material.uniforms;
      u.edges.value.set(left.x, right.x, left.h, right.h);
    },
    draw() { renderer.render(scene, camera); },
  };
}
