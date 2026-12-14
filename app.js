// UI: wiring the page to the browser's speech engine (Web Speech API).
(() => {
  const $ = (id) => document.getElementById(id);
  const synth = window.speechSynthesis;

  const UI = {
    en: {
      language: 'Language', voice: 'Voice', speed: 'Speed', speakEmoji: 'Say emoji out loud',
      autoTone: 'Emoji set the tone (😡 sounds angry)', phraseSpeaks: 'Quick phrases also speak out loud', enterKey: 'Enter key', enterShow: 'Show big', enterSpeak: 'Speak', enterNewline: 'New line',
      placeholder: 'Type what you want to say…', speak: 'Speak', stop: 'Stop', show: 'Show big',
      save: 'Save', clear: 'Clear', phrases: 'Quick phrases', edit: 'Edit', done: 'Done', addPhrase: 'Add phrase', addCat: 'New category', newCat: 'New category', catName: 'Category name', deleteCat: 'Delete category',
      backup: 'Back up phrases & settings', restore: 'Restore from backup', restored: 'Restored ✓', badFile: 'That file is not a VoiceApp backup.', speakingNow: 'Speaking', allVoices: 'Every voice this browser offers',
      allVoicesHint: 'iPhone Safari only shares some voices with web pages. Downloaded Premium and Enhanced voices are usually not shared.',
      recent: 'Recent', clearHistory: 'Clear', tapClose: 'Pinch to zoom · tap to close', autoVoice: 'Automatic', systemVoice: '📱 Phone default voice (from phone settings)',
      noVoices: 'No voices found for this language. On Android install one in Settings › Text-to-speech; on iPhone in Settings › General › Read & Speak › Voices.',
      noSpeech: 'This browser cannot speak. Try Chrome, Safari or Edge.',
      tones: { colloquial: 'Colloquial', ironic: 'Ironic', sad: 'Sad', loving: 'Loving', angry: 'Angry' },
    },
    de: {
      language: 'Sprache', voice: 'Stimme', speed: 'Tempo', speakEmoji: 'Emojis vorlesen',
      autoTone: 'Emojis bestimmen den Ton (😡 klingt wütend)', phraseSpeaks: 'Schnelle Sätze auch laut sprechen', enterKey: 'Enter-Taste', enterShow: 'Groß zeigen', enterSpeak: 'Sprechen', enterNewline: 'Neue Zeile',
      placeholder: 'Schreib, was du sagen willst…', speak: 'Sprechen', stop: 'Stopp', show: 'Groß zeigen',
      save: 'Speichern', clear: 'Löschen', phrases: 'Schnelle Sätze', edit: 'Bearbeiten', done: 'Fertig', addPhrase: 'Satz hinzufügen', addCat: 'Neue Kategorie', newCat: 'Neue Kategorie', catName: 'Name der Kategorie', deleteCat: 'Kategorie löschen',
      backup: 'Sätze & Einstellungen sichern', restore: 'Aus Sicherung wiederherstellen', restored: 'Wiederhergestellt ✓', badFile: 'Diese Datei ist keine VoiceApp-Sicherung.', speakingNow: 'Spricht', allVoices: 'Alle Stimmen dieses Browsers',
      allVoicesHint: 'Safari auf dem iPhone gibt nur manche Stimmen an Webseiten weiter. Heruntergeladene Premium- und Enhanced-Stimmen meist nicht.',
      recent: 'Zuletzt', clearHistory: 'Leeren', tapClose: 'Mit zwei Fingern zoomen · tippen zum Schließen', autoVoice: 'Automatisch', systemVoice: '📱 Standardstimme des Handys (aus den Einstellungen)',
      noVoices: 'Keine Stimme für diese Sprache gefunden. Android: Einstellungen › Sprachausgabe; iPhone: Einstellungen › Allgemein › Vorlesen & Sprechen › Stimmen.',
      noSpeech: 'Dieser Browser kann nicht sprechen. Versuch Chrome, Safari oder Edge.',
      tones: { colloquial: 'Locker', ironic: 'Ironisch', sad: 'Traurig', loving: 'Liebevoll', angry: 'Wütend' },
    },
  };

  const BAR_EMOJI = ['😂', '❤️', '😘', '🥰', '👍', '👎', '🙏', '😢', '😭', '😡', '🙄', '😏', '🤔', '😱', '🤗', '😴', '🤐', '💪', '🎉', '☕'];

  // ---------- state ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('myvoice.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('myvoice.' + k, JSON.stringify(v)); } catch {} },
  };
  const state = {
    lang: store.get('lang', (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'),
    voiceURI: '',
    speed: store.get('speed', 1),
    tone: store.get('tone', 'colloquial'),
    speakEmoji: store.get('speakEmoji', true),
    autoTone: store.get('autoTone', false),
    phraseSpeaks: store.get('phraseSpeaks', false), // off: a quick phrase only opens Show big
    // Enter: 'show' (Show big), 'speak' or 'newline'. Older versions stored enterSpeaks.
    enterAction: store.get('enterAction', store.get('enterSpeaks', true) ? 'show' : 'newline'),
    history: store.get('history', []),
    editing: false,
  };
  // Phrases are stored per language as categories: [{ name, phrases: [..] }].
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function getCats() {
    let cats = store.get('cats.' + state.lang, null);
    if (!cats) {
      cats = clone(DEFAULT_PHRASES[state.lang]);
      // Earlier versions kept one flat list: it becomes the first category, nothing is lost.
      const flat = store.get('phrases.' + state.lang, null);
      if (Array.isArray(flat)) {
        cats[0].phrases = flat;
        for (const c of cats.slice(1)) c.phrases = c.phrases.filter((p) => !flat.includes(p));
      }
      store.set('cats.' + state.lang, cats);
    }
    return cats;
  }
  const setCats = (c) => store.set('cats.' + state.lang, c);
  const catIndex = () => Math.min(store.get('cat.' + state.lang, 0), getCats().length - 1);
  const getPhrases = () => getCats()[catIndex()].phrases;
  const setPhrases = (p) => { const c = getCats(); c[catIndex()].phrases = p; setCats(c); };
  const t = (k) => UI[state.lang][k];
  state.voiceURI = store.get('voiceURI.' + state.lang, '');

  // ---------- voices ----------
  let voices = [];
  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices();
    renderVoices();
  }
  function voicesForLang() {
    return voices
      .filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(state.lang))
      .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  }
  // Browsers don't report a voice's gender, so recognise common female / male voice names
  // shipped by iOS/macOS, Windows/Edge, Chrome and Android.
  const FEMALE = /\b(female|woman|samantha|karen|moira|tessa|fiona|victoria|ava|allison|susan|zoe|serena|kate|nicky|joelle|veena|siri voice [1-4]?|aria|jenny|zira|hazel|libby|sonia|michelle|emma|ana|ashley|cora|elizabeth|jane|nancy|sara|natasha|clara|anna|petra|helena|hedda|katja|amala|louisa|seraphina|marlene|vicki|ingrid|elke|gisela|tanja|klara|leni|google us english|google deutsch)\b/;
  const MALE = /\b(male|man|daniel|alex|fred|tom|aaron|arthur|oliver|rishi|gordon|guy|david|mark|george|ryan|christopher|eric|martin|conrad|killian|stefan|markus|yannick|hans|ralf|jonas|florian|kasper|bernd|reed|rocko|grandpa|eddy)\b/;
  function femaleScore(v) {
    const n = v.name.toLowerCase();
    if (/\bfemale\b/.test(n)) return 10;
    if (MALE.test(n)) return -10;
    if (FEMALE.test(n)) return 10;
    return 0;
  }
  // Downloaded high-quality voices: iPhone/Mac mark them in the name or the voice id
  // (e.g. "com.apple.voice.premium.en-US.Ava"); Edge marks its neural ones "Natural".
  function quality(v) {
    const id = (v.name + ' ' + v.voiceURI).toLowerCase();
    if (/premium/.test(id)) return 8;
    if (/enhanced|natural|neural/.test(id)) return 6;
    if (/siri/.test(id)) return 3;
    if (/compact|eloquence/.test(id)) return -1;
    return 0;
  }
  // Prefer female voices, then the nicer-sounding voices that most platforms ship.
  function score(v) {
    let s = femaleScore(v) + quality(v);
    const n = v.name.toLowerCase();
    if (/google/.test(n)) s += 2;
    if (v.localService) s += 1;
    if (v.default) s += 1;
    return s;
  }
  const SYSTEM = '__system__';
  function currentVoice() {
    if (state.voiceURI === SYSTEM) return null; // let the phone choose
    const list = voicesForLang();
    return list.find((v) => v.voiceURI === state.voiceURI) || list[0] || null;
  }
  function renderVoices() {
    const sel = $('voice');
    const list = voicesForLang();
    sel.innerHTML = '';
    const auto = document.createElement('option');
    auto.value = '';
    auto.textContent = t('autoVoice') + (list[0] ? ` (${list[0].name})` : '');
    sel.appendChild(auto);
    const sys = document.createElement('option');
    sys.value = SYSTEM;
    sys.textContent = t('systemVoice');
    sel.appendChild(sys);
    for (const v of list) {
      const o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = `${quality(v) >= 6 ? '⭐ ' : ''}${v.name} · ${v.lang}`;
      sel.appendChild(o);
    }
    sel.value = state.voiceURI === SYSTEM || list.some((v) => v.voiceURI === state.voiceURI) ? state.voiceURI : '';
    $('allVoices').innerHTML = '';
    for (const v of voices) {
      const li = document.createElement('li');
      li.textContent = `${v.name} · ${v.lang}${v.localService ? '' : ' · online'}${v.default ? ' · default' : ''}`;
      li.title = v.voiceURI;
      $('allVoices').appendChild(li);
    }
    document.querySelector('.all-voices summary').textContent = `${t('allVoices')} (${voices.length})`;
    $('voiceNote').textContent = !synth ? t('noSpeech') : (voices.length && !list.length ? t('noVoices') : '');
  }

  // ---------- speaking ----------
  let speakingRun = 0;
  // Quick phrases: emoji are just labels unless the phrase is only emoji.
  let currentUtterance = null; // keep a reference: Chrome drops unreferenced utterances and never fires onend
  function speak(text, { phrase = false, remember = true } = {}) {
    text = (text || '').trim();
    if (!text) return;
    if (!synth) { alertBox(t('noSpeech')); return; }
    const run = ++speakingRun;
    const wasSpeaking = synth.speaking || synth.pending;
    synth.cancel();
    if (synth.resume) synth.resume(); // iPhone can leave speech paused after the app was in the background
    const parts = plan(text, {
      tone: state.tone, lang: state.lang,
      speakEmoji: state.speakEmoji && !(phrase && /[\p{L}\p{N}]/u.test(text)),
      autoTone: state.autoTone, speed: Number(state.speed),
    });
    if (!parts.length) return;
    const voice = currentVoice();
    // Phone default: give only the language ("en"/"de") so iOS uses the voice chosen in its settings.
    const langTag = voice ? voice.lang : (state.voiceURI === SYSTEM ? state.lang : (state.lang === 'de' ? 'de-DE' : 'en-US'));
    useLoudAudio();
    document.body.classList.add('speaking');
    // Queue one utterance at a time: more reliable on iOS and Chrome than queuing them all.
    let i = 0;
    const next = () => {
      if (run !== speakingRun) return;
      if (i >= parts.length) { document.body.classList.remove('speaking'); return; }
      const p = parts[i++];
      const u = new SpeechSynthesisUtterance(p.text);
      if (voice) u.voice = voice;
      u.lang = langTag;
      u.pitch = clamp(p.pitch, 0, 2);
      u.rate = clamp(p.rate, 0.1, 3);
      u.volume = clamp(p.volume, 0, 1);
      u.onend = next;
      u.onerror = next;
      currentUtterance = u;
      synth.speak(u);
    };
    // Safari can swallow an utterance queued right after cancel(): give it a moment.
    if (wasSpeaking) setTimeout(next, 120); else next();
    if (remember) addHistory(text);
  }
  function stop() {
    speakingRun++;
    if (synth) synth.cancel();
    document.body.classList.remove('speaking');
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function alertBox(msg) { $('voiceNote').textContent = msg; $('settings').hidden = false; }

  // ---------- history ----------
  function addHistory(text) {
    state.history = [text, ...state.history.filter((h) => h !== text)].slice(0, 25);
    store.set('history', state.history);
    renderHistory();
  }
  function renderHistory() {
    const ul = $('history');
    ul.innerHTML = '';
    for (const h of state.history) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.textContent = h;
      b.title = 'Speak again';
      b.onclick = () => speak(h);
      const put = document.createElement('button');
      put.className = 'mini';
      put.textContent = '✎';
      put.setAttribute('aria-label', 'Edit');
      put.onclick = () => { $('text').value = h; $('text').focus(); updateTools(); };
      li.append(b, put);
      ul.appendChild(li);
    }
  }

  // ---------- phrases ----------
  function renderCats() {
    const bar = $('cats');
    bar.innerHTML = '';
    const cats = getCats();
    cats.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'cat';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === catIndex()));
      b.textContent = c.name || '…';
      b.onclick = () => { store.set('cat.' + state.lang, i); renderPhrases(); };
      bar.appendChild(b);
    });
    if (state.editing) {
      const add = document.createElement('button');
      add.className = 'cat add';
      add.textContent = '＋ ' + t('addCat');
      add.onclick = () => {
        const c = getCats(); c.push({ name: t('newCat'), phrases: [] }); setCats(c);
        store.set('cat.' + state.lang, c.length - 1); renderPhrases();
        const name = $('phrases').querySelector('.cat-name'); if (name) { name.focus(); name.select(); }
      };
      bar.appendChild(add);
    }
    const sel = bar.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function renderPhrases() {
    renderCats();
    const box = $('phrases');
    box.innerHTML = '';
    box.classList.toggle('editing', state.editing);
    const list = getPhrases();
    if (state.editing) {
      const head = document.createElement('div');
      head.className = 'phrase-edit cat-edit';
      const name = document.createElement('input');
      name.className = 'cat-name';
      name.value = getCats()[catIndex()].name;
      name.setAttribute('aria-label', t('catName'));
      name.oninput = () => { const c = getCats(); c[catIndex()].name = name.value; setCats(c); renderCats(); };
      head.appendChild(name);
      if (getCats().length > 1) {
        const delCat = document.createElement('button');
        delCat.className = 'mini del'; delCat.textContent = '🗑'; delCat.setAttribute('aria-label', t('deleteCat'));
        delCat.onclick = () => {
          const c = getCats(); c.splice(catIndex(), 1); setCats(c);
          store.set('cat.' + state.lang, Math.max(0, catIndex() - 1)); renderPhrases();
        };
        head.appendChild(delCat);
      }
      box.appendChild(head);
      list.forEach((p, idx) => {
        const row = document.createElement('div');
        row.className = 'phrase-edit';
        const input = document.createElement('textarea');
        input.rows = 1;
        input.value = p;
        input.lang = $('text').lang;
        input.setAttribute('aria-label', t('phrases') + ' ' + (idx + 1));
        const fit = () => { input.style.height = 'auto'; input.style.height = input.scrollHeight + 2 + 'px'; };
        input.oninput = () => { const l = getPhrases(); l[idx] = input.value; setPhrases(l); fit(); };
        requestAnimationFrame(fit);
        const up = document.createElement('button');
        up.className = 'mini'; up.textContent = '↑'; up.setAttribute('aria-label', 'Move up');
        up.disabled = idx === 0;
        up.onclick = () => { const l = getPhrases(); [l[idx - 1], l[idx]] = [l[idx], l[idx - 1]]; setPhrases(l); renderPhrases(); };
        const del = document.createElement('button');
        del.className = 'mini del'; del.textContent = '✕'; del.setAttribute('aria-label', 'Delete');
        del.onclick = () => { const l = getPhrases(); l.splice(idx, 1); setPhrases(l); renderPhrases(); };
        row.append(input, up, del);
        box.appendChild(row);
      });
      const add = document.createElement('button');
      add.className = 'btn ghost add-phrase';
      add.textContent = '＋ ' + t('addPhrase');
      add.onclick = () => {
        const l = getPhrases(); l.push(''); setPhrases(l); renderPhrases();
        const inputs = box.querySelectorAll('textarea'); inputs[inputs.length - 1].focus();
      };
      box.appendChild(add);
    } else {
      list.filter((p) => p.trim()).forEach((p) => {
        const b = document.createElement('button');
        b.className = 'phrase';
        b.textContent = p;
        b.onclick = () => {
          showBig(p, { phrase: true });
          if (state.phraseSpeaks) speak(p, { phrase: true });
        };
        box.appendChild(b);
      });
    }
    $('editPhrases').textContent = state.editing ? t('done') : t('edit');
  }

  // ---------- tones ----------
  function renderTones() {
    const box = $('tones');
    box.innerHTML = '';
    for (const [key, T] of Object.entries(TONES)) {
      const b = document.createElement('button');
      b.className = 'tone tone-' + key;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(state.tone === key));
      b.innerHTML = `<span aria-hidden="true">${T.icon}</span>${t('tones')[key]}`;
      b.onclick = () => { state.tone = key; store.set('tone', key); renderTones(); };
      box.appendChild(b);
    }
    document.body.dataset.tone = state.tone;
  }

  // ---------- language ----------
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll('#langSwitch button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === state.lang)));
    // Tell the browser and keyboard which language is being typed (spellcheck / autocorrect follow where supported).
    const box = $('text');
    box.lang = state.lang === 'de' ? 'de-DE' : 'en-US';
    box.spellcheck = false; box.spellcheck = true; // re-run spellcheck in the new language
    renderVoices(); renderTones(); renderPhrases(); renderCalls();
    $('speakingBadge').lastElementChild.textContent = t('speakingNow');
  }

  // ---------- emoji bar ----------
  function renderEmojiBar() {
    const bar = $('emojiBar');
    for (const e of BAR_EMOJI) {
      const b = document.createElement('button');
      b.textContent = e;
      b.type = 'button';
      b.onclick = () => insertAtCursor($('text'), e);
      bar.appendChild(b);
    }
  }
  function insertAtCursor(el, s) {
    setTimeout(updateTools);
    const { selectionStart: a = el.value.length, selectionEnd: z = el.value.length } = el;
    const pad = a > 0 && !/\s$/.test(el.value.slice(0, a)) ? ' ' : '';
    el.value = el.value.slice(0, a) + pad + s + el.value.slice(z);
    const pos = a + pad.length + s.length;
    el.focus();
    el.setSelectionRange(pos, pos);
  }

  // ---------- big view ----------
  let bigIsPhrase = false;
  function showBig(text, { phrase = false } = {}) {
    bigIsPhrase = phrase;
    text = text.trim() || state.history[0] || '';
    if (!text) return;
    $('bigText').textContent = text;
    bigScale = 1; $('bigText').style.fontSize = '';
    $('bigView').hidden = false;
  }

  // ---------- call buttons & bell ----------
  // iPhone: play through the speaker even with the silent switch on (Safari 17+).
  function useLoudAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  }
  let bellUrl = null;
  function makeBell() {
    // Two-note chime as a WAV file, played with <audio> (louder and more reliable on iPhone than Web Audio).
    const rate = 22050, secs = 1.4, n = Math.floor(rate * secs);
    const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const str = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    const notes = [[0, 1318.5], [0.45, 987.8]]; // E6 then B5: "ding-dong"
    for (let i = 0; i < n; i++) {
      const tt = i / rate; let x = 0;
      for (const [start, f] of notes) {
        if (tt < start) continue;
        const d = tt - start, env = Math.exp(-d * 3.2) * Math.min(1, d * 200);
        x += env * (Math.sin(2 * Math.PI * f * d) + 0.35 * Math.sin(2 * Math.PI * f * 2.01 * d) + 0.15 * Math.sin(2 * Math.PI * f * 3.02 * d));
      }
      v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x * 0.45)) * 32767, true);
    }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function ringBell() {
    useLoudAudio();
    if (synth) { speakingRun++; synth.cancel(); }
    bellUrl = bellUrl || makeBell();
    const a = new Audio(bellUrl);
    document.body.classList.add('speaking');
    a.onended = a.onerror = () => document.body.classList.remove('speaking');
    a.play().catch(() => document.body.classList.remove('speaking'));
  }
  function renderCalls() {
    const box = $('calls');
    box.innerHTML = '';
    for (const [icon, label, say] of CALL_BUTTONS[state.lang]) {
      const b = document.createElement('button');
      b.className = 'call' + (say ? '' : ' bell');
      b.innerHTML = `<span aria-hidden="true">${icon}</span>`;
      b.append(label);
      b.onclick = () => (say ? speak(say, { remember: false }) : ringBell());
      box.appendChild(b);
    }
  }

  // ---------- backup ----------
  function backupData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('myvoice.')) data[k] = localStorage.getItem(k);
    }
    return { app: 'VoiceApp', version: 1, saved: new Date().toISOString(), data };
  }
  async function backup() {
    const name = `voiceapp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(backupData(), null, 2)], name, { type: 'application/json' });
    // Phones: open the share sheet (Save to Files, AirDrop, mail…). Elsewhere: download.
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function restore(file) {
    try {
      const json = JSON.parse(await file.text());
      if (json.app !== 'VoiceApp' || !json.data) throw new Error('bad');
      for (const [k, v] of Object.entries(json.data)) if (k.startsWith('myvoice.')) localStorage.setItem(k, v);
      $('backupNote').textContent = t('restored');
      setTimeout(() => location.reload(), 600);
    } catch {
      $('backupNote').textContent = t('badFile');
    }
  }
  $('backupBtn').onclick = backup;
  $('restoreBtn').onclick = () => $('restoreFile').click();
  $('restoreFile').onchange = (e) => { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; };

  // ---------- events ----------
  // Speak what's typed, then select it all so the next keystroke replaces it.
  function speakBox() {
    const box = $('text');
    if (!box.value.trim()) return;
    speak(box.value);
    box.focus();
    box.setSelectionRange(0, box.value.length);
    updateTools();
  }
  $('speak').onclick = speakBox;
  $('stop').onclick = stop;
  // The text box tools keep the keyboard open: pressing them doesn't take focus from the text.
  document.querySelectorAll('.box-tools .tool').forEach((b) => b.addEventListener('pointerdown', (e) => {
    if (document.activeElement === $('text')) e.preventDefault();
  }));
  $('clear').onclick = () => { const box = $('text'); box.value = ''; box.focus(); updateTools(); };
  let refocusAfterBig = false;
  $('show').onclick = () => {
    refocusAfterBig = document.activeElement === $('text');
    $('text').blur(); // the keyboard would cover the big text; it comes back on close
    showBig($('text').value);
  };
  // Enter opens Show big; on close the keyboard returns with the text selected, ready to replace.
  let selectAfterBig = false;
  function openBigFromBox() {
    if (!$('text').value.trim()) return;
    refocusAfterBig = true; selectAfterBig = true;
    $('text').blur();
    showBig($('text').value);
  }
  function updateTools() { $('clear').disabled = !$('text').value; }
  $('text').addEventListener('input', updateTools);
  // No zooming in the app (a double tap or pinch by mistake would zoom the page).
  // iPhone Safari ignores user-scalable=no, so block its pinch gestures too.
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  // Show big is the only place to zoom: two-finger pinch makes the text bigger or smaller.
  let bigScale = 1, pinchStart = 0, pinchScale = 1, lastPinch = 0;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const bigView = $('bigView');
  bigView.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) { pinchStart = dist(e.touches); pinchScale = bigScale; }
  }, { passive: true });
  bigView.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 2 || !pinchStart) return;
    e.preventDefault();
    bigScale = Math.min(4, Math.max(0.5, pinchScale * dist(e.touches) / pinchStart));
    $('bigText').style.fontSize = `calc(clamp(2rem, 9vw, 5rem) * ${bigScale.toFixed(3)})`;
    lastPinch = Date.now();
  }, { passive: false });
  bigView.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinchStart = 0; });
  bigView.onclick = () => {
    if (Date.now() - lastPinch < 500) return;
    closeBig();
  };
  function closeBig() {
    bigView.hidden = true;
    if (refocusAfterBig) {
      refocusAfterBig = false;
      const box = $('text');
      box.focus();
      if (selectAfterBig) box.setSelectionRange(0, box.value.length);
    }
    selectAfterBig = false;
  }
  $('bigSpeak').onclick = (e) => { e.stopPropagation(); speak($('bigText').textContent, { phrase: bigIsPhrase }); };
  $('bigClose').onclick = (e) => { e.stopPropagation(); closeBig(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bigView.hidden) closeBig(); });
  $('save').onclick = () => {
    const v = $('text').value.trim();
    if (!v) return;
    const list = getPhrases();
    if (!list.includes(v)) { list.unshift(v); setPhrases(list); renderPhrases(); }
    flash($('save'), '✓');
  };
  function flash(btn, mark) {
    const label = btn.lastElementChild;
    const old = label.textContent;
    label.textContent = mark + ' ' + old;
    btn.classList.add('done');
    setTimeout(() => { label.textContent = old; btn.classList.remove('done'); }, 1200);
  }
  $('editPhrases').onclick = () => {
    if (state.editing) { // drop empty phrases and unnamed categories on Done
      setCats(getCats().map((c) => ({ name: c.name.trim() || t('newCat'), phrases: c.phrases.filter((p) => p.trim()) })));
    }
    state.editing = !state.editing;
    renderPhrases();
  };
  $('clearHistory').onclick = () => { state.history = []; store.set('history', []); renderHistory(); };
  // Enter speaks. Phone keyboards don't always send a normal Enter key press (iPhone predictive
  // text, Android keyboards send "Unidentified"), so catch it three ways, once.
  let shiftHeld = false, lastEnter = 0;
  const enterSpeak = () => {
    const now = Date.now();
    if (now - lastEnter < 400) return; // already handled by an earlier event
    lastEnter = now;
    if (state.enterAction === 'show') openBigFromBox(); else speakBox();
  };
  const isBreak = (e) => e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph' || (e.data || '').includes('\n');
  $('text').addEventListener('keydown', (e) => {
    shiftHeld = e.shiftKey;
    if (e.key === 'Enter' && !e.shiftKey && state.enterAction !== 'newline' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      enterSpeak();
    }
  });
  $('text').addEventListener('keyup', (e) => { shiftHeld = e.shiftKey; });
  $('text').addEventListener('beforeinput', (e) => {
    if (state.enterAction !== 'newline' && !shiftHeld && isBreak(e) && e.cancelable) {
      e.preventDefault();
      enterSpeak();
    }
  });
  $('text').addEventListener('input', (e) => {
    // Last resort: a line break got in anyway. Take it out again and speak.
    if (state.enterAction === 'newline' || shiftHeld || !isBreak(e)) return;
    const box = $('text'), at = box.selectionStart;
    if (box.value[at - 1] === '\n') {
      box.value = box.value.slice(0, at - 1) + box.value.slice(at);
      box.setSelectionRange(at - 1, at - 1);
    }
    enterSpeak();
  });
  function setEnterHint() { $('text').enterKeyHint = { show: 'done', speak: 'send', newline: 'enter' }[state.enterAction]; }
  setEnterHint();
  $('settingsBtn').onclick = () => {
    const s = $('settings');
    s.hidden = !s.hidden;
    $('settingsBtn').setAttribute('aria-expanded', String(!s.hidden));
  };
  function setLang(lang) {
    state.lang = lang;
    store.set('lang', lang);
    state.voiceURI = store.get('voiceURI.' + lang, '');
    state.editing = false;
    applyLang();
    $('text').focus();
  }
  document.querySelectorAll('#langSwitch button').forEach((b) => { b.onclick = () => setLang(b.dataset.lang); });
  $('voice').onchange = (e) => {
    state.voiceURI = e.target.value; store.set('voiceURI.' + state.lang, state.voiceURI);
    speak(state.lang === 'de' ? 'Hallo, so klinge ich.' : 'Hi, this is how I sound.', { remember: false });
  };
  $('speed').value = state.speed;
  $('speed').oninput = (e) => { state.speed = Number(e.target.value); store.set('speed', state.speed); };
  for (const k of ['speakEmoji', 'autoTone', 'phraseSpeaks']) {
    $(k).checked = state[k];
    $(k).onchange = (e) => { state[k] = e.target.checked; store.set(k, state[k]); };
  }
  $('enterAction').value = state.enterAction;
  $('enterAction').onchange = (e) => { state.enterAction = e.target.value; store.set('enterAction', state.enterAction); setEnterHint(); };

  // ---------- start ----------
  renderEmojiBar();
  updateTools();
  renderHistory();
  applyLang();
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
    setTimeout(loadVoices, 500); // some browsers fill the list late without firing the event
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
