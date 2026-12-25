# Fix 1G «forme» (ondata 1, giro 2: N08 + N09)

## Esito

Fatto: le 22 chiavi (15 di N08, 7 di N09) sono a zero. Branch `claude/fix-1g-forme` da `origin/lavoro/migliorie-6` (`e9dbf93d4`, invariato a fine lavoro: 1F non era ancora unito).

**File fuori dall'elenco del brief:** `utils/battleFormView.ts`, `utils/battleFormState.ts`, `utils/inventorArmor.ts`, `utils/situationalEffects.ts` (2 righe), `utils/battleFormRollModifiers.ts` (nuovo), `data/battleFormMinRank.ts`, e sotto `src/audit` anche `compagniPgLib.ts` e `k16Occorrenze.audit.test.ts`.

## File e comportamento

| File | Cosa |
|---|---|
| `src/data/errataSystem.ts` | blocco nuovo e contiguo `fixKnownBattleForm` / `BATTLE_FORM_FIXES`, prima di `fixKnownEffectRules`; nessuna riga esistente toccata |
| `src/data/battleForms.ts` | applica l'errata; legge anche `FlatModifier`, `BaseSpeed`, `Strike`, `CreatureSize`, `AdjustStrike` (volo, danno fisso, bonus a TS e CA, Velocità del drago, taglia, tentacolo, proprietà); `morph` |
| `src/data/battleFormMinRank.ts` | stessa errata (rango del Kaiju): fuori elenco del brief, serve perché `migrateCharacter` e la vista non divergano |
| `src/utils/battleFormView.ts` | (fuori elenco del brief) danno fisso, proprietà dei Colpi, Colpo del morph con attacco e danni del PG, interruttori della CA (`ac.optional`), flag `morph` |
| `src/utils/battleFormRollModifiers.ts` (nuovo), `src/utils/situationalEffects.ts` (2 righe, fuori elenco) | i bonus ai tiri salvezza della forma attiva diventano spunte sul tiro salvezza del PG |
| `src/utils/battleFormState.ts`, `src/utils/inventorArmor.ts` (fuori elenco) | `isActiveMorph`: il tentacolo di Devouring Dark Form non ignora più la penalità dell'armatura (prima attivarlo contava come forma di battaglia) |
| `src/utils/battleFormTab.ts` | la forma Kaiju si offre solo a chi ha Heart of the Kaiju; la scheda Forma si apre anche con l'incantesimo del vaso Devouring Dark Form (tratto morph, non polymorph: prima l'Animista non la vedeva) |
| `src/components/desktop/BattleFormTab.tsx` | spunta CA del coro, note delle proprietà sui Colpi, nota del tentacolo, avviso «morph» al posto di quello sulle mani |
| `src/i18n/it.ts`, `en.ts` | `battleForm.warn.morph`, `battleForm.ownStrike`, `battleForm.acOptional`, `battleForm.property.silver`, `battleForm.property.ghost-touch`, `situational.situation.resist-move` |
| `docs/MAPPA-APP.md` | voce «Forme di battaglia» |

Nessun nome italiano nuovo di Colpo: usati solo quelli già nel codice (Tentacolo, «runa Tocco Spettrale» da `defense.custom.ghostTouch`). I nomi approvati dei Colpi delle forme (Stivale, Detriti Scagliati…) NON sono in questo lotto: le chiavi `testo:forma-colpo-in-inglese:*` non erano tra le 22.

## Chiavi: prima → dopo

### compagni (N08, 15 chiavi)

| chiave | prima → dopo | correzione (fonte) |
|---|---|---|
| `forma:testo-diverso:Angel Form:bonus-danni` | 8 → 0 | 9° rango: +20 su ogni Colpo (Impossible Magic p. 122) |
| `…Angel Form:pf-temporanei` | 2 → 0 | Tennin al 7°-8°: 40 PF temporanei («40 temporary Hit Points», comuni a tutte le scelte, p. 123); Foundry li scriveva fuori dal valore del bracket |
| `…Daemon Form:pf-temporanei` | 20 → 0 | 20 PF temporanei (p. 130) |
| `…Daemon Form:dadi-dei-colpi` | 5 → 0 | artiglio del Meladaemon 1d6 tagliente (p. 130) |
| `…Daemon Form:bonus-danni` | 5 → 0 | +12 su fauci e artiglio |
| `…Demon Form:colpi-a-distanza` | 1 → 0 | detriti: «range increment 20 feet» (p. 131), non una portata; tipo contundente (era tagliente) |
| `…Demon Form:dadi-dei-colpi` | 5 → 0 | stessa causa |
| `…Demon Form:bonus-danni` | 10 → 0 | «your damage bonus is +12»: Brimorak 10 → 12, detriti 6 → 12 (lettura piana: il testo non dà un bonus diverso al Colpo a distanza) |
| `…Demon Form:velocita` | 2 → 0 | Brimorak e Kithangian 30 (l'errata aggiunge una regola in coda: 105 → 106 regole in `battleForms.test.ts`) |
| `…Devil Form:attacco` | 10 → 0 | ala (Coarti) e zoccolo (Vordine) 22 → 20 (p. 132) |
| `…Devil Form:bonus-danni` | 15 → 0 | tutti i Colpi +12 |
| `…Devil Form:velocita` | 1 → 0 | Vordine solo 25 |
| `…Dinosaur Form:velocita` | 2 → 0 | Deinonico 40, Stegosauro 30 (in più: coda dello Stegosauro perforante, Player Core) |
| `…Element Embodied:abilita` | 6 → 0 | +36 (Impossible Magic p. 134 e Secrets of Magic p. 102) |
| `forma:non-attivabile:Monstrosity Form` | 1 → 0 | la forma Kaiju passa da rango 20 a 9: sono i numeri del 9° rango di Monstrosity Form (CA 22, 25 PF, attacco +31, Atletica +33) e il talento Heart of the Kaiju lo dice («damage values already include the extra die from being a 9th-rank spell»; AP, non nei manuali .txt). Offerta solo con quel talento |

Daemon Form: in più il +2 di stato contro la morte vale per tutti i daemon (testo comune, p. 130; Foundry lo dava solo al Meladaemon) e quello contro le malattie resta del Leukodaemon.

### k16 (N09, 7 chiavi)

| chiave | prima → dopo | come |
|---|---|---|
| `forma:bonus-al-volo` | 4 → 0 | +10 al 5°, +15 dal 6° (Player Core, Aerial Form) |
| `forma:bonus-ts-e-ca` | 8 → 0 | TS: spunte sul tiro salvezza del PG in forma; CA del coro: spunta nella scheda Forma (nascosta se non cambierebbe nulla) |
| `forma:danno-extra-condizionale` | 2 → 0 | non è condizionale: artiglio del Deinonico 1 sanguinamento persistente (riga a parte, senza tasto: non c'è niente da tirare), corno dell'Unicorno +1 spirituale nel tiro |
| `forma:velocita-del-drago` | 3 → 0 | scavare 20, scalare 40, nuotare 60 piedi secondo il drago |
| `forma:colpo-mancante` | 1 → 0 | tentacolo di Devouring Dark Form: attacco e danni del PG (morph, non forma di battaglia) |
| `forma:taglia` | 1 → 0 | Kithangian Grande |
| `forma:proprieta-dei-colpi` | 2 → 0 | nota sui Colpi: fuoco come argento (Luna), Tocco Spettrale (Unicorno) |

Effetto collaterale: `forma:altre-regole-senza-effetto` (non mia) **10 → 9** e `KNOWN_SPLIT['niente-da-classificare']` **600 → 599**: la `RollOption` di Dragon Form ora ha effetto, perché le Velocità del drago passano dalle opzioni.

## Modifiche sotto src/audit

- `compagni.known.ts`: tolto il blocco `FORM_KNOWN` (15 righe) e i 15 numeri in `KNOWN_CASES`.
- `k16Occorrenze.known.ts`: tolte le 7 righe `forma:*`; `forma:altre-regole-senza-effetto` 9; split 599.
- `k16OccorrenzeGruppi.ts`: tolti i 7 gruppi `defect`.
- `k16OccorrenzeForme.ts`: 5 chiavi nuove in `PARSED`; le destinazioni includono `getBattleFormSaveModifiers`; tolto il codice che cercava a mano i valori di chiavi non lette (ora tutte lette).
- `k16Occorrenze.baseline.json`: rigenerata con `AUDIT_UPDATE_BASELINE=1` (giro completo): cambiano solo righe `battleForms:*` (21 regole ora con effetto più `Dragon Form#1:RollOption`; 9 escono da «atteso-assente»).
- `k16Occorrenze.audit.test.ts`: `dataPrint()` include le 5 liste nuove, così il controllo «regole ripristinate dopo l'ablazione» le vede.
- `compagniPgLib.ts` (**aspettativa d'audit cambiata**): l'audit voleva che ogni forma attivata ignorasse la penalità dell'armatura, anche il tentacolo. War of Immortals (Devouring Dark Form, tratti «uncommon animist focus morph»; solo squalo ed elementale «loses the morph trait and gains the polymorph trait»): col tentacolo non è una forma di battaglia. Ora per il morph l'audit verifica che penalità e Velocità **restino** (chiave `pg:morph-ignora-penalita-armatura`).
- ⚠️ `KNOWN_SPLIT` è la riga che va sempre in conflitto con gli altri lotti K16.
- `compagniFormeLib.ts`: tolta l'unica voce di `TEXT_EXCEPTIONS` (vedi «Danni di Element Embodied»).

## Danni di Element Embodied (decisione del coordinatore)

Si passa a **Impossible Magic p. 134**: il testo dell'incantesimo nei dati è già quello (+15), e nella scheda testo e numeri non coincidevano. Prima l'app seguiva il «listed damage» di Secrets of Magic p. 101. Valori verificati sul .txt:

| Elemento | Colpo in mischia | Colpo a distanza (dadi: prima → dopo) | prima (mischia / distanza) → dopo |
|---|---|---|---|
| Aria | Folata 3d12 | Saetta 3d12 → 3d10 | +11 / +4 → +15 |
| Terra | Pugno 3d12 | Masso 4d8 → 3d8 | +15 / +6 → +15 |
| Fuoco | Viticcio 3d10 (più 2d6 persistenti) | Scintilla 4d8 → 3d8 | +12 / +6 → +15 |
| Metallo | Lama 3d12 | Scheggia 4d8 → 3d8 | +15 / +6 → +15 |
| Acqua | Onda 3d12 | Getto 4d8 → 3d8 | +18 / +6 → +15 |
| Legno | Ramo 3d10 | Seme 4d8 → 3d8 | +18 / +6 → +15 |

`TEXT_EXCEPTIONS` di `compagniFormeLib.ts` è ora vuota: l'audit confronta anche il bonus ai danni di Element Embodied (in mischia) col testo di Impossible Magic. I Colpi a distanza l'audit non li confronta: li provano i test di `battleFormN08.test.ts` (uno per elemento). `battleFormView.test.ts` (Scintilla non toccata da Indebolito): attesa riscritta da `4d8+6` a `3d8+15`.

Nella stessa passata (rilievo basso della revisione): i detriti scagliati dell'Abrikandilu hanno il solo tratto `unholy` («range increment 20 feet, unholy», senza unarmed).

## Decisioni richieste

Nessuna.

## Fuori lista (differenze trovate leggendo i manuali, NON corrette; l'audit non confronta dadi extra, tipi di danno e tratti)

- Devil Form, Coarti: mancano +1d6 spirituale (morningstar) e +1d6 fuoco (ala) (IM p. 132).
- Devil Form, Levaloch: il dado di precisione chiede `off-guard` dove il testo dice `clumsy`.
- Daemon Form, Meladaemon: un +1d6 spirituale su ogni Colpo che il testo non dà (solo l'artiglio ha +1d6 vuoto/void).
- Demon Form, Vloriak: l'artiglio è tagliente e agile invece che perforante.
- Sarglagon: tratti dei Colpi incompleti (magical, unholy). Meladaemon: mancano magical e unholy (fauci, artiglio) e void (artiglio).
- Aberrant Form: la scelta si chiama «Otyugh» (nome legacy) e dà +2 solo contro le malattie; il testo di oggi è «Ofalth», +2 contro malattie e veleni.

## Non verificato

- Browser: nessun dev server né browser aperto.
- Devouring Dark Form, tentacolo: provati attacco e danni di un Mago senza rune; rune dei Bendaggi, specializzazione e Ira passano dalle stesse funzioni del Pugno ma non hanno un test proprio.
- Le forme del Druido dal modale (`druidWildShape`) hanno numeri propri e non passano da queste errata.
- Un morph attivo impedisce ancora la Forma Selvaggia (`druidWildShape.ts`, `!character.battleForm`): caso raro (Animista e Druido insieme), lasciato com'era.
- Devouring Dark Form: «squalo» si offre dal 2° rango ed «elementale d'acqua» dal 5° (prima, con la scheda ora raggiungibile, lo squalo al 1° dava una forma senza numeri; corretto). «Verme delle caverne» e «serpente marino» seguono solo il rango (8°): il testo chiede anche il talento Monstrous Inclinations e l'apparizione Appostato nell'Oscurità Divoratrice, che l'app **non** controlla.
- Suite completa, `test:isolated` intero e build: non lanciati (li fa il coordinatore).

## Altri lettori controllati

- Dati delle forme: `battleFormView`, `battleFormState`, `battleFormTab`, `BattleFormTab.tsx`, `battleFormMinRank` (`migrateCharacter`), `battleFormRollModifiers`.
- Forma attiva (`getActiveBattleForm` / `isInBattleForm` / `.battleForm`): `inventorArmor` (penalità e interruttore manuale: ora escludono il morph), `DruidModal` (solo il collegamento alla scheda Forma), `druidWildShape` e `druidWildShapeBattleForm` (vedi sopra), `SituationalEffectsPanel` (passa da `showManualBattleFormToggle`).
- Spunte sui TS: `listOptionalRollModifiers` → pannello situazionale, `SurvivalHeader` e `MobileCharacterSheet`, tutti con `applyArmedModifiers` (stesso tipo di bonus: non si somma, provato).
- Devouring Dark Form in altri moduli: solo `animistApparitions` / `animistApparitionCasting` (concedono l'incantesimo) e `animistSimpleFeats` (testo): nessun secondo Colpo.

## Da ricontrollare nel browser (desktop e mobile 375/1440)

- Scheda Forma, Forma Angelica «Corale»: nella casella CA compare la spunta «+1 CA, solo se: …»; spuntandola la CA sale di 1.
- Scheda Forma, Fey Form «Unicorn» e Cosmic Form «Moon»: sotto ogni Colpo la riga della proprietà.
- Scheda Forma, Devouring Dark Form «Tentacle» (serve l'incantesimo del vaso dell'Animista): Colpo «Tentacolo» con la nota e l'avviso «Non è una forma da battaglia».
- Con Devil Form «Levaloch» o Daemon Form attiva: sul tiro salvezza (intestazione di sopravvivenza e pannello situazionale) compare la spunta della forma con la condizione in italiano.

## Comandi eseguiti

Vitest sempre con `minForks=1 maxForks=2`, in coda quando sul PC giravano le altre sessioni. Una volta `tsc -b` è partito mentre altre sessioni avevano un vitest in corso (svista mia).

- `npm run generate:pf2e-data`: ok.
- Test mirati (forme, armatura, pannello situazionale, errata): ultimo giro 29 file, 369 test verdi.
- `situationalNoChange`: verde (base invariata).
- `npx tsc -b`: 0 errori (anche dentro `check:delegato`). ESLint sui file cambiati: 0 errori.
- **test:guardie: esito** verde. Primo giro rosso su `tipiDanno.audit` (l'elenco dei tratti che avevo scritto per il Meladaemon contiene «void» ed era letto come elenco di tipi di danno: tolto). Ultimo giro sullo stato finale (`f46a3a50b`): principale 63 file / 3708 test verdi, 11 saltati (141 s), audit 12 file / 159 (48 s), isolati 1 file / 2 (18 s).
- `npm run audit:effects`: al primo giro 1 rosso (`compagni`, strato «niente cambia le statistiche del PG», per il tentacolo: vedi `compagniPgLib.ts`). **Sullo stato finale (`f46a3a50b`): 61 file su 61 verdi, 685 test, 5 saltati** (compreso `testoIt`, nessuna riga cambiata).
- Dopo la revisione (Element Embodied su Impossible Magic, tratto dei detriti): test mirati 29 file / 376 verdi; K16 + compagni + compagniCarte 3 file / 29 verdi (nessun elenco noto né base cambiati); `test:guardie` verde (63 / 12 / 1 file); `check:delegato` VERDE. `audit:effects` intero non rilanciato dopo questo commit.
- K16 giro completo con aggiornamento della base: 6/6 verdi (circa 23 minuti).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"` (senza `--audit`): VERDE.
- Browser: non usato.

## Checklist

1. Test rosso prima del fix: sì (vedi sotto; le eccezioni sono dichiarate).
2. Stringhe EN e IT: sì (6 chiavi nuove in entrambi; riga italiana provata nel test DOM).
3. Nomi inglesi nell'interfaccia italiana: sì per le righe nuove (test DOM: nessun «auditory/sonic/item:»); i Colpi delle forme ancora in inglese sono chiavi `testo:*` non di questo lotto.
4. Slug e `_id`: sì (Heart of the Kaiju provato con entrambi).
5. Livello / rango: sì (volo ai ranghi 4, 5, 6, 10; Angel 7/9; Kaiju al 17°); nessuna scelta o talento si cancella.
6. Righe inerti nel pannello: sì, le spunte sui TS cambiano il tiro; la spunta CA è nascosta quando non cambierebbe il numero.
7. Dati calcolati non salvati: sì, tutto calcolato in lettura da `character.battleForm`.
8. Desktop e mobile: scheda Forma solo desktop; le spunte sui TS passano dalla lista comune (non provate nel browser).
9. Doppia applicazione: sì, le forme non stanno nella libreria effetti; morte comune e malattie del Leukodaemon sono due spunte di stato che non si sommano.
10. Il report dice quello che fa il codice: sì, ricontrollato sul diff.
11. Regola dal manuale: sì (libro e pagina nelle tabelle).
12. Advisor: sì, 3 volte.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì (vista, tiro dei danni, rango minimo, spunte, armatura).
16. Collisioni e doppioni: sì (id `battle-form:<id>:<n>`, `ac-<n>`, `<colpo>-flat-<n>` distinti).

## Advisor

3 consultazioni. (1) Prima del codice: errata in un blocco solo, regole corrette sul posto per l'abbinamento K16 per posizione, Kaiju limitato al talento, TS come spunte lette da `battleForm`. (2) A lavoro committato: ha fatto controllare se il tentacolo si raggiungeva (no: corretto), il tasto «Tira 1» (tolto), il test sul tiro e il non-cumulo, gli altri lettori della forma attiva (interruttore manuale corretto), `dataPrint`. (3) A report pronto: le opzioni di Devouring Dark Form andavano filtrate per rango (la scheda ora è raggiungibile), `audit:effects` da rilanciare sullo stato finale, test del Kaiju per la via del Druido (verde senza modifiche), commento di `battleFormMinRank`.
## Test visti rossi prima del fix

- `src/utils/battleFormN08.test.ts`: tutti i 27 test rossi prima dell'errata; il test «si offre solo con Heart of the Kaiju» rosso prima del filtro.
- Dopo la revisione: `battleFormN08.test.ts` › i sei «danni di ogni Colpo, in mischia e a distanza» e «Abrikandilu: i detriti scagliati…» (tratto `unholy`) rossi prima della correzione; «il persistente 2d6 del Viticcio resta» era già verde (fissa il non cambiare).
- `src/utils/battleFormN09.test.ts`: 18 test rossi prima della lettura delle regole (verdi di partenza solo «senza forma attiva» e «con lo squalo il tentacolo non c'è», che fissano il non cambiare).
- Visti rossi: «la scheda c'è e offre Devouring Dark Form», «col tentacolo attivo l'interruttore manuale … resta disponibile», «Deinonico: … senza un tasto che non tira niente».
- NON visti rossi: gli altri test di `BattleFormTab.n09.dom.test.tsx` (scritti insieme al codice della scheda), il test di `isInBattleForm` sul tentacolo (scritto insieme alla correzione; il difetto è però lo stesso che poi l'audit `compagni` ha mostrato dal lato opposto) e i due sul non-cumulo (fissano il comportamento del calcolo comune).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: l'audit delle forme confronta solo il primo dado dei Colpi, non i dadi extra, il tipo di danno e i tratti → un confronto per Colpo (dadi `plus`, tipo, tratti) avrebbe visto le voci «Fuori lista».
