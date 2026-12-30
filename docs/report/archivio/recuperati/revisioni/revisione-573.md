# Revisione PR #573: residui creature 3 (QA n252, ricontrollo)

Branch `claude/residui-creature-3` (punta `d0798e081`) → `lavoro/migliorie-6`. Revisione in sola lettura.

## Esito
**0 alte, 0 medie, 2 basse.**

Il merge con `origin/lavoro/migliorie-6` (`4d2f70f81`) è pulito: `merge-tree` non dà conflitti, e il branch parte da `e4de468d2`, che contiene già #571 e #572.

## Rilievi

### B1 (bassa): la lista chiusa contiene una ventina di pezzi facili da tradurre
**Dove:** `src/utils/monsterRowsItScan.test.ts:59-68`, `KNOWN_NOTE_RESIDUE`.

I 31 pezzi vengono da circa 8 note uniche, ognuna di una sola creatura. Per esempio:
- «+2 status to all saves vs. bleed, death effects, disease, doomed, fatigued, paralyzed, poison, and sickened»;
- «vs. disease, poison, and radiation»;
- «vs. disease (critical failures become failures against diseases)»;
- «vs. spells (+4 status vs. earth)»;
- «vs. magical effects, +4 status vs. mental effects HP 350; Immunities aging…».

Va bene tenere in lista i pezzi che sono **testo dei dati incollato male**: `# arrows`, `composite shortbow`, `Immunities aging`, `mental effects HP #`, le due di Skarja (heartstone) e forse «fear and effects that render him clumsy».

Gli altri **circa 22 non sono difficili**:
- **condizioni già nel glossario:** doomed, drained, enfeebled, fatigued, paralyzed, sickened, cioè Condannato, Prosciugato, Indebolito, Affaticato, Paralizzato, Infermo;
- **parole semplici:** disease/Disease, poison, and Poison, death effects, and radiation, or fatigued;
- **bonus con un bersaglio da tabella:** «+# status to all saves vs. bleed / disease / spells», «+# status vs. earth / magical effects», «+# status to saves against spells and magic effects», «… against evil and necromancy spells and effects», «-# to all saves», «+# to Grab an Edge», «critical failures become failures against diseases».

Restano inglesi perché la nota si traduce «tutto o niente» per parte, e basta un elenco con una condizione non in tabella per lasciare in inglese tutta la parte.

Non è una scappatoia che nasconde regressioni: la lista è chiusa e c'è il controllo delle voci superate. Però lascia in inglese righe che si sistemano con poche voci.

**Fix proposto:**
- aggiungere a `SAVE_AGAINST_FREE_IT` (o alla lista dei bersagli) le condizioni e le parole sopra;
- gestire gli elenchi «X, Y, and Z» come fa già `mapListPieces`;
- `spells` → gli incantesimi, `magical effects` → gli effetti magici, `radiation` → le radiazioni, `bleed` c'è già;
- lasciare in lista solo i 6-7 pezzi di dati rotti.

### B2 (bassa): «riflessi» minuscolo all'inizio di una nota di TS, e il test lo fissa
**Dove:** `src/utils/monsterRowsIt.test.ts:212`, `monsterSaveNoteIt('(Reflex +16 against damaging effects)')` → `'riflessi +16 contro gli effetti dannosi'`.

Il nome del tiro salvezza è sempre maiuscolo nell'app («Riflessi: (…)», «Resilienza Mitica (Tempra e Riflessi)»). Il minuscolo viene dal ramo che traduce la voce; il dato inglese è già maiuscolo.

**Fix proposto:** restituire «Riflessi +16 contro gli effetti dannosi» e aggiornare l'attesa.

## Controlli fatti, senza rilievi

**Parentesi tolte.** `unwrapWholeParentheses` toglie solo una coppia che avvolge *tutto* il testo:
- `(a) (b)`, `(13 when broken); construct armor` e le parentesi non bilanciate restano invariate (ci sono i test);
- anche le note con più parti tutte avvolte, come «(22 against prey; see Spirit Hunter)», tengono separatori «;» e «,», quindi le parti restano distinte;
- nella scheda la nota di CA sta in una riga propria con «CA:» davanti, e quella dei TS in un paragrafo proprio (`GMMonsterStatBlock.tsx:780`, `:833`), quindi la parentesi esterna non serviva;
- in inglese non cambia nulla, perché la funzione italiana si applica solo in italiano.

**Attese cambiate.** Sono 7 righe, non 6: `monsterRowsIt.test.ts` 108, 114-116, 119, 121, 186. Tutte cambiano per la sola parentesi esterna; il testo tradotto resta identico.

**Termini.**
- Soglie / segmenti sono già nel glossario («Thresholds / segments / squares = Soglie / segmenti / quadretti»).
- Occultato è la condizione `concealed` (qui minuscolo, come aggettivo nella nota: ok).
- «armatura del costrutto guardiano» estende la voce già usata «armatura del costrutto».
- Mage Armor diventa Armatura Mistica, nome Remaster in `spells.it.json`.
- Resilienza Mitica è nel glossario («Resilienza Mitica (Tempra)»).
- Copertura, scudo alzato e «CA» sono coerenti.

**Codice nuovo.**
- «AC N …» → «CA …»: la ricorsione è corretta.
- I segmenti hanno singolare e plurale.
- «N with/without X» usa solo nomi noti (`knownNameIt`), altrimenti lascia il testo invariato.
- `against` si comporta come `vs.`.
- Per «mythic resilience (…)» la traduzione si applica solo se ogni TS è riconosciuto.

## Non verificato
Nessun test eseguito e nessuna prova nel browser. Le note sorgente le ho cercate nei dati generati delle creature con grep.
