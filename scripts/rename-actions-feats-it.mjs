// Allinea ai manuali italiani i nomi di azioni, talenti generici e di abilità, bardo (decisione utente 2026-12-22, lotto 2 dei
// nomi ufficiali). Tabella e collisioni: docs/report/nomi-lotto2.md. Lotto 1: scripts/rename-skills-conditions-it.mjs.
//
// Le azioni nelle frasi sono verbi coniugati («si Muove» -> «Avanza», «aver Afferrato» -> «aver Lottato con»): ogni regola vale
// solo se il testo INGLESE della stessa voce nomina quell'azione con la maiuscola. Dopo il verbo cambia anche la preposizione
// («Fuggire dalla presa» -> «Sfuggire alla presa»), pure quando il verbo è un collegamento senza etichetta.
//
// Uso:  node scripts/rename-actions-feats-it.mjs --base=<commit> [--dry] [--contexts] [--totals] [--fixes=<file.json>] [--index=<file fuori dal repo>]
//       --base=<commit>: parte dal testo di quel commit e non dal disco, così si può rilanciare (le regole non sono idempotenti:
//       «Cercare» era Seek e ora è Search)
//       --fixes: correzioni rilette a mano, [[parte del percorso del file, chiave, testo, testo nuovo], ...]
//       node scripts/rename-actions-feats-it.mjs --only-fixes --fixes=<file.json> [--dry]
//       --only-fixes: applica solo le correzioni al testo su disco, senza le regole. Una correzione che non trova il suo testo
//       ferma tutto prima di scrivere
// Le funzioni pure hanno i test in src/utils/renameActionsFeatsIt.test.ts.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { englishFor, englishIndex, jsonStrings, walk } from './rename-skills-conditions-it.mjs';

/** Talenti, privilegi e capacità: inglese -> [nuovo, vecchi...]. Il nuovo vale come nome, i vecchi si cercano nei testi */
export const FEATS = {
  // Generici
  'Adopted Ancestry': ['Stirpe Acquisita', 'Stirpe Adottata'],
  'Ancestral Paragon': ['Lignaggio Ancestrale', 'Modello Ancestrale'],
  'Canny Acumen': ['Intelletto Acuto', 'Acume Astuto'],
  Diehard: ['Duro a Morire', 'Tenace'],
  'Expeditious Search': ['Ricerca Spedita', 'Ricerca Rapida'],
  'Fast Recovery': ['Ripresa Rapida', 'Recupero Rapido'],
  'Feather Step': ['Passo Morbido', 'Passo di Piuma'],
  Fleet: ['Agile', 'Piè Veloce'],
  'Prescient Consumable': ['Monouso Preveggente', 'Consumabile Preveggente'],
  'Shield Block': ['Parare con lo Scudo', 'Blocco con lo Scudo', 'Blocco con Scudo', 'Blocco dello Scudo', 'Bloccare con lo Scudo'],
  'Untrained Improvisation': ['Improvvisare Senza Addestramento', 'Improvvisazione Senza Addestramento'],
  // Di abilità
  'Alchemical Crafting': ['Fabbricare Oggetti Alchemici', 'Artigianato Alchemico'],
  'Arcane Sense': ['Percezione Arcana', 'Senso Arcano'],
  Assurance: ['Garanzia', 'Assicurazione'],
  'Battle Medicine': ['Medicina di Combattimento', 'Medicina da Battaglia'],
  'Cat Fall': ['Caduta Felina', 'Caduta del Gatto'],
  'Charming Liar': ['Bugiardo Nato', 'Bugiardo Affascinante'],
  'Combat Climber': ['Scalare in Combattimento', 'Scalatore da Combattimento'],
  'Courtly Graces': ['Portamento Aristocratico', 'Grazie di Corte'],
  'Dubious Knowledge': ['Conoscenza Incerta', 'Conoscenza Dubbia'],
  Forager: ['Foraggiere', 'Foraggiatore'],
  'Hefty Hauler': ['Facchino', 'Trasportatore Robusto'],
  Hobnobber: ['Socievole', 'Mondanità'],
  'Lengthy Diversion': ['Diversivo Durevole', 'Diversione Prolungata'],
  'No Cause for Alarm': ["Non C'È Motivo di Allarmarsi", 'Nessun Motivo di Allarme'],
  'Oddity Identification': ['Identificare Bizzarria', 'Identificazione delle Stranezze'],
  Pickpocket: ['Borseggiare', 'Borseggiatore'],
  'Quick Repair': ['Riparazione Rapida', 'Riparazione Veloce'],
  'Quick Squeeze': ['Stringersi Rapido', 'Infilata Rapida'],
  'Read Lips': ['Labiolettura', 'Leggere le Labbra'],
  'Schooled in Secrets': ['Iniziato ai Segreti', 'Istruito nei Segreti'],
  'Sign Language': ['Lingua dei Segni', 'Linguaggio dei Segni'],
  'Specialty Crafting': ['Artigianato Specializzato', 'Artigianato Specialistico'],
  'Steady Balance': ['Equilibrio Saldo', 'Equilibrio Stabile'],
  Streetwise: ['Scaltrezza Urbana', 'Scaltro di Strada'],
  'Student of the Canon': ['Studente del Canone', 'Allievo del Canone'],
  'Subtle Theft': ['Furto Discreto', 'Furto Sottile'],
  'Survey Wildlife': ['Rilevare Fauna Selvatica', 'Studiare la Fauna'],
  'Terrain Expertise': ['Conoscenza del Terreno', 'Esperienza del Terreno'],
  'Terrain Stalker': ['Pedinare sul Terreno', 'Predatore del Terreno'],
  'Titan Wrestler': ['Lottatore Titanico', 'Lottatore dei Titani'],
  'Train Animal': ['Ammaestrare Animali', 'Addestrare un Animale'],
  'Trick Magic Item': ['Ingannare Oggetti Magici', 'Ingannare un Oggetto Magico', 'Ingannare Oggetto Magico'],
  'Underwater Marauder': ['Predone Subacqueo', 'Predatore Subacqueo'],
  'Virtuosic Performer': ['Intrattenitore Virtuoso', 'Esecutore Virtuoso'],
  'Automatic Knowledge': ['Conoscenza Spontanea', 'Conoscenza Automatica'],
  'Bonded Animal': ['Gregario Animale', 'Animale Legato'],
  'Communal Crafting': ['Fabbricazione Condivisa', 'Artigianato Comunitario'],
  Confabulator: ['Affabulatore', 'Confabulatore'],
  'Continual Recovery': ['Guarigione Ininterrotta', 'Recupero Continuo'],
  'Glad-Hand': ['Saluto Ipocrita', 'Stretta di Mano'],
  'Intimidating Prowess': ['Prestanza Intimidatrice', 'Prodezza Intimidatoria'],
  'Lasting Coercion': ['Coercizione Durevole', 'Coercizione Duratura'],
  'Magical Crafting': ['Fabbricare Oggetti Magici', 'Artigianato Magico'],
  'Magical Shorthand': ['Abbreviatore Magico', 'Stenografia Magica'],
  'Nimble Crawl': ['Andare Carponi Agile', 'Strisciata Agile'],
  'Powerful Leap': ['Salto Possente', 'Balzo Potente'],
  'Quick Disguise': ['Camuffamento Rapido', 'Travestimento Rapido'],
  'Quiet Allies': ['Alleati Silenti', 'Alleati Silenziosi'],
  'Rapid Mantel': ['Salto di Braccia', 'Scavalcamento Rapido'],
  'Robust Recovery': ['Ripresa Vigorosa', 'Recupero Robusto'],
  'Ward Medic': ['Medico di Reparto', 'Medico da Campo'],
  'Wary Disarmament': ['Disarmo Prudente', 'Disarmo Cauto'],
  'Graft Technician': ['Tecnico degli Innesti', 'Tecnico Innestatore'],
  'Bizarre Magic': ['Incantesimi Bizzarri', 'Magia Bizzarra'],
  'Break Curse': ['Spezzare Maledizione', 'Spezzare la Maledizione'],
  'Foil Senses': ['Ostacolare i Sensi', 'Sensi Ingannati'],
  'Kip Up': ['Rialzarsi di Colpo', "Rialzarsi d'Un Balzo"],
  'Monster Crafting': ['Fabbricazione Mostruosa', 'Creazione di Mostri'],
  'Quick Climb': ['Scalare Rapido', 'Scalata Rapida'],
  'Quick Swim': ['Nuotare Rapido', 'Nuotata Rapida'],
  'Quick Unlock': ['Scassinare Rapido', 'Scasso Rapido'],
  'Slippery Secrets': ['Segreto Sfuggente', 'Segreti Sfuggenti'],
  'Terrified Retreat': ['Ritirata Atterrita', 'Ritirata Terrorizzata'],
  'Wall Jump': ['Saltare sui Muri', 'Salto a Parete'],
  'Cloud Jump': ['Saltare nelle Nuvole', 'Salto sulle Nubi'],
  'Craft Anything': ['Fabbricatutto', 'Creare Qualsiasi Cosa'],
  'Divine Guidance': ['Assistenza Divina', 'Guida Divina'],
  'Legendary Codebreaker': ['Decrittatore Leggendario', 'Decifratore Leggendario'],
  'Legendary Negotiation': ['Negoziato Leggendario', 'Negoziazione Leggendaria'],
  'Legendary Performer': ['Intrattenitore Leggendario', 'Artista Leggendario'],
  'Legendary Sneak': ['Furtività Leggendaria', 'Furtivo Leggendario'],
  'Legendary Survivalist': ['Sopravvivenza Leggendaria', 'Sopravvissuto Leggendario'],
  // Bardo
  'Bardic Lore': ['Sapienza dei Bardi', 'Tradizione Bardica', 'Sapienza Bardica'],
  'Lingering Composition': ['Composizione Prolungata', 'Composizione Persistente'],
  'Reach Spell': ['Incantesimi con Portata', 'Incantesimo a Distanza'],
  'Versatile Performance': ['Esecuzione Versatile', 'Esibizione Versatile'],
  'Well-Versed': ['Ben Ferrato', 'Esperto di Spettacoli'],
  'Zoophonic Communication': ['Comunicazione Zoofona', 'Comunicazione Zoofonica'],
  'Bestial Snarling': ['Ruggito Bestiale', 'Ringhio Bestiale'],
  'Cantrip Expansion': ['Trucchetti Aggiuntivi', 'Espansione dei Trucchetti'],
  'Directed Audience': ['Rivolgersi al Pubblico', 'Pubblico Mirato'],
  'Esoteric Polymath': ["Cultore dell'Esoterismo", 'Polimata Esoterico'],
  "Loremaster's Etude": ['Studi del Maestro di Sapienza', 'Studio del Maestro di Sapere', 'Studio del Sapiente'],
  'Multifarious Muse': ['Musa Molteplice', 'Muse Multiple'],
  'Song of Strength': ['Canto di Forza', 'Canto della Forza'],
  'Uplifting Overture': ['Apertura Esaltante', 'Ouverture Edificante'],
  'Melodious Spell': ['Incantesimi Melodiosi', 'Incantesimo Melodioso'],
  'Rallying Anthem': ['Inno di Raduno', 'Inno di Raccolta'],
  'Ritual Researcher': ['Studioso di Rituali', 'Ricercatore di Rituali'],
  'Versatile Signature': ['Autorialità Versatile', 'Distintivo Versatile'],
  'Assured Knowledge': ['Conoscenza Garantita', 'Conoscenza Assicurata'],
  'Dirge of Doom': ['Ispirare Terrore', 'Canto del Fato'],
  'Educate Allies': ['Educare Alleati', 'Educa gli Alleati'],
  Harmonize: ['Armonizzare', 'Armonia'],
  'Song of Marching': ['Canto di Marcia', 'Cordo Marziale'],
  'Steady Spellcasting': ['Incantesimi Stabili', 'Lancio Stabile'],
  'Call and Response': ['Strofe e Antistrofe', 'Chiamata e Risposta'],
  'Know-It-All': ['Pozzo di Scienza', 'Sapientone'],
  'Reflexive Courage': ['Reazione Coraggiosa', 'Coraggio Riflesso'],
  "Songbird's Call": ["Richiamo dell'Usignolo", "Richiamo dell'Uccello Canoro"],
  'Soulsight (Bard)': ['Vista Animica (Bardo)', "Visione dell'Anima (Bardo)"],
  'Annotate Composition': ['Trascrivere Composizione', 'Annotare la Composizione'],
  'House of Imaginary Walls': ['Casa dalle Pareti Immaginarie', 'Casa delle Pareti Immaginarie'],
  'Ode to Ouroboros': ['Ode a Uroboro', "Ode all'Uroboro"],
  'Symphony of the Unfettered Heart': ['Sinfonia del Cuor Saldo', 'Sinfonia del Cuore Libero'],
  'Chorus Companion': ['Compagno Corista', 'Compagno del Coro'],
  'Eclectic Polymath': ['Sapiente Eclettico', 'Polimata Eclettico'],
  "Enigma's Knowledge": ['Conoscenza Enigmatica', "Conoscenza dell'Enigma"],
  'Inspirational Focus': ['Focalizzazione Ispiratrice', 'Concentrazione Ispiratrice'],
  Reverberate: ['Riverbero', 'Riverberare'],
  'Musical Summons': ['Evocazioni Musicali', 'Evocazione Musicale'],
  'True Hypercognition': ['Ipercognizione Pura', 'Ipercognizione Vera'],
  'Vigorous Anthem': ['Ispirazione Vigorosa', 'Inno Vigoroso'],
  'Courageous Onslaught': ['Offensiva Coraggiosa', 'Assalto Impetuoso'],
  'Effortless Concentration': ['Concentrazione Fulminea', 'Concentrazione Senza Sforzo'],
  'Resounding Finale': ['Finale Risonante', 'Finale Risuonante'],
  'Studious Capacity': ["Vantaggio dell'Erudito", 'Capacità di Studio'],
  'Deep Lore': ['Profonda Sapienza', 'Tradizione Profonda', 'Sapienza Profonda'],
  'Impossible Polymath': ["Studioso dell'Impossibile", 'Polimata Impossibile'],
  'Perfect Encore': ['Bissare la Perfezione', 'Bis Perfetto'],
  'Ultimate Polymath': ['Supremo Eclettismo', 'Polimata Supremo'],
  'Counter Performance': ['Contro Esibizione', 'Controesibizione'],
  'Courageous Anthem': ['Inno di Coraggio', 'Inno Coraggioso'],
  "Performer's Heart": ['Cuore da Intrattenitore', "Cuore dell'Artista"],
  'Soothing Ballad': ['Ballata Lenitiva', 'Ballata Rasserenante'],
  // Di conseguenza
  'Loremaster Dedication': ['Dedizione del Maestro di Sapienza', 'Dedizione del Maestro di Sapere'],
  Loremaster: ['Maestro di Sapienza', 'Maestro di Sapere'],
  Stupefy: ['Sbigottire', 'Stupefare'],
  Enfeeble: ['Indebolimento'],
  'Stupefying Raid': ['Incursione Sbigottente', 'Incursione Stupefacente'],
  'Stupefying Swipe': ['Fendente Sbigottente', 'Fendente Inebetente'],
  'Stupefying Touch': ['Tocco Sbigottente', 'Tocco Stupefacente'],
  'Enfeebling Bite': ['Morso Debilitante', 'Morso Infiacchente'],
  'Enfeebling Strike': ['Colpo Debilitante', 'Colpo Infiacchente'],
  'Enfeebling Humors': ['Umori Debilitanti', 'Umori Infiacchenti'],
  // Collisioni: l'altra voce cambia nome
  Wrestle: ['Avvinghiare'],
  'Inspire Dread': ['Ispirare Timore'],
  Reverb: ['Rimbombo'],
  Lithe: ['Flessuoso'],
  'Quick Fix': ['Rimedio Rapido'],
  'Rapid Repair': ['Riparazione Veloce'],
  'Paragon Battle Medicine': ['Medicina di Combattimento Paragon', 'Medicina da Battaglia Paragon'],
  'Steady Spellcasting (Magus)': ['Incantesimi Stabili (Magus)', 'Lancio Stabile (Magus)'],
  'Subaquatic Marauder': ['Razziatore Subacqueo'],
};

/** Nomi che valgono solo in un file: lo stesso inglese è talento e incantesimo, o azione e incantesimo */
export const FILE_NAMES = {
  'spells.it.json': { 'Fatal Aria': 'Melodia Fatale', 'Fortissimo Composition': 'Composizione in Fortissimo', 'Pied Piping': 'Pifferaio Magico' },
  'actions.it.json': {
    'Sense Motive': 'Intuire', 'Avoid Notice': "Evitare l'Individuazione", Defend: 'Difendersi', 'Detect Magic': 'Individuare il Magico',
    Investigate: 'Investigare', Search: 'Cercare', 'Sustain an Effect': 'Mantenere un Effetto', Retraining: 'Riaddestrare',
    'Earn Income': 'Guadagnare', 'Decipher Writing': 'Decifrare Scritti', 'Identify Magic': 'Identificare Magia',
    'Learn a Spell': 'Imparare un Incantesimo', 'Identify Alchemy': 'Identificare Alchimia',
    'Borrow an Arcane Spell': 'Attingere Incantesimo Arcano', 'Create Forgery': 'Falsificare',
  },
};

const L = String.raw`(?<!\p{L})`;
const R = String.raw`(?!\p{L})`;
const SECOND = /(?<!\p{L})(?:puoi|potresti|tuo|tua|tuoi|tue|ti|tu|te|devi|ottieni|riesci|tenti|usi|hai|sei|tenta|effettua|usa)(?!\p{L})/iu;

/** «-ti» se la frase si rivolge al giocatore, «-si» altrimenti (sempre nei testi delle creature, dove l'inglese non dice «you») */
const reflexive = (stem) => (_m, ...rest) => {
  const en = rest.pop();
  const text = rest.at(-1);
  if (!/\byou/i.test(en)) return `${stem}si`;
  const at = rest.at(-2);
  const start = Math.max(...['. ', '</p>', '; '].map((s) => text.lastIndexOf(s, at)), 0);
  const stop = text.slice(at).search(/\.(?:\s|<|$)|<\/p>|;/);
  return stem + (SECOND.test(text.slice(start, stop < 0 ? undefined : at + stop).replace(/@\w+\[[^\]]*\]|<[^>]*>/g, ' ')) ? 'ti' : 'si');
};

/** Terminazioni regolari: vecchia radice -> nuova con la stessa desinenza (cerch-/individu-, fugg-/sfugg-, sosten-/manten-) */
const swap = (from, to, tail = String.raw`\p{Ll}*`) => [`${from}(${tail})`, (_m, end) => to + end];

// Un clitico può stare fuori dal collegamento: «ti @UUID[…Stride]{Muovi}»
const LINK = String.raw`((?:@UUID\[[^\]]*\]\{|\[\[[^\]]*\]\]\{)?)`;
const drop = (clitic, verb, next) => [`${clitic}\\s+${LINK}${verb}`, (_m, link) => link + next];

/** Le azioni: `en` = come deve comparire in inglese; `forms` = [forma italiana, nuova] nell'ordine in cui si provano */
export const ACTIONS = [
  { name: 'Stride', en: /\bStrid(?:e|es|ing|den)\b|\bStrode\b/i, forms: [
    drop('[Ss]i', 'Muove(?! Furtiv)', 'Avanza'), drop('[Ss]i', 'Muovono(?! Furtiv)', 'Avanzano'), drop('[Ss]i', 'Muova(?! Furtiv)', 'Avanzi'),
    drop('[Ss]i', 'Muovano(?! Furtiv)', 'Avanzino'), drop('[Tt]i', 'Muov[ia](?! Furtiv)', 'Avanzi'), drop('[Vv]i', 'Muovete(?! Furtiv)', 'Avanzate'),
    ['ti sei Moss[oa](?! Furtiv)', 'hai Avanzato'], ['si è Moss[oa](?! Furtiv)', 'ha Avanzato'], ['(?:essersi|esserti) Moss[oa](?! Furtiv)', 'aver Avanzato'],
    ['Muoviti(?! Furtiv)', 'Avanza'], ['Muovetevi(?! Furtiv)', 'Avanzate'], ['Muover(?:si|ti|vi|ci|e)(?! Furtiv)', 'Avanzare'],
    ['Muovendo(?:si|ti|vi|lo|la)(?! Furtiv)', 'Avanzando'],
  ] },
  { name: 'Escape', en: /\bEscap(?:e|es|ing|ed)\b/, forms: [
    drop('[Ss]i', 'Libera', 'Sfugge'), ['Liberar(?:si|ti)', 'Sfuggire'], ['CD di Fuga', 'CD per Sfuggire'], swap('Fugg', 'Sfugg'),
  ] },
  // Seek prima di Search: «Cercare» passa dall'una all'altra
  { name: 'Seek', en: /\bSeek(?:s|ing)?\b|\bSought\b/, forms: [
    [String.raw`Cerc(hi|hino|hiamo|a|ano|are|ando|ato|arti|arlo|arla)(?!\s+di\s)`, (m, end) => `Individu${end.replace(/^h/, '')}`],
  ], unless: (en, it) => /\bSearch(?:es|ing)?\b/.test(en) && !/(?<!\p{L})(?:Perquis|Ricerca)/u.test(it) },
  { name: 'Search', en: /\bSearch(?:es|ing|ed)?\b/, forms: [
    ['Perquisire', 'Cercare'], ['Perquisendo', 'Cercando'], ['Perquisisce', 'Cerca'], ['Perquisisci', 'Cerchi'],
  ] },
  { name: 'Trip', en: /\bTrip(?:s|ping|ped)?\b/, forms: [
    ['Sgambett(i|ino|iamo)', (_m, end) => `Sbilanc${end === 'i' ? 'i' : end}`], swap('Sgambett', 'Sbilanci', '(?:a|ano|are|ando|at[oaie]|ar(?:ti|lo|la|li|le|si)|ando(?:ti|lo|la))'),
  ] },
  { name: 'Grapple', en: /\bGrappl(?:e|es|ing|ed)\b/, forms: [
    ["l'Afferrare", 'il Lottare'], ["L'Afferrare", 'Il Lottare'], ["dell'Afferrare", 'del Lottare'],
    ['Afferrarl[oi]', 'Lottare con esso'], ['Afferrarla', 'Lottare con essa'], ['Afferrarti', 'Lottare con te'],
    ['Afferrandol[oi]', 'Lottando con esso'], ['Afferrandola', 'Lottando con essa'], ['Afferrandoti', 'Lottando con te'], ['Afferrare', 'Lottare'],
  ] },
  { name: 'Dismiss', en: /\bDismiss(?:es|ing|ed)?\b/, forms: [
    ['(?:(?<=l[oa] )Congeda)', 'Interrompe'], ['Congeda', (_m, at, text) => (/(?:^|[.!:>])\s*(?:<[^>]*>\s*)*$/.test(text.slice(0, at)) ? 'Interrompi' : 'Interrompe')],
    ['Congedare', 'Interrompere'], ['Congedi', 'Interrompi'], ['Congedano', 'Interrompono'], ['Congedat([oaie])', (_m, e) => `Interrott${e}`],
    ['Congedando(l[oaie])?', (_m, e) => `Interrompendo${e ?? ''}`], ['Congedar(l[oaie]|ne|si)', (_m, e) => `Interromper${e}`],
  ] },
  { name: 'Balance', en: /\bBalanc(?:e|es|ing|ed)\b/, forms: [
    ["[Mm]antenere l'Equilibrio", reflexive('Bilanciar')], ["Mantengono l'Equilibrio", 'si Bilanciano'], ["Mantiene l'Equilibrio", 'si Bilancia'],
    ["Mantieni l'Equilibrio", 'ti Bilanci'],
  ] },
  // In minuscolo solo la durata e gli effetti magici: «una creatura sostenuta dalla sua reputazione» resta
  { name: 'Sustain', en: /\bSustain(?:s|ing|ed)?\b/i, forms: [
    swap('Sosten', 'Manten', String.raw`(?!t)\p{Ll}*`), swap('Sostien', 'Mantien'),
    [String.raw`sostenut([oaie])(?!\s+(?:solo|soltanto|magicamente|i tuoi|dall?[a']))`, (_m, e) => `mantenut${e}`],
    [String.raw`sost(en|ien)(\p{Ll}+)(?=(?: o meno)? (?:(?:l'|un |quest'|questo |questa |il suo )(?:incantesimo|attivazione|effetto|capacità|aura|immagine)|il cesto|le sue Ali|per fino a))`, (_m, v, e) => `mant${v}${e}`],
  ] },
  // «Release Claw», «Release the Wind»: nomi propri di capacità, non l'azione
  { name: 'Release', en: /\bReleas(?:e|es|ing|ed)\b/, forms: [swap('Rilasc', 'Lasc', String.raw`(?:iare|ia|i|iano|iando|iat[oaie]|iar(?:l[oaie]|ti|si))(?!\s+(?:(?:l'|un |quell')Artiglio|la Luce|il Vento|la Menzogna|(?:l')?Energia|Spore))`)] },
  { name: 'Take Cover', en: /\bT(?:ak(?:e|es|ing|en)|ook) Cover\b/, forms: [
    ['Metter(?:si|ti) al Riparo', 'Andare in Copertura'], drop('[Ss]i', 'Mette al Riparo', 'Va in Copertura'), drop('[Ss]i', 'Mettono al Riparo', 'Vanno in Copertura'),
    drop('[Tt]i', 'Metti al Riparo', 'Vai in Copertura'), ['Mettiti al Riparo', 'Vai in Copertura'],
  ] },
  { name: 'Squeeze', en: /\bSqueez(?:e|es|ing|ed)\b/i, forms: [
    ["nell'Infilar(si|ti)", (_m, e) => `nello Stringer${e}`], ['(?:si )?stanno Infilando', 'si stanno Stringendo'], ['(?:ti )?stai Infilando', 'ti stai Stringendo'],
    ['Infilar(si|ti)', (_m, e) => `Stringer${e}`], ['Infilando(si|ti)', (_m, e) => `Stringendo${e}`], ['Infila', 'Stringe'], ['Infilano', 'Stringono'], ['Infili', 'Stringi'],
  ] },
  { name: 'Tumble Through', en: /\bTumbl(?:e|es|ing|ed) [Tt]hrough\b/, forms: [
    ['Rotolare [Aa]ttraverso', reflexive('Destreggiar')], ['Rotola Attraverso', 'si Destreggia'], ['Rotoli Attraverso', 'ti Destreggi'],
    ['Rotolarle Attraverso', 'Destreggiarti attraverso il suo spazio'], ['Attraversare Acrobaticamente', reflexive('Destreggiar')],
  ] },
  { name: 'Crawl', en: /\bCrawl(?:s|ing|ed)?\b/, forms: [['Strisciare', 'Andare Carponi'], ['Striscia', 'Va Carponi'], ['Strisci', 'Vai Carponi']] },
  { name: 'Drop Prone', en: /\bDrop(?:s|ping|ped)? Prone\b/, forms: [
    ['Gettar(?:si|ti) a Terra', 'Cadere a Terra'], drop('[Ss]i', 'Getta a Terra', 'Cade a Terra'), drop('[Tt]i', '[Gg]etti a [Tt]erra', 'Cadi a Terra'), ['Mentre cadi a terra', 'Mentre Cadi a Terra'],
  ] },
  { name: 'Sense Motive', en: /\bSens(?:e|es|ing|ed) (?:\w+ )?[Mm]otives?\b/, forms: [
    [String.raw`(Intu\p{Ll}+) le Intenzioni(?=\s+(?:di|del|della|dello|dei|delle|degli|altrui)\s|\s+(?:dell|d)')`, (_m, v) => `${v} le intenzioni`],
    [String.raw`(Intu\p{Ll}+) le Intenzioni`, (_m, v) => v],
  ] },
  { name: 'Sense Direction', en: /\bSens(?:e|es|ing|ed) Direction\b/, forms: [['Orientar(?:si|ti)', 'Trovare la Direzione'], drop('[Tt]i', 'Orienti', 'Trovi la Direzione')] },
  { name: 'Avert Gaze', en: /\bAvert(?:s|ing|ed)?(?: \w+)? Gaze\b/, forms: [
    ['Distogliere lo Sguardo', 'Evitare lo Sguardo'], ['Distoglie lo Sguardo', 'Evita lo Sguardo'], ['Distogliendo lo Sguardo', 'Evitando lo Sguardo'],
    ['Distolto lo Sguardo', 'Evitato lo Sguardo'], ['Distogli lo [Ss]guardo', 'Eviti lo Sguardo'],
  ] },
  { name: 'Grab an Edge', en: /\bGrab(?:s|bing|bed)? (?:an?|the) Edge\b/, forms: [
    ['Aggrappar(?:si|ti) a un (?:Bordo|Appiglio|Sostegno)', 'Afferrare un Bordo'], ['[Tt]i Aggrappi a un Bordo', 'Afferri un Bordo'], ['Aggrapparti al Bordo', 'Afferrare il Bordo'],
    ['Afferrare un Appiglio', 'Afferrare un Bordo'],
  ] },
  { name: 'Arrest a Fall', en: /\bArrest(?:s|ing|ed)? a Fall\b/, forms: [['Fermare una Caduta', 'Arrestare una Caduta']] },
  { name: 'Raise a Shield', en: /\bRais(?:e|es|ing|ed) (?:(?:a|your|its|the|their|his|her|that|as a) )?[Ss]hields?\b/, forms: [
    [String.raw`(Alz\p{Ll}+) (?:uno|il|lo|il (?:suo|tuo)) [Ss]cudo`, (_m, v) => `${v} lo Scudo`],
  ] },
  { name: 'Make an Impression', en: /\b(?:Mak(?:e|es|ing)|Made) an Impression\b/i, forms: [
    ['Fare (?:una )?Buona Impressione', 'Impressionare'], ['Fa (?:una )?Buona Impressione', 'Impressiona'], ['Fai (?:una )?Buona Impressione', 'Impressioni'],
    ['Fare Colpo', 'Impressionare'],
  ] },
  { name: 'Palm an Object', en: /\bPalm(?:s|ing|ed)? (?:an|the) Object\b/i, forms: [
    ['Occultare un Oggetto(?: nel Palmo| sul palmo)?', 'Nascondere nella Mano un oggetto'], ['(?:Occulti|Nascondi) un Oggetto(?: nel Palmo| sul palmo)?', 'Nascondi nella Mano un oggetto'],
  ] },
  { name: 'Conceal an Object', en: /\bConceal(?:s|ing|ed)? an Object\b/i, forms: [['Occultare un Oggetto', 'Nascondere un Oggetto']] },
  { name: 'Disable a Device', en: /\bDisabl(?:e|es|ing|ed) (?:a |the )?Device\b/, forms: [
    ['Disabilitare (un|il) [Dd]ispositivo', (_m, a) => `Disattivare ${a} Congegno`], ['Disattivi (un|il) [Dd]ispositivo', (_m, a) => `Disattivi ${a} Congegno`],
  ] },
  { name: 'Command an Animal', en: /\bCommand(?:s|ing|ed)? an Animal\b/i, forms: [['(?<=(?:azione|usi|usare|stata) )Comandare un Animale', 'Comandare Animali']] },
  { name: 'Create Forgery', en: /\bCreat(?:e|es|ing) (?:a )?Forger\w+/, forms: [['Creare (?:un Falso|una Falsificazione|Falsificazioni)', 'Falsificare']] },
  { name: 'Cover Tracks', en: /\bCover(?:s|ing|ed)? Tracks\b/, forms: [['([Cc]oprire|Copri) le [Tt]racce', (_m, v) => `${v[0].toUpperCase()}${v.slice(1)} Tracce`], ['Coprendo le Tracce', 'Coprendo Tracce']] },
  { name: 'Earn Income', en: /\bEarn(?:s|ing|ed)? Income\b/, forms: [
    ['[Gg]uadagnare (?:Reddito|[Dd]enaro)', 'Guadagnare'], ['Guadagni Reddito', 'Guadagni'],
  ] },
  { name: 'Decipher Writing', en: /\bDecipher(?:s|ing|ed)? Writing\b/, forms: [
    [String.raw`(Decifr\p{Ll}+) (?:uno Scritto|una Scrittura|una Scritta|Scritture|gli Scritti)`, (_m, v) => `${v} Scritti`], ['decifrare scritti', 'Decifrare Scritti'],
  ] },
  { name: 'Identify Magic', en: /\bIdentif(?:y|ies|ying|ied) Magic\b/, forms: [[String.raw`(Identific\p{Ll}+) la [Mm]agia`, (_m, v) => `${v} Magia`]] },
  { name: 'Identify Alchemy', en: /\bIdentif(?:y|ies|ying|ied) Alchemy\b/, forms: [[String.raw`(Identific\p{Ll}+) l'[Aa]lchimia`, (_m, v) => `${v} Alchimia`]] },
  { name: 'Learn a Spell', en: /\bLearn(?:s|ing|ed)? a(?:n \w+)? Spell\b/, forms: [
    ["nell'Apprendere un Incantesimo", "nell'Imparare un Incantesimo"], ['Apprendere un Incantesimo', 'Imparare un Incantesimo'], ["dell'Apprendimento di un Incantesimo", "dell'Imparare un Incantesimo"],
  ] },
  { name: 'Avoid Notice', en: /\bAvoid(?:s|ing)? Notice\b/, forms: [
    [String.raw`(Evit\p{Ll}+) Attenzioni`, (_m, v) => `${v} l'Individuazione`], ["(Evit\\p{Ll}+) (?:l'Attenzione|di Essere Notat[oa])", (_m, v) => `${v} l'Individuazione`],
  ] },
  { name: 'Detect Magic', en: /\bexploration activit\w+|\bDetect Magic (?:exploration )?activity\b/, forms: [["(?<=esplorazione )Individuazione del Magico", 'Individuare il Magico']] },
  { name: 'Investigate', en: /\bInvestigat(?:e|es|ing)\b/, forms: [
    ['Indagare', 'Investigare'], ['Indagando', 'Investigando'], ['Indaghi', 'Investighi'], ['Indaga', 'Investiga'],
  ] },
].map((a) => ({ ...a, forms: a.forms.map(([source, next]) => [new RegExp(L + source + R, 'gu'), next]) }));

const act = (names, slugs) => String.raw`(?:@UUID\[[^\]]*\.(?:${names})\](?:\{[^}]*\})?|\[\[\/act (?:${slugs})[^\]]*\]\](?:\{[^}]*\})?`;
const DETERMINER = String.raw`(?=(?:<[^>]*>)?(?:un|uno|una|il|lo|la|i|gli|le|quel|quella|quello|quei|quelle|questa|questo|ogni|tutti|tutte|tante|qualsiasi|creature|bersagli|più)\s|(?:un|l|quell)')`;
const TO = { da: 'a', dal: 'al', dallo: 'allo', dalla: 'alla', "dall'": "all'", dai: 'ai', dagli: 'agli', dalle: 'alle' };
const ON = { su: '', sul: 'il ', sullo: 'lo ', sulla: 'la ', "sull'": "l'", sui: 'i ', sugli: 'gli ', sulle: 'le ' };

/** Dopo il verbo, anche dove il verbo è un collegamento senza etichetta: complemento e preposizione */
const AFTER = [
  { name: 'Grapple', re: new RegExp(`(${act('Grapple', 'grapple')}|${L}Lottare)(?:\\}|<\\/[a-z]+>)*)\\s+${DETERMINER}`, 'gu'), next: (_m, verb) => `${verb} con ` },
  { name: 'Escape', re: new RegExp(`(${act('Escape', 'escape')}|${L}Sfugg(?:ire|e|ono|endo|i|it[oaie]|a))(?:\\}|<\\/[a-z]+>)*)\\s+(dall'|(?:dallo|dalla|dagli|dalle|dal|dai|da)(?=\\s))`, 'gu'), next: (_m, verb, prep) => `${verb} ${TO[prep]}` },
  { name: 'Make an Impression', re: new RegExp(`(${act('Make an Impression', 'make-an-impression')}|${L}Impressionare)(?:\\})*)\\s+(?:(su|sul|sullo|sulla|sui|sugli|sulle)\\s+|(sull')|(?:con|verso)\\s+(?=(?:un|una|il|lo|la|i|gli|le|tali|quella|quel)\\s))`, 'gu'),
    next: (_m, verb, prep, elided) => `${verb} ${ON[prep ?? elided] ?? ''}` },
  { name: 'Tumble Through', re: new RegExp(`(${act('Tumble Through', 'tumble-through')}|${L}(?:Destreggiar(?:si|ti)|si Destreggia|ti Destreggi))(?:\\}|<\\/[a-z]+>)*)\\s+(?=(?:lo|gli|il|una|un|la|le|uno|quella|quel|i)\\s|(?:l|un)')`, 'gu'), next: (_m, verb) => `${verb} attraverso ` },
];

const VOWEL_BEFORE = { il: 'l', lo: 'l', la: 'l', del: 'dell', dello: 'dell', della: 'dell', al: 'all', allo: 'all', alla: 'all', dal: 'dall', nel: 'nell', nella: 'nell', sul: 'sull' };
const MASC = { l: ['il ', 'lo '], dell: ['del ', 'dello '], all: ['al ', 'allo '], dall: ['dal ', 'dallo '], nell: ['nel ', 'nello '], sull: ['sul ', 'sullo '], un: ['un ', 'uno '] };
const S_IMPURE = { il: 'lo', del: 'dello', al: 'allo', dal: 'dallo', nel: 'nello', sul: 'sullo', un: 'uno', quel: 'quello' };
const IMPURE = /^(?:[Ss][bcdfghlmnpqrtvz]|[Zz]|[Gg]n|[Pp]s)/;

/** Articolo e preposizione davanti a un infinito nuovo: «il Fuggire» -> «lo Sfuggire», «ad Afferrare» -> «a Lottare», «a Muoversi» -> «ad Avanzare» */
export function fixArticles(text) {
  const verb = String.raw`((?:@UUID\[[^\]]*\]\{)?(?:Avanz|Sfugg|Individu|Lott|Interromp|Mant|Lasci|Andare|Stringer|Bilanciar|Destreggiar|Sbilanci|Impression|Investig|Impar)\p{Ll}*)`;
  const bare = (v) => v.replace(/^@UUID\[[^\]]*\]\{/, '');
  return text
    .replace(new RegExp(`${L}([Aa])d ${verb}`, 'gu'), (m, a, v) => (/^[AEIOU]/.test(bare(v)) ? m : `${a} ${v}`))
    .replace(new RegExp(`${L}([Aa]) ${verb}`, 'gu'), (m, a, v) => (/^A/.test(bare(v)) ? `${a}d ${v}` : m))
    .replace(new RegExp(`${L}(il|lo|la|del|dello|della|al|allo|alla|dal|nel|nella|sul|un|quel|Il|Un) ${verb}(?=[\\s.,;:)}<]|$)`, 'gu'), (m, a, v) => {
      const word = bare(v);
      if (!/(?:are|ere|ire|si|ti)$/.test(word)) return m;
      if (/^[AEIOU]/.test(word) && VOWEL_BEFORE[a.toLowerCase()]) return `${a[0] === 'I' ? 'L' : VOWEL_BEFORE[a]}'${v}`;
      return IMPURE.test(word) && S_IMPURE[a] ? `${S_IMPURE[a]} ${v}` : m;
    })
    .replace(new RegExp(`${L}(l|dell|all|dall|nell|sull)'${verb}(?=[\\s.,;:)}<]|$)`, 'gu'), (m, a, v) => {
      const word = bare(v);
      if (/^[AEIOU]/.test(word) || !/(?:are|ere|ire|si|ti)$/.test(word)) return m;
      return MASC[a][IMPURE.test(word) ? 1 : 0] + v;
    });
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FEAT_RULES = Object.entries(FEATS).sort((a, b) => b[0].length - a[0].length).map(([en, [next, ...old]]) => ({
  // Di più parole: il nome italiano è già inequivocabile, l'inglese dei bestiari lo scrive anche in minuscolo («shield block»)
  en: new RegExp(`(?<![A-Za-z])${escapeRe(en)}(?![A-Za-z])`, en.includes(' ') ? 'i' : ''), next, old: old.sort((a, b) => b.length - a.length).map((o) => new RegExp(L + escapeRe(o) + R, 'gu')),
}));

/** Il testo italiano con i nomi nuovi. `en` = inglese della stessa voce (null: non si tocca nulla) */
export function renameText(it, english, log) {
  if (!english) return it;
  // «[[/act tumble-through dc=20]]» nomina l'azione quanto un collegamento
  const en = english.replace(/\[\[\/act ([a-z-]+)[^\]]*\]\]/g, (_m, slug) =>
    slug.replace(/(^|-)([a-z]+)/g, (_x, dash, word) => (dash && ' ') + (/^an?$/.test(word) ? word : word[0].toUpperCase() + word.slice(1))));
  let out = it;
  const apply = (name, re, next) => {
    out = out.replace(re, (...m) => {
      const text = m.at(-1);
      const value = typeof next === 'function' ? next(...m, en) : next;
      if (value !== m[0]) log?.({ name, old: m[0], next: value, around: `${text.slice(Math.max(0, m.at(-2) - 70), m.at(-2))}⟦${m[0]}→${value}⟧${text.slice(m.at(-2) + m[0].length, m.at(-2) + m[0].length + 70)}` });
      return value;
    });
  };
  for (const f of FEAT_RULES) if (f.en.test(en)) for (const re of f.old) apply('talento', re, f.next);
  for (const a of ACTIONS) if (a.en.test(en) && !a.unless?.(en, it)) for (const [re, next] of a.forms) apply(a.name, re, next);
  for (const a of AFTER) if (ACTIONS.find((x) => x.name === a.name).en.test(en) || a.re.test(out)) apply(`${a.name} +`, a.re, a.next);
  return out === it ? it : fixArticles(out);
}

/** Un nome: la tabella, oppure le regole dei verbi se è una voce descrittiva («+2 to Sense Motive») */
export function renameName(en, it, file = '') {
  const own = Object.entries(FILE_NAMES).find(([f]) => file.endsWith(f))?.[1]?.[en];
  if (own) return own;
  if (Object.hasOwn(FEATS, en)) return FEATS[en][0];
  return /^[+-]?\d|^[+-]|\bvs\.|\bOnly\b|^Hard to /.test(en) ? renameText(it, en) : it;
}

/** Applica le correzioni di una voce, in ordine. `fixes` = [{ f: [file, chiave, testo, testo nuovo], used }] */
export function applyFixes(file, key, value, fixes) {
  let next = value;
  for (const fix of fixes) {
    const [inFile, inKey, old, text] = fix.f;
    if (file.includes(inFile) && key.includes(inKey) && next.includes(old)) { next = next.split(old).join(text); fix.used++; }
  }
  return next;
}

/** Solo le correzioni a mano sul testo su disco: prima si controllano tutte, poi si scrive */
function onlyFixes(root, fixes, dry) {
  const changed = [];
  let count = 0;
  for (const path of walk(join(root, 'src/data/i18n'))) {
    const file = relative(root, path).replace(/\\/g, '/');
    if (!fixes.some(({ f }) => file.includes(f[0]))) continue;
    const raw = readFileSync(path, 'utf8');
    let out = '';
    let last = 0;
    for (const s of jsonStrings(raw)) {
      const next = applyFixes(file, s.path.join('/'), s.value, fixes);
      if (next === s.value) continue;
      count++;
      out += raw.slice(last, s.start) + JSON.stringify(next);
      last = s.end;
    }
    const text = out + raw.slice(last);
    if (text !== raw) { JSON.parse(text); changed.push([path, text]); }
  }
  const unused = fixes.filter(({ used }) => !used);
  if (unused.length) throw new Error(`Nessun file scritto, correzioni senza il loro testo:\n${unused.map(({ f }) => f.join('|')).join('\n')}`);
  if (!dry) for (const [path, text] of changed) writeFileSync(path, text, 'utf8');
  console.log(`${fixes.length} correzioni, ${count} voci in ${changed.length} file${dry ? ' (dry-run)' : ''}`);
}

function main(argv) {
  const root = resolve('.');
  const opt = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const unknown = argv.find((a) => !/^--(?:dry|contexts|totals|only-fixes|(?:base|fixes|index)=.+)$/.test(a));
  if (unknown) throw new Error(`Opzione sconosciuta: ${unknown}`);
  const dry = argv.includes('--dry');
  const base = opt('base');
  if (argv.includes('--only-fixes')) {
    if (base || !opt('fixes')) throw new Error('--only-fixes vuole --fixes=<file.json> e non --base: parte dal testo su disco');
    onlyFixes(root, JSON.parse(readFileSync(opt('fixes'), 'utf8')).map((f) => ({ f, used: 0 })), dry);
    return;
  }
  if (!dry && !base) throw new Error('Senza --base=<commit> si può solo provare con --dry: le regole non sono idempotenti');
  const fixes = opt('fixes') ? JSON.parse(readFileSync(opt('fixes'), 'utf8')).map((f) => ({ f, used: 0 })) : [];
  const byId = englishIndex(root, opt('index'));
  const raws = new Map(walk(join(root, 'src/data/pf2e/deities')).map((f) => [`deity-${f.split(/[\\/]/).at(-1).replace(/\.json$/, '')}`, readFileSync(f, 'utf8')]));
  const cards = new Map(walk(join(root, 'src/data/pf2e/criticaldeck')).flatMap((f) => {
    const m = /critical-(hit|fumble)-deck-(\d+)\.json$/.exec(f);
    return m ? [[`${m[1]}-${m[2]}`, readFileSync(f, 'utf8')]] : [];
  }));
  const totals = {};
  let files = 0;
  for (const path of walk(join(root, 'src/data/i18n'))) {
    const file = relative(root, path).replace(/\\/g, '/');
    const raw = base ? execFileSync('git', ['show', `${base}:${file}`], { maxBuffer: 1 << 28 }).toString('utf8') : readFileSync(path, 'utf8');
    const english = englishFor(file, JSON.parse(raw), byId, raws, cards);
    let out = '';
    let last = 0;
    for (const s of jsonStrings(raw)) {
      const en = english(s.path);
      if (en === undefined) continue;
      const key = s.path.join('/');
      let next;
      if (en !== null && typeof en === 'object') {
        next = renameName(en.name, s.value, file);
        if (next !== s.value) { totals.nomi = (totals.nomi ?? 0) + 1; if (argv.includes('--contexts')) console.log(`NOME|${file}|${en.name}|${s.value}|${next}`); }
      } else {
        next = renameText(s.value, en, (e) => {
          const k = `${e.name}: ${e.old} -> ${e.next}`;
          totals[k] = (totals[k] ?? 0) + 1;
          if (argv.includes('--contexts')) console.log(`${e.name}|${file.split('/').at(-1)}#${key}|${e.around.replace(/\s+/g, ' ')}`);
        });
      }
      next = applyFixes(file, key, next, fixes);
      if (next === s.value) continue;
      const token = raw.slice(s.start, s.end);
      if (JSON.stringify(s.value) !== token) console.log(`ESCAPE|${file}#${key}: la stringa cambia anche nelle sequenze di escape`);
      out += raw.slice(last, s.start) + JSON.stringify(next);
      last = s.end;
    }
    const text = out + raw.slice(last);
    if (text !== raw) files++;
    if (!dry && text !== readFileSync(path, 'utf8')) { JSON.parse(text); writeFileSync(path, text, 'utf8'); }
  }
  for (const { f, used } of fixes) if (!used) console.log(`CORREZIONE NON USATA|${f.join('|')}`);
  if (argv.includes('--totals')) console.log(Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}  ${k}`).join('\n'));
  console.log(`Totale: ${Object.values(totals).reduce((a, b) => a + b, 0)} cambi in ${files} file${dry ? ' (dry-run)' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
