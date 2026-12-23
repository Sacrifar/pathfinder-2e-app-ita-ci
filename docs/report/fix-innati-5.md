# Seguiti degli innati, quinto giro

## Esito

Fatti i quattro punti. Branch `claude/fix-innati-5` (da `2f7fe7c47`), PR in bozza [#718](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/718) verso `lavoro/migliorie-6`. La base è poi avanzata (#713 e oggetti consumabili): è già unita nel branch, con un solo conflitto in `qaFixtures.ts`.

| Punto | Commit | Esito |
|---|---|---|
| 1. Percezione/abilità e iniziativa contate due volte | `9a7b93d71` | corretto per ogni fonte; censimento sotto |
| 2. `RollableStatBox` e varianti CSS | `b7e225a00` | tolti |
| 3. Riga «Grig» del Kirakor Sprite | `99934e5af` | corretta |
| 4. Effetti di libreria | `055786e0d`, `ecc878510` | 8 voci nuove con contatori |

Revisione approvata senza rilievi; `check:delegato` e `test:guardie` verdi dopo una correzione all'audit del testo italiano (sotto, «Comandi eseguiti»).

### Censimento del punto 1

Nessun talento nei dati (né nelle regole supplementari) ha una penalità o un bonus senza tipo che nomini sia Percezione o un'abilità sia l'iniziativa. Con lo stesso schema ma **con tipo** (lo stesso tipo non si cumula, quindi non raddoppiava): Smile at Failure, Ant Kholo, Standard of the Primeval Howl, copertura/Starsong; effetti Daydream Trance e Juggernaut Mutagen ×4. Clockwork Cloak ha numeri diversi sulle due voci (restano due). Il raddoppio vero succedeva con un **talento fatto in casa** (due bonus senza tipo, Percezione e Iniziativa) e con una regola `['skill-check', 'initiative']`.

## File e comportamento

- `utils/initiativeSkill.ts`: un modificatore gemello (stessa fonte derivata `effect|feat|classFeature|equipment|customPack`, stesso tipo, stesso numero) sull'iniziativa conta una volta.
- Tolti `components/desktop/RollableStatBox.tsx` e il CSS morto; riga relativa in `audit/testoItComponenti.ts`.
- `data/innateSpellSourcesAncestry.ts`: la riga `gfXSF1TafBAmZo2u` si chiama «Kirakor Sprite» (a schermo il nome era già giusto, era sbagliato il campo `source`).
- Libreria (475 → 483 voci): **Expel Maelstrom** Successo (−1 di stato a TS e abilità, 1 minuto), Fallimento o Fallimento critico (−2, 10 minuti), Sfortuna (tira due volte, tieni il peggiore, un uso); **Invoke Defense** (resistenza = metà livello), **Invoke Movement** (scavare, scalare, volare, nuotare), **Invoke Offense** (attacco senz'armi 1d8 spirituale, rune del colpo potente ai livelli 5/12/20); **One with the Spirits** (guarigione rapida 5, Occultato, runa Tocco Spettrale, interruttore «danno spirituale»); **Trance of Celerity** (+5/+10/+15/+20 piedi secondo Cursebound).
- Contatori: due campi nuovi, `countdown` (round dalla durata dell'effetto; messo anche a Enter Spirit Trance, che non l'aveva) e `partOf` (le Invocazioni prendono i round che restano alla trance e finiscono con lei: `dropOrphanedParts`, usato da spegnimento, turno e fine round).
- Correzioni ai dati Foundry (`errataSystem.ts`): rune di Invoke Offense in tre regole numeriche; scelte di Invoke Movement scritte a mano; tolta la scelta del grado da Expel Fallimento; in One with the Spirits la `DamageAlteration` diventa `ItemAlteration` del tipo di danno.
- `utils/effectInstances.ts`: `LIBRARY_EXTRA_RULE_KEYS` (per nome di voce) al posto di `LIBRARY_STRIKE_DICE_EFFECTS`.
- `utils/grantedStrikeAlterations.ts`: il lettore dei Colpi decide i confronti sul livello (`gte self:level`).
- `utils/situationalEffects.ts`, `SituationalEffectsPanel.tsx`, `rollOptionToggleName.ts`: riga del pannello «I Colpi infliggono danno spirituale al posto del loro» (solo per effetti di libreria).
- Nuovo `data/custom-items/effects/effect-trance-of-celerity.json` (Foundry non ha l'effetto).

## Regole (libro e frase della `description`)

- Expel Maelstrom, Dark Archive Remastered pp. 168-169: «sending the energy to reside in one unlucky creature within 60 feet», esito sulla salvezza su Volontà; successo −1 di stato a tiri salvezza e prove di abilità per 1 minuto, fallimento −2 per 10 minuti, fallimento critico come fallimento più tirare due volte la prossima.
- Invoke Defense/Movement/Offense, Divine Mysteries p. 294: «You're under the effects of Enter Spirit Trance» … «for the duration of your spirit trance»; «If you use Invoke Defense again … you lose the previous resistance».
- One with the Spirits, Divine Mysteries p. 295: «For 1 minute, you gain fast healing 5 and you become concealed … you can choose to have that Strike deal spirit damage».
- Trance of Celerity, Dark Archive p. 189: «+5-foot status bonus to your Speeds for 1 minute», +10/+15/+20 con cursebound 2/3/4.

## Altri lettori controllati

Colpi (`getStrikeLine`: Pugno, pugnale, arco, attacco concesso), velocità, resistenze, condizioni effettive, guarigione rapida, suggerimenti, anteprima in italiano, carta dell'effetto ricevuto, offerte agli alleati e doni del GM (non cambiati: passano da `activateEffect`, quindi senza contatore), pannello situazionale, audit `ruleCoverage` / `ruleFields` / `loader.fidelity` / `rangeRules`. La scheda mobile attiva gli effetti dalla stessa strada (`DesktopCharacterLayout` → `activateEffectFromItem` → `activateLibraryEffect`).

## Comandi eseguiti (con risultato)

- File di test dell'area (`--poolOptions.forks.maxForks=2`): 87 file / 1137 test verdi; dopo l'unione della base, fixture QA, caratterizzazione dei danni, libreria, i18n e pannello: 40 file / 3674 verdi (32 saltati).
- `maelstromRivethunEffects.test.ts`: 52/52; `importCycles.test.ts` verde.
- Audit singoli `ruleCoverage`, `ruleFields`, `loader.fidelity`, `rangeRules`: verdi anche sulla punta con la base unita (157 test), dopo le registrazioni (`ruleCoverage.ts`/`.json`, `ruleFields.known.ts`; tolto il «buco noto» vecchio di Kishin Rage, i cui dadi sono letti dal lotto I1).
- `npx tsc -b`: 0. `npx eslint` sui file toccati: 0 errori, 2 avvisi che c'erano già.
- Dopo il via del coordinatore, con la base `2e6f0c988` (#715) unita e i dati rigenerati: `tsc -b` 0; `check:delegato --base origin/lavoro/migliorie-6` VERDE (42 file).
- test:guardie (senza `--skip-audit`): prima corsa ROSSA su `testoIt.audit` («Maelstrom Resurgente» letto come inglese, perché ora i dati hanno «Expel Maelstrom»); aggiunto «maelstrom» tra i prestiti ammessi in `audit/testoIt.eccezioni.ts`. Rilanciati per intero `check:delegato` (VERDE) e test:guardie: tutto verde in 557 s (5471 + 195 + 14 test).

## Checklist

1. Test rosso prima del fix: sì per i punti 1, 3, 4 (vedi sotto).
2. Stringhe in entrambe le lingue: sì (note, scelte, riga del pannello, interruttore, nomi).
3. Nomi inglesi nell'interfaccia italiana: no; l'anteprima IT delle 8 voci è provata senza chiavi né inglese.
4. Slug e `_id`: n.a. per i nuovi rilevatori (le voci sono per nome); il registro innati è provato su ogni riga di retaggio.
5. Livello: sì (rune di Invoke Offense a 4/5/12/20, resistenza, Cursebound 0-4).
6. Righe inerti nel pannello: no; la riga nuova cambia il tipo di danno di ogni Colpo ed esiste solo con l'effetto acceso.
7. Dati calcolati non salvati: sì, tutto deriva dall'effetto; spento, torna come prima.
8. Desktop e mobile: stessa logica; ricette a 1440 e 375.
9. Doppia applicazione: sì (il gemello dell'iniziativa; il +1 spirituale della trance si somma al tipo del Colpo senza raddoppiare: «1d4+12 spirit»).
10. Report e codice: conteggi controllati sul codice.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a. (`countdown` è su 5 voci lette una a una: Expel ×2, Enter Spirit Trance, One with the Spirits, Trance of Celerity; `partOf` sulle 3 Invocazioni).
14. Test di tutta l'area: sì; riscritti sulla regola `fortuneEffects` (Expel Sfortuna non è più esclusa: la lista di `sf2-effetti-fortuna.md` la dava come effetto messo sul nemico, ora è una voce `received` per chi la subisce), `activeEffects` (ricevuti 56 → 59), `effectSuggestions` (talenti 108 → 113), `allyExtraRules`, `effectsWithoutSource`.
15. Tutte le strade dello stesso dato: sì per tipo di danno e rune (riga del Colpo, scomposizione del danno, caratterizzazione); la finestra dei dadi non è provata.
16. Collisioni e doppioni: sì (riaccendere una voce la rinnova invece di raddoppiarla; l'interruttore ha un atomo suo).

## Test visti rossi prima del fix

- `utils/initiativeTwinModifier.test.ts` › «talento che nomina Percezione e iniziativa» e «talento fatto in casa…» (4 rossi su 7).
- `data/innateSpellSourcesAncestry.test.ts` › «every heritage row is named like the heritage it points at» («Grig → Kirakor Sprite»).
- `utils/maelstromRivethunEffects.test.ts`: rosso prima delle voci; poi › «Offesa al livello …» (rune non applicate) e › «“i Colpi infliggono danno spirituale” è un interruttore del pannello» (nessuna riga).
- Stesso file › «riaccesa dopo averla spenta, l'interruttore riparte spento» (restava acceso: «1d4+7 spirit»; trovato dalla revisione dell'advisor).
- Punto 2: solo cancellazioni, nessun test nuovo.

## Misure CSS

- Letto `docs/CSS-MAPPA.md` («Prima di toccare un CSS»): sì. Solo cancellazioni in `desktop.css` e `components.css` di regole che nessun elemento usa.
- Elementi toccati: nessun elemento a schermo (`.stat-box-label`, `.stat-box-value`, `.stat-box.hp`, `.stat-box.ac`, `.save-box`, `.ability-box`, `.stat-box.rollable`, `.stat-box-roll-hint`, l'animazione `pulse-red` che nessun'altra regola usa). `.stat-box` semplice resta (lo usa `EquipmentBrowser`).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| nessuno (regole morte) | — | — | — | — |

## Da ricontrollare nel browser

Ogni riga a 1440 e 375, in italiano e in inglese.

1. Fixture `I5a-guerriero-invocatore-L16`, «+Bonus → Effetti»: accendere Trance dello Spirito, Invocare l'Offesa, Invocare la Difesa (contundente), Invocare il Movimento (scavo), Uno con gli Spiriti. Atteso: cinque carte con «1 minuto rimasto»; Pugno `1d4+11` contundente +1 spirituale; Invocare l'Offesa `3d8+12` spirituale; pugnale `1d4+11` perforante +1 spirituale; arco lungo `1d8+6` perforante; resistenza contundente 8; scavo 12 ft (in italiano in metri), terra 25 ft; 20 PF temporanei; guarigione rapida 5; Occultato; Tocco Spettrale sui Colpi.
2. Stessa scheda, Effetti situazionali: riga «Danno spirituale (Uno con gli Spiriti)», spenta. Accesa: Pugno `1d4+12` spirituale, pugnale `1d4+12` spirituale, arco `1d8+6` spirituale; il tiro dei danni nella finestra dice spirituale.
3. Spegnere la Trance: spariscono anche le tre Invocazioni, resta Uno con gli Spiriti. Spegnere Uno con gli Spiriti: la riga del pannello sparisce e i Colpi tornano com'erano.
4. Dieci «fine turno / inizio turno» con la Trance e le Invocazioni accese: finiscono insieme.
5. Fixture `I5b-oracolo-celerita-L4`: Trance di Celerità → Velocità 25 → 35 ft, contatore di 1 minuto.
6. Stessa scheda, cercare «Espellere il Vortice»: tre voci. Successo: −1 a TS e abilità, 1 minuto; Fallimento: −2, 10 minuti, nota sul fallimento critico, nessuna scelta del grado; Sfortuna: spunta «tira due volte» su un tiro salvezza, che spegne l'effetto.
7. Pacchetto personalizzato (dalla Home): talento con due bonus senza tipo da −1, Percezione e Iniziativa; aggiunto a un personaggio, l'iniziativa scende di 1 (non di 2), anche tirandola con Furtività.
8. Fixture `I4d-sprite-kirakor-L5`: la fonte di Parvenza si legge come Spiritello Kirakor.
9. Equipaggiamento: i riquadri `.stat-box` nel dettaglio di un oggetto sono come prima.

## Decisioni

- Contatori solo accendendo dal menu degli effetti; doni del GM e offerte restano senza (come prima).
- Riaccendere One with the Spirits riporta l'interruttore «danno spirituale» a spento (anche quando si rinnova la carta già accesa).
- La descrizione della Trance di Celerità è in inglese, come quelle di tutte le voci di libreria (il menu la segna `lang="en"`).
- Le Invocazioni senza trance accesa si accendono comunque, senza contatore, con una nota; accesa poi la trance, finiscono con lei.
- One with the Spirits ha il suo minuto e non dipende dalla trance (il requisito vale solo all'uso).
- Expel Maelstrom: tre voci «ricevute»; il fallimento critico è Fallimento + Sfortuna, senza chiedere il grado.
- Il divieto di Nascondersi, il ritorno a 30 PF e «una volta all'ora» di One with the Spirits restano nella nota: la scheda non li traccia.
- Trance of Celerity scritta a mano, segue il valore attuale di Cursebound; vale +5 anche per chi non è oracolo.
- Nomi italiani nuovi (inglese → italiano): «Expel Maelstrom (Success)» → «Espellere il Vortice (Successo)»; «(Failure or Critical Failure)» → «(Fallimento o Fallimento critico)»; «(Misfortune)» → «(Sfortuna)»; attacco «Invoke Offense» → «Invocare l'Offesa»; «Burrow Speed» → «Velocità di scavo»; «Movement type» → «Tipo di movimento»; «Resistance type» → «Tipo di resistenza»; interruttore «Spirit damage (One with the Spirits)» → «Danno spirituale (Uno con gli Spiriti)»; riga «Strikes deal {type} damage instead of their own» → «I Colpi infliggono danno {type} al posto del loro». Riusati i nomi dei talenti per le altre voci.

## Non verificato

- Nessuna prova nel browser (da brief).
- Suite completa, `test:isolated` per intero, build.
- Il tiro nella finestra dei dadi con l'interruttore acceso (verificata la riga del Colpo).
- Le forme di battaglia non leggono il tipo di danno di One with the Spirits.

## Visto di passaggio

- Proximity Alert, Elven Instincts, Ambush Awareness ed Eye of Ozem («+2 to Perception checks as initiative») valgono anche quando l'iniziativa si tira con un'abilità: in `initiativeSkill.ts` è escluso solo Battlefield Surveyor.
- La chiave `dice.skillCheck` (`en.ts`/`it.ts`) non la usa più nessuno.
- Nella cartella delle note condivise c'è `W-confronto-durate.txt` (confronto tra durate degli effetti e delle fonti): se un lotto le porta in libreria, il campo `countdown` è il punto dove accendere i contatori. Non ho visto un branch che ci lavori.

## Advisor

Consultato prima del punto 4 e alla fine.

## Lezione nuova / Candidato hook / Candidato strumento

Nessuna.
