# Fix QA giro H, parte D (note basse del terzo giro, docs/report/qa-giro-h-3.md)

## Esito

Branch `claude/fix-qa-h-d` da `origin/lavoro/migliorie-6` (69a899ca2). Nessuna prova nel browser.

| Nota QA | Esito |
|---|---|
| 1. Dettaglio di Disarm: «Abilità: Athletics» in inglese | **Corretto** in un punto solo (tutte le azioni di abilità) |
| 1. Tratto «Bravado» in inglese | **Non è un difetto**: «Bravado» è già il termine italiano in uso |
| 2. Extraplanar Haze: due righe «Frequenza» | **Corretto**: resta la sola frequenza effettiva con la fonte |

## 1. Abilità e tratto nel dettaglio delle azioni

- Causa: `ActionDetailContent` (DetailModal.tsx) scriveva il nome dell'abilità così com'era nei dati (`athletics`/`Athletics`), mentre l'etichetta sulla carta (ActionsPanel) era già localizzata. Correzione nel **solo** `ActionDetailContent`, quindi per tutte le carte delle azioni di abilità (Atletica, Acrobazia, Furtività, …): il nome viene dall'elenco delle abilità (`skills`, `nameIt`); un'abilità fuori elenco (una Conoscenza) resta com'è.
- Tratto: il termine italiano di «bravado» è **«Bravado»** (tabella dei tratti `traitLabel.ts`, e le stringhe dell'Spadaccino «Azioni bravado», «guadagnano il tratto Bravado»). «Spavalderia» non è usato da nessuna parte: nessun nome nuovo e nessuna modifica. Il QA lo segnalava come inglese perché è uguale all'inglese.
- Test: `DetailModal.actionSkill.dom.test.tsx` (IT/EN per Atletica, Acrobazia, Furtività; una Conoscenza invariata): rosso prima («athletics»/«Athletics»).

## 2. Frequenza effettiva in Extraplanar Haze

- Causa: il dettaglio mostrava la riga base che sta nel testo del talento («Frequency once per day») **e** la riga calcolata «Frequenza: 2 volte al giorno (Particelle Accessorie)»: al tavolo non è chiaro quale valga.
- Scelta: **togliere la riga base**. Non c'è un precedente nell'app di una frequenza base barrata o «base» (gli altri override di frequenza, come Reliable Luck, aggiungono solo la riga calcolata e lasciano la base nel testo: avevano lo stesso difetto). `descriptionWithEffectiveFrequency` (featFrequency.ts) toglie dall'inizio della descrizione il paragrafo «Frequency …» / «Frequenza …» **solo** quando un'altra regola cambia la frequenza di quel talento (non quando cambia quella di un'azione che il talento modifica: Unbelievable Luck, Dragonblood Paragon). Senza modifiche la riga base resta.
- Dove: dettaglio del foglio e modale di FeatsPanel, e dettaglio del FeatBrowser (stesso punto di scrittura della nota).
- Test (`FeatsPanel.frequencyDetail.dom.test.tsx`): con Ancillary Motes una sola riga «Frequency» («2 times per day»), niente «once per day»; senza Ancillary Motes la base resta. Rosso prima (due righe).
- Revisione di #186: togliendo il paragrafo restava in testa l'`<hr />` che lo seguiva (en e it: 228 descrizioni italiane cominciano così). Ora si toglie anche il separatore subito dopo; se dopo la frequenza c'è altro (Trigger: Cat's Luck, Reliable Luck) il resto resta intatto. Test `featFrequencyDescription.test.ts` (en e it: nessun `<hr` in testa, nessuna riga della frequenza; rosso prima; senza override la descrizione è intera; caso con Trigger).
- Effetto collaterale voluto: lo stesso vale per gli altri talenti con un override del proprio intervallo (Reliable Luck, Stormy Heart, …): la riga base del loro testo non si ripete.

## Comandi eseguiti

- Test mirati: `DetailModal.actionSkill.dom` (5), `FeatsPanel.frequencyDetail.dom` (3) e il giro `featFrequency FeatsPanel FeatBrowser DetailModal ActionsPanel keyboardControls i18n` (34 file): verdi; `tsc -b` pulito; eslint senza errori.
- `test:guardie` e i quattro file chiesti: dopo il via del coordinatore (sezione «Controlli pesanti»).

## Test visti rossi prima del fix

- Nome dell'abilità nel dettaglio dell'azione (rosso: «athletics»); una sola riga «Frequency» nel dettaglio di Extraplanar Haze (rosso: due righe).
- Bravado: nessun test (nessuna modifica).

## Da ricontrollare nel browser

1. Spadaccino con Disarming Flair e Atletica addestrata → Azioni → «Disarmare» → dettaglio: «Abilità: Atletica», tratti «Attacco, Bravado».
2. Personaggio con Nephilim, Extraplanar Haze e Ancillary Motes → tab «Talenti» → «Foschia Extraplanare»: una sola riga «Frequenza: 2 volte al giorno (Particelle Accessorie)», senza «Frequenza una volta al giorno» nel testo.
3. Lo stesso talento senza Ancillary Motes: «Frequenza una volta al giorno» nel testo.

## Checklist

1. Test rosso prima del fix: **sì** (vedi sopra).
2. Stringhe en/it: n.a. (nessuna stringa nuova).
3. Nomi inglesi nell'interfaccia italiana: **sì** (abilità localizzata; «Bravado» è il termine in uso).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: **sì**.
8. Desktop e mobile: da ricontrollare (sopra).
9. Doppia applicazione: **sì** (la frequenza non si ripete).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: n.a. (presentazione).
12. Advisor: nessuna consultazione (correzioni piccole e indipendenti).

## Controlli pesanti

- `test:guardie`: esito **verde** (98 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: eseguito dopo questo commit (esito nel messaggio al coordinatore).

## Decisioni richieste

- Nessuna: la frequenza base si toglie (non c'è un precedente «barrato»); «Bravado» resta.

## Advisor

- Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
