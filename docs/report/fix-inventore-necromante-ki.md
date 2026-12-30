# Fix dal QA n275: Inventore, Necromante, riserva di ki

## Esito

Fatto. Branch `claude/fix-inventore-necromante-ki` da `origin/lavoro/migliorie-6` (52dbf14ec).
Poi unita la base `c07063959`: sullo stato unito (`8e0a3467c`) `test:guardie` e `check:delegato` sono verdi.

## File e comportamento

- **B1, Inventore** (`src/components/desktop/InventorModal.tsx`): le tendine di Semplicità Complessa e Colpo Letale usano `localizeTrait`, come le schede delle armi: «Demolizione», «Versatile C/P/T», «Letale d8/d10/d12». In inglese ora hanno l'iniziale maiuscola.
- **B2, Necromante** (`src/data/classFeatureNamesIt.ts`): aggiunti `Blood`, `Bone`, `Flesh`, `Spirit` → «Sangue», «Ossa», «Carne», «Spirito», gli stessi nomi di `necromancerData.ts` e `classSpecializations.ts`. Il testo di Fascinazione Macabra non è cambiato: i rimandi `@UUID` prendono il nome da lì.
- **B3, riserva di ki**:
  - Nessun componente doveva mostrare `monk.kiPool`: nel Remaster il Monaco usa i Punti Focalizzazione, che `MonkModal` mostra già. Tolta la chiave, e con lei le altre sette sul ki che nessuno leggeva (`monk.ki`, `kiPoints`, `maxKi`, `currentKi`, `kiDamage`, `kiStrike`, `refocusKi`) da `it.ts` ed `en.ts`.
  - **In più rispetto al brief:** il difetto si vedeva davvero in un altro punto. `src/data/classResourceTemplates.ts` offriva al Monaco «Punti Ki» (tanti quanti i livelli, giornalieri) col tasto «Carica risorse di classe» del pannello Risorse. Voce tolta, insieme alla sua riga in `src/audit/classIdText.known.ts`. Un Monaco che l'aveva già caricata la tiene tra le proprie risorse (sono dati dell'utente) e può eliminarla a mano.
- Regola: Player Core 2, riquadro degli incantesimi qi: «qi spells, which are a type of focus spell. It costs 1 Focus Point».
- **Canale Energetico del Chierico** (chiesto dal coordinatore dopo il primo commit): tolta la risorsa di classe da `classResourceTemplates.ts` e la sua riga in `classIdText.known.ts`; l'esempio del campo nome in «Aggiungi risorsa» non lo cita più (`resources.namePlaceholder`: «es. Bacchetta, Fiale Versatili, ecc.»). La Fonte divina resta dove l'app la gestisce già (`ClericModal`).

**Dalla revisione della #653** (`revisione-653.md`: 1 bassa nel delta, 2 preesistenti):

- `translations.ts`: `Bone` «Osso» → «Ossa», `Grim Fascination` «Fascino Macabro» → «Fascinazione Macabra», i nomi già usati nell'interfaccia (il glossario non ha voci per queste due).
- Tolta la risorsa «Punti Focalizzazione» dello Stregone (massimo sempre 3, doppione della Riserva di Focalizzazione) e la «Reazione» 1 per incontro del Campione, con le loro righe in `classIdText.known.ts`. Nel registro resta solo l'Alchimista (Fiale Versatili).

## Che cosa succede a una scheda vecchia

Una scheda che aveva caricato «Canale Energetico», «Punti Ki», «Punti Focalizzazione» o «Reazione» (o i nomi inglesi) li tiene **invariati**. Sono voci di `customResources` fatte solo di nome, massimo, uso corrente e frequenza, senza alcun legame col modello da cui sono nate, e nessun codice le cerca per nome: il caricamento (`migrateCharacter` + ricalcolo) le lascia come sono, il pannello Risorse le mostra, il riposo e i tasti di ricarica le trattano come le altre e il cestino le elimina. Per Chierico, Monaco, Stregone e Campione sparisce solo il tasto «Carica risorse di classe».

**Nessuna migrazione:** toglierle da sola farebbe sparire dalla scheda una voce che il giocatore ha caricato e forse sta usando al tavolo. Coperto da `ResourcesPanel.risorseRitirate.dom.test.tsx`.

## Lettori seguiti (B2, `classFeatureNamesIt`)

Rimandi nelle descrizioni (`pf2eAnnotationParser.ts`), stampa dei livelli (`printLevels.ts`), scelte dei talenti (`featPlanChoices.ts`), nomi dei potenziamenti (`buffDisplayName.ts`), fonti delle difese (`recalcDefenses.ts`). Nei dati dei privilegi di classe i quattro nomi esistono solo per il Necromante.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- Test mirati con `maxForks=2`: Inventore, Necromante e nomi dei privilegi 10 file, 1099 verdi (1 saltato); Monaco, risorse e `src/i18n` 31 file, 367 verdi (3 saltati).
- `vitest --config vitest.audit.config.ts src/audit/classIdText.audit.test.ts`: 4 verdi.
- Dopo la correzione del Chierico: pannello Risorse, Alchimista, ordine dei moduli e `src/i18n` 31 file, 293 verdi (3 saltati); audit `classIdText` 4 verdi.
- Dopo la revisione: 36 file mirati, 350 verdi (3 saltati); audit `classIdText` 4 verdi.
- `eslint` sui file toccati: pulito.
- `test:guardie` (su `8e0a3467c`): tutto verde in 602 s (83 file principali, 12 audit, 2 isolati).
- `check:delegato` senza `--audit` (su `8e0a3467c`): VERDE, compresi `tsc -b` (0 errori), eslint (11 file) e 7 file di test cambiati; audit `classIdText` 4 verdi.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Test dal comportamento visibile: sì per B1 (DOM del modale) e B2 (testo mostrato); B3 sulle risorse offerte e sui dizionari.
3. Italiano e inglese: sì (le chiavi sono tolte da entrambi).
4. Termini coerenti col glossario e con l'app: sì, nessun nome nuovo.
5. Livello e scelte non cancellati (invariante del builder): sì, nessun dato salvato viene toccato.
6. ID dei talenti slug/_id: n.a.
7. Dati sorgente non modificati: sì.
8. Nessun import di valore con `@/`: sì.
9. CSS: n.a., nessun CSS toccato.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì per B3 (sopra); B1 e B2 sono traduzioni.
12. Advisor: n.a., sovraccarico al momento della richiesta.
13. Controlli finali dichiarati: sì, vedi «Comandi eseguiti»; suite completa, audit completo e build non eseguiti.
14. Test di tutta l'area: sì, quelli elencati sopra.
15. Tutte le strade dello stesso dato: sì, vedi «Lettori seguiti».
16. Collisioni e doppioni: sì, nessuna chiave `Blood`/`Bone`/`Flesh`/`Spirit` esisteva già nel registro.

## Test visti rossi prima del fix

- `InventorModal.trattiIt.dom.test.tsx` › tratti in italiano (riceveva «razing», «versatile b»…).
- `necromancerFascinazioniIt.test.ts` › entrambi i casi.
- `monkSenzaKi.test.ts` › tutti e tre i casi.
- `ResourcesPanel.risorseRitirate.dom.test.tsx` › «Cleric: niente Carica risorse di classe» e «l'esempio del campo nome». I casi sulle schede salvate erano già verdi: descrivono il comportamento che deve restare.
- Stesso file › «Sorcerer» e «Champion: niente Carica risorse di classe».
- `necromancerFascinazioniIt.test.ts` › «Grim Fascination» e «Bone: stesso nome anche in featTranslations».

## Da ricontrollare nel browser

- Inventore con innovazione dell'arma e le modifiche Semplicità Complessa e Colpo Letale: tendine in italiano.
- Necromante: privilegio Fascinazione Macabra, i quattro rimandi in italiano.
- Monaco, Chierico, Stregone e Campione: nel pannello Risorse non c'è più «Carica risorse di classe».

## Non verificato

Nessuna prova nel browser. Non cercati altri tratti in inglese fuori dalle due tendine del modale Inventore.

## Da segnalare (non corretto)

`translations.ts` nomina ancora «Canale Energetico» nelle descrizioni di alcuni talenti del Chierico (non verificato se arrivano a schermo).
