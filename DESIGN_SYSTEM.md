# Design system

One idea carries the site: about 83,000 points of light that take each project apart and rebuild it as the next one. Everything else stays quiet.

## The homepage

| Screen | What the points make | What a visitor can do |
|---|---|---|
| Opening | A chess knight | Scroll. The amber words shed grains, and the knight starts to loosen every few seconds until someone does |
| ExplainMate | A chessboard | Pick one of three moves, or click one of the three highlighted pieces |
| GeoCounterfactual | A real valley in Kadapa | Flood three places, or click anywhere on the land. The critic's slope rule runs in the page |
| RouteWise | One dot per benchmark question, grouped by the model that got it | Say what a wrong answer costs and watch the questions change model |
| Legal NLP | Fifty real judgments joined to the laws and cases they share | Pick any judgment and see its three closest matches |

After that come experience, about and contact as plain sections with no motion.

Rules for the stage:

- Each screen has one row of choices (`Picks.astro`). Unchosen options are solid, the chosen one gets the marker, and nothing else on the stage looks like a button.
- If nobody touches a screen, it shows how it works once, then stops.
- Without JavaScript or WebGL2, or with reduced motion, the same content is a stack of still screens. Write for that version first.
- When the board and the graph are whole, a real one takes over from the points, so both can be clicked, read aloud and scrolled away.
- Slow machines draw fewer, larger points on their own.

## Colour

| Name | Value | Use |
|---|---|---|
| `--deep` | `#10247d` | Opening, contact, footer, top of case studies |
| `--lift` | `#1b3dbb` | Chess screen, links to the next project |
| `--ink` | `#0b1437` | Text on light, valley screen |
| `--amber` | `#ffc247` | The current choice, the scroll cue, RouteWise screen |
| `--paper` | `#f6f8ff` | Legal NLP screen, reading sections |
| `--soft` | `#d3ddfb` | Secondary text on blue |
| `--quiet` | `#3f4c7a` | Secondary text on light |

Amber means "this one" or "look here". Don't use it as decoration. On the amber screen the marker turns white.

The first three grounds blend into each other. The last two come up from below with the points on top, so the page is already on paper when the particles end.

## Type

Atkinson Hyperlegible Next, one family in every place. Headings are 800 weight with tight spacing. Body is 18px and nothing on a page goes below 16px except the reply labels beside the chessboard.

## Words

Plain sentences, sentence case, no em dashes. Say what is true, including what doesn't work yet. Every number has a source in a project repo.

## Not used

Eyebrow labels, pills, arrows on buttons, numbered sections, cards around everything, glows, cream backgrounds, sections that fade in on scroll.

## Where things are

- `src/scripts/stage/index.ts` turns scrolling into progress and runs the frame loop.
- `src/scripts/stage/shaders.ts` places every point in all five shapes.
- `src/scripts/stage/*Scene.ts` hold what each screen does.
- `src/lib/route.ts` groups the RouteWise questions; `src/lib/graph.ts` finds matches and places the names.
- `src/lib/valley.ts` holds the slope rule. `tests/unit/valley.test.ts` checks it against the project's own method.
- Add a real photo as `src/assets/portrait/gautham.jpg` and it appears in About.
