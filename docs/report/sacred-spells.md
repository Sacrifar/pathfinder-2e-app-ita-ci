# Sacred Spells («Incantesimi Sacri») implementato

Branch `claude/sacred-spells`, base `origin/lavoro/migliorie-6` (d7d7fdba6). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/641

## Cos'è

Talento d'archetipo di livello 4 del **Necromante Consacrato** (Book of the Dead), non dell'Oracolo né del Chierico. Manuale e JSON coincidono (nel JSON ci sono i nomi Remaster).

## Esito

Modulo nuovo `src/utils/sacredSpells.ts`. Tutto è derivato in lettura: nel personaggio restano solo le due scelte nel talento, quindi scendere di livello, cambiare scelta o togliere il talento non lascia residui.

**Per ogni incantatore: la lista.** Distorsione del Vuoto, Frustata di Vitalità, Infondere Vitalità, Pietra Magica, Cascata Sacra, Protezione dalla Morte, Scoppio Solare:
- compaiono in «Solo la mia tradizione» (classe e dedica);
- niente avviso di tradizione sulla riga;
- si lanciano da bacchette, pergamene e bastoni.

**Spontaneo con incantesimi firma (Bardo, Stregone, Oracolo…).** Due scelte nel piano del talento. I due scelti:
- entrano nel repertorio, oltre il limite;
- sono di firma, oltre le firme normali (il distintivo n/m non cambia);
- hanno il lucchetto: si cambiano dalla scelta del talento.

**Preparato.** I sacri si preparano anche se non sono nel libro (Mago, Magus, Strega).

## Decisioni prese

- **Nessun comando «sostituisci in 10 minuti».** La scheda lascia già svuotare e riempire uno slot non speso (come per la Sostituzione degli Incantesimi del Mago, che non ha un comando).
- **Approssimazione sui preparati**: chi prepara da un libro vede i sacri sempre tra i preparabili (anche nella preparazione del mattino), non solo con lo scambio in 10 minuti. Non risultano «nel libro»: Maestria negli Incantesimi e la finestra del Mago non cambiano.
- **Il beneficio segue il blocco principale**: nessuna scelta tra i due. Una dedica spontanea non dà il privilegio degli incantesimi firma, quindi dà solo la lista.
- **Dual Class** (arrivata dalla base con la seconda classe): se la prima classe non è spontanea e la seconda sì, le due scelte valgono nel repertorio della seconda (quando l'altra parte prepara, solo dopo aver scelto «Spontaneo», vedi sotto). Con **due classi spontanee** i due scelti vanno solo nel repertorio della prima (il talento ne dà due, a un repertorio); la lista allargata vale per entrambe.
- **«Scegli uno dei due benefici»** (description): con una classe sola decide il tipo di incantatore. Con **Doppia Classe preparata + spontanea** il piano ha la voce «Beneficio» («Preparato: sostituzione in 10 minuti» o «Spontaneo: due incantesimi distintivi») e vale solo quello scelto; le due «Scelta» compaiono solo con «Spontaneo». Finché non si sceglie non vale nessuno dei due (la lista allargata vale sempre). Uno slot già riempito con un sacro resta riempito se si cambia beneficio, come quando si toglie il talento. Vale anche quando la parte preparata è la dedica della classe che non lancia (Guerriero con Dedizione del Mago + Bardo): lì chi prepara sceglie già dalla lista, quindi la scelta cambia solo il repertorio del Bardo.
- **Le due scelte** offrono solo i ranghi che il personaggio lancia; i trucchetti sono ammessi (alzano il limite dei trucchetti, senza firma).
- **«Sono di necromanzia per te»**: nessun effetto, il Remaster non ha scuole.

## Termini

Nessun termine nuovo: «Incantesimi Sacri», i sette nomi e «incantesimi distintivi» erano già nei file di traduzione.

## File

- Nuovi: `utils/sacredSpells.ts`, `utils/sacredSpells.test.ts`, `components/desktop/SpellsPanel.sacredSpells.dom.test.tsx`, `utils/__fixtures__/qaFixturesSacred.ts`, `scripts/qa/fixtures/SS1…json`, `SS2…json`, `SS3…json` (e la voce in `scripts/qa/fixtures/README.md`).
- Modificati: `SpellRow.tsx`, `SpellsPanel.tsx`, `spells/ArchetypeSpellEntry.tsx`, `spellListData`, `spellHeightening`, `preparedSlots`, `spellPanelStats`, `itemSpellAccess`, `staves`, `effectSuggestions`, `featurePlanChoices`, `wizardSpellbook` (solo un commento), `en.ts`, `it.ts`, `qaFixtures.ts`, `MAPPA-APP.md`, audit dell'archetipo (`docs/audit/…hallowed-necromancer`, `INDEX.md`).

## Verifiche

- `npx vitest run` (maxForks 2): `sacredSpells.test.ts` 11 test; `SpellsPanel.sacredSpells.dom.test.tsx` 2 test (righe del Bardo e browser dello slot del Mago); 38 file su incantesimi, scheda, stampa e planner: verdi.
- Fixture `SS1` e `SS2` generate e verificate (`qaFixtures.test.ts -t "SS[12]-"`).
- Dopo l'unione della base (seconda classe): 30 file su planner, seconda classe e Incantesimi Sacri, 276 test verdi; poi `qaFixtures.test.ts`, `sacredSpells.test.ts` e il test sulla scheda (con `SS3`) verdi; lint dei file toccati pulito.
- test:guardie: esito verde (su 80b602d42, dopo l'unione con la base che porta il Rianimatore; 82 + 12 + 2 file).
- `check:delegato -- --base origin/lavoro/migliorie-6` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, eslint 0 problemi su 19 file, fixture QA verdi, test dei file cambiati verdi, 32 file).

## Checklist

1. Test rosso prima del fix: **sì, verificato a posteriori** (vedi sotto).
2. Stringhe in entrambe le lingue: sì, `ui.grantedBySacredSpells` e le tre `builder.sacredBenefit*` sono in `en.ts` e `it.ts`; la resa italiana sulla scheda è nelle ricette del browser.
3. Nomi inglesi nell'interfaccia italiana: sì, nessuno slug a schermo; i sette incantesimi hanno il nome italiano.
4. Slug e `_id`: sì, test con tutti e due.
5. Livello: sì, nulla al 3°, tutto dal 4°; «Scoppio Solare» scelto non conta al 4° e torna al 13°.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati: sì, si salvano solo le scelte nel talento (i due incantesimi e, con Doppia Classe, il beneficio).
8. Desktop e mobile: sì, stesso `SpellsPanel` per le due larghezze; ricette a 1440 e 375.
9. Doppia applicazione: sì, le firme sacre non consumano le firme normali; con due classi spontanee i due scelti vanno a un solo repertorio.
10. Il report dice quello che fa il codice: sì, scarti in «Decisioni prese» e «Non verificato».
11. Regola dal manuale: Book of the Dead p. 25, «SACRED SPELLS FEAT 4»; dalla description: «They are signature spells for you, in addition to your normal signature spells.»
12. Advisor: sì.
13. Estensione ad altri oggetti: non applicabile.
14. Test di tutta l'area: sì, file di incantesimi, scheda, planner e seconda classe.
15. Tutte le strade dello stesso dato: sì, repertorio, limiti, innalzamento, riga, browser, bacchette e bastoni, preparabili, suggerimenti degli effetti; la stampa usa le stesse funzioni (senza test dedicato).
16. Collisioni e doppioni: sì, un incantesimo già imparato non si duplica; numeri delle fixture spostati a 680-682 dopo la collisione con le `DC*`.

## Test visti rossi prima del fix

I test sono nati insieme al codice; il rosso l'ho verificato dopo, spegnendo il codice e poi ripristinandolo.

- Talento non riconosciuto: 14 test rossi su 16 in `sacredSpells.test.ts` e `SpellsPanel.sacredSpells.dom.test.tsx` (es. «Bardo: i due scelti hanno lucchetto e stella…», «Mago: il browser dello slot di 1° offre i sacri…»). Verdi solo i due che controllano l'assenza di effetti.
- Senza le due correzioni di Doppia Classe: `sacredSpells.test.ts` › il test «prima classe che prepara e seconda spontanea» (poi assorbito da quello sulla scelta del beneficio) e «Dual Class con due classi spontanee…».
- Prima di contare la dedica come parte preparata: `sacredSpells.test.ts` › «Dual Class con la parte preparata data da una dedica…».
- Rilievo B1 della revisione 641c (si leggeva solo la prima dedica incantatrice): `sacredSpells.test.ts` › «Dual Class con due dediche, la prima spontanea e la seconda preparata…».
- Ignorando la scelta del beneficio: `sacredSpells.test.ts` › «Dual Class preparata + spontanea: si sceglie un beneficio solo…» e «Dual Class spontanea + preparata (ordine inverso)…».

## Da ricontrollare nel browser

A 1440 e 375 px, lingua italiana.

| Fixture | Passi | Atteso |
|---|---|---|
| SS1-bardo-incantesimi-sacri-L8 | Scheda, Incantesimi, Rango incantesimo 1 | «Infondere Vitalità» e «Pietra Magica» con lucchetto e stella, senza ✕ né casella di firma |
| SS1-bardo-incantesimi-sacri-L8 | Rango incantesimo 2 (aprirlo) | c'è «Infondere Vitalità» innalzata al 2°; «Pietra Magica» no (non ha un innalzamento) |
| SS1-bardo-incantesimi-sacri-L8 | Piano dei livelli, talento «Incantesimi Sacri», «Scelta 1»: scegliere «Distorsione del Vuoto»; tornare in Incantesimi | «Infondere Vitalità» sparisce, «Distorsione del Vuoto» è tra i trucchetti col lucchetto |
| SS1-bardo-incantesimi-sacri-L8 | «Scelta 2»: aprire l'elenco | non c'è «Distorsione del Vuoto»; c'è «Cascata Sacra» (rango 4), non c'è «Scoppio Solare» |
| SS2-mago-incantesimi-sacri-L8 | Incantesimi, rango 1, uno slot vuoto, aggiungere (senza «Mostra lista completa») | tra le voci «Infondere Vitalità» e «Pietra Magica»; scegliendone una lo slot si riempie, senza avviso |
| SS3-mago-stregone-incantesimi-sacri-L8 | Scheda, Incantesimi, linguetta «Stregone», Rango incantesimo 1 | «Infondere Vitalità» e «Pietra Magica» con lucchetto e stella |
| SS3-mago-stregone-incantesimi-sacri-L8 | Piano dei livelli, talento «Incantesimi Sacri» | «Beneficio» = «Spontaneo: due incantesimi distintivi», poi «Scelta 1» e «Scelta 2» |
| SS3-mago-stregone-incantesimi-sacri-L8 | «Beneficio»: scegliere «Preparato: sostituzione in 10 minuti» | «Scelta 1» e «Scelta 2» spariscono; in Incantesimi, linguetta «Stregone», i due non ci sono più; linguetta «Mago», aggiungere in uno slot vuoto di 1°: ci sono «Infondere Vitalità» e «Pietra Magica» |
| SS3-mago-stregone-incantesimi-sacri-L8 | Rimettere «Spontaneo…»; linguetta «Mago», slot vuoto di 1° | «Infondere Vitalità» non è più tra le voci |

## Non verificato

- Aspetto nel browser (nessun browser).
- La stampa non ha un test dedicato: usa le stesse funzioni di repertorio e firma.
## Advisor

4 consultazioni: repertorio derivato in lettura invece che salvato in `grantedSpells` (Bardo ed Evocatore non lo ripuliscono); aggiunti il test sulla scheda e la voce di audit, corretta la ricetta del 2° rango; con due classi spontanee il beneficio non si raddoppia più; la scelta del beneficio vale anche con la parte preparata da dedica.

## Candidato strumento

`node scripts/audit-class.mjs --archetype <x>` riscrive anche la tabella dei bug di `docs/audit/RIEPILOGO-APERTI.md` svuotandola (qui l'ho ripristinata) → un test o un avviso dello script quando quella tabella perde righe senza modifiche al registro.
