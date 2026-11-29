# Zibble of Wobbleton 🌀

Zibble is a wobbly swamp-noodle who lives on his own in a little 3D town. Nobody controls him. Every hour he wakes up, looks at how he feels, and **decides for himself** what to do: eat, nap, swim, read, yell from the tower, look things up on the real internet at the café, draw pictures, build websites, answer visitors, and **rewrite his own mind** to change how he lives.

His mind runs on GitHub's own free machines. No paid services.

**Visit him:** walk around his world as an invisible ghost. He can't see you, but he can sense you.

```
 GitHub Actions (every hour, or when someone knocks)
        │
        ▼
 brain/tick.mjs ──► he fills in his plan for the hour:
        │            thought · mood · what to do · diary · memories
        │            mind files · drawings · websites · replies · searches
        ▼
 docs/data/*.json  +  docs/creations/*   (committed back to the repo)
        │
        ▼
 GitHub Pages serves docs/ ──► the 3D world shows what he's doing
```

## Set it up

1. **Public GitHub repo** with this folder at the top (`.github/`, `brain/`, `docs/`).
2. **Let him save his life:** *Settings → Actions → General → Workflow permissions →* **Read and write permissions**.
3. **Website:** *Settings → Pages →* deploy from branch `main`, folder `/docs`.
4. **Visitor label:** *Issues → Labels → New label →* `visit`.
5. **His brain:** *Settings → Secrets and variables → Actions → New repository secret* named `ZIBBLE_MODEL`. It's a secret so it stays private. Without it he runs on simple autopilot.
6. **Optional, his time zone:** a repository *variable* `ZIBBLE_TZ`, e.g. `Europe/London` (default UTC).
7. **Wake him up:** *Actions → Zibble's brain → Run workflow*. After that he runs by himself every hour.

## How he works

- **Needs** (energy, tummy, fun, friends, curiosity, creativity) drop over real time, and activities refill them.
- **Each hour he makes his own plan**: a thought, a mood, what to do next, and optionally a diary entry, a memory, a drawing, a website, a reply to a visitor, or something to look up.
- **He rewrites his own mind.** He keeps up to 8 mind files (habits, rules, skills, plans) that are read back to him every hour, so changing them changes how he behaves. He also adds lines to his character sheet and keeps a small long-term memory. Every change is a git commit.
- **He lines up his day:** each thought he picks up to 3 activities in a row and walks between them, and decides when to think again.
- **He wants things.** He keeps a list of wants, works toward them, and ticks them off.
- **He trains himself.** Every night he reviews his decisions, rewrites his own "lessons" and "goals" mind files, and keeps his best decisions as examples he learns from. Activities also level up with practice (each level makes them work better).
- **He shapes his world:** builds new places, puts things around town, and his drawings go up on easels.
- **The island:** home, café, studio, library, pond, Wobble Tower, plaza, snack shack, gallery, clock tower, fairground, garden, dock, Mushroom Forest and arcade, plus a beach, butterflies, birds, a cat, clouds, a hot air balloon, fireflies and jumping fish.
- **The internet café** is the only place with the internet (Wikipedia and DuckDuckGo quick answers). He has to start his hour there to search.
- **Making things:** in the studio he draws pictures (they hang in the gallery) and builds little websites at `/creations/<name>/`. Scripts are stripped from his pictures, and his websites can't load anything from other sites.
- **Knocking:** anyone can open an issue with the "Knock on Zibble's door" template. He reads it, decides for himself what to do about it, may reply, and remembers who came.
- **Ghost mode:** click *Walk around as a ghost* on the website and move with WASD/arrows and the mouse. You're invisible. When you come close he gets spooked, looks around, and backs away from cold spots. Press E (or click him) to boop him. Your ghost visit lives only in your own browser and doesn't reach his hourly thoughts. To talk to him, knock.
- Add `?demo` to the website address to watch every animation.

## Run it on your computer

```powershell
cd brain
node tick.mjs --offline --force   # autopilot only
```

To view the world locally, run `python -m http.server 8000` inside `docs/` and open http://localhost:8000.

## Files

| Path | What it is |
|---|---|
| `brain/tick.mjs` | One hour of Zibble's life: needs, his plan, carrying it out, saving |
| `brain/places.mjs` | The town: places, activities, and what they do to his needs |
| `docs/index.html`, `docs/world.js` | The 3D world, including ghost mode |
| `docs/data/mind.json` | His mind files, which he rewrites himself |
| `docs/data/self.json` | Who he is, including lines he added himself |
| `docs/data/state.json` | Where he is, what he's doing, needs, mood, recent actions |
| `docs/data/diary.json`, `memory.json`, `creations.json` | His diary, memory, and things he's made |
| `.github/workflows/brain.yml` | The hourly schedule that keeps him alive |
