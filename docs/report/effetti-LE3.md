# L-E3: effetti generici delle azioni nella libreria degli effetti

Branch `claude/effetti-LE3` (base `origin/lavoro/effetti-stampa-forme`, 3e294b7ca). Commit: vedi in fondo.

## Esito

5 voci nuove in `src/data/effect-library.json` (categoria `other`, solo percorsi), tutte provate in `activeEffects.test.ts` (blocco «L-E3»: attivata → il valore cambia; spenta → torna come prima). Regole del libro: Pathfinder Player Core (azioni di base e di esplorazione, testo ORC nei dati Foundry 8.6.1; pagine non verificate sul .txt, il testo delle `description` Foundry coincide con il Player Core).

| Voce (IT) | Cosa cambia sulla scheda | Frase della description implementata |
|---|---|---|
| **Cover** (Copertura) | scelta Minore / Standard / Maggiore. CA: +1 / +2 / +4 di circostanza (sempre, mentre l'effetto è attivo). Standard e Maggiore aggiungono, come **modificatori opzionali sul tiro**, Riflessi contro effetti ad area, Furtività (Nascondersi, Muoversi di Soppiatto, evitare di essere individuati) e iniziativa con Evitare Attenzioni | «Standard cover gives you a +2 circumstance bonus to AC, to Reflex saves against area effects, and to Stealth checks to Hide, Sneak, or otherwise avoid detection… greater cover… +4… lesser cover… +1 circumstance bonus to AC.» |
| **Avert Gaze** (Distogliere lo Sguardo) | +2 di circostanza ai tiri salvezza, modificatore opzionale con condizione «tratto visivo» | «You gain a +2 circumstance bonus to saves against visual abilities that require you to look at a creature or object.» |
| **Scout** (Esplorare) | +1 di circostanza all'iniziativa (bonus fisso finché l'effetto è attivo) | «You gain a +1 circumstance bonus to your initiative roll.» |
| **Follow The Expert** (Seguire l'Esperto) | scelte: abilità (16, senza Conoscenza) + competenza dell'alleato (Esperto / Maestro / Leggendario). Livello come bonus di competenza all'abilità (anche non addestrata) + circostanza +2 / +3 / +4 | «you can add your level as a proficiency bonus to the associated skill check, even if you're untrained. Additionally, you gain a circumstance bonus… (+2 for expert, +3 for master, and +4 for legendary).» |
| **Treat Disease** (Curare Malattia) | scelta +4 / +2 / −2 di circostanza; modificatore opzionale alle salvezze con condizione «tratto malattia» (non sempre attivo) | «+4 / +2 circumstance bonus… −2 circumstance penalty to its next saving throw against the disease.» |

## Prove (nel blocco «L-E3» di `activeEffects.test.ts`)

- Cover: per i tre gradi CA +1/+2/+4 di tipo circostanza (con `getAC`) e CA invariata a effetto spento; Minore non genera modificatori opzionali; Standard/Maggiore ne generano 3 (Riflessi, Furtività, iniziativa) col bonus giusto e nessun bonus fisso a Riflessi/Furtività. Cumulo: Cover Standard + «+2 circumstance bonus to AC» → +2 (non +4); Maggiore + (+2) → +4; Minore + (+2) → +2.
- Avert Gaze: 1 modificatore opzionale +2 circostanza su `all-saves` con `item:trait:visual`; salvezze senza il tratto invariate; compare tra i modificatori del tiro del pannello situazionale.
- Scout: iniziativa +1 (spento → invariata); con un altro bonus di circostanza +2 all'iniziativa vale +2, non +3.
- Follow the Expert: tre livelli/ranghi (3 Esperto = livello+2, 10 Maestro = livello+3, 15 Leggendario = livello+4 su un'abilità non addestrata); abilità addestrata = solo il bonus di circostanza (la competenza non si somma due volte); livello 4 e livello 12 danno bonus diversi (usa il livello del PG).
- Treat Disease: per i tre valori (4, 2, −2) un modificatore opzionale col valore giusto, condizione `item:trait:disease`; le salvezze normali non cambiano.
- Nomi italiani e testi delle scelte (it/en).

## Correzioni ai dati (errata: `EFFECT_RULE_FIXES` in `errataSystem.ts`; i JSON Foundry non sono toccati)

1. **Cover**: la ChoiceSet di Foundry ha valori-oggetto (`{bonus, level}`) che la libreria non sa scegliere, e le formule `…rulesSelections.cover.bonus` non si risolvevano (bonus 0, avviso «Formula variable not found»). Riscritta come scelta `lesser/standard/greater` (roll option `cover-level`) e una regola per grado. La copertura minore dà solo +1 alla CA e non permette di Nascondersi (testo della description e di Player Core): Foundry le dava +1 anche a Riflessi/Furtività, qui no.
2. **Follow The Expert**: il rango dell'alleato era 2/3/4 (non localizzabile); ora `expert/master/legendary` e un modificatore per rango. L'opzione «Lore» è tolta: una Conoscenza è un'abilità del personaggio (con il nome del suo argomento) e l'effetto non può nominarla.

## `@item.origin.level` (nota E7)

Nei 5 dati Foundry **non compare** `@item.origin.level`: Follow the Expert usa `@actor.level` (già risolto dalla formula, vale il livello del PG) e la ChoiceSet per il bonus dell'alleato, Scout ha un valore fisso. Nessun codice nuovo in `substituteFormula`; l'ipotesi del report di copertura («Follow the Expert / Scout hanno `@item.origin.level`») non si verifica.

## Cose NON applicate / decisioni

- **Cover, variante «Prone»** di Foundry (copertura maggiore +4 alla CA solo contro attacchi a distanza quando si è Proni): non inclusa; tre gradi come da richiesta.
- **Scout**: Foundry toglie l'effetto dopo il tiro d'iniziativa (`removeAfterRoll`); qui resta attivo finché il giocatore lo spegne. Allo stesso modo **Treat Disease** vale «per la prossima salvezza»: il giocatore lo spegne dopo il tiro.
- **Cover, condizioni mostrate**: sul modificatore opzionale compaiono le condizioni della regola («effetto ad area», «hai copertura»…); la Furtività le elenca in fila (Nascondersi, Muoversi di Soppiatto, evitare di essere individuati) anche se in Foundry sono alternative: limite di visualizzazione del pannello (`situationalEffects.ts` appiattisce gli `or`), non toccato perché fuori area.
- **Follow the Expert, selettore Furtività/Conoscenza**: nessun bonus fisso se il PG sceglie una Conoscenza (opzione tolta).
- **Carte Critical/Hero Point (P3)**: fuori lotto, come da brief. Voci non incluse: Critical Deck / Fumble Deck / Hero Point Deck (circa 40 effetti «altro», priorità 3, regole non applicabili dalla libreria: AdjustStrike, AdjustModifier, RollTwice, DamageDice...).
- Nessun doppione di toggle: non esiste in app alcun toggle/pannello per Copertura, Distogliere lo Sguardo, Esplorare, Seguire l'Esperto o Curare Malattia (grep su `src/` + situazionale: solo l'azione «Mettersi al Riparo» tra le azioni base e `GuardianModal`/`guardianSimpleFeats` per la copertura del Guardiano, che non danno bonus alla CA come toggle).

## Terminologia italiana (nuova, da confermare)

`NAME_IT_OVERRIDES` (`effectLibrary.ts`): «Copertura» (già in `gmCheat.rule.cover.*`), «Distogliere lo Sguardo» e «Curare Malattia» (già in `translations.ts`), «Seguire l'Esperto» (già in `actions.it.json`), **«Esplorare»** per l'azione Scout (nuova: coerente con «Esplorare la Posizione» di Scout Location; il nome di `translations.ts` «Esploratore» è quello di un'altra voce e uscirebbe sbagliato per questa). Stringhe UI nuove (it/en): `effects.choiceLabel.cover/followTheExpertSkill/followTheExpertProficiency`, `effects.choiceValue.lesser/standard/greater/expert/master/legendary` + le 16 abilità, `situational.situation.cover-level:standard/greater`, `area-effect`, `avoid-detection`.

## File toccati

`src/data/effect-library.json`, `src/data/effectLibrary.ts` (nomi IT), `src/data/errataSystem.ts` (correzioni Cover e Follow The Expert), `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/activeEffects.test.ts`, `src/utils/effectSuggestions.test.ts` (elenco voci senza fonte: +5), `docs/LEZIONI-AGENTI.md`, questo report. Nessun altro file.

## Verifiche

- `npx vitest run src/utils/activeEffects.test.ts src/utils/effectSuggestions.test.ts src/data/fixKnownTypos.test.ts`: verde (activeEffects 96 test).
- `npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`: 10/11, rosso solo il ratchet `effects/Benediction: 0 → 1` (preesistente, non mio); nessuna regola ignorata in più dalle 5 voci.
- `tsc` e `check:delegato`: vedi sotto.

Non verificato: suite completa; nessuna prova nel browser.

## Da ricontrollare nel browser (1440 e 375 px)

1. Pannello effetti → «Aggiungi effetto» → «Copertura»: il selettore «Tipo di copertura» con tre voci; scelto «Copertura (+2)» la CA sale di 2 e compare tra gli effetti attivi; il modificatore opzionale Riflessi/Furtività sul tiro mostra le condizioni leggibili.
2. «Seguire l'Esperto»: i due selettori («Abilità», «Competenza dell'alleato») e, scelta un'abilità non addestrata, il modificatore sale di livello + bonus.
3. «Distogliere lo Sguardo» e «Curare Malattia» compaiono nel selettore con il nome italiano; «Esplorare» alza l'iniziativa di 1.

## Ritocchi (revisione di Coord-A)

1. **Masked Casting + Distogliere lo Sguardo (M)**: ogni effetto di libreria attivo produce `self:effect:<slug>` (`getLibraryEffectToggles` in `situationalToggles.ts`, incluso in `getDerivedToggles`/`getEffectiveToggles`). In `situationalEffects.ts` quell'atomo è escluso dai toggle richiesti dal pannello: con l'effetto attivo il toggle «Sguardo distolto» non compare e il +2 di circostanza del talento (azione «disbelieve») esce come modificatore del tiro su tiri salvezza e prove di abilità. Senza l'effetto il toggle resta. Test: tre casi nel blocco L-E3 (senza effetto, con effetto, slug generico `self:effect:scout`). File in più: `src/utils/situationalToggles.ts`, `src/utils/situationalEffects.ts`.
2. **Seguire l'Esperto + Improvvisazione Senza Addestramento (B)**: test a livello 5, 7, 9 su Artigianato non addestrato: competenza = max(Improvvisazione, livello), mai la somma, più la circostanza. Nota: al livello 5 il talento dà livello − 1 = 4 (testo: −2 fino al 4, −1 al 5-6, livello dal 7), non 3; con l'effetto il totale è livello (5) + circostanza.
3. **Chiavi con prefisso (B)**: valori `cover-lesser/standard/greater` e `fte-expert/master/legendary` in `errataSystem.ts` e chiavi `effects.choiceValue.cover-*`/`fte-*` (en/it).
4. **Atomi della scelta (B)**: in `situationalEffects.ts` gli atomi che coincidono con le scelte già fatte dell'effetto (`cover-level:cover-standard`) non compaiono tra le condizioni; tolte le chiavi `situational.situation.cover-level:*`. Test sulle condizioni di Cover.
5. **Glossario (B)**: «Scout = Esplorare» in `docs/GLOSSARIO-IT.md`.

Verifiche: `activeEffects`, `situationalEffects`, `situationalToggles`, `situationalUnresolved` (132 test) e 11 file di effetti collegati (177 test) verdi. Non verificato: suite completa, browser.
