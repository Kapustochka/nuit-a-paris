# Nuit à Paris

A 3D game for learning French: night-time Paris in an anime style, built with Three.js.

**Play online:** https://kapustochka.github.io/nuit-a-paris/

**Pull request previews:** every open PR is published at `https://kapustochka.github.io/nuit-a-paris/previews/pr-<number>/` (list: https://kapustochka.github.io/nuit-a-paris/previews/). The site is rebuilt on every push to main and every PR update.

The compact Montmartre map is bundled in `assets/montmartre.json`, so entering the game does not depend on Overpass. Nearby buildings appear first; distant blocks and near details are built in small batches during the walk. The first passer-by loads after entry, and the second only when approaching Sacré-Cœur. Neither holds the loading screen.

To refresh the OSM snapshot, run `node scripts/cache-map.mjs` (or pass a downloaded raw OSM JSON file). Attribution and ODbL metadata are stored with the snapshot. Runtime fallback to browser cache / Overpass remains available if the file is missing.

## Night in London

The same game for London (Westminster, Big Ben) opens at https://kapustochka.github.io/nuit-a-paris/london/ (or `?city=london`).
City settings live in `src/city.js`; the Westminster map is `assets/london/map.json`, built with `python scripts/build-overture-map.py london` (OpenStreetMap data via Overture Maps, ODbL).

## Running locally
Double-click `start.bat` (Windows) — a browser opens at http://localhost:8080.
(Opening `index.html` directly does not work: browsers block loading 3D models from disk.)

On macOS, run `python3 -m http.server 8080 --bind 127.0.0.1` in the game folder and open http://127.0.0.1:8080.

From a phone on the same Wi-Fi network, open `http://<computer IP>:8080` (the IP is shown in the `start.bat` window).
Windows may ask about the firewall — allow access on private networks.

## Own server: AI characters and saved progress

The game is static and works anywhere. If it is served together with the small backend from `server/`, it gets three more things:

- **Free talks.** Double-click a passer-by, then **✨ Поговорить свободно (ИИ)**: write anything in French, the character (the baker, the painter, the waiter…) answers in simple French with a translation and a voice, and your phrase is shown corrected with a short explanation.
- **Progress on the server.** The notebook, reviews, stars, passport, finished talks and tonight's tasks are saved for the player and joined between devices (`src/progress-merge.js`); nothing found on one device is lost on another.
- **Voice cache.** Piper speaks each new phrase once, then the MP3 comes from disk.

The talks and the saved progress need a player code: **Блокнот → Код игрока → Войти** (once per browser). To bring the progress from another copy of the game (for example GitHub Pages), press **Скопировать прогресс** there and **Вставить прогресс** here. Without a backend the game hides all this and keeps everything in the browser.

How it is built:

- `server/app.mjs`, `server/lib/` — Node.js 22 API without npm packages: login, progress, talks through OpenRouter, speech cache. The characters and the rules for corrections are in `server/lib/talk.mjs`.
- `server/tts/` — Piper with the same two French voices as the recorded clips; it has no internet access.
- Settings come only from environment variables on the server: `OPENROUTER_API_KEY`, `PLAYER_CODES` (`name=code,name=code`, 12+ characters), `SESSION_SECRET` (32+ characters), `TALK_MODELS`, `GAME_WEEK_USD` (money limit per week), `DAY_MESSAGES`, `VOICE_CACHE_MB`, `TTS_URL`, `DATA_DIR`. **Never put real values in this repository: it is public.**
- The server checks `main` every two minutes and publishes a new commit by itself. If the new backend does not start, the previous version keeps working.

Tests (free, the model and the speech are faked): `node --test tests/*.test.mjs`.

## Controls
- Computer: WASD / arrow keys — walk, Shift — run, Space — jump, F — punch, M — big map, mouse — camera, wheel — zoom.
- Phone: left half of the screen — joystick (push to the edge to run), right half — camera, two fingers — zoom.
- Double-click an object (on a phone, a single tap) to open a word card with pronunciation, translation and an example. The word is saved to the notebook in this browser. Close the card with × or Escape.
- About every ten steps a glowing star falls in front of the heroine. Double-click it to get a random French word, phrase, short story or fun fact with a Russian translation and voice-over. The next star falls only after the current one is opened, or once it has dropped out of view.
- Occasionally (at most every fourth star), a star asks you to recall a word from your notebook. Think of its translation, choose **Показать ответ**, then **Вспомнил** or **Пока забыл**. The answer plays aloud. New words wait two minutes before becoming eligible; forgotten words can return after one minute, while successful reviews spread from ten minutes to several days. The notebook and review progress stay in this browser. Closing a card does not count as a successful review. Songs, stories and phrases keep their normal stars.
- The streets are alive: painted passers-by built in code (`src/people.js`, no downloaded models) walk along the real sidewalks and footpaths, turn at crossings, keep to the right, stop for a moment and wait for the heroine to pass. When she walks towards one of them, they may say *Bonsoir !*, *Bonne soirée !*, *Pardon !* and so on: a paper speech bubble shows the phrase with its translation, and you hear it in a female or male voice. Click the bubble (or double-click the passer-by while it is showing) to open the phrase card and save it to the notebook. Up to 18 people on a computer and 10 on a phone; those who walk far away quietly come back out of sight. Add `?no-people` to compare without them.
- 3D passers-by (`src/people-3d.js`, models in `assets/people/3d/`): 13 rigged characters (painter, gentleman, woman with a dog, baker, accordionist, student, woman in a cream coat, waiter, florist, bike courier, street cleaner, night photographer, nurse) plus a dog walking at its owner's side on its own skeleton and clip. They use the same sidewalk routes and obstacle avoidance as the painted passers-by, but each keeps to their own area (Place du Tertre, the Sacré-Cœur terrace, the bakery, the cafés…). The walking clip advances exactly by the distance walked, so feet don't slide. They load one by one after the first frame; add `?no-3d` to compare without them.
- Rarely (about once every 10–15 minutes, the first time after 4–7 minutes) a short, quiet drizzle starts and stops by itself; it builds up and fades over about ten seconds. Thin ink-like streaks fall over the painted picture, clouds thicken, the haze gets denser, puddles spread and lamp reflections on the wet cobbles grow brighter, and you hear the rain and drips. About two thirds of the passers-by open umbrellas (*le parapluie*, double-click it); the others hunch and hurry. In the rain they may also say *Il pleut !* or *Quel temps !*. The **Дождь** checkbox turns the weather off; `?rain` makes it rain at once and without breaks.
- Double-click a passer-by within 7 m to talk (`src/talk.js`, lines in `src/talk-lines.js`): six short A1 conversations (asking the way to Sacré-Cœur, the time, a café, getting acquainted, the moon, and one only in the rain). The passer-by stops, turns to the heroine and speaks; you pick one of three French answers. The fitting one moves the talk on and goes to the notebook as a phrase, a silly one makes them ask *Pardon ?*. Every line is voiced (passers-by in a female or male voice, the heroine with siwis); the **перевод** checkbox hides the Russian. New conversations come first; walk away to end one. Voices: `python scripts/build-talk-voice.py fr_FR-siwis-medium.onnx fr_FR-upmc-medium.onnx`.
- **Паспорт Монмартра** (`src/passport.js`): ten real places to find (Sacré-Cœur, Place du Tertre, La Maison Rose, Moulin de la Galette, Rue Foyatier, Rue Cortot, Bateau-Lavoir, Le Passe-Muraille, Rue de l’Abreuvoir, Le Consulat), located from the OSM names. Walking up to one shows a paper card with an ink stamp, the name and a simple French sentence about the place (voiced, with translation); the place goes to the notebook. On the big map (M) found places carry a stamp and their name, the others a “?”, and the title shows the count. Voices: `python scripts/build-place-voice.py fr_FR-siwis-medium.onnx`.
- **Звук города: вкл / выкл** controls quiet wind, footsteps, nearby café glasses and a distant synthesized accordion-style waltz at Place du Tertre. Sound starts after the first interaction, fades with distance, and becomes quieter during French speech or a song. Hidden tabs are silent. The setting is saved; the word-card pronunciation buttons work independently.

The plan for the next walk and the list of models to look for in Meshy are in [NEXT-STEPS.md](NEXT-STEPS.md).

Some mansards have wider triangular or rounded pediments, and continuous balconies have flower boxes. The additions use the existing painted materials and chunk geometry. Add `?no-street-details` to compare the same camera without these additions. The OSM footprint and existing roof height remain unchanged. `tests/roof-accents.html` checks deterministic placement, bounds and geometry cost in a browser.

## Tuning the heroine
Open `http://localhost:8080/?debug` to get sliders for the arms, legs and walking pace.
Copy the values you like into `TUNING` in `src/heroine.js`.
The “Ночное небо” (Night sky) section controls cloud density, star brightness and distant haze.

The heroine has a separate fine silhouette (configured in CSS pixels) and a slightly more neutral fill light. Her original textures render without the world's brush filter or paper grain. Add `?original-hero` for the previous treatment in the same scene; the debugging panel also exposes **контур героини** separately from the world's line width. `tests/hero-outline.html` checks the marker, thinner edges at multiple DPR/render scales and unchanged world pixels.

## Files
- `assets/mixamo/` — the heroine: Mixamo rig (`base.fbx`), animations (idle, walk, run, walk back, jump, punch) and her textures from the original Meshy model
- `src/heroine.js` — loading the heroine, animations, arm/leg adjustments
- `src/world.js` — Montmartre from OpenStreetMap: buildings, street lamps, trees, Sacré-Cœur
- `src/paint/` — the painted-anime look of the whole game (from the `experiments/painted-street.html` prototype):
  - `paint.js` — painterly light: two tones with a brushy edge, violet shadows, lamp light from the night light map, haze, wet cobbles; also repaints any ready-made material (Meshy models, the heroine)
  - `facades.js` — houses on the real OSM footprints: window niches, shutters, balconies, shopfronts with awnings and signs, mansards with dormers and chimneys, stepped on the slope; detailed blocks are built around the heroine as she walks
  - `post.js` — brush strokes (Kuwahara filter), wobbly ink outlines and paper grain over the frame; `?plain` turns it off
  - `builder.js`, `props.js` — geometry helpers, foliage, railings, signs, the painted Sacré-Cœur
- `src/night-sky.js` — procedural night sky
- `src/night-light.js` — one light map for the whole city: lamp light pools, sidewalks and shade at the foot of walls
- `src/terrain.js`, `assets/terrain.json` — the real slopes of the Montmartre hill (4 m height grid), built by `scripts/build-terrain.py`
- `src/stairs.js` — stone stairs with iron railings on every `highway=steps` street from OpenStreetMap (Rue Foyatier and others), fitted to the slope
- `src/viewpoint.js` — the balustrade and telescopes in front of Sacré-Cœur, city lights at the foot of the hill and the mist above them
- `assets/street/` — lightweight in-game copies of Meshy street models
- `assets/people/` — the two walking passers-by (`sporty-walking.glb` near Place du Tertre, `athletic-walk-in-circle.glb` on the terrace in front of Sacré-Cœur), driven by `src/passerby.js`; they may become alternative heroines later
- `assets/voice/` — French voice-over for word cards, [voice source and build](assets/voice/README.md)
- `src/falling-star.js` — the falling star; its color tells what is inside: yellow for a word, green for a phrase, blue for a story, rare violet for a song. The dictionary lives in `src/star-words.js`, the songs in `src/star-songs.js` (traditional French nursery songs, public domain, played as a music box). Voice clips are in `assets/voice/star/`. Add `?star=song` (or `word`, `phrase`, `story`) to the URL to make only that kind of star fall.
- `src/street-props.js` — loading and placing street models
- `src/street-life.js` — the kiosk, bins, bicycles, scooters, flower pots, cats, rats and newspapers along the streets, plus the café terrace chairs
- `scripts/optimize-meshy.mjs` — turns a heavy Meshy GLB into a light in-game copy (simplified mesh, WebP textures, meshopt compression); the settings used for each model are listed at the top of the file
- `src/minimap.js` — minimap and the big map (M)
- `src/controls.js` — keyboard, joystick, camera
- `src/main.js` — game loop
- `src/cloud.js`, `src/progress-merge.js` — connection to the game's own backend, saved progress and moving it with a code
- `src/word-review.js` — notebook-word review scheduling; run `node --test tests/word-review.test.mjs` to check it
- `src/people.js` — painted passers-by: bodies from simple shapes with coats, scarves, hats, bags and baguettes, a walking cycle computed from a formula, routes on the OSM footpaths and greetings. Their voices are in `assets/voice/people/`, built by `scripts/build-people-voice.py` (Piper: fr_FR-siwis for women, the “pierre” voice of fr_FR-upmc for men)
- `src/rain.js` — the weather: rain streaks drawn over the painted frame, wetter ground (`uWet` in `paint/paint.js`), thicker clouds and haze
- `src/city-audio.js` — bounded Web Audio synthesis for the city (no downloaded recordings or added 3D geometry)

For review debugging, `?star=review` uses any due notebook word when available (an empty notebook falls back to normal stars). The existing `?star=word|phrase|story|song` modes keep their original kinds without review interruptions.

Map data © OpenStreetMap contributors (ODbL). Elevation: AWS Terrain Tiles (Mapzen terrarium; includes SRTM and other public sources).

For streaming regression checks, open `tests/facade-streaming.html` on the local HTTP server. The checks compare exact vertex/normal buffers, incremental and eager builds, cancellation, disposal, and deferred distant chunks. See [PERFORMANCE.md](PERFORMANCE.md) for measurements and remaining bottlenecks.
