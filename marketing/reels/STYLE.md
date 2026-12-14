# Paytoken daily reels — how to make one

One new reel a day for Instagram (and YouTube Shorts). 1080×1920, **15–22 s**, Telugu voice, mixed Telugu + English text.

## What the numbers taught us (reel 1, Dec 2026)

Reel 1 (29 s, slow start, no music): 68% skipped in the first 3 s, average watch 8 s, 0 shares, 0 saves, 9.7% likes.
So every reel now follows these rules:

1. **Hook in the first second.** Scene 1 is fully on screen at frame 0 (the engine does this). Its text is a question or a pain the shop owner feels *right now*, spoken by the voice from 0.1 s. Talk to them directly: "Tea shop అన్నా!", "Shop owners, ఒక్క నిమిషం!". Never start with the logo.
2. **Short:** 5 scenes (6 at most), 15–22 s total. Every voice line under ~4 s. One idea per reel.
3. **Never still:** the engine zooms every scene and adds a beat, a whoosh on every cut and a "ding" where a scene sets `"sfx": "ding"` (use it when the token or "paid ✓" appears).
4. **Show the app early:** a real app screen by scene 2.
5. **Ask for the share:** the last voice line asks them to send it to a shop owner they know ("మీకు తెలిసిన tea shop అన్న కి ఈ video send చేయండి!"). Shares and saves matter most for reach.
6. **Caption asks a question** people can answer in one comment (for example "మీ shop లో rush time లో ఎంత మంది వస్తారు? Comment చేయండి 👇"), then the share ask, then the WhatsApp line.
7. Vary the hook type day to day: a question, a shocking number (₹36,500/year), a "before vs after", a myth ("QR ordering is only for big hotels?"), a 3-step "how it works".

## Steps (one run)

1. **Pick the topic.** Take the first topic in `TOPICS.md` that has no spec in `specs/` yet (specs are named `NNN-slug.json`). When the list is used up, write new topics in the same spirit and add them to `TOPICS.md`.
2. **Write the spec** `specs/NNN-slug.json` (copy `specs/002b-rush-hour-short.json` as the pattern): 5 scenes, each with its on-screen text and a `voice` line, plus `caption` and `hashtags`.
3. **Make the voice**, one clip per scene, with the Speko tool `audio_synthesize`:
   ```json
   { "text": "<scene voice line>",
     "intent": { "language": "te", "region": "IN", "optimizeFor": "accuracy" },
     "voice": "Puck",
     "speed": 1.1,
     "constraints": { "allowedProviders": { "tts": ["google-tts"] } },
     "instructions": "Speak in natural Hyderabad Telugu, fast-paced, energetic and friendly, like a viral Instagram reel voiceover. Say English words naturally the Indian way." }
   ```
   Each result is saved as a `.wav` (the tool output names the path). Copy them in scene order to a folder as `1.wav`, `2.wav`, …
   If Speko fails or is out of credit, still make the reel silent, and say so when sending it.
4. **Check stills first:** `PREVIEW=1 node marketing/reels/engine/render.mjs specs/NNN.json <voiceDir> <out.mp4>` writes `preview-N.jpg` next to the output. Look at them: text must fit, no overlap, Telugu shaped correctly.
5. **Render:** same command without `PREVIEW`. ~1 min. Needs ffmpeg, Chrome and playwright (`npm i --no-save playwright-core` inside `marketing/reels` if missing).
6. **Send** the MP4 to the owner with the caption + hashtags ready to paste, and the reminder to switch on Instagram's "AI info" label (the voice is AI).
7. **Commit** the new spec (not the MP4) so tomorrow's run picks the next topic.

## Scene types (fields)

| type | fields | use |
|---|---|---|
| `hook` | `emoji`, `main`, `sub`, optional `lines` `[[name, amount]]` + `stamp` (a khata book) | first 2–3 s: a pain the shop owner feels |
| `stat` | `top`, `value` (number, counts up), `prefix` (default ₹), `suffix`, `bottom`, `note` | money / time numbers |
| `brand` | `main`, `sub` | logo reveal: "Paytoken వచ్చేసింది" |
| `phone` | `screen`, optional `screen2` (cross-fades halfway), `main`, `sub` | real app screens |
| `card` | `image`, `main`, `sub` | KOT ticket, sales report crops |
| `list` | `main`, `items` [3–5 short lines] | benefits, steps |
| `cta` | `main`, `pill`, `sub` | always last: logo + FREE demo + WhatsApp 80749 35169 |

Any scene can set `bg`: `red`, `cream` or `dark`; `min` sets a minimum length in seconds; `"sfx": "ding"` plays a ding as it appears.

Screens in `assets/screens/`: `menu-en.jpg`, `menu-te.png`, `options-te.png`, `cart-te.png`, `token-te.png`, `kot-ticket.png`, `report-cards.png` (money, orders, average bill, feedback, cash vs UPI), `report-insights.png` (what sold, busiest hours).

## Rules

- Speak to **shop owners** (tea stalls, tiffin centres, juice/bakery/fast-food counters) in Hyderabad / Telangana / AP.
- Mixed language: Telugu sentences with everyday English words (order, pay, token, QR, UPI, rush, loss, demo). Voice lines short: 1–2 sentences, under ~5 s each.
- Hook in the first second. One idea per reel. Always end with the CTA scene, whose voice asks for a share.
- Show the **real app** only. No made-up customers, no fake testimonials, no "shop owner says…", no invented results presented as real. Numbers are examples ("రోజుకు ₹100 khata అంటే…"), never claims about real shops.
- Never promise what the app doesn't do. Paytoken: QR menu (English/Telugu/Hindi), pay by UPI → token, KOT screen with only paid orders, token hand-over, cash order with "Cash received", sold-out switch, item options, sales report, WhatsApp daily summary (Busy plan), printing (Busy plan), feedback.
- Don't quote prices (the owner hasn't fixed them yet).
- Caption: 2–4 short lines, mixed Telugu/English, ends with "Free demo కోసం WhatsApp: 80749 35169". 8–12 hashtags, always `#Paytoken`.
