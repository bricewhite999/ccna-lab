# CCNA Lab

Study tools for the Cisco CCNA 200-301 v1.1 exam, built to use alongside Neil Anderson's CCNA course on Udemy. It all runs in the browser and saves progress locally.

![Study plan](docs/plan.png)

## What's in it

- Plan: a day-by-day schedule from your start date to exam day that follows the course sections, plus a readiness score for each exam domain.
- Start here: 12 short lessons for beginners. Underlined terms anywhere in the app open a short definition.
- Packet walk: a 3D network where you step a ping through ARP, switching and routing and predict each move. There's also a troubleshooting mode with a hidden fault to find.
- Spanning tree: random switch topologies where you pick the root bridge, root ports and blocked ports.
- Subnetting: a bit-level subnet calculator, practice questions and an EUI-64 builder.
- CLI: a simulated router and switch that accept IOS commands, with 13 guided labs covering VLANs, trunks, router on a stick, static routes, OSPF, ACLs, NAT, SSH, port security, NTP and syslog.
- Drill, flashcards and exams: about 160 written questions plus generated subnetting and routing ones, spaced-repetition flashcards, and timed exams weighted like the v1.1 blueprint.

![Packet walk](docs/packet-walk.png)

![CLI trainer](docs/cli.png)

## Running it

There's no build step. Open `index.html` in a browser, or serve the folder so the offline cache works:

```
npx serve .
```

The 3D views load three.js from cdnjs, so the first load needs an internet connection. After that the service worker caches everything and the app works offline. Served over HTTPS (GitHub Pages, for example), it can be installed as an app from the browser's install button.

## Hosting on GitHub Pages

In the repository settings, open Pages, choose "Deploy from a branch", and pick `main` with the root folder. The site appears at `https://<username>.github.io/<repo>/`.

## Layout

```
index.html          page markup
css/style.css       all styles
js/                 one file per tab, plus shared helpers (util, glossary, scene, main)
data/questions.js   question bank
sw.js               offline cache
manifest.webmanifest, icons/   install metadata
```

Scripts are plain `<script>` tags that share globals, so they load in the order listed in `index.html`.

## Notes

- Progress (plan checkboxes, scores, flashcard schedule, finished labs) is stored in `localStorage`, so it stays with the browser you use. Clearing site data resets it.
- Questions, flashcards and lessons are saved by position. Add new ones at the end of their lists rather than reordering.
- Not affiliated with Cisco. CCNA is a trademark of Cisco Systems, Inc.
