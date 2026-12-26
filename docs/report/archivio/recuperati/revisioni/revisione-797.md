# Revisione PR #797 (lotto L5 del banco: inventario e piano dei personaggi)

Ramo `claude/cert-l5`, punta `19c50644d`, diff contro `2158292303a5`. Ho seguito la variante per tabelle e regole: controllo esaustivo. Il report del delegato (`docs/report/cert-l5.md`) l'ho letto solo alla fine; `prova-metodo.md` non l'ho letto.

**Metodo.** In un worktree staccato nello scratchpad, poi rimosso, ho scaricato con un test di servizio l'inventario e il piano di Ladro e Bardo. Per ogni voce ho confrontato il testo grezzo dei prerequisiti con la lettura, e la lettura con JSON e manuale. Ho controllato ogni personaggio del piano (32 Ladri, 11 Bardi). Nel repo è cambiato solo questo report.

## Esito: 0 alte, 1 media, 4 basse, 3 cosmetiche

Il lettore dei prerequisiti e la loro risoluzione sono giusti su tutte le 111 voci del Ladro, le 96 del Bardo e le 12 dedizioni (tabelle sotto). Posti, livelli d'aumento e soglie 7°/15° coincidono con le classi. **La media però va corretta prima dell'unione:** due personaggi Avenger del piano non sono legali. La scoperta «Chorus Companion» è corretta.

## Rilievi

### M1 (media): i Ladri Avenger hanno 7 abilità libere iniziali; ne spettano 3 più l'Intelligenza
- **Regola.** War of Immortals, «Avenger Adjustments», confermata anche nel JSON `class-features/avenger.json`: «trained in Intimidation, Religion, Stealth, the divine skill granted by your racket, and a number of additional skills equal to 3 plus your Intelligence modifier, instead of your normal starting skill proficiencies».
- **Codice.** `inventario.ts` dà a tutte le sottoclassi `abilitaLibere = classe.additionalSkills` (7 per il Ladro). La regola «instead of» della sottoclasse non viene letta.
- **Effetto.** `rogue-06` (chiave Destrezza) e `rogue-07` (chiave Forza) hanno 7 `abilitaIniziali` (sonda sul piano alla punta). Al 1° un'Intelligenza non chiave arriva al massimo a +3: il tetto è 6, e il piano non chiede nemmeno Intelligenza minima. Sono due personaggi illegali che L6 proverebbe a costruire. La guardia di legalità resta verde, perché il controllo indipendente `errori` usa lo stesso `inv.abilitaLibere`.
- **Correzione proposta:**
  - un campo `abilitaLibere` per sottoclasse, letto dalla frase «a number of additional skills equal to N plus your Intelligence modifier, instead of», con 3 per l'Avenger;
  - in `programma` e in `errori` il tetto della sottoclasse;
  - un test con l'Avenger che diventa rosso a 4 iniziali.
- **Stessa frase, altro dato:** «You do not gain the surprise attack class feature». Oggi `privilegi['surprise attack']` vale per tutti i Ladri; nessun talento lo chiede, quindi è senza effetto (vedi C2).

### B1 (bassa): il Mastermind spende un'abilità libera su quella che la sottoclasse gli ha già dato
- **Codice.** La scelta del Mastermind (Arcana, Nature, Occultism o Religion) è nel piano come scelta, ma `baseDi` non la conta fra le abilità addestrate.
- **Effetto.** `rogue-28` sceglie `nature` e ha anche `nature` fra le iniziali; `rogue-29` lo stesso con `occultism`. Il personaggio resta legale (la casella libera andrebbe su un'altra abilità), ma l'elenco `abilitaIniziali` non si può inserire così: L6 troverebbe un'abilità già addestrata.
- **Correzione.** Nella base, il valore della scelta delle sottoclassi con elenco di abilità (`opzioni` di abilità). In `errori`, un controllo «iniziale già data dalla scelta della sottoclasse».

### B2 (bassa): «Sawtooth Grapple» si ottiene solo con «Unconventional Weaponry», a giudizio del GM
- **Dati.** La sawtooth saber è avanzata, non comune, con tratti `agile, finesse, twin` e nessun tratto d'ascendenza. Unconventional Weaponry (Player Core) per un'arma avanzata chiede «an ancestry's trait or is common in another culture»: il delegato lo dichiara giudizio del GM.
- **Strada senza giudizio.** C'è un'altra via legale: l'**Avenger di Achaekek**. Il dio ha la sawtooth saber come arma preferita (`deities/other-gods/achaekek.json`), e l'Avenger è «trained in your deity's favored weapon». Oggi la scelta della divinità è aperta (`opzioni: null`) e `arma` cerca solo la competenza di categoria oppure Unconventional Weaponry.
- **Correzione proposta.** Per `arma`, provare prima l'Avenger con la divinità la cui arma preferita è quella, e fissare la casella `deity`. In alternativa, accettare la strada attuale scrivendo il giudizio fra le eccezioni.

### B3 (bassa): manca una combinazione legale, Magical Trickster al 2° per il Truffatore Mistico
- **Regola.** `class-features/eldritch-trickster.json`: «[Magical Trickster] rogue feat has a prerequisite of 2nd level instead of 4th level».
- **Piano.** Lo prende solo dal 4° (`MT@4` in 13 personaggi, mai al 2°). Non è illegale, ma è proprio l'eccezione che il banco dovrebbe certificare (l'app la applica?).
- **Correzione.** Leggere la frase («has a prerequisite of Nth level instead of Mth») come livello ridotto per quella sottoclasse, e un personaggio Truffatore Mistico con Magical Trickster al 2°.

### B4 (bassa): la chiave da incantesimo esiste solo nelle varianti «già addestrata», e l'Animista non ce l'ha
- **Codice.** In `varianti`, la chiave magica si aggiunge solo alla variante `gia`.
- **Effetto.** Animist Dedication non ha la frase «già addestrato» (giusto, il testo non ce l'ha). Così il Truffatore Mistico con chiave Saggezza dall'Animista non è mai pianificato: `rogue-05` ha chiave `null`.
- **Il test non lo vede.** «Usa ogni caratteristica chiave» controlla solo che il Truffatore Mistico usi almeno due chiavi in tutto.
- **Correzione.** Una dimensione di chiave per ogni dedizione con caratteristica d'incantesimo, indipendente da `gia`.

### Cosmetiche
- **C1.** `LIVELLO_MINIMO` e il report citano «Player Core 2, Skill Increases». Ladro e Bardo sono in Player Core; la regola è la stessa, la fonte no.
- **C2.** `privilegi` vale per tutta la classe: per l'Avenger include «surprise attack», che non ha (War of Immortals). Oggi non ha effetto. Da legare alla sottoclasse quando un talento lo chiederà.
- **C3.** Il controllo delle caratteristiche (`errori`) accetta +4 su più caratteristiche: al 1° solo la chiave arriva a +4 (le altre a +3, Player Core). Nessun prerequisito di oggi chiede più di +2, quindi non ha effetto.

## Controllo esaustivo: regole di `prerequisiti.ts` e `inventario.ts`

| Regola | Verifica | Esito |
|---|---|---|
| `LIVELLO_MINIMO` (esperto 2, maestro 7, leggendario 15) | Player Core, aumenti di abilità delle classi | ok (fonte C1) |
| grado + elenco di abilità («trained in Arcana, Nature, Occultism, or Religion») | Loaner Spell, Impossible Polymath: liste giuste | ok |
| «oppure» fra gradi (Steal Essence) | testo JSON | ok |
| percezione: base dalla classe, maestro e leggendario dai privilegi | Ladro: esperto, maestro al 7°, leggendario al 13° (Perception Mastery/Legend); Bardo: esperto, maestro all'11° | ok |
| arma: competenza di categoria, altrimenti Unconventional Weaponry | Ladro: semplici e marziali 1, avanzate 0; la sawtooth saber è avanzata | ok sul codice, B2 sulla regola |
| caratteristiche: «+N», «A or B +N», forma vecchia «14» | Magus «Strength or Dexterity +2» → str/dex 2; Psychic «Int +2 or Cha +2» | ok |
| sottoclasse: «X racket/muse», «X Rogue» (Ambushing Knockdown), nome della sottoclasse per la dedizione (Avenger) | testi | ok |
| dadi: «sneak attack 2d6» → livello dai `ternary` | Analyze Weakness → 5° (1d6, 2d6 al 5°) | ok |
| nome → talento, anche «(rogue)» / «(bard)» | Predictive Purchase → (Rogue), Ricochet Stance → (Rogue), Soulsight → (Bard) | ok |
| nome → privilegio con livello | Debilitating Strike 9, courageous anthem 1, magnum opus 19, focus pool 1, sneak attack 1 | ok |
| sottoclassi Ladro: abilità e chiavi | Ruffian (Intimidation, Str), Scoundrel (Deception, Diplomacy, Cha), Thief (Thievery, solo Dex), Mastermind (Society + scelta, Int), Avenger (Intimidation, Religion, Str; dedizione al posto di 2°), Eldritch Trickster (dedizione al 1° con gli altri prerequisiti, chiave dalla dedizione) | ok, salvo M1, B1, B3 |
| sottoclassi Bardo: talento della musa | Enigma → Bardic Lore, Maestro → Lingering Composition, Polymath → Versatile Performance, Trickster → Bamboozling Performance, Warrior → Martial Performance, Zoophonia → Zoophonic Communication | ok |
| esclusioni di Ambizione Naturale | Bardo: i 4 talenti di musa del `nor`; Ladro: nessuna | ok |
| dedizioni: prerequisiti e «già addestrato» | 12 voci: Animist (nessuna frase, giusto), Bard (occultism, performance), Cleric/Oracle (religion), Druid (nature), Magus (arcana; Str o Dex +2 e Int +2), Psychic (occultism), Sorcerer/Summoner/Witch (abilità decisa da un'altra scelta), Wizard (arcana), Avenger Dedication (sottoclasse) | ok |
| `volte` | Multifarious Muse `maxTakable 3` (JSON), le altre 1 | ok |
| posti dai dati | Ladro: classe 1 e pari, abilità ogni livello, aumenti dal 2°; Bardo: classe e abilità pari, aumenti dispari dal 3° | ok |

**Talenti di classe, una riga per voce.** Ladro 111/111 e Bardo 96/96: la lettura coincide con il testo grezzo. Tutte le voci senza prerequisiti danno `[]`; quelle con prerequisiti sono nelle forme della tabella sopra. L'unica voce ignota è Chorus Companion.

**Scoperta «Chorus Companion».** Corretta. JSON: «zoophonia muse», «mature animal companion». La musa Zoophonia dà Zoophonic Communication e Summon Animal, ma nessun compagno. Un Bardo ha il compagno maturo solo con un archetipo, nei posti di classe, e il pilota non prende archetipi liberi. Va tenuta nel cricchetto.

**Riempimento.** 60 talenti di abilità, 38 generali e 11 d'ascendenza su 347, 258 e 42 hanno prerequisiti ignoti, quindi non vengono mai presi. Esempi: Assurance («trained in at least one skill»), Armor Assist («Athletics or Warfare Lore»). È una scelta prudente e dichiarata. Questi talenti però non entrano mai nei personaggi del banco (limite, non rilievo).

## Test: quale guasto resterebbe verde

| Test | Guasto che lo lascia verde |
|---|---|
| import finto rosso | un modulo vietato preso per una via indiretta (barile `src/data`, reesportazione) |
| non importa i lettori dell'app | inventario legge `LoadedFeat.prerequisites` e `loadClassFeatures` del loader dell'app: un errore del loader è condiviso |
| lettura dei prerequisiti (13 forme più 5 ignote) | una forma fuori elenco letta male ma con un tipo valido (per esempio «X muse or Y muse» → sottoclasse con un nome sbagliato) è vista solo se rende scoperta una voce |
| «già addestrato» | una frase nella forma «trained already» o «if you have training» resta `null` senza segnalazione |
| programma delle abilità | iniziali che coincidono con abilità date da una scelta (B1); tetto delle iniziali diverso per sottoclasse (M1) |
| seme | nessuno rilevante (determinismo provato col piano intero) |
| inventario completo | abilità e tetti di sottoclasse sbagliati (M1); chiavi sbagliate |
| ogni chiave usata | chiave da incantesimo mai usata per una dedizione senza «già addestrato» (B4) |
| scelte nel testo classificate | una frase classificata `tavolo` che in realtà è una scelta di costruzione |
| «già addestrato» note | come sopra, frase non riconosciuta |
| prerequisiti leggibili | un nome risolto sul talento sbagliato con lo stesso nome (oggi `(rogue)` viene dopo il nome nudo) |
| stesso seme | — |
| copertura completa | una voce coperta solo da un personaggio illegale (M1: la copertura conta anche rogue-06 e rogue-07) |
| dedizioni, due casi | il caso «già addestrata» presente ma con l'abilità fra le iniziali sbagliate |
| ogni personaggio legale | tutto ciò che `errori` legge dallo stesso inventario: tetto delle iniziali (M1), abilità date dalle scelte (B1), chiave non +4 (C3), privilegi per sottoclasse (C2) |
| scelte nel testo annotate | una fonte con ChoiceSet e anche una scelta solo nel testo (dichiarato dal delegato) |
| controllo rosso su piano guastato | 6 guasti fissi; nessuno sulle iniziali oltre il tetto della sottoclasse |

## Confronto con il report del delegato
- **Coincide** con il codice: forme, conteggi (32 e 11, 111 talenti del Ladro, 95 su 96 del Bardo), Chorus Companion, il giudizio del GM su Unconventional Weaponry, i limiti del riempimento.
- **Non dice:**
  - la regola «3 più Intelligenza, instead of» dell'Avenger (M1);
  - Mastermind con la propria abilità fra le iniziali (B1). Il report lo segnala solo per Cleric, Druid e Oracle, come istruzione per L6;
  - Magical Trickster al 2° (B3);
  - l'Avenger perde Surprise Attack (C2).
- La fonte «Player Core 2» per le soglie va corretta (C1).

## Comandi eseguiti
- Alla punta, `piano.test.ts` più un test di servizio per lo scarico: 2 file, 50 verdi. Impronte del piano: Ladro `2516d681`, Bardo `60b751ee`, come nel report.
- Grep nei JSON `src/data/pf2e/` (avenger, mastermind, eldritch-trickster, muse, chorus-companion, multifarious-muse, animist-dedication, sawtooth-saber, achaekek) e in War of Immortals (manuale).

**Non eseguiti:** suite completa, `tsc -b`, lint, `test:guardie`.
