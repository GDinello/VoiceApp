// Built-in quick phrases, by category. She can rename, add and delete all of these in the app.
const DEFAULT_PHRASES = {
  en: [
    { name: 'Everyday', phrases: [
      'Yes 👍', 'No 👎', 'Thank you 🙏', 'Please.', 'Give me a moment to type ⏳',
      'I can\'t speak right now, I had surgery on my vocal cords.', 'Could you repeat that?',
      'Not now.', 'Wait for me.', 'Good morning! ☀️', 'Good night ❤️',
    ] },
    { name: 'Needs', phrases: [
      'Water, please 💧', 'I\'m hungry', 'I need the bathroom.', 'I need my medicine 💊', 'Can you help me?',
      'I\'m cold 🥶', 'I\'m hot 🥵', 'Can you turn off the light?', 'I need to rest.',
    ] },
    { name: 'Feelings', phrases: [
      'I love you ❤️', 'I\'m fine.', 'I\'m tired 😴', 'It hurts.', 'I\'m happy 😊',
      'I\'m frustrated that I can\'t talk.', 'Give me a hug 🤗', 'I miss my voice.',
    ] },
    { name: 'Home', phrases: [
      'Is anyone home?', 'What\'s for dinner?', 'Can you get the door?', 'Can you call for me? 📞',
      'I\'m going out, back soon.', 'Let\'s watch something together.', 'Where are my keys?',
    ] },
  ],
  de: [
    { name: 'Alltag', phrases: [
      'Ja 👍', 'Nein 👎', 'Danke 🙏', 'Bitte.', 'Einen Moment, ich tippe ⏳',
      'Ich kann gerade nicht sprechen, ich wurde an den Stimmbändern operiert.', 'Kannst du das wiederholen?',
      'Nicht jetzt.', 'Warte auf mich.', 'Guten Morgen! ☀️', 'Gute Nacht ❤️',
    ] },
    { name: 'Bedürfnisse', phrases: [
      'Wasser, bitte 💧', 'Ich habe Hunger', 'Ich muss auf die Toilette.', 'Ich brauche meine Medizin 💊', 'Kannst du mir helfen?',
      'Mir ist kalt 🥶', 'Mir ist heiß 🥵', 'Kannst du das Licht ausmachen?', 'Ich muss mich ausruhen.',
    ] },
    { name: 'Gefühle', phrases: [
      'Ich liebe dich ❤️', 'Mir geht es gut.', 'Ich bin müde 😴', 'Es tut weh.', 'Ich bin glücklich 😊',
      'Es nervt mich, dass ich nicht sprechen kann.', 'Nimm mich in den Arm 🤗', 'Ich vermisse meine Stimme.',
    ] },
    { name: 'Zuhause', phrases: [
      'Ist jemand zu Hause?', 'Was gibt es zum Abendessen?', 'Kannst du die Tür aufmachen?', 'Kannst du für mich anrufen? 📞',
      'Ich gehe kurz raus, bin gleich zurück.', 'Lass uns zusammen etwas schauen.', 'Wo sind meine Schlüssel?',
    ] },
  ],
};

// One-tap buttons to get someone's attention. 🔔 plays a chime instead of speaking.
const CALL_BUTTONS = {
  en: [['🔔', 'Bell', null], ['👋', 'Hey!', 'Hey!'], ['❓', 'What?', 'What?'], ['🙂', 'Yes?', 'Yes?'], ['🙋', 'Come here', 'Can you come here, please?']],
  de: [['🔔', 'Glocke', null], ['👋', 'Hey!', 'Hey!'], ['❓', 'Was?', 'Was?'], ['🙂', 'Ja?', 'Ja?'], ['🙋', 'Komm her', 'Kannst du bitte mal kommen?']],
};
