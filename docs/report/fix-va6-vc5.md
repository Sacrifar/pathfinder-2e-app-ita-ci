# Fix VA6 (prerequisiti sui privilegi di classe) e VC5 (etichette delle scelte)

## Esito
Fatto, su due punti. Branch `claude/riserva-r1-o3-7ff39f`, PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
- `src/utils/prereqValidator.ts`: `CLASS_FEATURE_PREREQS_MAP` è indicizzata per nome di classe, ma il codice confrontava `character.classId` (l'_id Foundry): non combaciava mai e il privilegio si soddisfaceva solo con una Dedizione. Ora si risolve `getClassById(classId)?.name`.
  - **Salvaguardia (scoperta con una scansione di tutti i talenti prima/dopo):** il test è `prereq.includes(feature)`, quindi «courageous anthem» contiene «rage». Con la sola correzione del nome un Barbaro avrebbe sbloccato Discordant Voice, Scouring Rage («un istinto che…») e un Mago Tupilaq Carver («tradizione divina o primale»). Il collegamento classe→privilegio vale ora solo se il privilegio è una parola intera e il testo non chiede di più (`tradition`, `instinct`, `can't`/`can’t`, `NdM`); negli altri casi il ciclo fa `continue` e il testo arriva al caso predefinito, che dà un **avviso non bloccante** (decisione utente 2026-11-08), non «Requires rage». Risultato con talenti veri, per ogni classe: Discordant Voice, Analyze Weakness, Scouring Rage, Tupilaq Carver, Bloodrager Dedication → soddisfatto con avviso; Guard's Fury → resta bloccato solo da «Ulfen Guard Dedication», «can't already use the Rage action» è un avviso.
  - Classi con il privilegio da incantatore: aggiunte Animist e Necromancer (hanno `spellcasting` nei dati).
  - Sbloccati davvero (privilegio senza altro): Adapted Cantrip e Time Mage Dedication (Mago, Druido), Stunning Blows (Monaco), Sly Striker (Ladro). Confronto prima/dopo su 8 classi, 672 righe: solo queste differenze, più la scomparsa di «Requires spellcasting» da Hellknight Signifer Preferment (resta richiesta la Dedizione e la corazza).
  - Letto: Hellknight Signifer Preferment «You have a spellcasting class feature».
- `src/i18n/en.ts`, `it.ts`: `effects.choiceValue.ac` (AC / CA) e `.attack` (Attack / Attacco). Cutting Eye mostrava «ac» grezzo; stessa cosa per «attack» di Infectious Enthusiasm.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/prereq* src/utils/effectChoiceLabels.test.ts` (maxForks=2): 15 file, 375 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- test:guardie: esito verde, 261 s.
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza --audit): VERDE.

## Checklist
1 sì (visti rossi). 2 sì (en/it). 3 sì. 4 n.a. (nessun registro di talento). 5 n.a. 6 n.a. 7 n.a. 8 n.a. (nessuna UI nuova). 9 n.a. 10 sì. 11 sì (testo del talento nel report). 12 n.a. 13 sì (4 talenti sbloccati elencati). 14 sì (tutti i `prereq*` e effectChoiceLabels). 15 sì (lettore unico `checkPrerequisites`). 16 n.a.

## Test visti rossi prima del fix
- `src/utils/prereqClassFeature.test.ts` › «soddisfatto per <classe>» (16 rossi su 17 voci: «rage» passava già per altra via) e «you have a spellcasting class feature: un Mago sì».
- `src/utils/effectChoiceLabels.test.ts` › «VC5: Cutting Eye…» e «Infectious Enthusiasm: attack…».
- I test con talenti veri (avviso non bloccante, apostrofo tipografico, sblocchi) proteggono la salvaguardia; la prima versione (testi finti con `met: false`) è stata sostituita, perché asseriva il comportamento sbagliato (blocco invece di avviso).

## Da ricontrollare nel browser
Tutte le fixture esistono in `scripts/qa/fixtures` (verificato). Come si apre: `seed()` + `sheet('<id>')` o «Importa da file» ([ricette-qa-ondata3.md](ricette-qa-ondata3.md), «Convenzioni comuni»). Ogni ricetta a 1440 e a 375.

**R-VA6a, Mago, avviso non bloccante** (`O3S4-mago-favore-L6.json`, id `qa000556-0000-4000-8000-000000000556`). Mago umano di 6° livello con «Dedizione del Cavaliere Infernale» e «Protezione dell'Armiger» (scelta Corazza dei Cavalieri Infernali).
1. Desktop: colonna sinistra, sezione «Livello 6», riga «Talento di classe» («Non selezionato»); 375: linguetta «Creazione» → «Livello 6» → stessa riga.
2. Nel campo «Cerca…» scrivi «Favore».
3. Leggi la riga «Favore del Signifer dei Cavalieri Infernali», poi cliccala e leggi il dettaglio. «Annulla».
Atteso: la riga **non ha «Manca:»** (nessun «Manca: Hai un privilegio di classe da incantatore.»); ha l'icona di avviso con **«Non verificabile in automatico, controlla tu: aver superato la Prova dei Cavalieri Infernali»** (non bloccante, `feats.prereqUnverifiable`); la riga resta selezionabile.

**R-VA6b, Guerriero** (`O3S4-guerriero-favore-L6.json`, id `qa000555-0000-4000-8000-000000000555`): stessi passi 1-3. Atteso: «Favore del Signifer dei Cavalieri Infernali» ha **«Manca: Hai un privilegio di classe da incantatore.»** (il Guerriero non lo ha).

**R-VA6c, sblocco Trucchetto Adattato** (`O3S4-mago-favore-L6.json`, id come sopra; il Mago è umano e non ha talenti di stirpe). Passi: «Livello 1» (375: «Creazione» → «Livello 1») → riga «Talento di stirpe» → cerca «Trucchetto». Atteso: la riga **«Trucchetto Adattato» non ha «Manca:»**. Prima del fix la riga mostrava **«Manca: privilegio di classe da incantatore»** (maiuscole esatte: `feats.prereqMissingShort` «Manca: {list}» con il testo del prerequisito del talento, «spellcasting class feature», reso da `localizePrerequisite`: tutto minuscolo, senza punto finale; diverso dal «Hai un privilegio di classe da incantatore.» del Signifer, che ha l'iniziale maiuscola e il punto). Per contrasto, con `O3S4-guerriero-favore-L6.json` (guerriero umano, stessa riga) lo stesso talento ha **«Manca: privilegio di classe da incantatore»**.

**R-VA6d, sblocco Colpi Stordenti** (`Q25-monaco-dinamo-L10.json`, id `qa000071-0000-4000-8000-000000000071`: Monaco di 10° livello, solo «Dedizione di Sterling Dynamo» al 2°). Passi: sezione «Livello 4» → riga «Talento di classe» → cerca «Colpi Stordenti». Atteso: la riga **«Colpi Stordenti» non ha «Manca:»** (prima del fix: «Manca: Raffica di Colpi»).

**R-VC5, Occhio Tagliente** (`O3S4-mago-un-tiro-L5.json`, id `qa000557-0000-4000-8000-000000000557`, riferimento CA **21**): «+Bonus» (375: «Aggiungi bonus personalizzato») → linguetta «Effetti» → «Occhio Tagliente» → menu «Scegli». Atteso: le opzioni sono esattamente **«CA», «Tempra», «Riflessi», «Volontà»** (in inglese «AC», «Fortitude», «Reflex», «Will»), mai «ac». Scegli «CA» → «Attiva»: la CA in testata passa da 21 a **23**.

## Non verificato
Browser non aperto. Talenti con tradizione/istinto/dadi (Tupilaq Carver, Scouring Rage, Analyze Weakness) restano un avviso: il controllo della tradizione o dell'istinto non esiste, fuori ambito.

## Valori grezzi: «inglese → italiano» (approvati dall'utente il 2026-12-02 e APPLICATI; glossario aggiornato)
`attack` è «Tiri per colpire» / «Attack rolls» (non più «Attacco»); `effects.choiceValue.attack` è letto solo per valore dalla selezione degli effetti (`effectChoiceLabels.ts`) e solo Entusiasmo Contagioso ha quel valore: nessun altro uso. Test: `effectChoiceLabels.test.ts` (Entusiasmo Contagioso, Transito del Viaggiatore, Forma della Tempesta, Implorare lo Spirito, Spirito della Bestia, in italiano e inglese). In inglese le voci sono «Climb Speed / Swim Speed / Fly Speed», «Mist», «Lore skill check», «Charisma-based skill checks», «Aspect of Might / Swiftness / Insight». Chiave: `effects.choiceValue.<valore>` (en/it). Fonte = dove ho preso il termine.

| Incantesimo · scelta | Valore | Inglese | Proposta italiana | Fonte |
|---|---|---|---|---|
| Traveler's Transit (Transito del Viaggiatore) · `traveler` | climb | Climb speed | Velocità di scalata | `situational.selector.climb-speed` (it.ts) e testo `spells.it.json` («Velocità di scalata») |
| idem | swim | Swim speed | Velocità di nuoto | `situational.selector.swim-speed`; testo dell'incantesimo |
| idem | fly | Fly speed | Velocità di volo | `situational.selector.fly-speed`; testo dell'incantesimo |
| Tempest Form (Forma della Tempesta) · `tempestForm` | mist | Mist | Nebbia | testo italiano dell'incantesimo («aria, acqua o nebbia»); glossario riga Visione nella Nebbia |
| Entreat Spirit (Implorare lo Spirito) · `skill` | lore-skill-check | Lore skill check | Prova di Conoscenza | glossario: Lore = Conoscenza; «prove di abilità» dal testo dell'incantesimo |
| Infectious Enthusiasm (Entusiasmo Contagioso) · `infectiousEnthusiasm` | cha-based | Charisma-based skill check | Prove di abilità basate sul Carisma | testo `spells.it.json` («prove di abilità basate sul Carisma») |
| idem | attack | Attack (già applicato come «Attacco») | proposta: «Tiri per colpire» | il testo italiano dice «ai tiri per colpire»; «Attacco» è l'attuale, da confermare |
| Spirit of the Beast (Spirito della Bestia) · `spirit-of-the-beast` | might | Aspect of Might | Aspetto della Potenza | testo `spells.it.json` |
| idem | swiftness | Aspect of Swiftness | Aspetto della Rapidità | testo `spells.it.json` |
| idem | insight | Aspect of Insight | Aspetto dell'Intuito | testo `spells.it.json` |

Nota: per il valore `fly`/`climb`/`swim` il glossario ha anche «Scalata», «Nuoto», «Volo» (voci brevi di `customItem.move.*` e `battleForm.speed.*`); ho scelto la forma «Velocità di …» perché la scelta è il tipo di Velocità che l'incantesimo concede.

## Fixture delle ricette
Dopo l'unione di `origin/lavoro/migliorie-6` (con la #431) esistono in `scripts/qa/fixtures`: `O3S4-guerriero-favore-L6.json`, `O3S4-mago-favore-L6.json`, `O3S4-mago-un-tiro-L5.json`. Le ricette VA6/VC5 sopra le citano correttamente.

## Lezione nuova / Candidato strumento
- Candidato strumento: `prereq.includes(<privilegio>)` in sottostringa («courageous»/«rage») → test di scansione prima/dopo su tutti i talenti per ogni modifica di `prereqValidator`.
- Candidati per nomi nuovi, scelte non risolte (valori ancora grezzi): climb/swim/fly (Traveler's Transit), mist (Tempest Form), lore-skill-check, cha-based, might/swiftness/insight (Spirit of the Beast); nomi italiani da approvare: «inglese → proposta» non proposti, solo CA e Attacco aggiunti.
