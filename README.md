# VoiceApp

A small web app that speaks for you. Type a sentence (or tap a quick phrase) and your phone says it out loud.
Made for talking day to day while recovering from vocal cord surgery.

**Open it:** https://gdinello.github.io/VoiceApp/

## What it does

- **Text to speech** with the voices already on your phone or computer (no account, no keys, works offline once opened).
- **Emoji are spoken as expressions**: 😂 says "ha ha ha!", ❤️ says "love you", 🙄 says "ugh, seriously?". Text emoticons work too: `:)`, `:(`, `<3`, `;)`, `xD`…
  Repeated emoji (😂😂😂) are said once.
- **Tone of voice**: Colloquial (default), Ironic, Sad, Loving, Angry. Browsers can't truly act, so each tone changes pitch, speed and volume
  and reshapes the text a little (sad trails off with "…", angry ends with "!", ironic swings the pitch up and down clause by clause).
- Optional **"Emoji set the tone"**: `I hate this traffic 😡` is said in the angry voice even when the tone is Colloquial.
- **English and German** (switch in ⚙️ settings): voices, emoji phrases, quick phrases and buttons all change language.
- **Quick phrases in categories** (Everyday, Needs, Feelings, Home). In Edit she can rename, add or delete categories and phrases, and reorder phrases. ⭐ Save phrase adds the typed text to the open category.
- **Call buttons**: 🔔 a doorbell chime, plus one-tap "Hey!", "What?", "Yes?" and "Come here".
- A **🔊 Speaking** badge appears at the top while the phone talks.
- **Recent** list to repeat things, and **Show big** to display the text full screen (pinch to zoom, with its own Speak button). By default the keyboard's Enter and the quick phrases open Show big (⚙️ › "Quick phrases also speak out loud" makes phrases speak too); ⚙️ › Enter key can switch it to Speak or New line.
- **Backup & restore** (⚙️): saves phrases and settings to a file (Files, AirDrop, mail…) and loads them back.

## Install on the phone

- **iPhone (Safari):** open the link, Share › *Add to Home Screen*.
- **Android (Chrome):** open the link, ⋮ menu › *Add to Home screen* / *Install app*.

Better voices: iPhone › Settings › Accessibility › Spoken Content › Voices (download an "Enhanced" or "Premium" voice).
Android › Settings › Text-to-speech output (Google voices). Then pick it in the app's ⚙️ › Voice.

## Customising

- Emoji phrases: `emoji.js` (each row is `[emoji, English, German, tone]`).
- Tone settings: `TONES` and `shapeText` in `speech.js`.
- Plain static files: no build step. GitHub Pages serves the `main` branch root.

Font: [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License, bundled in `fonts/` so the app works offline.
