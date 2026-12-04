// ===== world.io history & teaching content =====
// Quotations are from public-domain translations: Polybius (Loeb, W. R. Paton), Livy (Canon Roberts, 1905),
// Plutarch (Loeb, B. Perrin), Caesar (Loeb, A. G. Peskett), Diodorus (in W. S. Davis, Readings in Ancient
// History, 1912), Polyaenus (R. Shepherd, 1793), Frontinus (Loeb, C. E. Bennett), Arrian (E. J. Chinnock, 1884).
// Everything else is plain retelling.
// Mythical General battles (Chaeronea, the Granicus) stretch the truth on purpose and say so; legends are credited.
export const CONTENT = {
  // ===== The library: every battle's chapter (read before you fight) and debrief (after) =====
  // Quotations: Polybius (Loeb, W. R. Paton), Caesar, Civil War (Loeb, A. G. Peskett),
  // Plutarch (Loeb, B. Perrin). Debriefs are shown only after the battle has been fought.
  campaign: ['trebia', 'trasimene', 'cannae', 'zama'],
  alexander: ['chaeronea', 'granicus', 'issus', 'tyre', 'gaugamela', 'persianGate', 'jaxartes', 'hydaspes'],
  // the History shelves that are campaigns: each chapter opens when the debrief before it is finished
  campaigns: {
    campaign: { kicker: 'CAMPAIGN · 218–202 BC', title: 'Hannibal’s War', list: 'campaign' },
    alexander: { kicker: 'CAMPAIGN · 338–326 BC', title: 'Alexander’s Wars', list: 'alexander' },
  },
  captains: ['pharsalus'],
  // ===== Mythical General: legend abilities and doctrines =====
  // What each does and what it costs; the numbers live in ENGINE.ABILITIES and ENGINE.FORMATIONS.
  abilities: {
    wings: { name: 'Wings of Hermes', does: 'Your orders arrive at once, for 30 seconds.', cost: 'Once a battle: keep it for the moment every second counts.' },
    eye: { name: 'Eye of Zeus', does: 'See every enemy, hidden ones too, and where each is heading, for 20 seconds.', cost: 'Once: a trap laid after it closes stays hidden.' },
    sandals: { name: 'Sandals of Hermes', does: 'One unit marches 60% faster for 20 seconds.', cost: 'Then it is exhausted.', pick: 'Tap one of your units' },
    shield: { name: 'Shield of Athena', does: 'One infantry unit cannot break and takes half the damage in front, for 40 seconds.', cost: 'It cannot move, and its flanks are as open as ever.', pick: 'Tap one of your infantry' },
    mist: { name: 'Poseidon’s Mist', does: 'Fog where you choose, for 60 seconds: your units inside are hidden from the enemy.', cost: 'Missiles fall short in it, yours too, and an enemy who comes close sees through it.', pick: 'Tap where the mist should fall' },
    oracle: { name: 'Oracle’s Foresight', does: 'Undo the last ten seconds of the battle.', cost: 'Once. It cannot bring back a fallen general.' },
  },
  doctrines: {
    hammer: { note: 'Phalanx holds; horse strikes the flank' },
    oblique: { note: 'Refuse one wing, mass on the other', unlock: 'Unlock: Drill a season' },
    deep: { note: 'Fresh lines behind the first', unlock: 'Unlock: Drill a season' },
    crescent: { note: 'Centre forward, wings back to close in', unlock: 'Unlock: win outnumbered 2 to 1' },
  },
  // ===== Mythical General: a life (src/campaign.js decides; this is what the screens say) =====
  myth: {
    eras: [
      { id: 'macedon', year: '356 BC', place: 'Macedon', who: 'In Alexander’s place', born: 'Son of Philip II, who has made Macedon the strongest army in Greece.', enemy: 'Athens and Thebes, then Persia', world: 'Greece to the Indus' },
      { id: 'carthage', year: '247 BC', place: 'Carthage', who: 'In Hannibal’s place', born: 'Son of Hamilcar Barca, at war with Rome in Sicily.', enemy: 'Rome', world: 'the whole Mediterranean' },
      { id: 'rome', year: '100 BC', place: 'Rome', who: 'In Caesar’s place', born: 'Born to the Julii: an old name, and little money.', enemy: 'Rome’s own rivals', world: 'Gaul, Britain and the East' },
      { id: 'corsica', year: '1769', place: 'Corsica', who: 'In Napoleon’s place', born: 'Muskets and cannon.', enemy: 'the kings of Europe', world: 'Europe' },
    ],
    // Plutarch, Alexander 3.5 and 3.8, retold
    birth: {
      kicker: 'PELLA, MACEDON · SUMMER, 356 BC', title: 'A son for Philip',
      story: ['King Philip has just taken the city of Potidaea when three messages reach him at once. His general Parmenio has beaten the Illyrians in a great battle. His racehorse has won at Olympia. And his queen, Olympias, has given him a son.', 'On the day the boy was born, they say, the great temple of Artemis at Ephesus burned down.'],
      source: 'THE STORY AS PLUTARCH TELLS IT · ALEXANDER 3',
    },
    decisions: {
      approach: { name: 'Approach', does: 'March on the next battle. Your route decides the ground, who arrives first, and how tired you are.' },
      army: { name: 'Army', does: 'Raise troops from a city you hold. There is room for ten units.' },
      drill: { name: 'Drill', does: 'Spend the year teaching your army a new doctrine.' },
      scout: { name: 'Scout', does: 'Learn the enemy’s whole army and the ground before you march.' },
      rest: { name: 'Rest', does: 'Every unit back to strength, the fatigue gone, a wound healed.' },
      garrison: { name: 'Garrison', does: 'Leave a unit to hold a city you won so it stays loyal, or take everyone back.' },
    },
    routes: {
      again: { name: 'To the plain', text: 'Your father’s army is already on the march.' },
      coast: { name: 'Along the coast', text: 'Fast. You arrive first and choose the crossing.' },
      inland: { name: 'Inland, at your ease', text: 'Fresh, but the satraps arrive first and hold the bank.' },
      night: { name: 'A night march', text: 'You arrive first, worn out, in the morning mist.' },
      steady: { name: 'At a steady pace', text: 'Your men arrive fresh, and the enemy is ready for you.' },
      forced: { name: 'A forced march', text: 'You arrive first, before they have formed, and tired.' },
    },
    holders: { greeks: 'GREEK', persia: 'PERSIAN', rome: 'ROMAN', carthage: 'CARTHAGINIAN', india: 'INDIAN', arabia: 'ARABIAN' },
    groundNames: { bank: 'the steep bank', fords: 'three fords', mist: 'mist on the river' },
    cities: { pella: 'Pella', aegae: 'Aegae', larissa: 'Larissa', amphipolis: 'Amphipolis', athens: 'Athens', thebes: 'Thebes', sardis: 'Sardis', tyre: 'Tyre', memphis: 'Memphis', babylon: 'Babylon', persepolis: 'Persepolis', maracanda: 'Maracanda', taxila: 'Taxila', rome: 'Rome', carthage: 'Carthage', gerrha: 'Gerrha' },
    // the map's cards (setup only; what really happened is told in each battle's debrief)
    nodes: {
      pella: 'Your capital: treasury, recruits, and your mother’s intrigues.',
      aegae: 'The old royal seat, where the kings of Macedon are buried.',
      larissa: 'Thessaly’s horse country.',
      amphipolis: 'The gold and timber of Thrace, and its javelinmen.',
      athens: 'Once the greatest city in Greece, and it has not forgotten.',
      thebes: 'Its hoplites beat Sparta within living memory.',
      sardis: 'The old capital of Lydia, and a Persian treasury.',
      tyre: 'An island city behind walls.',
      memphis: 'Egypt has no love for its Persian masters.',
      babylon: 'The greatest city in the world.',
      persepolis: 'The ceremonial heart of the Persian kings.',
      maracanda: 'The great oasis city of Sogdiana, on the road to the steppe.',
      taxila: 'A rich Indian city between the Indus and the Hydaspes.',
      gerrha: 'A trading city of the Arabian coast, rich in incense.',
      persianGate: 'A narrow pass on the road to Persepolis, walled across.',
      jaxartes: 'The river at the edge of the empire. Beyond it, the Scythians.',
      chaeronea: 'Athens and Thebes have joined against your father.',
      granicus: 'The satraps of Asia Minor wait behind a river with steep banks.',
      issus: 'The Great King himself, on a narrow plain between the mountains and the sea.',
      gaugamela: 'The Great King’s whole army, on a plain levelled for his chariots.',
      hydaspes: 'King Porus, his elephants, and a river in flood.',
      rome: 'History never took him west. Here a small, stubborn republic is rising in Italy.',
      carthage: 'The richest city in the west, with a fleet to match.',
      arabia: 'He was planning this campaign when he died. You might live long enough to fight it.',
    },
    epithets: {
      lord: { name: 'Lord of the World', why: 'earned by holding every land on the map at once' },
      great: { name: 'the Great', why: 'earned by holding Babylon and Persepolis' },
      western: { name: 'the Western', why: 'earned by beating Rome and Carthage' },
      unconquered: { name: 'the Unconquered', why: 'earned by never losing a battle' },
      swift: { name: 'the Swift', why: 'earned by winning the Granicus by the age of twenty' },
      fox: { name: 'the Fox', why: 'earned by springing an ambush' },
      patient: { name: 'the Patient', why: 'earned by preparing four years before you struck' },
      bold: { name: 'the Bold', why: 'earned within a hair of death' },
      young: { name: 'the Young', why: 'earned by falling before you were twenty-five' },
      unlucky: { name: 'the Unlucky', why: 'earned by losing two battles' },
      macedonian: { name: 'the Macedonian', why: 'the name every king of Macedon is owed' },
    },
    deeds: { heldTheLine: 'for winning without a unit breaking', ambush: 'for springing an ambush', fell: 'for falling in battle' },
    // the real Alexander, for the legacy screen (no battle's outcome is told here that its debrief has not)
    real: { name: 'THE REAL ALEXANDER', text: 'Died at Babylon in 323 BC, aged 32. His empire ran from Greece to the Indus.', regions: ['Macedon', 'Thessaly', 'Thrace', 'Greece', 'Asia Minor', 'Phoenicia', 'Egypt', 'Mesopotamia', 'Persia', 'Sogdiana', 'India'] },
    notBuilt: 'The rest of the world is not built yet: it waits for you.',
    places: { issus: 'Issus', tyre: 'Tyre', gaugamela: 'Gaugamela', persianGate: 'The Persian Gate', jaxartes: 'The Jaxartes', hydaspes: 'The Hydaspes', rome: 'Rome', carthage: 'Carthage', arabia: 'Arabia' },
    // a season's news; {city}, {battle}, {unit}, {route} and {doctrine} are filled in
    report: {
      march: 'You march on {battle}: {route}.', raised: '{city} raised {unit}.', dismissed: '{unit} went home.', drilled: 'Your army learned the {doctrine}.',
      scouted: 'Your scouts have seen {battle}.', rested: 'Your army rested and is back to strength.', healed: 'A wound has healed.',
      garrisoned: 'A garrison holds {city}.', recalled: 'Your garrisons rejoined the army.', revolt: '{city} rose against you.', took: '{city} is yours.',
      lostCity: '{city} went back to its old masters.', lostBattle: 'You were beaten at {battle} and wounded. A year is lost.', won: 'You won at {battle}.',
      learned: 'In the fighting your men learned the {doctrine}.', fell: 'You fell at {battle}.', old: 'You have reached fifty.', complete: 'You have fought every battle history has built so far.',
    },
  },
  // Great captains not built yet, shown so the shelf has a direction (setup only, never outcomes)
  comingSoon: [
    { name: 'Alesia', year: '52 BC', you: 'Caesar', note: 'A siege facing two ways' },
  ],
  battles: {
    cannae: {
      teaser: 'The largest army Rome has ever raised, drawn up on a dusty plain by the Aufidus. You are outnumbered almost two to one.', title: 'Cannae', short: 'CANNAE · 216 BC', year: '216 BC', date: '2 August 216 BC', you: 'Hannibal', against: 'Varro & Paullus',
      sides: { carthage: 'Carthage', rome: 'Rome' }, palette: null, unscouted: ['acav'],
      chips: [['Wind toward Rome', 'cool'], ['Morning sun, side-on', 'cool'], ['Dry, dusty plain', 'earth']],
      scout: 'Deep legions in the center, weak horse by the river. Their right is <b>unscouted</b>.',
      deployTip: 'Drag units anywhere in the blue zone. Behind the hill is dead ground for an ambush.',
      chapter: [
        { dark: true, kicker: 'HANNIBAL’S WAR · CHAPTER III', title: 'Rome Runs Out of Patience', body: 'Since he came down from the Alps, Hannibal has marched the length of Italy. For months the dictator Fabius Maximus has refused to give battle and shadowed him from the hills. They call him the Delayer.', after: 'By summer 216 BC, Rome is done waiting. Two new consuls, Varro and Paullus, march out with the largest army the Republic has ever raised.' },
        { kicker: 'APULIA · DAWN, 2 AUGUST 216 BC', title: 'The Morning of Cannae', body: 'Rome’s two consuls share command of the army, a day each. For days Aemilius Paullus has held back. But the command turns with the sun.', quote: '“Next day it was Terentius’ turn to take the command.”', source: 'POLYBIUS 3.113', after: 'Gaius Terentius Varro wants his battle. His legions are crossing the Aufidus now.', cards: [['ROME', '“about eighty thousand foot and rather more than six thousand horse”', 'POLYBIUS 3.113'], ['CARTHAGE', 'Some 40,000 foot and 10,000 horse, far from home', '']], aside: { lead: 'The officer Gisco marvels at the size of the Roman host. Hannibal answers:', quote: '“…in all this multitude there is no one who is called Gisco.”', after: 'The laughter spreads through the ranks.', source: 'PLUTARCH, FABIUS 15' } },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Open, dusty plain. The river on one flank, a hill to the east. A hot wind, the Vulturnus, is rising behind you and will blow dust into Roman faces. The Romans have stacked their legions deep in the center.', question: { q: 'Your center is Gauls and Spaniards, facing the deepest Roman legions. What should it do?', options: ['Hold its ground at all costs', 'Give ground slowly, bending back, while your wings close in', 'Charge first, before the legions are ready'], answer: 1, why: 'A center that gives ground slowly keeps fighting and draws the legions deeper, while your cavalry and Africans close round them. A center that breaks opens your own army.' } },
      ],
      debrief: [{ cannae: true }, { kicker: 'WHY IT MATTERED', title: 'Fourteen more years', body: 'Rome never asked for peace. Its allies in the south began to go over to Hannibal, yet Rome raised new legions and went back to Fabius’s way of war. The war ground on for fourteen more years, to a final reckoning in Africa, at Zama.' }],
      dispatches: {},
    },

    trebia: {
      teaser: 'Winter in the Po valley. A Roman army must wade an icy river to reach you, and the ground between the camps hides a secret.', title: 'The Trebia', short: 'TREBIA · 218 BC', year: '218 BC', date: 'December 218 BC', you: 'Hannibal', against: 'Sempronius',
      sides: { carthage: 'Carthage', rome: 'Rome' }, palette: null,
      chips: [['Snow and sleet', 'cool'], ['An icy river between you', 'cool'], ['A hidden watercourse', 'earth']],
      scout: 'The Romans are on the far bank. To reach you they must wade the Trebia, breast-high, in the snow. An overgrown watercourse runs across the plain on your side.',
      deployTip: 'Drag units anywhere in the blue zone. Mago’s band waits hidden in the watercourse.',
      chapter: [
        { dark: true, kicker: 'HANNIBAL’S WAR · CHAPTER I', title: 'The Oath', body: 'Carthage, 237 BC. Hamilcar Barca is about to march for Spain. At the altar he lays his nine-year-old son’s hand on the sacrifice and makes him swear.', quote: '“…never to be the friend of the Romans.”', source: 'POLYBIUS 3.11 · as told by Hannibal himself', after: 'The boy’s name is Hannibal. Nineteen years later he leads an army out of Spain to carry the war into Italy itself.' },
        { dark: true, kicker: 'CHAPTER I · OVER THE ALPS', title: 'Into Italy', body: '218 BC. Over the Pyrenees, across the Rhône, and through the Alps as the first snows fall. Cold, rockfalls and mountain tribes cost him a huge part of his army. He comes down into the Po valley with an exhausted force, his elephants, and one hope: that the Gauls of northern Italy will join him against Rome.', after: 'Rome rushes the consul Tiberius Sempronius north from Sicily. By December his army is camped across the river Trebia from Hannibal’s.' },
        { kicker: 'THE SOURCES SAY', title: 'A cold morning', body: 'Hannibal studied the ground between the two camps. He found a watercourse with overgrown banks on a flat, open plain, and the night before he hid his brother Mago there with picked men.', quote: '“a thousand horse and as many foot”', source: 'POLYBIUS 3.71', after: 'At dawn his Numidian horsemen rode across the river to provoke the Romans. Sempronius was eager for battle and sent his whole army after them.', cards: [['THE DAY', '“the day exceedingly cold and snowy”', 'POLYBIUS 3.72'], ['THE ROMANS', '“the water was breast-high”', 'POLYBIUS 3.72']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Men who wade icy water arrive tired, and tired men hit softer and break sooner. Your elephants are terrifying, but if they panic they trample anyone in their way, your own men included. Mago stays hidden until he moves or the enemy comes close.', question: { q: 'Polybius says the Romans waded the river before they had eaten. What does that mean on your battlefield?', options: ['They arrive fresh and eager, so strike first on their side of the river', 'They arrive tired: let them come to you on your bank', 'It changes nothing; numbers decide'], answer: 1, why: 'Every Roman unit starts the battle tired, and wading the Trebia tires them more. Make them cross, then fight them on your side.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'The trap in the watercourse', body: 'Hannibal’s cavalry and elephants routed the Roman wings. Then Mago’s men burst out of the watercourse into the Roman rear. Caught front and back, most of the army was cut down near the river. But the Roman center did something remarkable: it fought straight through the Carthaginian line.', quote: '“not less than ten thousand in number”', source: 'POLYBIUS 3.74 · the Romans who broke through and reached Placentia' },
        { kicker: 'THE COST', title: 'Winter’s toll', body: 'Most of Hannibal’s losses fell on his new Gaulish allies. Then the cold did what the Romans could not.', quote: '“all the elephants perished except one”', source: 'POLYBIUS 3.74', after: 'Historians debate how many elephants survived the Alps to fight here.' },
        { kicker: 'WHY IT MATTERED', title: 'Italy opens', body: 'Sempronius reported the defeat as if the weather had cost him the day. The Gauls of the Po valley now flocked to Hannibal. In spring he would cross the Apennines toward Etruria, and a new consul, Gaius Flaminius, would march out to stop him.' },
      ],
      dispatches: {
        start: { title: 'The river', quote: '“the infantry had great difficulty in crossing, as the water was breast-high”', source: 'POLYBIUS 3.72', note: 'In the game: units in the river move slowly and tire fast. The Romans start the battle tired.' },
        contact: { title: 'The lines meet', text: 'Cold, hungry legionaries close with your line. Hold them on your bank.', source: 'after POLYBIUS 3.73' },
        ambush: { title: 'Mago', text: 'The watercourse comes alive. Mago’s men are in the Roman rear before anyone sees them coming.', source: 'after POLYBIUS 3.74' },
        trampled: { title: 'The elephants panic', text: 'Wounded and terrified, the elephants turn back and trample whatever is in their way. Your own men too.' },
      },
    },

    trasimene: {
      teaser: 'A road between the hills and a lake, a morning of thick mist, and a consul in a hurry.', title: 'Lake Trasimene', short: 'TRASIMENE · 217 BC', year: '217 BC', date: 'June 217 BC', you: 'Hannibal', against: 'Flaminius',
      sides: { carthage: 'Carthage', rome: 'Rome' }, palette: null,
      chips: [['Morning mist', 'cool'], ['Hills above a lake shore', 'earth'], ['They are marching in column', 'warm']],
      scout: 'A narrow road runs between the hills and the lake. The Roman column will march along it in the mist, not expecting you. Your whole army waits on the slopes above.',
      deployTip: 'Place units anywhere on the hills; they stay hidden until they move or the Romans blunder into them.',
      chapter: [
        { dark: true, kicker: 'HANNIBAL’S WAR · CHAPTER II', title: 'The New Consul', body: 'Spring, 217 BC. Rome elects Gaius Flaminius consul: a popular politician, bold, and certain that Hannibal must be brought to battle quickly. Hannibal marches south through the marshes of Etruria and past the Roman camp, burning the countryside to provoke him.', after: 'Flaminius follows. The road leads along the north shore of Lake Trasimene.' },
        { kicker: 'THE SOURCES SAY', title: 'The defile', body: 'Hannibal camped on the hill that closed the far end of the valley with his Spaniards and Africans. He hid his light troops under the hills along the valley, and took his cavalry and the Celts round to the hills near the entrance.', quote: '“It was an unusually misty morning”', source: 'POLYBIUS 3.84', after: 'Flaminius entered the valley at dawn without scouting ahead.', cards: [['ON THE HILLS', '“stationed them in an extended line under the hills”', 'POLYBIUS 3.83'], ['IN THE VALLEY', '“the condition of the atmosphere rendered it very difficult to see”', 'POLYBIUS 3.84']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'A column on the march is long and thin. Hit it in the side and you are striking its flank. In the mist the Romans only see your men when they are almost on top of them. But once the trap is sprung, any Roman who cannot see an enemy nearby will try to escape the way he came.', question: { q: 'The Roman column is entering the valley below you. When should you spring the trap?', options: ['At once, while the first Romans are still at the entrance', 'When the column is deep in the defile, and your cavalry can close the way back', 'Never: wait on the hills until they attack you'], answer: 1, why: 'Strike too early and most of the column simply turns round and leaves. Wait until it is strung out along the shore, then close the entrance behind it.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Massacre in the mist', body: 'Hannibal gave the signal to every part of his army at once. The Romans, still in marching order, were attacked from front, rear and the hills at their side before they could form a line. Many were driven into the lake. The consul himself was cut down.', quote: '“So there fell in the valley about fifteen thousand of the Romans”', source: 'POLYBIUS 3.84' },
        { kicker: 'THE ONES WHO GOT OUT', title: 'Six thousand', body: 'About six thousand men at the head of the column fought their way forward through the enemy in front of them and out of the valley. They took refuge in a village. The next day, surrounded, they surrendered.', source: 'after POLYBIUS 3.84', after: 'Hannibal’s own loss was about 1,500, most of them Celts (Polybius 3.85). Historians still debate exactly where along the shore the ambush happened.' },
        { kicker: 'WHY IT MATTERED', title: 'Rome changes course', body: 'Rome appointed a dictator, Quintus Fabius Maximus. He refused to give battle and shadowed Hannibal for months. They called him Cunctator, the Delayer. By summer 216 BC, Rome had run out of patience with waiting.' },
      ],
      dispatches: {
        start: { title: 'The mist', quote: '“It was an unusually misty morning”', source: 'POLYBIUS 3.84', note: 'In the game: the Romans see your hidden units only when they are very close. Wait for the column to enter the valley.' },
        caught: { title: 'The signal', text: 'The trap is sprung. All along the shore the Romans turn toward the hills, still in marching order.', source: 'after POLYBIUS 3.84' },
        escaped: { title: 'They are getting away', text: 'Romans are slipping out of the valley. Close the way they came!' },
        contact: { title: 'In the column', text: 'Men who cannot see the enemy cannot form a line. Strike them in the side.' },
      },
    },

    zama: {
      teaser: 'Recalled to Africa after fifteen years in Italy, you face a Roman general who has studied every battle you fought.', title: 'Zama', short: 'ZAMA · 202 BC', year: '202 BC', date: '202 BC', you: 'Hannibal', against: 'Scipio',
      sides: { carthage: 'Carthage', rome: 'Rome' }, palette: null,
      chips: [['Eighty elephants', 'cool'], ['Three lines of infantry', 'cool'], ['Their horse is stronger', 'warm']],
      scout: 'Scipio has drawn up his maniples with lanes left open between them. His Numidian ally Masinissa brings more horsemen than you have.',
      deployTip: 'Drag units anywhere in the blue zone. Your veterans stand behind the other two lines.',
      chapter: [
        { dark: true, kicker: 'HANNIBAL’S WAR · CHAPTER IV', title: 'Recalled', body: 'For fifteen years Hannibal has fought in Italy. Rome never asked for peace. Now a young Roman general, Publius Cornelius Scipio, has carried the war to Africa, and Carthage calls Hannibal home to save the city.', after: 'Scipio learned his trade fighting Hannibal’s brothers in Spain. He has studied the man he is about to face.' },
        { kicker: 'THE SOURCES SAY', title: 'Two plans', body: 'Hannibal put his elephants in front, then three lines of infantry: mercenaries, then Libyans and Carthaginians, and last the veterans who had come back with him from Italy. Scipio drew up his maniples with gaps between them, because of the elephants, and put his cavalry on both wings: Laelius with the Italian horse and Masinissa with his Numidians.', quote: '“his elephants, of which he had over eighty”', source: 'POLYBIUS 15.11', cards: [['SCIPIO', '“with certain intervals between the maniples”', 'POLYBIUS 15.9'], ['HANNIBAL', '“last of all the troops he had brought over from Italy”', 'POLYBIUS 15.11']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Elephants that charge into those open lanes do far less harm, and frightened elephants turn and trample your own men. The Roman cavalry is stronger than yours. If it chases your horsemen off the field, watch for it coming back.', question: { q: 'Scipio has left lanes between his maniples. What will your elephants find?', options: ['A solid wall to smash through', 'Open lanes they can be driven down, doing little harm', 'Nothing different from any other battle'], answer: 1, why: 'Against infantry that opens lanes, elephants do less than half their usual damage. Use them, but don’t count on them, and keep them away from your own lines if they panic.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'The elephants turn', body: 'Trumpets and bugles sounded on every side. Some elephants panicked and stampeded back into Hannibal’s own Numidians, and Masinissa charged at the same moment. Laelius used the confusion to rout the Carthaginian horse on the other wing.', quote: '“some of the animals took fright and at once turned tail”', source: 'POLYBIUS 15.12' },
        { kicker: 'THE LAST LINE', title: 'The cavalry returns', body: 'The infantry fight was long and close, and Hannibal’s veterans held. Then the Roman and Numidian horsemen came back from their pursuit and fell on Hannibal’s rear.', quote: '“arrived providentially at the proper moment”', source: 'POLYBIUS 15.14', after: 'Polybius gives Carthage’s loss as twenty thousand killed and nearly as many taken prisoner, against more than fifteen hundred Romans (15.14).' },
        { kicker: 'WHY IT MATTERED', title: 'The end of the war', body: 'Carthage made peace on Rome’s terms. Hannibal had lost the war, but historians still argue whether anyone could have won it with the army he had left. The man who beat him had learned from Cannae.' },
      ],
      dispatches: {
        start: { title: 'The elephants', quote: '“his elephants, of which he had over eighty”', source: 'POLYBIUS 15.11', note: 'In the game: against the open Roman lanes, elephants do less than half their usual damage. Panicked elephants trample both sides.' },
        trampled: { title: 'The elephants panic', text: 'Wounded and terrified, elephants are turning back into your own ranks.' },
        contact: { title: 'The lines meet', text: 'Mercenaries against hastati. Behind them, two more lines wait their turn.' },
      },
    },

    pharsalus: {
      teaser: 'Romans against Romans. Pompey has twice your men and far more horsemen. You have veterans, and an idea.', title: 'Pharsalus', short: 'PHARSALUS · 48 BC', year: '48 BC', date: 'August 48 BC', you: 'Caesar', against: 'Pompey',
      sides: { carthage: 'Caesar', rome: 'Pompey' }, palette: { carthage: 'rome', rome: 'senate' },
      chips: [['Outnumbered two to one', 'warm'], ['A stream guards the left', 'cool'], ['Their cavalry is massed', 'warm']],
      scout: 'Pompey’s right rests on a stream. On his left, the open side, he has massed all his cavalry, archers and slingers. His legions have been ordered to stand and receive your charge.',
      deployTip: 'Drag units anywhere in the blue zone. Your six-cohort fourth line waits hidden behind your cavalry.',
      chapter: [
        { dark: true, kicker: 'GREAT CAPTAINS · CAESAR', title: 'Romans against Romans', body: '49 BC. Gaius Julius Caesar, conqueror of Gaul, crosses the Rubicon with his army. Pompey the Great, Rome’s greatest living general, and most of the Senate flee to Greece to raise an army. A year and a half of war later, the two armies face each other on the plain near Pharsalus in Thessaly.', after: 'Pompey has the larger army, the Senate behind him, and far more cavalry. Caesar has veterans who have followed him through eight years in Gaul.' },
        { kicker: 'THE SOURCES SAY', title: 'Two lines of battle', body: 'Caesar describes Pompey’s line: a stream with difficult banks protecting his right, and on his left his whole cavalry with all his archers and slingers. Caesar saw what that cavalry was for. He took single cohorts from his third line and formed a fourth line behind his own horse.', quote: '“a total of twenty-two thousand men”', source: 'CAESAR, CIVIL WAR 3.89 · his own army', cards: [['POMPEY', '“forty-five thousand men”', 'CAESAR, CIVIL WAR 3.88'], ['POMPEY’S ORDER', '“to await Caesar’s attack without moving from their position”', 'CAESAR, CIVIL WAR 3.92']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Your fourth line is hidden behind your cavalry. Pompey’s horse will try to ride round your right. Infantry that strikes at the riders, as Caesar ordered, can break horsemen many times its number. Pompey’s legions will stand still at first. Your veterans hit harder and hold longer than his men.', question: { q: 'Pompey’s seven thousand horse will try to ride round your right. What did Caesar hide behind his own cavalry?', options: ['A screen of archers', 'Six cohorts as a fourth line, told to strike at the riders’ faces', 'Nothing: he trusted his cavalry'], answer: 1, why: 'Plutarch says Caesar told them not to throw their javelins but to thrust at the horsemen’s faces. In the game, your infantry shatters the morale of the cavalry it strikes.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'The fourth line', body: 'Pompey’s cavalry drove Caesar’s horse back and began to ride round his flank. Caesar gave the signal, and the six cohorts charged.', quote: '“not one of them stood his ground”', source: 'CAESAR, CIVIL WAR 3.93', after: 'Plutarch says they aimed at the riders’ eyes and faces, as Caesar had told them (Caesar 45). The cohorts went on round Pompey’s left wing, and Caesar sent in his fresh third line.' },
        { kicker: 'THE COST', title: 'Caesar’s count', body: 'Caesar’s own account gives his loss as no more than two hundred men from the ranks, but about thirty centurions. Of Pompey’s army, about fifteen thousand fell and more than twenty-four thousand surrendered (Civil War 3.99).', after: 'Historians treat Caesar’s numbers with caution: he was writing his own story.' },
        { kicker: 'WHY IT MATTERED', title: 'The end of the Republic', body: 'Pompey fled to Egypt, where he was murdered. Caesar became master of the Roman world. Four years later he was named dictator for life. Weeks after that, he was dead.' },
      ],
      dispatches: {
        start: { title: 'Pompey’s order', quote: '“to await Caesar’s attack without moving from their position”', source: 'CAESAR, CIVIL WAR 3.92', note: 'In the game: Pompey’s legions stand still at first. His cavalry will not.' },
        ambush: { title: 'The fourth line', text: 'The hidden cohorts charge. Caesar has told them to strike at the riders’ faces.', source: 'after PLUTARCH, CAESAR 45' },
        contact: { title: 'The lines meet', text: 'Caesar’s veterans close with Pompey’s waiting legions.' },
      },
    },

    // ===== Alexander's Wars (History) =====
    // These eight are also Mythical General's Macedon battles (mythical: true), reached from a life or a
    // ?play= preview; their History chapters are read before you fight, like Hannibal's War.
    // Quotations: Arrian (E. J. Chinnock, 1884), Plutarch (Loeb, B. Perrin), Diodorus (W. S. Davis, 1912).
    chaeronea: {
      teaser: 'Athens and Thebes have joined against your father. You are eighteen, and the left wing is yours.', title: 'Chaeronea', short: 'CHAERONEA · 338 BC', year: '338 BC', date: 'August 338 BC', you: 'Alexander', general: 'Alexander', against: 'Athens & Thebes',
      sides: { carthage: 'Macedon', rome: 'The Greeks' }, palette: null, mythical: true, go: 'To the plain',
      setting: 'Athens and Thebes stand together across the plain, the Cephisus on one side and the town’s heights on the other.',
      inHistory: { text: 'Philip gave his eighteen-year-old son one wing, with his most experienced generals beside him, and led the other himself.', source: 'DIODORUS 16.86' },
      stakes: { win: 'Greece follows Macedon', lose: 'wounded, a year lost from your life' },
      chips: [['The Cephisus on your left', 'cool'], ['Pikes against hoplites', 'earth'], ['Slingers on the heights', 'warm']],
      scout: 'The Thebans hold the river end of the Greek line, the <b>Sacred Band</b> at its very edge. The Athenians stand under the town’s heights, with slingers above them. Javelinmen screen the Greek centre.',
      deployTip: 'Drag units anywhere in the blue zone. The grove by the river hides horsemen. Missile troops shoot only when they stand still, with a clear line.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER I', title: 'The King’s Son', body: 'Macedon. Nobody at King Philip’s court can ride the great black horse Bucephalas. Philip’s son asks for a try, turns the horse toward the sun so it cannot see its own shadow, and rides it away.', quote: '“My son, seek thee out a kingdom equal to thyself; Macedonia has not room for thee.”', source: 'PHILIP · PLUTARCH, ALEXANDER 6.5', after: 'By 338 BC the boy, Alexander, is eighteen, and Macedon is the strongest power in Greece. Athens and Thebes, old rivals, have joined to stop it.' },
        { kicker: 'BOEOTIA · AUGUST 338 BC', title: 'Two armies at Chaeronea', body: 'The Greek allies drew up on the plain below Chaeronea, between the river Cephisus and the town’s heights. Diodorus says Philip gave his son command of one wing, with his most experienced generals beside him, and led the other wing himself.', quote: '“about thirty thousand foot and two thousand horse”', source: 'DIODORUS 16.85 · Philip’s army', after: 'At the river end of the Greek line stood the Thebans, and at its very edge the Sacred Band: three hundred picked men (Plutarch, Pelopidas 18).', cards: [['MACEDON', 'Philip’s veterans: the pike phalanx, the Companion cavalry, and his son on one wing', 'after DIODORUS 16.86'], ['THE GREEKS', 'Athenians under the heights, Thebans by the river, javelinmen in front', '']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Your pike phalanx holds any front, but it turns slowly and breaks from the flank. A hoplite’s shield covers the man on his left: strike a hoplite line from behind and the whole line feels it. Slingers and javelinmen shoot only when they stand still with a clear line, and fall back from spears. The grove by the river is invented scenery; it hides horsemen.', question: { q: 'Your phalanx faces a line of hoplites as long as your own. Where should the decisive blow come from?', options: ['The phalanx, charging straight ahead', 'The phalanx pins them in front while horse strikes a flank or the rear', 'Your slingers and javelinmen, from a distance'], answer: 1, why: 'Pikes are a wall, not a hammer. Let them hold the hoplites where they stand, and send the blow where a hoplite line cannot turn.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'The Sacred Band', body: 'Diodorus says Philip gave his son one wing, with his most experienced generals beside him, and led the other himself. Alexander broke the Greek line where the Thebans stood, while Philip drove back the Athenians in front of him.', quote: '“the first to break the ranks of the Sacred Band of the Thebans”', source: 'PLUTARCH, ALEXANDER 9.2 · as it is said', after: 'Polyaenus says Philip gave ground on purpose to draw the Athenians on (4.2.2). Historians still debate whether Alexander led cavalry or infantry that day.' },
        { kicker: 'THE COST', title: 'The three hundred', body: 'Diodorus counts more than a thousand Athenians killed and two thousand taken (16.86). Plutarch tells how Philip, walking the field, found the Sacred Band lying where they had faced his phalanx.', quote: '“Perish miserably they who think that these men did or suffered aught disgraceful.”', source: 'PHILIP · PLUTARCH, PELOPIDAS 18.5', after: 'In Plutarch’s own day an old oak by the Cephisus was still called Alexander’s oak, where he had pitched his tent (Alexander 9.2). The grove on your map is invented.' },
        { kicker: 'WHY IT MATTERED', title: 'Greece is Macedon’s', body: 'The Greek cities would never again face Macedon as equals. Two years later Philip was dead, and his son was king, with an army that had learned to win together.' },
      ],
      dispatches: {
        start: { title: 'Two armies', quote: '“about thirty thousand foot and two thousand horse”', source: 'DIODORUS 16.85 · your father’s army', note: 'In the game: pikes hold any front but turn slowly and break from the flank. Missile troops shoot when halted, out of contact, with a clear line, and fall back from spears.' },
        contact: { title: 'The Athenians come on', quote: '“We will pursue them to the heart of Macedonia.”', source: 'STRATOCLES, ATHENIAN GENERAL · POLYAENUS 4.2.2' },
        rear: { title: 'Into their rear', text: 'Horsemen are behind the hoplites. A hoplite’s shield covers the man to his left; struck from behind, the whole line feels it.' },
        romanRout: { title: 'A Greek line breaks', text: 'Men who lose their place in the line lose everything. The gap runs along the ranks like a tear in cloth.' },
        ourRout: { title: 'Your line is giving way', text: 'Your men are breaking. Ride to them, select the wavering unit and Rally to the Standard before the gap spreads.' },
        rally: { title: 'The king’s son', text: 'You ride into their ranks. Men who see you among them stop looking over their shoulders.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
        ambush: { title: 'From the grove', text: 'They waited among the trees by the river. Now they are in the enemy’s flank before he knows they are there.' },
      },
    },

    // The satraps' army on the Granicus: Arrian 1.13–16, Plutarch, Alexander 16 (Mythical General mode)
    granicus: {
      teaser: 'The satraps of Asia Minor wait for you behind a river with steep banks.', title: 'The Granicus', short: 'THE GRANICUS · 334 BC', year: '334 BC', date: 'May 334 BC', you: 'Alexander', general: 'Alexander', against: 'The satraps',
      sides: { carthage: 'Macedon', rome: 'Persia' }, palette: { rome: 'senate' }, mythical: true, go: 'Into the river',
      setting: 'The satraps hold the far bank of a fast river, their horsemen along the top of a steep slope, Greek mercenaries on the rise behind.',
      inHistory: { text: 'Parmenio urged him to camp and cross at dawn. Alexander led his horsemen into the river at once, late in the day as it was.', source: 'ARRIAN 1.13 · PLUTARCH, ALEXANDER 16.2' },
      stakes: { win: 'Asia Minor lies open', lose: 'wounded, a year lost from your life' },
      chips: [['A river between the armies', 'cool'], ['Horsemen on the high bank', 'warm'], ['Mercenaries held back', 'earth']],
      unscoutedInLife: ['horseL', 'mercsR', 'mercsL'], // what you do not see unless a season was spent scouting
      scout: 'Persian horse lines the far bank in one long rank, densest on their left; Arrian puts it at about twenty thousand (1.14.4). Their Greek mercenaries stand on the rise behind.',
      grounds: {
        bank: 'They arrived first: the horse waits at the very edge of the bank. Below it the water is deep. One ford, on your far left.',
        fords: 'You arrived first and chose the crossing: three fords with firm footing. The satraps are still forming on the rise.',
        mist: 'You marched through the night. Mist lies on the river: men inside it cannot be seen until the enemy is close. Missiles fall short in it.',
      },
      deployTip: 'Drag units anywhere in the blue zone. Men in deep water or on the steep bank fight badly, and pikes lose their hedge there; the fords are firm. Archers can shoot across the river.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER II', title: 'Into Asia', body: 'In 336 BC Philip is murdered at Aegae, and his twenty-year-old son is king. Two years later Alexander crosses the Hellespont into Asia with his father’s army, to make war on the Persian Empire.', after: 'The satraps of Asia Minor do not wait for the Great King. They gather their horse on the river Granicus, across his road.' },
        { kicker: 'THE GRANICUS · MAY 334 BC', title: 'A river with steep banks', body: 'Arrian says the satraps lined the far bank with their horse in a long front, and set their Greek mercenaries on the rise behind. The old general Parmenio urged Alexander to camp for the night and cross at dawn.', quote: '“these banks are steep and in some places abrupt”', source: 'PARMENIO · ARRIAN 1.13', after: 'Plutarch has Alexander answer that the Hellespont would blush for shame if, having crossed it, he feared this little river (Alexander 16). Diodorus tells the day differently; the debrief says how.', cards: [['PERSIA', '“The Persian cavalry were about 20,000 in number”', 'ARRIAN 1.14'], ['THE MERCENARIES', 'Greek foot in Persian pay, “a little short of the same number”', 'ARRIAN 1.14']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Deep water and the steep bank slow and tire men, and men fighting there hit softer and fall faster. Pikes lose their hedge on the slope. The ford on your far left is firm ground. Your archers can shoot across the river.', question: { q: 'The Persian horse waits along the top of the bank. How should your army get up it?', options: ['Straight up the steepest bank, all along the line at once', 'Arrows on the bank first, then up where the footing is firm, with horsemen beside the foot', 'Wait on your side until they come down to you'], answer: 1, why: 'Men climbing a steep bank fight at a disadvantage, and pikes lose their hedge there. Soften the bank, cross where it is firm, and reach the top in order. The satraps have no reason to come down.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Into the river', body: 'Arrian says Alexander sent lancers and one squadron of Companions in first, then followed with the right wing, angling against the current so his line came out of the water in order. The first men up the bank were met from above.', quote: '“casting javelins into the river from their commanding position on the bank”', source: 'ARRIAN 1.15.1', after: 'Once the fight reached the top of the bank, the Companions’ lances told against the Persian horse. Diodorus has Alexander cross unopposed at dawn instead (17.19); historians still argue which account to trust.' },
        { kicker: 'BLACK CLEITUS', title: 'A blow from behind', body: 'In the press Alexander was struck on the helmet. As the satrap Spithridates raised his sword behind him, Cleitus, son of Dropidas, struck first.', quote: '“hitting him on the arm, cut it off, scimitar and all”', source: 'ARRIAN 1.15.8', after: 'Plutarch tells the same story with a battle-axe and a spear (Alexander 16). Six years later, at a banquet, Alexander killed Cleitus with his own hand.' },
        { kicker: 'WHY IT MATTERED', title: 'Asia Minor opens', body: 'The satraps’ horse broke; the Greek mercenaries, left standing on the rise, were surrounded and cut down. With no Persian army left in the west, the cities of Asia Minor began to open their gates; Sardis surrendered without a fight.' },
      ],
      dispatches: {
        start: { title: 'This brook', quote: '“the Hellespont would blush for shame”', source: 'ALEXANDER, ANSWERING PARMENIO · PLUTARCH, ALEXANDER 16.2', note: 'In the game: deep water and the steep bank slow and tire men, and men fighting there hit softer and fall faster; pikes lose their hedge. The fords are firm ground.' },
        contact: { title: 'Darts from above', quote: '“casting javelins into the river from their commanding position on the bank”', source: 'ARRIAN 1.15.1' },
        rear: { title: 'Behind the horsemen', text: 'Your men are behind the Persian line. Horsemen packed along a bank cannot wheel to meet them.' },
        romanRout: { title: 'A squadron breaks', text: 'Riders turn their horses away from the river. The gap they leave runs along the bank.' },
        ourRout: { title: 'Your line is giving way', text: 'Your men are breaking in the water. Ride to them, select the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You ride down into the river beside them. Men climbing the bank can see you behind them.' },
        danger: { title: 'In the press', text: 'You are in the fighting, and every satrap knows your helmet. If you fall, the army falls with you. Pull back.' },
        ambush: { title: 'Out of the mist', text: 'They crossed unseen. The satraps’ horse finds them on the bank before it knows where they came from.' },
      },
    },

    // Darius on the Pinarus: Arrian 2.7–12 (Mythical General mode)
    issus: {
      teaser: 'The Great King has come down to the coast behind you, and waits across a little river.', title: 'Issus', short: 'ISSUS · 333 BC', year: '333 BC', date: 'November 333 BC', you: 'Alexander', general: 'Alexander', against: 'Darius',
      sides: { carthage: 'Macedon', rome: 'Persia' }, palette: { rome: 'senate' }, mythical: true, go: 'Across the Pinarus',
      setting: 'A narrow plain between the sea and the mountains, the river Pinarus between the armies, and the Great King in the middle of his line.',
      inHistory: { text: 'Darius marched round behind Alexander and came down to the coast; Alexander turned back to meet him on the narrow plain.', source: 'ARRIAN 2.7–8' },
      stakes: { win: 'Phoenicia lies open', lose: 'wounded, a year lost from your life' },
      chips: [['The sea on your left', 'cool'], ['Stockades on the bank', 'warm'], ['Troops on the hill behind you', 'earth']],
      unscoutedInLife: ['horseSea', 'spur'],
      scout: 'Darius has set Greek mercenaries opposite your phalanx, Kardakes on either side, and massed his horse by the sea (Arrian 2.8). Light troops hold a spur of the mountain behind your right.',
      grounds: {
        steady: 'Where the bank is easy to climb, he has built stockades. The river can be waded anywhere else.',
        early: 'A forced march: you are here before the stockades are built and before his line is formed. Your men are tired.',
      },
      deployTip: 'Drag units anywhere in the blue zone. The stockaded bank is bad footing; the open river is not. Watch the hill behind your right.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER III', title: 'Behind You', body: 'Through 334 and 333 BC Alexander takes the coast of Asia Minor, city by city. Now the Great King himself, Darius III, has raised an army and marched west. Alexander goes south along the coast to meet him, and the two armies miss each other in the mountains.', quote: '“came without being noticed to the rear of Alexander”', source: 'DARIUS · ARRIAN 2.7', after: 'Alexander turns back. They meet on a narrow plain between the mountains and the sea, with the little river Pinarus between them.' },
        { kicker: 'CILICIA · NOVEMBER 333 BC', title: 'The Great King’s line', body: 'Arrian says Darius set his Greek mercenaries opposite the Macedonian phalanx, with Kardakes on either side, massed his horse by the sea, and sent troops onto a spur of the mountain behind Alexander’s right. Darius himself stood in the middle of his line, as Persian kings did.', quote: '“said to number about 600,000 fighting men”', source: 'ARRIAN 2.8 · the Great King’s army', after: 'Historians treat that number as far too high: the plain could not have held them.', cards: [['DARIUS', '“where it seemed more easy to ascend, he extended a stockade along it”', 'ARRIAN 2.10'], ['MACEDON', 'The phalanx in the centre, the Companions on the right, Parmenio and the Thessalians by the sea', 'after ARRIAN 2.8–9']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'The stockaded bank is bad footing; the rest of the river can be waded. Darius commands from behind his centre, and an army that sees its king leave the field loses heart all along the line. Watch the hill behind your right.', question: { q: 'The Great King stands in the middle of his line. Why does he matter to you?', options: ['Killing a king ends every war', 'His army looks to him: if he leaves the field, his whole line loses heart', 'He does not: fight the line and ignore him'], answer: 1, why: 'A Persian army is held together by its king. Break the troops near him, and see whether he stays.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Into the river at a run', body: 'Alexander led the right wing across the Pinarus at a run and broke the Persian left. In the centre the phalanx lost its line climbing the bank, and Darius’s Greek mercenaries drove into the gaps.', quote: '“attacked the Macedonians at the point where they saw their phalanx especially disordered”', source: 'ARRIAN 2.10', after: 'Then the victorious right wing turned in on the mercenaries’ flank.' },
        { kicker: 'THE GREAT KING', title: 'Darius flees', body: 'When his left gave way, Darius turned his chariot and fled, leaving his mother, his wife and his children in the camp. Alexander treated them as royalty.', source: 'after ARRIAN 2.11–12' },
        { kicker: 'WHY IT MATTERED', title: 'The coast lies open', body: 'With the Great King’s army gone, the road south along the Phoenician coast lay open, and Darius wrote to offer terms (Arrian 2.14).' },
      ],
      dispatches: {
        start: { title: 'The stockades', quote: '“where it seemed more easy to ascend, he extended a stockade along it”', source: 'ARRIAN 2.10 · Darius on the bank of the Pinarus', note: 'In the game: the stockaded bank is bad footing, and pikes lose their hedge on it. Darius commands from behind his centre.' },
        contact: { title: 'Into the river', quote: '“advanced first into the river with a run”', source: 'ARRIAN 2.10 · Alexander and the right wing' },
        rear: { title: 'Behind their line', text: 'Your men are behind the Persian line. Men packed deep by nations cannot turn to meet them.' },
        romanRout: { title: 'A Persian line breaks', text: 'The Kardakes give way, and the crowd behind them cannot stop them running.' },
        ourRout: { title: 'Your line is giving way', text: 'Your men are breaking at the river. Ride to them, select the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You ride into the water beside them. They see you, and they hold.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
        fled: { title: 'The Great King flees', text: 'His chariot turns away from the fighting. Men who see it go lose heart all along the line.' },
      },
    },

    // Darius's last army: Arrian 3.8–15 (Mythical General mode)
    gaugamela: {
      teaser: 'The Great King’s whole army, on a plain he has levelled for his chariots.', title: 'Gaugamela', short: 'GAUGAMELA · 331 BC', year: '331 BC', date: 'October 331 BC', you: 'Alexander', general: 'Alexander', against: 'Darius',
      sides: { carthage: 'Macedon', rome: 'Persia' }, palette: { rome: 'senate' }, mythical: true, go: 'Onto the plain',
      setting: 'Open ground as far as the eye can see, levelled for chariots, and a Persian line far longer than yours.',
      inHistory: { text: 'Parmenio urged an attack by night. Alexander answered that he would not steal a victory.', source: 'ARRIAN 3.10' },
      stakes: { win: 'Babylon is yours', lose: 'wounded, a year lost from your life' },
      chips: [['Outflanked at both ends', 'warm'], ['Scythed chariots', 'warm'], ['Ground levelled flat', 'earth']],
      unscoutedInLife: ['bactrians', 'mazaeus'],
      scout: 'Scythed chariots in front of his line and about fifteen elephants; Bactrian and Scythian horse beyond your right, Mazaeus’s horse beyond your left (Arrian 3.8, 3.11). His line overlaps yours at both ends.',
      grounds: {
        steady: 'They have stood under arms all night, waiting for you.',
        early: 'A forced march: you arrive before his line is formed. Your men are tired.',
      },
      deployTip: 'Drag units anywhere in the blue zone. Javelinmen kill chariot drivers, and open ranks of foot let chariots through. Keep something back for horsemen who come round your flanks.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER V', title: 'The Whole Empire', body: 'Darius has offered terms and been refused. For two years he has gathered the strength of his empire, from Bactria to the borders of India. Alexander, master of Egypt, marches east across the Euphrates and the Tigris to find him.', quote: '“40,000 cavalry, 1,000,000 infantry, and 200 scythe-bearing chariots”', source: 'ARRIAN 3.8 · as it was reported', after: 'No historian believes those numbers. Every source agrees that the Persian line was far longer than Alexander’s.' },
        { kicker: 'NEAR ARBELA · OCTOBER 331 BC', title: 'A night under arms', body: 'Darius had the plain levelled so his chariots could run, and kept his army standing in its ranks all night for fear of a surprise attack. In Alexander’s camp, Parmenio urged an attack in the dark.', quote: '“it would be mean to steal a victory”', source: 'ALEXANDER, ANSWERING PARMENIO · ARRIAN 3.10', cards: [['PERSIA', 'Scythed chariots and about fifteen elephants in front; horse beyond both your wings', 'after ARRIAN 3.8, 3.11'], ['MACEDON', 'A second line behind the first, ready to face about if the enemy came round', 'after ARRIAN 3.12']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Chariots strike once and hard. Javelins kill their drivers, and open ranks of foot let them through. His line overlaps yours at both ends: keep something back for horsemen who come round your flanks. Beasts that panic trample both sides.', question: { q: 'The scythed chariots are coming at your line. What should your foot do?', options: ['Close up tight and brace for the blow', 'Javelins at the drivers, and open the ranks to let the rest through', 'Fall back behind the cavalry'], answer: 1, why: 'A chariot is dangerous only while it has a driver and something solid to hit. Javelins kill drivers; an open lane lets a team run on to men waiting behind.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'The chariots', body: 'The chariots charged first. The Agrianians and javelinmen met them with javelins and pulled drivers down; where they reached the line, the men stepped aside and let them through.', quote: '“The men stood apart and opened their ranks”', source: 'ARRIAN 3.13', after: 'Most of the chariots that got through were taken behind the line.' },
        { kicker: 'THE GAP', title: 'Straight at the king', body: 'As the Persian horse rode out to get round his right, a gap opened in their line. Alexander led the Companions through it, straight toward Darius, and Darius fled.', source: 'after ARRIAN 3.14' },
        { kicker: 'WHY IT MATTERED', title: 'The empire changes hands', body: 'Darius escaped into the mountains with what horse he could gather. Babylon opened its gates to the victor (Arrian 3.16).' },
      ],
      dispatches: {
        start: { title: 'The Great King’s army', quote: '“40,000 cavalry, 1,000,000 infantry, and 200 scythe-bearing chariots”', source: 'ARRIAN 3.8 · as it was reported, surely too many', note: 'In the game: chariots strike once and hard. Javelins kill their drivers, open ranks of foot let them through, and beasts that panic trample both sides.' },
        contact: { title: 'The chariots come on', quote: '“others they seized by the reins and pulled the drivers off”', source: 'ARRIAN 3.13 · the Agrianians and javelinmen' },
        rear: { title: 'Behind their line', text: 'Your men are behind the Persian line. A line this long cannot turn round quickly.' },
        romanRout: { title: 'A Persian line breaks', text: 'The gap runs along their line. The men beside it look over their shoulders.' },
        ourRout: { title: 'Your line is giving way', text: 'They are coming round you. Ride to the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You ride into their ranks. Men who see you among them stop looking over their shoulders.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
        trampled: { title: 'Runaway teams', text: 'Panicked horses drag their chariots back through the ranks, their own side’s included.' },
        fled: { title: 'The Great King flees', text: 'His chariot turns away from the fighting. Men who see it go lose heart all along the line.' },
      },
    },

    // King Porus on the Hydaspes: Arrian 5.9–19 (Mythical General mode)
    hydaspes: {
      teaser: 'King Porus, his elephants, and a river between you.', title: 'The Hydaspes', short: 'HYDASPES · 326 BC', year: '326 BC', date: 'Spring 326 BC', you: 'Alexander', general: 'Alexander', against: 'Porus',
      sides: { carthage: 'Macedon', rome: 'India' }, palette: { rome: 'senate' }, mythical: true, go: 'Against Porus',
      setting: 'A plain by the river, turned to clay by the rain. King Porus has his elephants out in front of his foot, with horse and chariots on both wings.',
      inHistory: { text: 'Porus held the far bank with his elephants. Night after night Alexander raised a clamour along the river, until Porus no longer marched to meet it; then he slipped across upstream.', source: 'ARRIAN 5.10–13' },
      stakes: { win: 'Taxila and the Indus are yours', lose: 'wounded, a year lost from your life' },
      chips: [['Elephants in front', 'warm'], ['Wet clay', 'earth'], ['The river on your left', 'cool']],
      unscoutedInLife: ['horseR', 'chariotsR'],
      scout: 'Elephants in front, each a plethrum from the next, and the foot in a second line behind them; horse on both wings with chariots before them (Arrian 5.15). The plain is clay after the rain.',
      grounds: {
        steady: 'Porus has drawn up his whole army to meet you.',
        early: 'A forced march: you catch him before his line is formed. Your men are tired.',
      },
      deployTip: 'Horses fear elephants: keep your cavalry away from them. Javelins and arrows bring the beasts down or drive them mad, and a panicked elephant tramples both sides. Chariots bog down in the clay.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER VIII', title: 'India', body: 'In 327 BC Alexander crosses the Hindu Kush into India. Taxiles, king of Taxila, joins him. Beyond the river Hydaspes, King Porus will not.', quote: '“his large troop of elephants lining the opposite bank”', source: 'PORUS · ARRIAN 5.9', after: 'It is spring 326 BC, the river is high, and the rains have come.' },
        { kicker: 'THE PUNJAB · SPRING 326 BC', title: 'Horses and elephants', body: 'Arrian says Alexander could not force the river in front of Porus: his horses would panic at the sight of the elephants. Night after night he raised a clamour along the bank as if to cross, until Porus no longer marched to meet it. Then he crossed upstream.', quote: '“when they looked across and saw the elephants they would become frantic”', source: 'ARRIAN 5.10 · the horses', after: 'The clay on your field is the rain’s work; the exact place of the battle is debated.', cards: [['PORUS', 'Elephants in front, each a plethrum from the next, foot behind, horse and chariots on the wings', 'after ARRIAN 5.15'], ['THE NIGHT', '“In the night a furious storm of rain occurred”', 'ARRIAN 5.12']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Horses fear elephants: keep your cavalry away from them. Javelins and arrows bring the beasts down or drive them mad, and a panicked elephant tramples both sides. Chariots bog down in the clay.', question: { q: 'Porus’s elephants stand in front of his whole line. Where do you strike first?', options: ['Straight at the elephants with your Companions', 'At the Indian horse on a wing, away from the elephants, with javelins ready for the beasts', 'At the elephants with the phalanx, pikes levelled'], answer: 1, why: 'Your horses will not face elephants. Beat the enemy horse where the beasts are not, and let missiles madden the elephants: frightened, they hurt their own side as much as yours.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Not at the elephants', body: 'Alexander would not attack the centre, where the elephants stood. He sent his horse archers and the Companions against the Indian horse on the left, and Coenus round the other wing to come up behind it.', quote: '“driven to the elephants, as to a friendly wall, for refuge”', source: 'ARRIAN 5.17 · the Indian horse', after: 'Javelins killed most of the drivers, and the beasts, hemmed in, hurt their own side as much as the enemy.' },
        { kicker: 'THE KING', title: 'Porus', body: 'Porus did not set his men an example of flight, as Darius had. He fought on while any body of Indians held together, and only turned his elephant away when he was wounded in the right shoulder. Asked how he wished to be treated, he answered:', quote: '“Treat me, Alexander, in a kingly way!”', source: 'ARRIAN 5.18–19' },
        { kicker: 'WHY IT MATTERED', title: 'The edge of the march', body: 'Alexander gave Porus back his kingdom and more. His army went on as far as the Hyphasis, and there refused to go further (Arrian 5.19, 5.25–29).' },
      ],
      dispatches: {
        start: { title: 'A wall of elephants', quote: '“each animal being not less than a plethrum apart”', source: 'ARRIAN 5.15 · Porus’s line', note: 'In the game: horses fear elephants. Javelins and arrows drive the beasts mad, and a panicked elephant tramples both sides. Chariots bog down in the wet clay.' },
        contact: { title: 'The drivers', quote: '“Most of the keepers of the elephants had been killed by the javelins”', source: 'ARRIAN 5.17' },
        rear: { title: 'Behind their line', text: 'Your horsemen are behind the Indian line. Men in a second line, behind their own elephants, cannot turn.' },
        romanRout: { title: 'The Indian line gives way', text: 'Men caught between your horse and their own beasts begin to run.' },
        ourRout: { title: 'Your men are giving way', text: 'The beasts are among them. Ride to the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You ride into their ranks among the elephants. They see you, and they hold.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
        trampled: { title: 'Panicked beasts', text: 'Wounded elephants turn and trample whatever is near them, their own side included.' },
      },
    },

    // The Scythians on the Jaxartes: Arrian 4.4 (Mythical General mode; the lancers are invented)
    jaxartes: {
      teaser: 'Scythian horsemen on the far bank, at the edge of the empire.', title: 'The Jaxartes', short: 'JAXARTES · 329 BC', year: '329 BC', date: 'Summer 329 BC', you: 'Alexander', general: 'Alexander', against: 'the Scythians',
      sides: { carthage: 'Macedon', rome: 'Scythians' }, palette: { rome: 'senate' }, mythical: true, go: 'Onto the steppe',
      setting: 'Open steppe, the river behind you, and horse archers who ride away from anything that charges them. The lancers waiting with their chief are invented for the game.',
      inHistory: { text: 'The Scythians gathered on the far bank. Alexander had skins made ready to cross on, and his engines shot at the horsemen riding along the bank.', source: 'ARRIAN 4.4' },
      stakes: { win: 'Sogdiana is yours', lose: 'wounded, a year lost from your life' },
      chips: [['Horse archers', 'warm'], ['The river behind you', 'cool'], ['Open steppe', 'earth']],
      unscoutedInLife: ['lancersW', 'lancersE'],
      scout: 'Horse archers spread across the steppe, with lancers and their chief behind them. They will not stand to be charged, and they have arrows to spare.',
      grounds: {
        steady: 'They have gathered on the steppe to meet you.',
        early: 'A forced march: you are across before most of them have come up. Your men are tired.',
      },
      deployTip: 'Horse archers ride away from anything that charges them, and shoot at men your archers do not cover. A volley checks them for a few moments: keep your horsemen close to your archers.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER VII', title: 'The Edge of the World', body: 'Darius is dead, killed in 330 BC by his own satraps as they fled. Alexander has followed his killers into Bactria and Sogdiana, the far north-east of the empire, and on the river Jaxartes he is founding a city.', after: 'Across the river, on the open steppe, the Scythians gather to see what he will do.' },
        { kicker: 'SOGDIANA · SUMMER 329 BC', title: 'Horsemen who will not stand', body: 'Arrian says Alexander had skins made ready to cross the river on, and set his engines on the bank to shoot at the Scythians riding along the far side. The first squadrons he sent across found an enemy who would not stand.', quote: '“riding round them in circles, wounded them”', source: 'ARRIAN 4.4 · the first squadrons across', after: 'The lancers waiting behind the horse archers, and their chief, are invented for the game.', cards: [['THE SCYTHIANS', 'Horse archers who ride away from anything that charges them, with arrows to spare', ''], ['YOUR ARMY', 'The Companions, archers, Agrianian javelinmen and other light troops', 'after ARRIAN 4.4']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Horse archers ride away from a charge, and pick on men your archers do not cover. A volley checks them for a few moments. Horsemen on their own cannot catch them.', question: { q: 'Your first squadrons are ridden round in circles and shot. What do you change?', options: ['Send more cavalry, faster', 'Mix archers and light troops in with the horse, so a volley checks them and the horse can close', 'Pull back across the river and leave them'], answer: 1, why: 'Cavalry alone chases and never catches. A volley stops horse archers for a moment, and horsemen close beside the archers can use that moment.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Riding in circles', body: 'Alexander sent a few squadrons out first. The Scythians rode round them in circles, shooting, and got away with ease. Then he mixed his archers, the Agrianians and other light troops among his horse, and charged.', quote: '“no longer able as before to wheel their cavalry force round in circles”', source: 'ARRIAN 4.4', after: 'Caught at last, the Scythians fled.' },
        { kicker: 'THE COST', title: 'Bad water', body: 'About a thousand Scythians fell, Satraces, one of their chiefs, among them, and a hundred and fifty were taken. Alexander had drunk bad water and fell ill.', source: 'after ARRIAN 4.4' },
        { kicker: 'WHY IT MATTERED', title: 'The edge of the world', body: 'The Jaxartes was the empire’s northern frontier. Alexander had founded a city on its bank, and the steppe peoples beyond it now knew what his army could do (Arrian 4.1–4).' },
      ],
      dispatches: {
        start: { title: 'Round in circles', quote: '“riding round them in circles, wounded them”', source: 'ARRIAN 4.4 · the first squadrons across', note: 'In the game: horse archers ride away from anything that charges them, and pick on men your archers do not cover. A volley checks them for a few moments; then your horsemen can catch them.' },
        contact: { title: 'Light troops among the horse', quote: '“Alexander mixed the archers, the Agrianians, and other light troops”', source: 'ARRIAN 4.4 · with the cavalry' },
        rear: { title: 'Behind them', text: 'Your horsemen are behind the Scythians. Men who cannot wheel away cannot fight back either.' },
        romanRout: { title: 'Caught', text: 'Horsemen caught by your cavalry turn and ride for the open steppe.' },
        ourRout: { title: 'Your men are giving way', text: 'The arrows are telling. Ride to the wavering unit and Rally to the Standard, or bring the archers to cover them.' },
        rally: { title: 'The king among them', text: 'You ride among them under the arrows. They see you, and they hold.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
      },
    },

    // The fall of Tyre: Arrian 2.16–24 (Mythical General mode; the assault by land is invented)
    tyre: {
      teaser: 'The island city would not let you in. Now its wall is breached.', title: 'Tyre', short: 'TYRE · 332 BC', year: '332 BC', date: 'Summer 332 BC', you: 'Alexander', general: 'Alexander', against: 'Tyre',
      sides: { carthage: 'Macedon', rome: 'Tyre' }, palette: { rome: 'senate' }, mythical: true, go: 'Into the breach',
      setting: 'The city wall, broken open at last, with the Tyrians massed behind it and slingers on the rampart. The real assault came from ships; here your mole has reached the wall and you go in by land.',
      inHistory: { text: 'Alexander wished to sacrifice to the Tyrian Heracles. The Tyrians would admit no Persian or Macedonian into their city, so he besieged it.', source: 'ARRIAN 2.16' },
      stakes: { win: 'Tyre and Egypt are yours', lose: 'wounded, a year lost from your life' },
      chips: [['One breach in the wall', 'warm'], ['Slingers on the rampart', 'warm'], ['Nobody climbs the wall', 'earth']],
      unscoutedInLife: ['mercs'],
      scout: 'Citizens line the rampart on both sides of the breach, with slingers at either end. A picked guard stands behind the gap, and mercenaries behind the guard.',
      grounds: {
        steady: 'The engines have opened one breach. The rest of the wall stands.',
        early: 'A forced march: a second breach by the harbour is still open, before the Tyrians can wall it up. Your men are tired.',
      },
      deployTip: 'Drag units anywhere in the blue zone. The breach is the only way in, and rubble is bad footing. Slingers on the rampart outrange your archers.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER IV', title: 'The Island City', body: 'After Issus the road south runs along the Phoenician coast, and its cities open their gates to Alexander. All but one. Tyre stands on an island off the shore, behind high walls, with a fleet of its own. Alexander asks to sacrifice to the Tyrian Heracles. The Tyrians answer with a decree:', quote: '“not to admit into the city any Persian or Macedonian”', source: 'ARRIAN 2.16', after: 'Alexander will not march on Egypt and leave a hostile harbour behind him. He lays siege to the island.' },
        { kicker: 'PHOENICIA · 332 BC', title: 'A road across the sea', body: 'To reach the walls, Alexander’s men built a causeway out from the mainland, under missiles from the walls and attacks from Tyrian ships. The siege lasted for months, and engines were brought up to batter the wall.', quote: '“he resolved to construct a mole from the mainland to the city”', source: 'ARRIAN 2.18', after: 'In the game your mole has reached the wall, the engines have opened a breach, and you go in by land. The real last assault came from the sea: the land attack is invented.', cards: [['THE BREACH', 'One gap in the wall. The rest stands, and nobody climbs a wall in this game.', ''], ['TYRE', 'Citizens on the rampart, slingers at either end, a picked guard behind the gap', '']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'The breach is the only way in, and rubble is bad footing. Slingers on the high rampart outrange your archers. Only a few men can fight in a narrow gap at once.', question: { q: 'Only a few men can fight in the breach at once. Who should go in first?', options: ['The whole army at once, to swamp them', 'Missiles first to thin the rampart, then your best foot, with the rest fed in behind', 'Your cavalry, to ride through before they can close the gap'], answer: 1, why: 'Packed in a gap, men cannot use their numbers, and horses are wasted on rubble. Thin the slingers, send your best men in first, and keep the rest coming behind them.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'From the ships', body: 'The last assault came from the sea. Engine-ships shook down a stretch of wall; when the breach was wide enough, other ships laid gangways onto it, and the hypaspists and Coenus’s brigade went up.', quote: '“Admetus was the first to mount the wall”', source: 'ARRIAN 2.23', after: 'He was killed there, but the men behind him took the wall.' },
        { kicker: 'THE CITY', title: 'Tyre falls', body: 'The Tyrians made a last stand by the chapel of Agenor. Those who fled into the temple of Heracles, the king Azemilcus among them, were spared; about thirty thousand others were sold as slaves.', source: 'after ARRIAN 2.24' },
        { kicker: 'WHY IT MATTERED', title: 'The road to Egypt', body: 'Persia’s fleet had lost its best harbour on the coast. After one more siege, at Gaza, Egypt opened its gates without a fight (Arrian 2.26–3.1).' },
      ],
      dispatches: {
        start: { title: 'The breach', quote: '“he shook down a large piece of the wall”', source: 'ARRIAN 2.23 · the engine-ships at work', note: 'In the game: nobody climbs a wall. The breach is the only way in, and rubble is bad footing. Slingers on the high rampart outrange your archers.' },
        contact: { title: 'Up into the breach', quote: '“the shield-bearing guards mounted valiantly along these upon the wall”', source: 'ARRIAN 2.23 · the hypaspists, on the gangways' },
        rear: { title: 'Behind them', text: 'Your men are behind the Tyrian line. Men packed along a wall have nowhere to turn.' },
        romanRout: { title: 'The defenders break', text: 'Men leave the rampart and run into the streets.' },
        ourRout: { title: 'Your men are giving way', text: 'They are breaking in the breach. Ride to them, select the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You climb the rubble beside them. They see you, and they hold.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
      },
    },

    // Ariobarzanes's wall: Arrian 3.18 (Mythical General mode)
    persianGate: {
      teaser: 'A wall across the only road to Persepolis, and an army on the heights above it.', title: 'The Persian Gate', short: 'PERSIAN GATE · 330 BC', year: '330 BC', date: 'Winter 331–330 BC', you: 'Alexander', general: 'Alexander', against: 'Ariobarzanes',
      sides: { carthage: 'Macedon', rome: 'Persia' }, palette: { rome: 'senate' }, mythical: true, go: 'Up the pass',
      setting: 'A narrow pass in the mountains, walled across from cliff to cliff, with slingers and archers on the heights on either side. The snow on the peaks is invented scenery.',
      inHistory: { text: 'On the road to Persepolis, Ariobarzanes, the satrap of Persis, was waiting in the pass with forty thousand foot and seven hundred horse.', source: 'ARRIAN 3.18' },
      stakes: { win: 'Persepolis is yours', lose: 'wounded, a year lost from your life' },
      chips: [['Walled across', 'warm'], ['Heights on both sides', 'earth'], ['A shepherd’s path', 'cool']],
      unscoutedInLife: ['guard', 'horse'],
      scout: 'Foot behind the wall, slingers and archers on the heights. Prisoners say they can lead you round by another way to the far end of the pass (Arrian 3.18).',
      grounds: {
        steady: 'The wall runs from cliff to cliff, with one gate in the middle.',
        early: 'A forced march: the wall is not finished, and a wide gap is open in the middle. Your men are tired.',
      },
      deployTip: 'Nobody climbs the wall or the mountainsides. To send men round, drag their route along the shepherd’s path.',
      chapter: [
        { dark: true, kicker: 'ALEXANDER’S WARS · CHAPTER VI', title: 'The Road to Persepolis', body: 'Babylon and Susa have opened their gates. In midwinter Alexander turns toward Persepolis, the ceremonial heart of the Persian kings, and takes the shortest road, through the Zagros mountains.', after: 'Ariobarzanes, the satrap of Persis, has closed it.' },
        { kicker: 'THE ZAGROS · WINTER 331–330 BC', title: 'A wall across the pass', body: 'Arrian says Ariobarzanes held a narrow pass with forty thousand foot and seven hundred horse, and his men held the heights on either side of it.', quote: '“had built a wall across the pass”', source: 'ARRIAN 3.18', after: 'Prisoners told Alexander there was another way round to the far end of the pass. The snow on the peaks is invented scenery, and exactly where the pass lay is debated.', cards: [['THE WALL', 'Cliff to cliff, one gate in the middle. Nobody climbs the wall or the mountainsides.', ''], ['THE PATH', 'A shepherd’s path round the heights, for whoever you send along it', 'invented: the real route is debated']] },
        { kicker: 'WHAT TO WATCH FOR', title: 'Before you fight', body: 'Missiles from the heights fall on anyone at the wall, and the gate is the only way through it. A force sent round by the path is out of your reach while it marches: drag its route along the path.', question: { q: 'The wall cannot be climbed and the heights rain missiles. How do you break a position like this?', options: ['Storm the gate again and again until it gives', 'Keep them busy at the wall while a force goes round, and strike from both sides together', 'Wait in the valley for them to come out'], answer: 1, why: 'Men watching a wall in front of them cannot also face an enemy behind them. The blow from behind counts most when the front is pressed at the same moment.' } },
      ],
      debrief: [
        { kicker: 'WHAT REALLY HAPPENED', title: 'Round by night', body: 'The first assault was driven back under missiles from the heights. Then prisoners led Alexander round by a rough, narrow path, marching by night. Craterus stayed at the wall, ordered to attack when he heard the trumpets.', quote: '“the trumpets gave the signal to Craterus”', source: 'ARRIAN 3.18', after: 'Attacked from both sides at once, the Persians broke.' },
        { kicker: 'THE SATRAP', title: 'Into the mountains', body: 'Many Persians were cut down at close quarters; others fell from the precipices as they fled. Arrian says Ariobarzanes escaped into the mountains with a few horsemen. Curtius says he was caught and killed soon after.', source: 'after ARRIAN 3.18 · CURTIUS 5.4' },
        { kicker: 'WHY IT MATTERED', title: 'Persepolis', body: 'Alexander reached Persepolis before its guards could plunder the treasury. Against Parmenio’s advice, he burned the Persian palace (Arrian 3.18).' },
      ],
      dispatches: {
        start: { title: 'The wall', quote: '“had built a wall across the pass”', source: 'ARRIAN 3.18 · Ariobarzanes, satrap of Persis', note: 'In the game: nobody climbs the wall or the mountainsides. The gate is the only way through the wall, unless you go round by the path.' },
        contact: { title: 'Missiles from above', quote: '“the enemy assailing them with missiles from engines of war placed upon higher ground”', source: 'ARRIAN 3.18 · the first assault' },
        rear: { title: 'Behind the wall', text: 'Your men have come down behind the wall. The Persians are facing the wrong way.' },
        romanRout: { title: 'A Persian line breaks', text: 'Men leave the wall and run for the heights.' },
        ourRout: { title: 'Your men are giving way', text: 'They are breaking in the pass. Ride to them, select the wavering unit and Rally to the Standard.' },
        rally: { title: 'The king among them', text: 'You ride up among them. They see you, and they hold.' },
        danger: { title: 'In the press', text: 'You are in the fighting. If you fall, the army falls with you. Pull back.' },
        fled: { title: 'Ariobarzanes flees', text: 'He rides for the mountains with a few horsemen. His men see him go.' },
      },
    },
  },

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
    { title: 'Ambush and reserves', text: 'Behind the hill lies dead ground the Romans cannot see. In deployment, a unit placed there can be set to Ambush: it stays hidden until it moves or the enemy comes close. A force kept back is an answer to their surprise.', goal: 'You’re ready. Open Hannibal’s War.', done: () => true, finish: true },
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
