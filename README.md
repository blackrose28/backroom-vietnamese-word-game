# Escape the Backrooms — Level 0, Odyssey 9 & Level 922

A first-person escape game built with [three.js](https://threejs.org/),
made for a 7-year-old learning Vietnamese vocabulary. Plain static
files — no build step, no npm. Three stages, picked on the start screen
(the game remembers the last one played):

## Stage 1 — Level 0

You no-clipped into the [Backrooms](https://backrooms.fandom.com/wiki/Level_0):
dark yellow rooms, humming fluorescent lights, and things hunting
you in the dark.

- **Goal:** find **3 golden keys**, then reach the teal **EXIT** door.
- **The catch:** four Backrooms entities hunt you, each behaving differently:
  - **The Bacteria** — a twitching tangle of black wires, steady and relentless.
  - **The Smiler** — pitch black; only glowing eyes and a grin. It moves in sudden stutter-steps.
  - **The Hound** — fast quadruped that hunts by smell, but must stop to rest.
  - **The Partygoer** — pale yellow with a fixed grin. It only moves when you look away.

## Stage 2 — Odyssey 9 (Jupiter, 2011)

The spaceship *Odyssey 9* went silent near Jupiter's moon Callisto at
07:30 on 29 August 2011. You are aboard: dark metal corridors, red
emergency lights, portholes looking out at Jupiter — and something
came aboard unseen.

- **Goal:** find **3 power cells**, then reach the **ESCAPE POD**.
- **The catch:** **The Keis** hunt the ship — antique key-shaped
  creatures with a face on the key and far too many legs. They scuttle
  in bursts, stop to tilt their key-heads and listen, chant
  *"keis, keis, keis"* when close, and copy crew voices over the radio
  (don't answer it). A bigger, older one, **LOKS**, guards the pod.
- The Jupiter Incident is a **fictional internet story** (a creepypasta
  about a lost ship's black-box recording) — there was no real
  Odyssey 9. It is retold here as a game level, with no gore.
## Stage 3 — Level 922, The Escherian Stairwell

A long spiral staircase in a bright white void, from
[Level 922](https://backrooms.fandom.com/wiki/Level_922) lore: the
floors are numbered, after 99 the signs show ∞, and the way out is
the floor that should not be there — **94**. This stage is bright
on purpose.

- **Goal:** climb ~14 revolutions, collect **3 brass floor tokens**
  (answer a word to take each), then leave by the **floor 94** door.
- **Controls on the stairs:** `W` / joystick-up always climbs,
  `S` descends, `A`/`D` shift sideways within the steps. You cannot
  fall off.
- **The catch:** two pale **Insanities** climb the stairs — one up
  behind you, one down from above. Slower than you, with pauses;
  answer right and the catcher loses your floor.

- **When one catches you**, a quiz card appears: a Vietnamese word in a short
  sentence, with four possible meanings. Answer right and you break free —
  the catcher is banished and the others are stunned for a few seconds.
  Answer wrong and you get a hint and try again. There is no game over.
- Everything is in **English except the quiz** — the Vietnamese word,
  sentence, choices, and hint are the part to learn.
- Words are grade-2 (lớp 2) level. Missed and unmastered words come back
  more often; mastered words, escapes, and best time per stage are saved in
  the browser (`localStorage`).

Scary atmosphere — flashlight, flickering lights, blackouts, heartbeat that
speeds up as something nears — but no gore, and every entity is slower
than the player.

## Controls

| Device | Move | Look | Run |
| --- | --- | --- | --- |
| iPad / phone | Left-thumb joystick | Drag on the right side of the screen | Push the joystick all the way |
| Desktop | `WASD` or arrow keys | Drag the mouse | Hold `Shift` |

The compass arrow at the top points to the nearest key/power cell/token
(then to the EXIT/escape pod/floor 94). The ❤️ heart beats faster and louder
as a hunter gets close.
The 🔊 button mutes the synthesized soundscape.

## Run it locally

Any static file server works. From this folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

> Opening `index.html` directly as a `file://` URL will **not** work —
> the game uses ES modules, which browsers only load over HTTP(S).

three.js is loaded from a CDN (pinned version, see the import map in
`index.html`), so the first load needs an internet connection.

## Deploy on GitHub Pages

1. Push this repository to GitHub.
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**,
   branch `main`, folder `/ (root)`, and save.
4. After a minute the game is live at
   `https://<your-username>.github.io/<repo-name>/` — open that link on
   the iPad or phone and play. No build step is needed.

## Add or change words

All quiz content lives in [`js/words.js`](js/words.js). Each entry is:

```js
{
  word: "dũng cảm",
  sentence: "Chú lính cứu hỏa dũng cảm chạy vào ngôi nhà đang cháy để cứu em bé.",
  choices: ["rất sợ hãi", "không sợ nguy hiểm", "chạy rất nhanh", "mặc áo màu đỏ"],
  answer: 1, // index of the correct choice
  hint: "Chú ấy biết nguy hiểm mà vẫn chạy vào.",
}
```

Copy an entry, change the fields, and the new word joins the rotation.
Keep sentences short and original, and make the wrong choices plausible
but clearly different in meaning, so the child has to actually read.

## Project layout

```
index.html      Page shell, HUD, start/quiz/win screens, three.js import map
css/style.css   Layout, HUD, touch controls, film grain / vignette overlays
js/main.js      Mazes, all three stages, controls, entity AI, quiz flow, progress
js/entities.js  Entity models — Backrooms four + the Keis + Insanities (three.js primitives)
js/words.js     Vietnamese word bank (edit this to add words)
js/audio.js     Synthesized soundscape (WebAudio, no audio files)
```

## Notes

- Progress is stored per-browser in `localStorage` under the key
  `backrooms-vn-progress-v1`. Clearing site data resets it.
- Sound starts only after the first tap (browser rule) and can be muted
  with the 🔊 button.
