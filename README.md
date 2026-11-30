# The Dead Channel Exchange

> Somebody is still calling. Nobody is answering.

An interactive 404 experience set inside Station 17, a decommissioned military communications facility from 1976.

Instead of showing visitors a conventional error page, The Dead Channel Exchange turns a missing URL into a mysterious transmission waiting to be investigated.

## Live Demo

[Visit The Dead Channel Exchange](https://404-hackathon.netlify.app/)

## The Concept

Station 17 was once responsible for routing communications across a network of distant stations. Its final shift was recorded on 14 November 1976.

Decades later, an unidentified transmission is still reaching the exchange.

Visitors arriving at a missing URL are treated as incoming callers. They can investigate the station, tune into frequencies, inspect the operator's logbook, reconnect severed communication lines, and uncover the final transmission.

## Experience

The experience contains six interactive scenes:

1. **Incoming Call** — A missing destination triggers an incoming transmission.
2. **Exchange Frequency** — Tune the receiver to 3.17 MHz and discover the hidden 4.04 MHz frequency.
3. **Operator Terminal** — Explore Station 17's final shift records.
4. **Patch Routing** — Reconnect the communication channels using the switchboard.
5. **Last Unanswered Call** — Discover the final transmission.
6. **Return Channel** — Find your way back to the main station.

## Features

- Original Station 17 setting and narrative.
- Interactive frequency-tuning mechanic.
- Switchboard-style channel-routing puzzle.
- Procedurally rendered visual elements.
- Optional audio generated through the Web Audio API.
- Responsive desktop and mobile layouts.
- Keyboard-accessible interactions.
- Reduced-motion support.
- Custom error handling for nested missing URLs.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Web Audio API
- Canvas API
- Netlify hosting and custom 404 routing

No frontend framework or external JavaScript dependencies are required.

Typography uses IBM Plex Mono and Instrument Serif, loaded through Google Fonts with system fallbacks.

## Running Locally

Clone the repository:
```bash
git clone https://github.com/shivenmhatre23-cell/404-hackathon-.git
cd 404-hackathon-
```

Start a local static server:
```bash
python -m http.server 8000
```

Open:
`http://localhost:8000/`

*Note: The Python server is sufficient for previewing the homepage. The production custom 404 routing is configured for Netlify.*

## Deployment

The project is deployed using Netlify.

The repository includes Netlify configuration for serving the custom error page with an actual HTTP 404 response.

Test routes:
- `/nope`
- `/deep/missing/route`

The intended behavior is to preserve the requested URL while serving the custom 404 experience.

## Accessibility and Performance

The project includes:
- Keyboard navigation and visible focus states.
- Semantic page structure and ARIA support.
- Reduced-motion preferences.
- Audio disabled by default.
- Responsive layouts and touch-friendly controls.

The deployed version was tested using Chrome Lighthouse, achieving reported scores of 99–100 across Performance, Accessibility, Best Practices, and SEO on mobile and desktop.

## Credits and Disclosure

- **Development:** Original project created for the haX.baby 404 Hackathon.
- **AI assistance:** Claude and Gemini was used as an AI-assisted development tool. The project was developed with AI assistance for making complex shapes, implementation and refinement.
- **Visual assets:** The experience primarily uses original CSS, Canvas, inline SVG, and browser-generated visuals.
- **Fonts:** IBM Plex Mono and Instrument Serif, served through Google Fonts.

## Repository

[GitHub — 404-hackathon-](https://github.com/shivenmhatre23-cell/404-hackathon-)

## License

See the [LICENSE](LICENSE) file in this repository.
