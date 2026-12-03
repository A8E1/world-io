// ===== world.io history & teaching content =====
// Quotations are from public-domain translations: Polybius (Loeb, W. R. Paton), Livy (Canon Roberts, 1905),
// Plutarch (Loeb, B. Perrin). Everything else is plain retelling.
export const CONTENT = {
  prologue: [
    {
      kicker: 'PROLOGUE · I OF III', title: 'The Oath',
      body: 'Carthage, 237 BC. Hamilcar Barca is about to march for Spain. At the altar he lays his nine-year-old son’s hand on the sacrifice, and makes him swear.',
      quote: '“…never to be the friend of the Romans.”', source: 'POLYBIUS, HISTORIES 3.11 · as told by Hannibal himself',
      after: 'The boy’s name is Hannibal.',
    },
    {
      kicker: 'PROLOGUE · II OF III', title: 'Over the Alps',
      body: '218 BC. Hannibal leads his army out of Spain, over the Pyrenees, across the Rhône, and through the Alps in the first snows. Cold, rockfalls and mountain tribes cost him nearly half his army.',
      after: 'That December, at the river Trebia, he tempts a hungry Roman army across icy water — and destroys it.',
    },
    {
      kicker: 'PROLOGUE · III OF III', title: 'Rome Runs Out of Patience',
      body: '217 BC. At Lake Trasimene a Roman army marches into morning mist, and into Hannibal’s ambush. The consul Flaminius is killed. Rome turns to Fabius Maximus, who refuses to give battle and shadows Hannibal for months. They call him the Delayer.',
      after: 'By summer 216 BC, Rome is done waiting. Two new consuls, Varro and Paullus, march out with the largest army the Republic has ever raised.',
    },
  ],
  timeline: [['237 BC', 'The oath'], ['218 BC', 'Over the Alps · the Trebia'], ['217 BC', 'Lake Trasimene'], ['216 BC', 'Rome raises eight legions']],

  dispatches: {
    start: { title: 'The wind', quote: '“The wind, called by the inhabitants the Vulturnus, was against the Romans, and blew great clouds of dust into their faces”', source: 'LIVY 22.46', note: 'In the game: units facing into the wind hit a little softer and tire faster.' },
    contact: { title: 'The center', text: 'The lines meet. The Gauls fight bare to the waist, the Spaniards in short linen tunics bordered with purple, as Rome’s deep columns lean into them.', source: 'after POLYBIUS 3.114 \u00b7 LIVY 22.46' },
    rear: { title: 'The back door', text: 'Horsemen are behind the legions. Men in the rear ranks turn to face an enemy they cannot get away from — and the ranks in front feel them turn.' },
    romanRout: { title: 'A legion breaks', text: 'Panic runs through packed ranks like fire through dry grass. A crowded army cannot run, and it cannot fight.' },
    ourRout: { title: 'The line is giving way', text: 'Your men are breaking. Hannibal’s place is with them now — select the wavering unit and Rally to the Standard before the whole crescent tears.' },
    rally: { title: 'Rally to the Standard', quote: '“no more words are wanted, but deeds”', source: 'HANNIBAL TO HIS ARMY BEFORE CANNAE · POLYBIUS 3.111' },
    danger: { title: 'The general in the fight', text: 'Hannibal is in the press of the fighting. If he falls, the army falls with him. Pull him back.' },
    ambush: { title: 'The trap is sprung', text: 'They had waited unseen behind the hill. Now they are in the enemy’s flank before he knows they exist.' },
  },

  aftermath: {
    title: 'The Trap Closes',
    body: 'The legions drove deep into the bending crescent, exactly as Hannibal meant them to. The Africans turned inward on both flanks. Hasdrubal, having scattered the Roman horse, fell on the legions from behind. Surrounded, the largest army Rome had ever raised was cut down where it stood.',
    quote: '“All the rest, numbering about seventy thousand, died bravely.”', quoteSrc: 'POLYBIUS 3.117 · Livy’s count is lower, about 48,000',
    paullus: '“Suffer me to breathe my last among my slaughtered soldiers.”', paullusSrc: 'LIVY 22.49',
    varro: 'Varro escaped to Venusia with seventy horsemen.',
    hannibalLost: '~5,700', hannibalLostNote: 'mostly the Gauls of the center',
    night: 'His cavalry chief Maharbal begs to ride on Rome. Hannibal hesitates.',
    latin: '“Vincere scis, Hannibal; victoria uti nescis.”',
    latinGloss: 'You know how to win, Hannibal. You do not know how to use a victory.', latinSrc: 'Livy 22.51',
    coda: 'Rome never asked for peace. The war ground on for fourteen more years, to a final reckoning at Zama.',
  },

  lessons: [
    { title: 'Look, then command', text: 'Tap any unit to see its men, morale and fatigue. To give an order, drag from your unit to where it should go — the outline shows where they’ll stand and how long the messenger takes. Drag onto an enemy to charge.', goal: 'Send any unit somewhere by dragging from it.', done: (ev) => ev.order && (ev.order.type === 'move' || ev.order.type === 'path' || ev.order.type === 'charge') },
    { title: 'Facing and flanks', text: 'The dark edge of a unit is its front. A hit on the flank does about twice the damage, a hit in the rear about three times — and shatters morale. Never show the enemy your side.', goal: 'Select a unit, tap Face…, then tap where it should look.', done: (ev) => ev.order && ev.order.type === 'face' },
    { title: 'Hold', text: 'Hold stops a unit and cancels its orders. A unit that stands still recovers its breath; one that marches everywhere arrives tired.', goal: 'Select a unit and tap Hold.', done: (ev) => ev.order && ev.order.type === 'hold' },
    { title: 'Fall back', text: 'The Romans are coming. A unit pushed too hard breaks — but one that gives ground slowly keeps fighting, and pulls the enemy deeper into your trap.', goal: 'Select a unit of the center and tap Fall back.', done: (ev) => ev.order && ev.order.type === 'withdraw', live: true },
    { title: 'Morale and Hannibal', text: 'Men near Hannibal hold far longer. When a unit wavers, select it and press Rally to the Standard: Hannibal rides into their ranks, and even a rout can be stopped. While he is there, he is in danger.', goal: 'Use Rally to the Standard on any unit.', done: (ev) => ev.order && ev.order.type === 'rally', live: true },
    { title: 'Ground and formations', text: 'Height gives a charge downhill more force; more contour rings mean higher ground. The wind blinds whoever faces into it. How you arrange your army before the fight decides most battles.', goal: 'Open the Formations guide.', done: (ev) => ev.ui === 'formations' },
    { title: 'Ambush and reserves', text: 'Behind the hill lies dead ground the Romans cannot see. In deployment, a unit placed there can be set to Ambush: it stays hidden until it moves or the enemy comes close. A force kept back is an answer to their surprise.', goal: 'You’re ready. Fight Cannae.', done: () => true, finish: true },
  ],

  formations: {
    line: { use: 'Even odds on open ground. Safe, simple, nothing to exploit.', watch: 'Against a bigger army it simply gets outlasted.', beats: 'Beats disorder · loses to anything with a plan', history: 'The default of most ancient battles.' },
    crescent: { use: 'They stack deep in the middle, and your cavalry can beat theirs.', watch: 'If the center breaks before the wings close, you’ve opened your own army.', beats: 'Beats a deep column · loses to a patient line that won’t take the bait', history: 'Hannibal at Cannae, 216 BC.' },
    oblique: { use: 'You’re outnumbered: overload one wing and keep the other back.', watch: 'The refused wing must not be caught alone.', beats: 'Beats an even line · loses to a fast flanking force', history: 'Epaminondas at Leuctra, 371 BC; later Alexander.' },
    deep: { use: 'A long, grinding fight where fresh men must replace tired ones.', watch: 'A narrower front is easier to wrap around.', beats: 'Beats attrition · loses to envelopment', history: 'The Roman system of three lines.' },
    anchored: { use: 'A river or hill can guard one side so it can’t be turned.', watch: 'The open flank must be strong — the enemy knows where to go.', beats: 'Beats wide cavalry sweeps · loses to a crushing frontal push', history: 'Both armies leaned on the river at Cannae.' },
    reserve: { use: 'You need an answer ready for their surprise.', watch: 'Men held back do not fight until you send them.', beats: 'Beats a single big blow · loses to being outnumbered everywhere', history: 'Caesar’s hidden fourth line at Pharsalus, 48 BC.' },
  },
};

export default CONTENT;
