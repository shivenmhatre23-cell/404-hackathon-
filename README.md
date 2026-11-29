# THE DEAD CHANNEL EXCHANGE
## haX.baby 404 Hackathon — Transmission #002

> **"Somebody is still calling. Nobody is answering."**

**The Dead Channel Exchange** is an immersive, accessible, story-driven 404 experience built with pure vanilla HTML5, CSS3, and JavaScript (zero frameworks, zero build steps, zero external dependencies). 

When a visitor requests a URL that does not exist in the station's directory, they are routed into an abandoned 1970s military communications exchange: **Station 17**. A phantom carrier signal still echoes from the disconnected address. Visitors power on the vintage crossbar console, tune the receiver to 3.17 MHz, inspect the operator's final logbook, reconstruct the cordboard patch across three channels, hear the final transmission, and discover the route back home.

---

## Story Premise & The Six Scenes

1. **Incoming Call (Scene 1 — `sc-cold`)**  
   The visitor arrives at a missing destination (`404: Line Disconnected`). The requested path is rendered cleanly on the CRT face. However, an unrouted carrier pulse is detected on the line.
2. **Exchange Frequency (Scene 2 — `sc-tune`)**  
   The visitor powers on the valve-driven console. Using the rotary knob, step buttons, or frequency slider (with arrow keys and PageUp/PageDown), they tune the analog dial to **3.17 MHz**—a frequency worn smooth by past hands.
3. **Operator Terminal (Scene 3 — `sc-log`)**  
   The visitor inspects the manual switchboard log from the final shift on 14 November 1976. Sweeping the red inspection lamp reveals carbon pencil instructions indicating how to re-patch the severed circuit. Turning the sheet over reveals an unlisted relief operator report.
4. **Patch Routing (Scene 4 — `sc-orbit`)**  
   The visitor reconstructs the connection across the physical cordboard jacks by bridging the three essential channels in sequence:
   - **Operator** (`03:17:01 s`)
   - **Lost Destination** (`03:17:05 s`)
   - **Return Channel** (`03:17:09 s`)  
   *(Selecting the severed trunk or choosing channels out of order yields immediate, actionable switchboard feedback).*
5. **Last Unanswered Call (Scene 5 — `sc-final`)**  
   The restored circuit plays back the operator's final magnetic reel tape recording: *"Somebody is still calling. Nobody is answering... Find your way home."*
6. **Return Channel (Scene 6 — `sc-home`)**  
   The return carrier link to the Station 17 homepage is locked and confirmed.

> **Always Accessible Route Home:** At every point during the experience, the header provides a persistent, keyboard-operable **"Return to main station →"** button. Puzzle completion is never mandatory for returning to safety.

---

## Visual Direction & Palette

The visual design is modeled on an authentic 1970s military telephone exchange and signal monitor station:
- **Blackout:** `#12090c`
- **Station Lettering:** `#f1e6d6`
- **Recording Red:** `#ff5c61`
- **Signal Phosphor:** `#9dff7a`
- **Aged Metal:** `#71645d`

Typography utilizes `IBM Plex Mono` for teleprinter terminals and frequency outputs, paired with `Instrument Serif` for analog station lettering and equipment plates. External web fonts load explicitly with preconnect, alongside robust system monospace and serif fallbacks.

---

## Station 17 Landing Page (`index.html`)

The homepage establishes the identity of Station 17:
- Historical overview of the subterranean Cold War communications post (decommissioned in 1979).
- Facility dossier and active line directory.
- Test links to deliberately probe unrouted trunk lines (e.g. `/missing-channel`, `/deep/missing/route`, `/unrouted-line-317`) to demonstrate the custom 404 experience.
- Shares the visual tokens and design language without being a fake error page.

---

## Netlify Deployment Configuration

Configured for native static hosting at domain root:
- **`404.html`** is placed at the root.
- **`_redirects`**:
  ```text
  /*    /404.html   404
  ```
- **`netlify.toml`**:
  ```toml
  [build]
    publish = "."

  [[redirects]]
    from = "/*"
    to = "/404.html"
    status = 404
  ```
- Asset URLs (`/style.css`, `/script.js`) use root-relative paths to ensure correct resolution even from deeply nested missing routes such as `/deep/missing/route`.
- Preserves the requested URL in the address bar while returning a genuine HTTP 404 status.

---

## Accessibility & Performance

- **Semantic Markup:** Standard HTML5 elements with appropriate ARIA landmarks, roles, and live regions (`#announce`).
- **Keyboard Navigation:** All interactive elements (dial slider, knobs, step buttons, inspection lamp, cordboard jacks, flip sheet, sound toggle, return links) are fully operable by keyboard with visible focus rings.
- **Sound Policy:** Audio is strictly **OFF by default**. Uses the Web Audio API with zero audio file downloads; synthesized only when the user toggles sound on.
- **Reduced Motion:** Fully honors `prefers-reduced-motion: reduce`. Disables sweeping CRT scans, animated noise, and needle transitions while instantly resolving state changes.
- **Responsive & Lightweight:** Tested from 320px mobile viewport widths up to 4K displays. Procedural canvas graphics render once to avoid runtime battery drain. Zero external JS libraries or image files.

---

## Hidden Records (Easter Eggs)

Visitors can uncover 3 hidden records:
1. **The Dead Channel:** Tune the analog frequency dial to **4.04 MHz**.
2. **The Stopped Station Clock:** Click/activate the stopped station clock in the header (frozen at 03:17:09 UTC).
3. **Relief Inspection Discovery:** Turn over the operator's log sheet in Scene 3 to inspect the reverse side.

---

## License

MIT License. See [LICENSE](file:///c:/Users/Shiven/Documents/404-hackathon--main/LICENSE) for details.
