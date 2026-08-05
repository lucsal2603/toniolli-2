# Toniolli — concept 2 "Vino in salita"

Secondo concept per Cantina Toniolli (Val di Cembra): estetica rétro bold anni '70 — checkerboard animato, serif condensed gigante, marquee, cartellini "ticket", popup d'ingresso ironico. Riferimento stilistico: idyllic.co.nz (struttura e linguaggio visivo reinterpretati da zero; codice, testi e asset propri/del cliente).

## Stack

- HTML/CSS/JS puro, nessuna build.
- GSAP 3 + ScrollTrigger + ScrollToPlugin, Lenis (CDN).
- Split-text fatto in casa (parole/caratteri) in `js/main.js`.
- Font Google: Instrument Serif (display) + Archivo (testo).

## Avvio

```bash
python3 -m http.server 8036 --directory /Users/lucas/toniolli-2
# → http://localhost:8036
```

Config pane: server `toniolli-2` (porta 8036) nel launch.json globale.

## Modalità QA

`http://localhost:8036/?qa=1` — disattiva popup, Lenis e animazioni scrub (tutto visibile subito). Utile per screenshot nel browser pane, che sospende i rAF.

## Struttura

- `index.html` — one-page: popup avviso, hero checkerboard, intro, 4 vini, marquee ironici, album "SALUTE!" (scritta sticky dietro + foto alternate sx/dx con reveal clip-path), valle (image-marquee + quote + polaroid), CTA, footer.
- Loop del footer: nella stessa striscia infinita si alternano la scritta gigante TONIOLLI e le quattro bottiglie, ognuna con la sua posa (rotazione + offset verticale). All'hover il nastro si ferma, la bottiglia si raddrizza e il nome del vino compare in verticale lungo il fianco, nel colore del vino.
- `css/style.css` — design system (palette crema/mosto/vino/glicine/ruggine/ocra/rosa/cielo/oliva), bottoni ticket con clip-path, marquee CSS, responsive ≤920/≤640, `prefers-reduced-motion`.
- `js/main.js` — Lenis, effetti scrub sui caratteri (3 varianti alternate), word-reveal, parallax, tilt bottiglie, marquee accelerati dallo scroll, popup e nav fullscreen (con fallback anti-freeze).
- `assets/img/` — foto e bottiglie della cantina (già ottimizzate), logo.
- `DA-VERIFICARE.md` — tutti i contenuti non confermati dal cliente.

## Note

- Demo non ufficiale: `noindex` + badge CONCEPT in footer.
- Niente numerazioni ordinali, niente coordinate, hover senza underline (fill "calice").
