# AI Baba G

**Play now: [aibabag.com](https://aibabag.com)**

Free 3D games for the office. Up to 8 colleagues fight funny monsters through one link and learn about AI, safe data, false emails and office language. No account needed.

![AI Baba G](public/og.png)

## Games
- **Office Tower**: a live team fight with questions, six monsters, six heroes
- **Baba G City**: an open 3D city with eight missions in one story (`public/city/`)
- **Monster Brawl**, **Coffee Run**, **Paper Toss**, **Chair Race**, **Inbox Rush** and **Flower Memory**: quick games for one person

The site also has a guru to ask, an AI tools directory, AI news, a mock interview and a CV check.

## How it is built
- `src/`: pages, texts and the page builder. `npm run build` writes them to `public/`.
- `public/play/`: the games. Three.js, and every figure is made in code.
- `worker/`: Cloudflare Worker with a D1 database, Workers AI, the news collector and live team rooms (Durable Object with WebSockets). The server counts all points itself.
- `test/`: run `npm test`.

Questions to the guru, profiles, CVs and interview answers are not stored.

## Run your own copy
1. Put `SALT="any-long-random-text"` in a file called `.dev.vars` (never commit it).
2. Create a D1 database, write its id in `wrangler.toml` and run `worker/schema.sql` on it.
3. Run `npm run build`, then `npx wrangler dev`.

## Thanks
Three.js (MIT) and PDF.js by Mozilla (Apache-2.0) are in `public/vendor/`.
