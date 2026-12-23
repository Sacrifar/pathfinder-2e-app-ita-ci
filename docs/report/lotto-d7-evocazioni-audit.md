# Lotto D7: perché una creatura non si evoca + motivo per occorrenza in ruleCoverage

## Esito
Fatto. Branch `claude/lotto-d7-evocazioni-audit-5ac29d`, PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
**Compito 1.** Le righe grigie «Non disponibile: serve {spell} di rango N» esistevano già (rango troppo basso, fino a 2 ranghi sopra il massimo lanciabile) ma senza tetto. Ora:
- [summonPickerLogic.ts](../../src/components/desktop/summonPickerLogic.ts): `lockedSummonReasons` (logica pura, estratta dal componente) restituisce al massimo `MAX_LOCKED_SUMMON_ROWS` (12) righe con il rango minimo che serve; il filtro per nome (`matches`) si applica PRIMA del taglio, quindi la ricerca trova anche le creature oltre la dodicesima riga. `hidden` = le altre che servono un rango più alto (oltre il taglio o oltre i 2 ranghi sopra il massimo lanciabile, ma evocabili fino al rango 10); `tooHigh` = creature con i tratti giusti ma livello sopra il massimo del rango 10 (compreso `levelRankCap`): nessun rango le evoca (oggi 4 per Summon Animal).
- [SummonPickerModal.tsx](../../src/components/desktop/SummonPickerModal.tsx): dopo le grigie, una riga di riepilogo «…e altre N creature non ancora evocabili (serve un rango più alto dell'incantesimo)» e «…e altre N creature con livello troppo alto per questo incantesimo». Con una ricerca i conteggi seguono il nome cercato. Il blocco resta invariato.
- i18n: `summonPicker.unavailableMore`, `summonPicker.unavailableTooHigh` in en/it. CSS: `.summon-picker-locked-more` in `summon-picker.css`.
- Il motivo «serve un altro incantesimo» non è stato aggiunto: il selettore filtra già per incantesimo scelto e il menù offre solo gli incantesimi che il personaggio ha; una creatura di un altro incantesimo non è una riga di questa lista.

**Compito 2.** Esisteva già `ignoredForms` (per forma, vale per tutte le fonti). Aggiunto `ignoredOccurrences` (chiave `categoria/oggetto|forma` → motivo) in [ruleCoverage.ts](../../src/audit/ruleCoverage.ts) e [ruleCoverage.json](../../src/audit/ruleCoverage.json): il rilevatore K16 le conta come «ignorate con motivo» (`ignoredByDesign`), non come non coperte. Cambio di perimetro del coordinatore (l'utente modellerà le residue in un lotto successivo): popolato SOLO con Megaton Strike e Sanctified Soul (lette altrove da codice dedicato) e Improvised Critical (decide il GM). Risultato dell'audit: AdjustStrike 14 non coperte / 2 ignorate, CriticalSpecialization 10 / 1; non coperte nei tipi parziali 821 → 818. [copertura-regole.md](copertura-regole.md) aggiornato.

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- `vitest --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts` (una volta in partenza, una dopo): 19 test verdi (+2 nuovi: `ignoredOccurrences` su fonti diverse, formato e motivo delle voci).
- `vitest run summonPickerLogic.locked.test.ts SummonPickerModal.test.tsx`: 39 verdi (8 di logica, compreso Summon Lesser Servitor con `tooHigh` = 176 in `summonPickerLogic.locked.test.ts`, 1 nuovo di rendering).
- `npx tsc -b`: pulito salvo `qrcode-generator` mancante in `shareQr.ts` (preesistente). `eslint` sui file toccati: 0 errori (1 warning preesistente react-refresh).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `summon-picker.css` perché è il file del selettore delle evocazioni, accanto a `.summon-picker-locked`.
- Elemento toccato: `.summon-picker-locked-more` (nuovo; elenco del selettore evocazioni).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .summon-picker-locked-more | non misurato: nessun browser (riga nuova) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
- Scheda con Summon Animal preparato solo a rango 1: apri il selettore delle evocazioni → creature selezionabili, poi al massimo 12 righe grigie «Non disponibile: serve … di rango N», poi le righe «…e altre N…» (1440 e 375 px: il testo va a capo senza uscire dalla lista).
- Digitando un nome nella ricerca le righe grigie e i conteggi «…e altre N…» seguono il nome cercato (anche per una creatura che senza ricerca sarebbe oltre la dodicesima riga).
- Rango 10 o fonte-oggetto: nessuna riga grigia; al rango 10 resta la riga «livello troppo alto per questo incantesimo» se ci sono creature sopra il livello massimo.

## Non verificato
Suite completa, test isolati, build e CI (spettano al coordinatore); nessun browser.
## Decisioni richieste
Rileggere le due frasi italiane nuove.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: nessuno aperto. Il test sui dati reali (`ruleCoverage.audit.test.ts`) fissa le 3 chiavi di `ignoredOccurrences` e controlla che ognuna trovi almeno un'occorrenza, quindi una voce obsoleta diventa rossa.
