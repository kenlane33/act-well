# ACT Well

A 3D island for studying the ACT. You are a small Siamese cat in a cape. Each shrine teaches one section of the test, and every idea is something you do with your paws before anyone explains it.

Not affiliated with ACT, Inc. ACT® is their registered trademark. All passages and questions are original.

## Run it on a PC

1. Install [bun](https://bun.sh) in PowerShell:

   ```powershell
   powershell -c "irm bun.sh/install.ps1 | iex"
   ```

2. In the project folder:

   ```powershell
   bun install
   bun run dev
   ```

3. Open the address it prints.

`bun run build` writes the finished site to `dist`. `bun run test` checks the content and the save codes.

## Put it online

`dist` is a plain static site with relative paths, so any host will do.

| Host | What to do |
| --- | --- |
| Cloudflare | Every push to `main` is tested, built and put on [aw.clarityxr.net](https://aw.clarityxr.net) by `.github/workflows/deploy-production.yml`. It needs one repository secret, `CF_API_TOKEN`. To deploy from your PC instead, run `bun run build`, then `bunx wrangler deploy`. |
| Vercel or Netlify | Import the repository. Build command `bun run build`, output folder `dist`. |
| GitHub Pages | In Settings, Pages, set Source to GitHub Actions. Then run "Publish to GitHub Pages" in the Actions tab. |

Once it has its own web address, the Save screen also shows a QR code that opens the game on a phone with your progress.

## How it plays

- **Fourteen halls in five shrines.** English 3, Math 5, Reading 2, Science 2, Writing 2. That is 50 chambers and 210 questions.
- **A chamber** opens with a puzzle. Solve it by hand, and the rule appears afterwards as a codex page.
- **The algebra bench.** AlgebraActionTiles are dropped on an equation, or tapped and then applied, and the row turns into the next one. Every step stays on the page with its operation written underneath. A tutor steps in after a detour. Open it from anywhere with `openBench({ work: { eq: "4x - 3 = 8" } })`; the maths is in `src/algebra/engine.ts` and the tutor in `coach.ts`.
- **Stuck?** Every round has three hints: a nudge, the method, then the answer.
- **A duel** ends each hall with five ACT-style questions, drawn from fifteen. Missed and unseen ones come first. *Tap* if you are unsure. *Pounce* if you are certain: it pays double and costs double. Missed questions come back before the duel ends.
- **Relics** from the first halls change how you move. **Kittens** from the deeper halls follow you around.
- **The lantern festival** has six games: catch falling fish (quick math), climb rooftops (grammar), herd kittens (sorting ideas), pair lanterns (facts and formulas), hunt moths (proofreading) and cross stepping stones (order and logic). Each is scored out of 12.
- **The campfire** brings each question back after 1, 3, 7, 14 and then 30 days, sooner if you missed it.
- **The Moon Gate** mixes everything you have beaten, at real test pace.

## Progress

Progress is saved in the browser as you play. *Save* gives you a code to load on another device. Loading joins the two saves and keeps the best of both, and it can be undone.

There is no account and no server, so devices do not sync by themselves.

## Adding a hall

1. Copy the closest file in `src/modules`. A hall is three or more `Play` components, their rules and fifteen questions.
2. Add its id, steps and question ids to the **end** of the lists in `src/catalog.ts`. Save codes depend on that order.
3. Register it in `src/modules/index.ts`, and give its guardian a model in `src/lesson/Boss.tsx`.
4. Write three hints per round in `src/lesson/hints.ts`.
5. Run `bun run test`. It fails if anything was left out.

| Folder | What is in it |
| --- | --- |
| `src/engine` | Cel shading, camera, cats, particles, music and sound |
| `src/lesson` | Chamber flow, duels, guardians, shared controls |
| `src/modules` | The learning content. `bank.tsx` holds extra questions for every hall |
| `src/games` | The festival games. `data.ts` holds everything they ask |
| `src/world` | The island, menus and save screen |

## How it sounds

There are no recordings. `voices.ts` works out plucked strings, a piano, bells and drums sample by sample, and `audio.ts` adds a flute, horns, strings, a stone hall of reverb, and every effect. All of it is original.

- **Tunes** are written as text in `score.ts`: a note, a colon, and a length in beats. Each shrine has one, and so do the island, the campfire, the festival, the Moon Gate and duels. Layers drop in and out so that a loop does not wear thin.
- **Solving a chamber** plays a short rising tune in the key of the music, which steps aside for it. Right answers in a row climb a scale.
- **Volumes** for music and effects are in Settings. The speaker button on every screen, or the N key, mutes everything. These stay with the device and are not part of a save code.

## Particles

`src/engine/particles.tsx` has two tools, both moved by the graphics card:

```tsx
<Particles kind="fireflies" n={40} r={20} h={5} />     // always in the air
emit('confetti', [0, 2, 0], { n: 40 })                 // happens once, from anywhere in the code
```

To add a look, add a line to `LOOKS` or `BURSTS`. Light graphics and reduced motion use fewer.

## How it is drawn

There are no model or texture files. Everything is made in code when the game starts.

- `src/engine/sculpt.ts` turns soft blobs that melt together into one smooth model. The cats, guardians and rocks use it.
- `src/engine/nature.tsx` holds trees, flowers, clouds, fire and light. `src/world/Buildings.tsx` holds the shrines and the camp.
- *Settings* has a lighter graphics mode, without shadows and glow. The island switches to it by itself if a device is too slow.
