# Lotto 2M: carte di famiglio ed eidolon (N04, N05)

## Esito

**Fatto**: N04 e N05 corretti, le 10 chiavi sparite; «Fiuto» allineato nelle carte dei compagni animali (D2). Branch `claude/fix-2m-carte`, base `origin/lavoro/migliorie-6` (`4ebf2b704`); commit: `8c47760d5` (N04), il successivo «Fiuto», `f78296d2d` (N05), poi test, report e ritocchi (`git log 4ebf2b704..claude/fix-2m-carte`).

## Chiavi: prima → dopo

| Chiave di `compagni.known.ts` | Casi prima | Dopo |
|---|---|---|
| `famiglio:carta:senza-acrobazia` | 1 | 0 |
| `famiglio:carta:senza-modificatore-delle-altre-abilita` | 1 | 0 |
| `famiglio:carta:senza-visione-crepuscolare` | 1 | 0 |
| `famiglio:carta:pf-correnti-non-registrabili` | 1 | 0 |
| `eidolon:carta:senza-modificatori-di-abilita` | 6 | 0 |
| `eidolon:carta:senza-tipo` | 6 | 0 |
| `eidolon:evoluzione-non-applicata:phase-out` | 3 | 0 |
| `eidolon:evoluzione-non-applicata:shrink-down` | 3 | 0 |
| `eidolon:evoluzione-non-applicata:weighty-impact` | 3 | 0 |
| `eidolon:taglia-piccola-non-selezionabile` | 7 | 0 |

### Modifiche sotto `src/audit` (dichiarate)

- `compagni.known.ts`: tolte le 10 chiavi da `KNOWN_BUGS` e `KNOWN_CASES` (spariti i gruppi `FAMILIAR_KNOWN` ed `EIDOLON_KNOWN`).
- `compagniEidolonLib.ts`: nel dato di prova delle evoluzioni ho aggiunto gli interruttori accesi `shrunkTo: 'small'` e `phaseOut: true`, come c'era già `saveVsMagic: true`. Il confronto prima/dopo usa lo stesso dato, quindi contano solo col talento. Senza, l'audit chiedeva effetti sempre attivi.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `utils/petStats.ts`, `utils/familiarEffects.ts`, `types/character.ts` | famiglio: Acrobazia, modificatore delle altre abilità, PF correnti (`data.hitPoints`, `changeFamiliarHp`); eidolon: taglia scelta e abilità |
| `components/desktop/PetsPanel.tsx`, `pets/FamiliarSheetLines.tsx`, `styles/familiar-abilities.css` | carta del famiglio: righe nuove, riga dei sensi sempre presente, PF «corrente / massimo» con −5 −1 +1 +5; intestazione «Eidolon · Tipo» |
| `utils/eidolonSkills.ts` (nuovo), `utils/summonerSpells.ts` | tutte le abilità dell'eidolon (anche le Conoscenze dell'evocatore) |
| `components/desktop/pets/EidolonView.tsx` | tolta la riga a parte di Studi Duplici: l'abilità è nella riga «Abilità» |
| `data/eidolonTemplates.ts`, `data/pets.ts`, `utils/eidolonFeats.ts`, `components/desktop/EidolonOptions.tsx` | taglia Piccola o Media nei sette tipi; Shrink Down, Phase Out, Weighty Impact |
| `utils/eidolonResistances.ts` (nuovo) | le resistenze dell'eidolon in italiano (prima uscivano in inglese, per esempio «fire 4») |
| `data/pets.ts` | compagni animali: «Fiuto (impreciso, 9 m)» |
| `i18n/en.ts`, `i18n/it.ts` | chiavi `eidolon.*` e `pets.familiar.otherSkills`; tolta `eidolon.dualStudies` |
| `docs/MAPPA-APP.md` | §2.14, quattro righe |

File fuori dai tre del brief: `petStats.ts`, `familiarEffects.ts`, `FamiliarSheetLines.tsx`, `EidolonView.tsx`, `EidolonOptions.tsx`, `eidolonFeats.ts`, `summonerSpells.ts`, `types/character.ts`, i18n, CSS, due moduli nuovi, i test e i file di audit sopra.

La carta del famiglio legge gli effetti da `computeFamiliarEffects` (lotto 2D), senza ricalcolarli.

Fotografie riscritte: nessuna.

## Regole e fonti

- **Famiglio**, Player Core, talento Pet (p. 259): «It uses 3 + your level as its modifier for Perception, Acrobatics, and Stealth, and just your level as its modifier for other skill checks»; «Your pet has 5 Hit Points per level»; «Your pet has low-light vision». Player Core 1 p. 212: caratteristica degli incantesimi + livello se più alta.
- **Abilità dell'eidolon**, Impossible Magic, «Eidolons»: «They share your skill proficiencies»; «Attribute Modifiers and Defenses» per le caratteristiche. Studi Duplici: «Unlike other skill proficiencies, these proficiencies are not shared between you and your eidolon».
- **Taglia**: le voci dei tipi in Impossible Magic e le description `class-features/summoner/*-eidolon.json` dicono «Medium or Small» per Aberrante, Angelo, Fantasma dell'Ira, Demone, Fantasma della Devozione, Fatato e Non morto.
- **Shrink Down** (Impossible Magic, talenti dell'Evocatore): «reduces to a smaller size of your choosing, to a minimum of size Small […] Their reach becomes 5 feet, or 10 feet if shrinking to Large with Towering Size». **Miniaturize**: «reduce their size to Tiny. When Tiny, their reach is 0 feet».
- **Phase Out**: «resistance to all damage (except force, spirit, and vitality) equal to half your level […] can't use Strikes or actions that require a fully physical form».
- **Weighty Impact**: «Choose one of the eidolon's unarmed attacks that has the shove or trip trait. The attack gains the other trait as well, and your eidolon gains the Knockdown and Push actions for that attack».

## Decisioni prese

1. **Altre abilità del famiglio**: «Altre abilità: +livello»; con la competenza senza livello +0, come per Abile.
2. **PF del famiglio**: si salvano corrente e massimo. Un famiglio a PF pieni segue il massimo quando cambiano livello o Robusto; uno ferito tiene i suoi PF (regola già usata dal compagno animale). Il riposo non li ripristina, come per il compagno.
3. **Abilità dell'eidolon**: si mostrano tutte, anche non addestrate, perché al tavolo servono (Atletica per spingere).
4. **Studi Duplici**: l'abilità dell'evocatore risulta non addestrata per l'eidolon, a meno che il suo grado sia oltre quello di Studi Duplici (l'ha alzata per altra via). Se l'evocatore la aveva anche da un'altra fonte allo stesso grado, la carta non lo può sapere.
5. **Taglia**: la scelta usa il campo `size` già salvato; vale solo tra le taglie del tipo. Un talento di taglia vince. Shrink Down offre solo taglie più piccole di quella attuale; una scelta non più valida si ignora e resta salvata.
6. **Phase Out con Rinforza Eidolon**: la carta mostra le due resistenze; la nota dice che sullo stesso danno conta la più alta.
7. **Weighty Impact**: senza scelta vale il primo Colpo con Spingere o Sgambettare; il menu compare solo se sono due. I tratti dati da Armamento Avanzato o dalla scelta del tratto contano.
8. **Nomi italiani**: nessun termine nuovo. Le etichette usano i nomi già in `feats.it.json` («Sfasamento», «Rimpicciolire», «Impatto Pesante») e le manovre del glossario.

## Decisioni richieste

Nessuna.

## Segnalazioni (non corrette)

1. **L'audit contraddice il manuale sulle abilità dell'eidolon.** Impossible Magic, «Gear and Your Eidolon» (p. 65): «Your eidolon gains item bonuses to Perception and skills from any magical items that you have invested», più la runa di potenza dell'armatura alla CA e la runa resiliente ai tiri salvezza. L'app non condivide nessuno di questi bonus (né prima né dopo il lotto): CA, TS, Percezione e abilità dell'eidolon sono senza oggetti. `compagniCarte.audit.test.ts` afferma che un +1 d'oggetto del PG «non la sposta» (usa un bonus manuale, non un oggetto investito). Serve un lotto a parte; non ho scritto test miei che lo fissino.
2. **Competenza senza livello**: le abilità dell'eidolon la rispettano; CA, TS, Percezione e attacchi dell'eidolon no (c'era già).
3. `ADVANCED_TRAITS` in `EidolonOptions` offre tratti diversi da quelli di Armamento Avanzato («disarm; grapple; nonlethal; shove; trip; or versatile B, P, or S»).
4. Restano «Olfatto» in `customItem.sense.scent` e `situational.senseType.scent` (`it.ts`), in `prerequisiteFixedIt.ts` e in alcune descrizioni di eredità: fuori lotto. La fixture `A-guerriero-unicorn-rider-L2.json` ha una copia salvata col vecchio testo: la carta lo ricalcola dal modello.

## Comandi eseguiti

- Audit `compagni` e `compagniCarte`: 24/24.
- Test di tutta l'area (44 file che nominano eidolon, compagni, `petStats`, `summonerSpells`): 1870 passati, 1 saltato.
- `npx tsc -b`: pulito dopo una correzione in un test mio. `npx eslint` sui file toccati: pulito.
- test:guardie: esito verde in circa 5 minuti (principale 63 file, 3709 passati e 11 saltati; audit 12 file, 159 passati; isolata 1 file, 2 passati).
- `npm run audit:effects` intero, a PC libero: verde in 488 s (61 file, 686 passati, 5 saltati). È girato prima dell'ultimo ritocco (nomi italiani dei talenti in `it.ts` e tre test nuovi).
- Dopo il ritocco: i due test delle carte, `scansioneIt` e `itDictionaryEnglishScan`: 61/61.
- `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6`: verde (area, i18n, tipi, lint su 19 file, fixture QA, test dei file cambiati); rilanciato sullo stato finale prima della PR.
- `situationalNoChange`: non serve, il pannello situazionale non è toccato.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì.
3. Nomi inglesi nell'interfaccia italiana: sì per le righe nuove; le resistenze dell'eidolon ora sono in italiano; distanze in metri.
4. Slug e `_id`: sì (`hasEvolutionFeat` risolve entrambi); un test usa gli `_id` di Phase Out, Shrink Down, Weighty Impact e Miniaturize.
5. Livello: sì, Shrink Down sotto il livello del talento, Weighty Impact al 9° senza talento, PF del famiglio su e giù di livello. Le scelte salvate restano.
6. Righe inerti nel pannello situazionale: n.a. Gli interruttori nuovi stanno sulla carta dell'eidolon e compaiono solo col talento.
7. Dati calcolati salvati: sì, si salvano solo scelte e PF.
8. Desktop e mobile: parziale, stesso `PetsPanel` (dal codice); nessuna prova nel browser.
9. Doppia applicazione: sì, la riga a parte di Studi Duplici è tolta.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i 44 file.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, un'abilità compare una volta sola anche con Studi Duplici.

## Test visti rossi prima del fix

- `PetsPanelFamiliarCard.test.tsx`: primo giro 8/8 rossi (alcuni solo perché `changeFamiliarHp` non esisteva; le righe di Acrobazia, altre abilità e sensi fallivano sulle asserzioni). I 7 casi «Fiuto» visti rossi prima della modifica a `pets.ts`.
- `PetsPanelEidolonCard.test.tsx`: primo giro 21 rossi su 27. I 6 verdi sono i casi negativi (tipi solo Medi, talento di taglia, nessun Colpo idoneo e simili), veri anche prima.
- Chiavi di audit: erano nell'elenco noto, quindi riprodotte dall'audit sulla base.
- I tre test su `_id`, nomi italiani e salvataggio sono nati dopo il codice e non sono stati visti rossi.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì, **dopo** aver scritto la regola; regola messa in `src/styles/familiar-abilities.css` perché è lo stile delle righe del famiglio, già caricato dalla carta (`FamiliarSheetLines`). Classe nuova `.familiar-hp`, nessun `!important`.
- Elementi toccati: `.familiar-hp` (carta del famiglio, scheda Compagni).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .familiar-hp | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Altri lettori controllati

- `calculateFamiliarStats`: `PetsPanel`, `changeFamiliarHp`, l'audit.
- `calculateEidolonStats` / `computeEidolonCombat`: `PetsPanel` → `EidolonView`; `PetAddModal` (sola CA in anteprima, invariata); `createEidolon`.
- `PetCombat.skills`: `renderCombatDetails` e `PetPreyBlock` (solo compagno del Ranger).
- `getEidolonDualStudiesSkill`: resta per i suoi test; la carta ora usa `getDualStudiesPicks`.
- Resistenze dell'eidolon: solo la riga della carta.

## Da ricontrollare nel browser

Scheda Compagni, a 1440 e a 375 px, in italiano:

- Famiglio: righe «Acrobazia», «Altre abilità: +livello», «Sensi: visione crepuscolare»; «PF: 35 / 35» con −5 −1 +1 +5 sulla stessa riga o a capo senza uscire dalla carta; il danno resta dopo aver ricaricato.
- Eidolon Angelo: «Eidolon · Angelo»; riga «Abilità» lunga (17 voci più le Conoscenze) leggibile; menu «Taglia» con Medio e Piccolo. Bestia: nessun menu.
- Eidolon con Shrink Down: menu «Taglia ridotta»; scegliendo Piccolo cambiano taglia e portata (1,5 m).
- Eidolon fantasma con Phase Out: la spunta aggiunge la resistenza e la nota; toglierla le leva.
- Weighty Impact: il Colpo mostra Spingere e Sgambettare.
- Compagno animale (lupo): «Fiuto (impreciso, 9 m)».
- Carta del famiglio e dell'eidolon sono schermate delle fixture di `qa:lingua-layout`: i testi cambiano; gli elenchi noti non li ho toccati.

## Non verificato

- Browser e scheda mobile.
- Build, suite completa, `test:isolated`.
- Evocatore con archetipo (Dedizione da Evocatore) senza test dedicato.

## Advisor

Due consultazioni. La prima, prima del codice: interruttori accesi nel dato dell'audit invece di effetti sempre attivi, casi limite di Weighty Impact, Phase Out e Shrink Down, PF del famiglio con la regola del compagno, il conflitto audit/manuale sui bonus d'oggetto (segnalato e non aperto). La seconda, a lavoro committato: leggere CSS-MAPPA (fatto dopo il CSS), ricercare meglio i nomi italiani dei talenti (c'erano: usati), test su `_id` e salvataggio.

## Candidato strumento

- `npx vitest` in un worktree senza `node_modules` parte da un vitest in cache e fallisce con un errore che non dice la causa (`Unknown option --poolOptions`) → un controllo che avvisi se manca `node_modules/.bin/vitest`.
