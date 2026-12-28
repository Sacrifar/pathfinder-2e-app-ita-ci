# Seconda classe (Dual Class), PR 3: specializzazione

## Esito
Fatto. Nel piano dei livelli, sotto la riga «Seconda classe», compare la scelta della specializzazione della seconda classe (stirpe, dottrina, patrono, musa, scuola arcana…). La scelta si salva in `secondaryClassSpecializationId`, e tradizione, grado e incantesimi della seconda classe la seguono attraverso la proiezione della PR 1. Desktop e mobile usano lo stesso piano (`buildLevelSections`).

La PR sta **sopra la #625** (PR 2), che a sua volta sta sopra la #623 (PR 1): va unita dopo le due.

## File e comportamento
- `src/utils/featurePlanChoices.ts`: righe `secondaryClassSpecialization` con `parentId: 'secondaryClass'`, attive solo con la Doppia Classe (`getActiveSecondaryClassId`):
  - una riga per tipo di specializzazione della seconda classe; fuori dalle classi escluse sotto, ogni classe ha un solo tipo;
  - il Mago ha la riga della scuola arcana: la scuola sta nello stesso campo della specializzazione, come per la prima classe;
  - sotto la stirpe dello Stregone c'è la riga dell'esemplare (draconico, genio, elementale), sotto la scuola elementale del Mago quella dell'elemento. Le righe della prima classe e della seconda usano le stesse funzioni (`addSorcererExemplar`, `addWizardElement`), che leggono stirpe o scuola dal personaggio o dalla proiezione della seconda classe. I campi (`sorcererExemplar`, `wizardElement`) sono gli stessi della prima classe, che è sempre un'altra classe;
  - Animista, Necromante e Cineticista non hanno ancora la riga: le loro scelte sono in più parti (vedi la tabella).
- `src/utils/characterSelections.ts`:
  - `applySecondaryClassSpecializationSelection`: scrive solo `secondaryClassSpecializationId`. Come per la prima classe, se la stirpe cambia azzera l'esemplare dello Stregone, e se la scuola cambia azzera scuola ed elemento del Mago. **Non** scrive i talenti concessi dalla specializzazione (vedi le decisioni). Non usa `applyClassSpecializationSelection`, che lavora sulla prima classe;
  - `applySecondaryClassSelection`: sostituisce il gestore in linea di `CharacterSheetPage`. Cambiando seconda classe, la specializzazione vecchia se ne va (una stirpe non deve arrivare al codice del Chierico attraverso la proiezione), insieme ai campi del Mago o dello Stregone che la seconda classe vecchia aveva scritto. Riscegliendo la stessa classe non cambia nulla.
- `src/utils/classChange.ts`: l'elenco dei campi che appartengono a una classe (`CLASS_OWNED_FIELDS`, `dropClassOwnedFields`) è usato sia per la prima classe sia per la seconda. Comportamento della prima classe invariato.
- `src/utils/secondaryClassSpellcasting.ts`: il blocco della seconda classe esce sempre con `knownSpells`, `signatureSpells` e `heightenedSpells` (le liste che `migrateCharacter` aggiunge al caricamento). La fixture DC3 ha mostrato il difetto, ma un confronto diretto lo vede già senza specializzazione: Bardo, Oracolo, Psichico, Stregone, Evocatore. Per questo la correzione è nella #623 (commit `fix: blocco della seconda classe con tutte le liste di migrateCharacter`, test su ogni classe incantatrice) e arriva qui con il merge.
- `src/pages/CharacterSheetPage.tsx`: usa `applySecondaryClassSelection`.
- Fixture QA `scripts/qa/fixtures/DC3-mago-stregone-aberrante-L5.json` (`qaFixturesDC.ts`). DC1 e DC2 sono rigenerate: cambia solo l'ordine di una chiave.
- Test nuovo `src/utils/secondaryClassSpecialization.test.ts` (15). La scuola del Mago è controllata nei suoi effetti (uno slot in più per rango e il suo incantesimo di focalizzazione), la dottrina del Chierico con le CD (19 e 21).

Nessuna stringa nuova: la riga usa il nome localizzato del tipo («Stirpe Magica», «Dottrina», «Musa»…) e `featChoice.arcaneSchool`, `builder.choice`.

## Tabella delle classi: cosa ha oggi la seconda classe
| Classe come seconda | Scelta | Dove si salva | Oggi |
|---|---|---|---|
| Bardo, Chierico, Druido, Oracolo, Psichico, Stregone, Strega, Magus, Evocatore | specializzazione (musa, dottrina, ordine, mistero, mente, stirpe, patrono, studio, eidolon) | `secondaryClassSpecializationId` | **riga nel piano**, con effetto sugli incantesimi della seconda classe |
| Mago | scuola arcana | `secondaryClassSpecializationId` | **riga nel piano** |
| Barbaro, Campione, Ladro, Ranger, Investigatore e le altre classi non incantatrici | istinto, causa, racket, vantaggio del cacciatore, metodologia… | `secondaryClassSpecializationId` | riga nel piano, ma **la scelta non ha ancora effetti**: i privilegi della seconda classe sono la PR 4 |
| Mago | elemento della scuola elementale | `wizardElement` (in cima al personaggio) | **riga nel piano** (`second-wizard-element`, sotto la scuola) |
| Mago | tesi arcana | `wizardArcaneThesis` | riga solo per il Mago prima classe → PR 4 |
| Stregone | esemplare (draconico: tradizione; genio; elementale) | `sorcererExemplar` | **riga nel piano** (`second-sorcerer-exemplar`, sotto la stirpe): senza, la stirpe draconica non avrebbe tradizione |
| Psichico | mente subconscia (decide Intelligenza o Carisma) | `psychicSubconsciousMind` | **riga nel piano** (`second-psychic-subconscious`, sotto la mente cosciente): aggiunta dopo la revisione (M1) |
| Strega | maleficio iniziale | `witchHexSpell` | come sopra → PR 4 |
| Chierico | Font divino con divinità «entrambi» | `divineFontChoice` | come sopra → PR 4 (la divinità `deityId` è del personaggio e vale per tutte e due) |
| Druido | Voce della Natura | `druidVoiceOfNature` | come sopra → PR 4 |
| Campione | incantesimo di devozione | `championDevotionChoice` | come sopra → PR 4 (classe con soli incantesimi di focalizzazione: non trattata dalla PR 1) |
| Investigatore | Empirismo / Esoterica | `empiricismSkill`, `esoterica` | come sopra → PR 4 (non incantatore) |
| Animista | pratica animistica + apparizioni | `animistApparitions` + specializzazione | nessuna riga → PR 4 |
| Necromante | metodo fatale + fascinazione cupa (due scelte nello stesso campo) | specializzazione (unione) | nessuna riga → PR 4 |
| Cineticista | cancello (singolo o doppio) e giunzioni | specializzazione + `kineticistJunctions` | nessuna riga → PR 4 (non incantatore) |

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito.
- `npx eslint` sugli 8 file toccati: pulito.
- `npx vitest run` (`maxForks=2`):
  - `secondaryClassSpecialization`, `secondaryClassSpellcasting`, `qaFixtures`, `classChange`, `characterSelections`, `featurePlanChoices*`, `levelSections*`, `SpellsPanel.secondaryClass.dom`, `focusCalculator*`, `spellSources*`, `sorcerer*`: 21 file, 2695 verdi, 30 saltati (già presenti in `qaFixtures`);
  - per il refactor delle righe di esemplare ed elemento: `planChoices`, `specializationPlan`, `foundryChoiceLabelGuard`, `spellcastingInitializer`, `SorcererModalBloodMagic`, `bloodlineSkills`, `fighterCombatFlexibilityPlan`, `originPresetChoices`, `wizard*`: 18 file, 273 verdi.
- Fixture rigenerate con `QA_FIXTURES_WRITE=1`, poi verdi.
- test:guardie: vedi in fondo (turno del PC dal coordinatore).

## Checklist
1. Test rosso prima del fix: sì (sezione sotto).
2. Stringhe in entrambe le lingue: nessuna nuova, solo nomi localizzati già esistenti.
3. Nomi inglesi nell'interfaccia: no.
4. Slug e `_id`: n.a. (id di specializzazione).
5. Livello: la riga è al livello 1. Il Chierico al livello 7 cambia grado con la dottrina (test). La Doppia Classe spenta conserva il valore.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: si salva solo l'id. Tradizione e grado escono dal ricalcolo.
8. Desktop e mobile: stesso `buildLevelSections` (test sulla posizione della riga nel piano).
9. Doppia applicazione: con la musa scelta, la Riserva del Bardo non conta due volte (test). La specializzazione e i talenti della prima classe restano (test).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: GMG pp. 192-193 (la seconda classe ha i privilegi di livello 1, quindi anche la sua specializzazione).
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (elenco sopra).
15. Tutte le strade dello stesso dato: piano (desktop e mobile), cambio di seconda classe, Doppia Classe spenta e riaccesa, ricalcolo, ricaricamento.
16. Collisioni: id di riga `secondaryClassSpecialization` (la prima classe usa `classSpecialization`). Nessun consumatore cerca l'id `'classSpecialization'` della riga, a parte le righe figlie della prima classe.

## Test visti rossi prima del fix
- Senza le righe del piano: 11 test su 12 di `secondaryClassSpecialization.test.ts` (resta verde «nessuna riga per Animista, Necromante, Cineticista»).
- Senza la pulizia in `applySecondaryClassSelection`: «Stregone → Chierico» e «Mago → Druido».
- Senza `heightenedSpells` nel blocco: «Stregone: senza stirpe, poi aberrante…» e «Bardo: la musa…», più la fixture DC3 («e' gia' assestato») e, nella #623, «ogni classe incantatrice come seconda classe».
- Senza le righe di esemplare ed elemento della seconda classe: «Stregone draconico…» e «Mago con la scuola elementale…».
- Il test della posizione nel piano è nato verde: il piano già annida le righe figlie per `parentId`.

## Da ricontrollare nel browser
Fixture `scripts/qa/fixtures/DC3-mago-stregone-aberrante-L5.json` (id `qa000672-0000-4000-8000-000000000672`) e `DC2-guerriero-mago-L5.json`. Ogni riga va fatta a 1440 e a 375 px, in IT e in EN.
1. **DC3, piano dei livelli, livello 1.** Atteso:
   - sotto «Seconda classe: Stregone» c'è la riga «Stirpe Magica» con «Aberrante» (EN «Bloodline: Aberrant»);
   - la scuola del Mago resta sotto la riga della prima classe.
2. **DC3, tab Incantesimi, linguetta «Stregone».** Atteso: tradizione occulta, Carisma, CD 21, attacco +11.
3. **DC3, piano.** Passi: cambiare la stirpe in «Angelica». Atteso:
   - la linguetta «Stregone» passa a tradizione divina;
   - la linguetta «Mago» resta arcana.
4. **DC2 (Guerriero + Mago).** Si usa DC2 perché la prima classe non lancia incantesimi: con un Mago come prima classe (DC1) l'esperto del Mago al livello 7 coprirebbe la differenza, essendo la statistica degli incantesimi unica. Passi:
   - nel builder cambiare la seconda classe in Chierico;
   - sotto «Seconda classe: Chierico» scegliere la Dottrina «Combattente»;
   - portare il livello a 7.

   Atteso:
   - linguetta «Chierico» con grado Addestrato e CD 19 (Saggezza 10);
   - con «Claustrale» diventa Esperto, CD 21.
5. **DC3, builder.** Passi: cambiare la seconda classe in Chierico. Atteso:
   - la riga «Dottrina» è vuota (la stirpe non resta);
   - la linguetta «Chierico» è divina, con Saggezza.
6. **DC3, Doppia Classe spenta e riaccesa.** Atteso: la riga della stirpe sparisce, poi torna con «Aberrante».
7. **DC3, piano, stirpe «Draconica».** Atteso:
   - sotto la stirpe compare «Esemplare» con le quattro tradizioni;
   - scegliendo «Primeva» la linguetta «Stregone» diventa primeva;
   - la linguetta «Mago» resta arcana.

## Decisioni e limiti (per il coordinatore)
- **Talenti concessi dalla specializzazione della seconda classe** (per esempio i talenti delle muse del Bardo): non scritti in `feats[]`. Resterebbero attivi con la Doppia Classe spenta o dopo un cambio di classe, e servono le regole della PR 4. **La PR 4 deve ricavarli dall'id salvato**, non solo al momento della scelta, altrimenti chi sceglie ora non li riceverebbe mai.
- Le scelte di classe salvate in cima al personaggio (tabella sopra) e le classi in più parti vanno nella PR 4.
- Stampa e finestre di classe: la decisione chiesta nella PR 2 resta aperta.
- **Comportamento che c'era già** (non toccato): Chierico, Druido, Oracolo, Stregone, Strega, Magus e Animista hanno la Riserva a 1 senza nessun incantesimo di focalizzazione finché non si sceglie la specializzazione, e succede anche da prima classe. Da seconda classe fanno lo stesso: per esempio Strega + Chierico ha 2 punti e 0 incantesimi. Lo segnalo al coordinatore, non l'ho cambiato.

## Rilievi della revisione (docs/report/revisione-628.md del revisore)
**M1 (media): con lo Psichico come seconda classe la mente subconscia non si poteva scegliere.** La riga del piano offriva solo la mente cosciente. La carta della mente subconscia e la finestra dello Psichico valgono solo per lo Psichico prima classe. Uno Psichico di Carisma restava su Intelligenza, con CD e attacco sbagliati.
- `featurePlanChoices.ts`: con lo Psichico come seconda classe, riga figlia `second-psychic-subconscious` sotto la specializzazione della seconda classe. Ha le quattro menti con l'attributo chiave nell'etichetta, come la carta della prima classe, e scrive `psychicSubconsciousMind`. Non tocca il potenziamento di classe (`withPsychicMindBoost` resta solo per lo Psichico prima classe): quello è della prima classe.
- `classChange.ts`: `CLASS_OWNED_FIELDS` ha `Psychic: ['psychicSubconsciousMind', 'psychicConsciousMind']`.
  - Le due menti se ne vanno quando lo Psichico smette di essere la seconda classe e, da ora, anche quando smette di essere la prima.
  - La Dedizione dello Psichico ha la sua mente cosciente nel proprio stato (`psychicArchetype`), non in questi campi.
- Test (`secondaryClassSpecialization.test.ts`):
  - Guerriero + Psichico (Int 14, Car 18 di partenza): mente cosciente, poi «Accettazione Emotiva» dalla riga. La linguetta passa a Carisma, con +2 su modificatore, CD e attacco. Il potenziamento di classe non cambia. Il ricalcolo è stabile e il personaggio si ricarica identico. Con un'altra seconda classe la riga non c'è.
  - Psichico → Druido come seconda classe: la mente se ne va e il blocco passa a Saggezza.
  - Visti rossi: senza la riga e senza la voce in `CLASS_OWNED_FIELDS`, falliscono entrambi.
- Comandi: `vitest` (`maxForks=2`) su `secondaryClassSpecialization`, `secondaryClassSpellcasting`, `classChange`, `characterSelections`, `featurePlanChoices*`, `characterChoices*`, `psychicMind`, `psychicActions`, `abilityOptionalRules`: 11 file, 103 verdi. `npx tsc -p tsconfig.json --noEmit` e `eslint` sui tre file: puliti.
- Da ricontrollare nel browser: DC2 con la seconda classe cambiata in Psichico, a 1440 e a 375 px, in IT e in EN. Passi: nel piano, sotto «Seconda classe: Psichico», scegliere la mente cosciente, poi «Accettazione Emotiva (Attributo chiave: CAR)». Atteso: la linguetta «Psichico» passa a Carisma, con CD e attacco ricalcolati.

## Lezioni / candidati
Nessuna lezione nuova.

## Advisor
1. Prima di implementare. Cambiato:
   - setter dedicato invece di quello della prima classe;
   - id e cancello propri;
   - controllo delle classi con più tipi;
   - test dei passaggi su un blocco già esistente (Stregone, Strega, Chierico, Bardo);
   - pulizia al cambio di seconda classe;
   - tabella delle classi escluse;
   - talenti concessi lasciati alla PR 4.
2. Prima della chiusura. Cambiato:
   - il test di ricaricamento della #623 era cieco (passava da migrate prima di salvare); con il confronto diretto su ogni classe incantatrice il difetto risultava raggiungibile con la sola PR 1, quindi correzione nella #623;
   - righe di esemplare (tradizione draconica) ed elemento per la seconda classe;
   - effetti della scuola e CD della dottrina nei test;
   - tabella aggiornata con le classi non incantatrici;
   - controllo della Riserva senza incantesimi: comportamento preesistente, segnalato.

test:guardie (checkout pulito su a7c647e4d, turno del PC dal coordinatore): tutto verde in 545 s.
check:delegato senza --audit, stesso checkout: VERDE (`tsc -b` 0 errori, fixture QA verdi, chiavi i18n allineate, dati intatti; sul checkout pulito non ci sono file cambiati, quindi eslint e test vicini non hanno nulla da controllare, area saltata senza --allow).
