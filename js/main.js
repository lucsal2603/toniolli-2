/* ═══════════════════════════════════════════════════
   TONIOLLI — concept "Vino in salita"
   Lenis + GSAP ScrollTrigger. Effetti split-text
   scrubbed, marquee reattivi, popup, tilt.
   ═══════════════════════════════════════════════════ */

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const QA = new URLSearchParams(location.search).has('qa'); /* modalità verifica: tutto visibile, niente scrub */
const RIDOTTO = window.matchMedia('(prefers-reduced-motion: reduce)').matches || QA;

/* ── Lenis smooth scroll ─────────────────────────── */
let lenis = null;
if (!RIDOTTO) {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

const scrollaA = (target) => {
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.1 });
  else document.querySelector(target)?.scrollIntoView({ behavior: 'auto' });
};

/* Ancore interne → scroll morbido */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length > 1 && document.querySelector(id)) {
      e.preventDefault();
      scrollaA(id);
    }
  });
});

/* ── Split text (parole e caratteri, vanilla) ────── */
const splitParole = (el) => {
  const testo = el.textContent;
  el.setAttribute('aria-label', testo.trim());
  el.innerHTML = testo.split(/(\s+)/).map((p) =>
    p.trim() ? `<span class="word" aria-hidden="true">${p}</span>` : ' '
  ).join('');
  return el.querySelectorAll('.word');
};

const splitCaratteri = (el) => {
  const label = el.textContent.trim();
  el.setAttribute('aria-label', label);
  el.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  el.innerHTML = el.textContent.split(' ').filter(Boolean).map((parola) =>
    `<span class="split-word" aria-hidden="true">` + [...parola].map((c) =>
      /\s/.test(c) ? '&nbsp;' : `<span class="char">${c}</span>`
    ).join('') + `</span>`
  ).join(' ');
  return el.querySelectorAll('.char');
};

/* ── Titolo hero a tutto schermo ─────────────────────
   Ogni riga viene tirata fino ai due bordi: il corpo
   nasce dalla misura, non da un valore scelto a mano.
   Su schermi stretti la frase si spezza in tre righe,
   altrimenti "SALITA" da sola resterebbe minuscola. */
const RIGHE_LARGO = ['VINO IN', 'SALITA'];
const RIGHE_STRETTO = ['VINO', 'IN', 'SALITA'];
let composizioneTitolo = '';

const componiTitolo = () => {
  const titolo = document.querySelector('.hero__title');
  if (!titolo) return false;
  const righe = window.innerWidth < 760 ? RIGHE_STRETTO : RIGHE_LARGO;
  const chiave = righe.join('|');
  if (chiave === composizioneTitolo) return false;
  composizioneTitolo = chiave;
  titolo.innerHTML = righe.map((riga) =>
    `<span class="hero__line" aria-hidden="true"><span class="hero__word">${riga}</span></span>`
  ).join('');
  titolo.querySelectorAll('.hero__word').forEach((parola) => splitCaratteri(parola));
  return true;
};

const LH = 0.75;        /* interlinea minima: più stretta e le maiuscole si toccano */
const GAP_MAX = 0.3;    /* quanto può respirare il blocco prima di sfaldarsi */

const adattaTitolo = () => {
  const hero = document.querySelector('.hero');
  const titolo = document.querySelector('.hero__title');
  if (!hero || !titolo) return;
  const linee = [...titolo.querySelectorAll('.hero__line')];
  if (!linee.length) return;

  /* fascia in fondo e logo in alto restano fuori dal conto dell'altezza */
  const marquee = hero.querySelector('.marquee--hero');
  const header = document.querySelector('.header');
  const altezzaMarquee = marquee ? marquee.offsetHeight : 0;
  const altezzaHeader = header ? header.offsetHeight : 0;
  hero.style.setProperty('--marquee-h', `${altezzaMarquee}px`);
  hero.style.setProperty('--header-h', `${altezzaHeader}px`);

  const larghezza = titolo.clientWidth;
  const disponibile = window.innerHeight - altezzaMarquee - altezzaHeader;
  if (!larghezza || disponibile <= 0) return;

  /* misura a corpo 100 e spaziatura azzerata: quanto è larga ogni riga "al naturale" */
  const parole = linee.map((linea) => linea.querySelector('.hero__word'));
  if (parole.some((parola) => !parola)) return;
  linee.forEach((linea) => { linea.style.fontSize = '100px'; linea.style.lineHeight = LH; });
  parole.forEach((parola) => { parola.style.letterSpacing = '0px'; parola.style.marginRight = '0px'; });
  const naturali = parole.map((parola) => parola.getBoundingClientRect().width);
  if (naturali.some((n) => !n)) return;

  /* il corpo è il minore fra "riempie l'altezza" e "la riga più lunga tocca i bordi" */
  const perAltezza = disponibile / (linee.length * LH);
  const perLarghezza = Math.min(...naturali.map((n) => (100 * larghezza) / n));
  const corpo = Math.min(perAltezza, perLarghezza);

  /* quel che avanza in altezza diventa interlinea, entro un limite */
  const avanzo = disponibile - linee.length * LH * corpo;
  titolo.style.gap = linee.length > 1
    ? `${Math.max(0, Math.min(avanzo / (linee.length - 1), GAP_MAX * corpo))}px`
    : '0px';

  /* ogni riga arriva a filo dei bordi allargando (o stringendo) la spaziatura,
     senza deformare le lettere; il margine negativo toglie il vuoto finale */
  linee.forEach((linea, i) => {
    linea.style.fontSize = `${corpo}px`;
    const parola = parole[i];
    const naturale = naturali[i] * (corpo / 100);
    /* gli spazi da distribuire sono quelli *fra* le lettere: uno in meno del totale */
    const caratteri = parola.textContent.length || 1;
    const passo = (larghezza - naturale) / Math.max(1, caratteri - 1);
    parola.style.letterSpacing = `${passo}px`;
    parola.style.marginRight = `${-passo}px`;
  });
};

/* ── Bollo rotante ───────────────────────────────────
   Il testo deve chiudere il giro esatto: più corto lascia
   un vuoto, più lungo si accavalla su sé stesso. Misuro
   il cerchio e ricavo il corpo, invece di indovinarlo. */
const GIRO_LARGO = 'CANTINA TONIOLLI · VAL DI CEMBRA · CANTINA TONIOLLI · VAL DI CEMBRA · ';
const GIRO_STRETTO = 'CANTINA TONIOLLI · VAL DI CEMBRA · ';

const BORDO_TESTO = 90;   /* dove deve arrivare il testo, sul raggio di 100 del bollo */
const cerchioGuida = (r) =>
  `M 100,100 m -${r},0 a ${r},${r} 0 1,1 ${r * 2},0 a ${r},${r} 0 1,1 -${r * 2},0`;

const adattaBadge = () => {
  const percorso = document.getElementById('badgeCircle');
  const testo = document.querySelector('.hero__badge-ring text');
  const tratto = testo ? testo.querySelector('textPath') : null;
  if (!percorso || !testo || !tratto) return;

  /* su un bollo piccolo due giri di scritta diventano illeggibili */
  const frase = window.innerWidth < 760 ? GIRO_STRETTO : GIRO_LARGO;
  if (tratto.textContent !== frase) tratto.textContent = frase;

  /* il corpo esce dalla circonferenza, e il raggio si sposta finché il testo
     arriva a filo: bastano poche passate perché i due valori si assestino */
  let raggio = 72;
  for (let passata = 0; passata < 4; passata += 1) {
    percorso.setAttribute('d', cerchioGuida(raggio));
    const giro = percorso.getTotalLength();
    testo.style.fontSize = '20px';
    const naturale = testo.getComputedTextLength();
    if (!giro || !naturale) return;
    testo.style.fontSize = `${(20 * giro) / naturale}px`;

    const arrivo = testo.getBBox().width / 2;
    if (Math.abs(arrivo - BORDO_TESTO) < 0.5) break;
    raggio = Math.max(40, Math.min(86, raggio + (BORDO_TESTO - arrivo)));
  }
};

const gestisciTitolo = () => {
  componiTitolo();
  adattaTitolo();
  adattaBadge();
  if (document.fonts) document.fonts.ready.then(() => { adattaTitolo(); adattaBadge(); });

  let attesa;
  window.addEventListener('resize', () => {
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      const ricomposto = componiTitolo();
      adattaTitolo();
      adattaBadge();
      /* dopo una ricomposizione i caratteri sono nuovi: già a posto, senza rigiocare l'entrata */
      if (ricomposto && !RIDOTTO) gsap.set('.hero__word .char', { yPercent: 0 });
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }, 160);
  });
};

/* ── Effetti scroll ──────────────────────────────── */
const effettiScroll = () => {
  /* Kicker e blocchi semplici: fade-up corto (più fade che slide) */
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    gsap.fromTo(el, { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  /* Paragrafi: parole che si accendono con lo scrub */
  document.querySelectorAll('[data-split-words]').forEach((el) => {
    const parole = splitParole(el);
    gsap.fromTo(parole, { opacity: 0.12 }, {
      opacity: 1, stagger: 0.04, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'center 42%', scrub: true }
    });
  });

  /* Titoli: effetti a caratteri, alternati per varietà */
  const effetti = [
    (chars, trigger) => gsap.fromTo(chars,
      { opacity: 0, scale: 0.55, rotationZ: () => gsap.utils.random(-18, 18) },
      { opacity: 1, scale: 1, rotationZ: 0, stagger: 0.035, ease: 'power4.out',
        scrollTrigger: { trigger, start: 'top 85%', end: 'top 45%', scrub: true } }),
    (chars, trigger) => gsap.fromTo(chars,
      { opacity: 0, yPercent: 110, scaleY: 2.1, scaleX: 0.75, transformOrigin: '50% 0%' },
      { opacity: 1, yPercent: 0, scaleY: 1, scaleX: 1, stagger: 0.028, ease: 'back.out(1.6)',
        scrollTrigger: { trigger, start: 'top 88%', end: 'top 42%', scrub: true } }),
    (chars, trigger) => gsap.fromTo(chars,
      { scaleY: 0, transformOrigin: '50% 100%' },
      { scaleY: 1, stagger: 0.03, ease: 'power3.out',
        scrollTrigger: { trigger, start: 'top 85%', end: 'top 48%', scrub: true } })
  ];
  document.querySelectorAll('[data-split-chars]:not(.hero__word)').forEach((el, i) => {
    const chars = splitCaratteri(el);
    gsap.set(chars, { willChange: 'transform, opacity' });
    effetti[i % effetti.length](chars, el);
  });

  /* Parallax morbido su polaroid e sticker */
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    const forza = parseFloat(el.dataset.parallax || 8);
    gsap.fromTo(el, { yPercent: forza }, {
      yPercent: -forza, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* Titolo hero: entra al load, poi esce con parallax */
  gsap.fromTo('.hero__word .char',
    { yPercent: 115 },
    { yPercent: 0, stagger: 0.032, duration: 0.9, ease: 'expo.out', delay: 0.2 });
  gsap.to('.hero__title', {
    yPercent: -18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
  gsap.to('.hero__badge', {
    yPercent: 60, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });

  /* Album: pannelli che si svelano dal basso, parola dietro che respira */
  document.querySelectorAll('.album__panel').forEach((panel) => {
    const frame = panel.querySelector('.album__frame');
    gsap.fromTo(frame,
      { clipPath: 'inset(100% 0 0 0)', y: 46 },
      { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 0.85, ease: 'power3.out',
        scrollTrigger: { trigger: panel, start: 'top 78%', toggleActions: 'play none none reverse' } });
    gsap.fromTo(panel.querySelector('figcaption'),
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', delay: 0.25,
        scrollTrigger: { trigger: panel, start: 'top 78%', toggleActions: 'play none none reverse' } });
  });
  const parolaAlbum = document.querySelector('.album__word span');
  if (parolaAlbum) {
    gsap.fromTo(parolaAlbum,
      { scale: 0.94, rotate: -2 },
      { scale: 1.04, rotate: 1.2, ease: 'none',
        scrollTrigger: { trigger: '.album', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* Bottiglie: dondolio perpetuo appena percettibile */
  document.querySelectorAll('.wine__bottle').forEach((b, i) => {
    gsap.to(b, {
      y: -10, rotation: i % 2 ? 1.2 : -1.2,
      duration: 3 + i * 0.35, ease: 'sine.inOut',
      yoyo: true, repeat: -1
    });
  });

  /* Marquee: accelerano con la velocità di scroll (playbackRate WAAPI) */
  const tracks = document.querySelectorAll('.marquee__track');
  gsap.ticker.add(() => {
    const vel = lenis ? Math.abs(lenis.velocity) : 0;
    const rate = 1 + Math.min(vel / 60, 3.2);
    tracks.forEach((t) => {
      t.getAnimations().forEach((a) => { a.playbackRate = rate; });
    });
  });
};

/* ── Tilt bottiglie al passaggio del mouse ───────── */
const tiltVini = () => {
  if (window.matchMedia('(hover: none)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach((zona) => {
    const bottle = zona.querySelector('.wine__bottle');
    if (!bottle) return;
    const qx = gsap.quickTo(bottle, 'rotationZ', { duration: 0.45, ease: 'power3.out' });
    const qy = gsap.quickTo(bottle, 'x', { duration: 0.45, ease: 'power3.out' });
    zona.addEventListener('mousemove', (e) => {
      const r = zona.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      qx(nx * 10);
      qy(nx * 26);
    });
    zona.addEventListener('mouseleave', () => { qx(0); qy(0); });
  });
};

/* ── Popup avviso ────────────────────────────────── */
const popup = document.getElementById('popup');
const gestisciPopup = () => {
  if (!popup) return;
  let ultimoFocus = null;

  const apri = () => {
    ultimoFocus = document.activeElement;
    popup.hidden = false;
    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
    if (!RIDOTTO) {
      gsap.fromTo('.popup__bg', { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo('.popup__frame',
        { y: 48, opacity: 0, rotate: -2.5, scale: 0.96 },
        { y: 0, opacity: 1, rotate: -0.5, scale: 1, duration: 0.5, ease: 'back.out(1.3)' });
    }
    popup.querySelector('.btn--solid')?.focus();
  };

  let chiusuraFatta = false;
  const chiudi = () => {
    const fine = () => {
      if (chiusuraFatta) return;
      chiusuraFatta = true;
      popup.hidden = true;
      if (lenis) lenis.start();
      document.body.style.overflow = '';
      (ultimoFocus || document.body).focus?.();
    };
    if (RIDOTTO) { fine(); return; }
    gsap.to('.popup__frame', { y: 40, opacity: 0, duration: 0.35, ease: 'power2.in' });
    gsap.to('.popup__bg', { opacity: 0, duration: 0.35, onComplete: fine });
    setTimeout(fine, 500); /* rete di sicurezza se i rAF sono sospesi */
  };

  popup.querySelectorAll('[data-popup-close]').forEach((el) => {
    el.addEventListener('click', (e) => {
      const href = el.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        chiudi();
        setTimeout(() => scrollaA(href), 380);
      } else {
        chiudi();
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !popup.hidden) chiudi();
  });

  setTimeout(apri, 650);
};

/* ── Nav fullscreen ──────────────────────────────── */
const gestisciNav = () => {
  const header = document.querySelector('.header');
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('fullnav');
  if (!toggle || !nav) return;

  let aperta = false;
  const apri = () => {
    aperta = true;
    nav.hidden = false;
    header.classList.add('header--nav-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Chiudi il menu');
    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
    if (!RIDOTTO) {
      gsap.fromTo(nav, { opacity: 0 }, { opacity: 1, duration: 0.28 });
      gsap.fromTo('.fullnav__list a',
        { yPercent: 55, opacity: 0 },
        { yPercent: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', delay: 0.08 });
    }
  };
  const chiudi = () => {
    aperta = false;
    header.classList.remove('header--nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Apri il menu');
    let fatta = false;
    const fine = () => {
      if (fatta) return;
      fatta = true;
      nav.hidden = true;
      gsap.set(nav, { clearProps: 'opacity' });
      if (lenis) lenis.start();
      document.body.style.overflow = '';
    };
    if (RIDOTTO) { fine(); return; }
    gsap.to(nav, { opacity: 0, duration: 0.3, onComplete: fine });
    setTimeout(fine, 420); /* rete di sicurezza se i rAF sono sospesi */
  };

  toggle.addEventListener('click', () => (aperta ? chiudi() : apri()));
  nav.querySelectorAll('[data-nav-close]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      e.preventDefault();
      chiudi();
      setTimeout(() => scrollaA(id), 320);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aperta) chiudi();
  });
};

/* ── Avvio ───────────────────────────────────────── */
if (RIDOTTO) {
  /* niente scrub né split: contenuto visibile subito */
  document.querySelectorAll('[data-reveal], [data-split-words], [data-split-chars]')
    .forEach((el) => { el.style.opacity = 1; });
  gestisciTitolo();
  if (!QA) gestisciPopup();
  gestisciNav();
} else {
  gestisciTitolo();
  effettiScroll();
  tiltVini();
  gestisciPopup();
  gestisciNav();
}
