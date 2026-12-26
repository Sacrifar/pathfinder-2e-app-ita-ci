# fix-2h-righe (ondata 2, giro 3: T06 e BE-23)

## Esito
Fatto, compresi i tre nomi di tendina approvati dopo (sotto, «Seguito»). Branch `claude/fix-2h-righe`, base `origin/lavoro/migliorie-6` 46b8a0b72.

## File e comportamento
- `src/data/situationRowNamesIt.ts` (nuovo): i nomi di 2a, con chiave l'atomo intero.
- `src/components/desktop/situationalRowName.ts`: legge la tabella; una riga che finisce con un numero dice di che cosa è il numero («Condannato 2», «Tocco della Luna 3»; in inglese «Doomed 2», «Touch of the Moon 3», prima solo «2»).
- `src/i18n/it.ts` ed `en.ts`: testi di riga scritti a mano tradotti (2b); chiavi per i selettori (`ranged-attack`, `melee-attack`, `impulse-attack`, `healing`, `inline-healing`, bombe alchemiche, Spada da Duello Aldori, Vendetta Distruttiva, Accensione, Soffio del Kobold, Artiglio della Tigre, Pugnale Spettrale), senza le etichette interne «Base», «Base Type», «Inline»; voci di tendina; `senseType.wavesense`; la riga dei tratti di Death from Above.
- `defense.custom.hauntsSpirits` e `animalsBeastsFeyFungiPlants`: ora «Infestazioni e spiriti» e «Animali, bestie, fatati, funghi, piante» (2b). Cambiano anche nel pannello Difese.
- `src/utils/situationalTypeText.ts`: i tipi di resistenza e immunità leggono anche i testi di `defense.custom` e i nomi delle condizioni.
- `src/data/translations.ts`: «Conoscenza Esoterica», «Conoscenza (Predizione del Futuro)» (anche in Combattimento).
- `src/data/i18n/feats.it.json`: Counterclockwork Focus → «Focalizzazione Anti-Meccanismi» (2b).
- `src/utils/investigatorVials.ts`: «Colpo non letale».
- `SituationalEffectsPanel.tsx`: la riga di guarigione rapida non ripete il proprio tipo («Guarigione rapida Fast Healing 5» → «Guarigione rapida 5»).
- `src/utils/adjustModifierRules.ts` (**fuori dai due file del brief**, causa di BE-23): le spunte alternative create da `AdjustModifier` non portavano il nome italiano della fonte; ora lo leggono dalla tabella del loro tipo. Vale per ogni fonte, non solo The Returned.
- `src/data/errataSystem.ts` (**fuori dai due file**): la riga «Debolezza Type 20» veniva da un dato sbagliato. Description di Swamp Gas Form: «You also gain weakness to fire equal to your level»; Foundry scrive `type: "type"`, corretto in `fire`.

«Life» (la riga da verificare): è la tendina di **Nudge the Scales** (description: «Choose life or death»), non un'etichetta interna.

## Chiavi: prima → dopo
| Elenco | Prima → dopo |
|---|---|
| `testoIt.known.ts` | 98 righe tolte a mano (96 del pannello, 2 di CombatColumn «Conoscenza (Esoteric)»), nessuna aggiunta. Il piano ne contava 90 per T06 |
| `backgroundHeritage.known.ts` | BE-23 tolto |
| `situationalRowNames.test.ts` `PENDING` | 55 → 0 |

Restano 3 righe del pannello: «Calma Eldritch», «Gray Master» e «Buffer Mentale» (l'inglese è nel **nome della fonte**, non nel nome di riga: non è T06). Resta anche la riga di `OptionalModifierTicks` «Colpo Arcano: Dardi Aghiformi (r#, piercing)» (tipo di danno dentro il nome di un tiro, altro componente).

Altre modifiche sotto `src/audit`, da accettare:
- `testoIt.eccezioni.ts`, `SCONOSCIUTE_AMMESSE`: «dimenio» e «rannicchiarsi», parole di due nomi approvati in 2a che il dizionario del progetto non conosce.
- `testoIt.audit.test.ts`: soglia di sanità 200 → 150 (il campione vede 191 righe note).

Test esistenti cambiati: `archetypeLabels.test.ts`, due attese («Danni: Spectral Dagger» → «Danni: Pugnale Spettrale»; «Infestazioni / spiriti» → «Infestazioni e spiriti»), per i nomi di 2b.

Fotografie riscritte: nessuna.

## Comandi eseguiti
- `situationalRowNames2h.test.ts` prima del fix: 45 rossi su 46; sullo stato finale verde.
- `situationalNoChange.test.ts` e `situationalRowNames.test.ts`: verdi, fotografia non riscritta.
- test:guardie: primo giro rosso (`backgroundLoreNames`: una voce «Harrow» superflua, tolta); rifatto: **tutto verde in 214 s**.
- 48 file di test dell'area: 682 verdi, 3 rossi al primo giro (le due attese sopra e «harrow»); dopo la correzione rifatti `archetypeLabels`, `backgroundLoreNames`, le guardie del pannello: 91 verdi. Gli altri file dell'area non rilanciati dopo la rimozione di «Harrow» (li copre solo in parte test:guardie).
- `npm run audit:effects`: 692 verdi, 1 rosso, 5 saltati: la soglia di sanità di testoIt (191 contro 200), abbassata dopo.
- `AUDIT_FULL=1` testoIt + testoItEn sullo stato finale: 20 verdi, 1 saltato, 0 rossi. Un giro completo precedente aveva solo le due parole sconosciute, poi ammesse.
- testoIt modo campione sullo stato finale: 10 verdi, 3 saltati. Il resto di `audit:effects` non è stato rifatto dopo la rimozione di «Harrow» e l'abbassamento della soglia.
- `tsc -b`: pulito. eslint sui file del lotto: 0 errori.
- check:delegato (senza `--audit`): verde.

## Checklist
1. Rosso prima del fix: sì (45/46).
2. EN e IT: sì, ogni chiave nuova in entrambi.
3. Nomi inglesi in IT: sì, salvo le righe dichiarate sopra e le tre voci in attesa.
4. Slug e `_id`: n.a. (nessun rilevatore nuovo).
5. Livello: n.a.
6. Righe inerti: nessuna riga nuova.
7. Dati calcolati salvati: no.
8. Desktop e mobile: stessi produttori.
9. Doppia applicazione: n.a. (nessun numero; cambia il tipo di una debolezza).
10. Report = codice: sì, conteggi dal diff.
11. Regola: description di Swamp Gas Form citata.
12. Advisor: sì.
13. Estensione: la correzione di BE-23 vale per tutte le spunte da `AdjustModifier`; non lette una a una (cambia solo il nome della fonte).
14. Test dell'area: sì (48 file, vedi sopra).
15. Strade dello stesso dato: `situationalRowName` (pannello e guardia); `formatSelectors` (pannello, spunte, `effectDescribe`); `situationalTypeText` (pannello); `getLoreNameIt` (pannello, Combattimento); `defense.custom` (Difese e pannello).
16. Collisioni: le chiavi di tendina `situational.pickOption.<valore>` sono condivise. Cercate in talenti, oggetti e privilegi le scelte con i valori nuovi (`out`, `first-strike`, `second-strike`, `ghost-touch`, `disrupting`, `flowing-time`): le usano solo Dodging Roll, Five-Gods Ram, Palatine Enchantment e Worldsphere Gravity.

Altri lettori controllati: `formatSelectors` (pannello, `OptionalModifierTicks`, `effectDescribe`), `situationalTypeText` (pannello), `getLoreNameIt` (pannello, Combattimento), `defense.custom` (pannello Difese), spunte di `adjustModifierRules` (pannello e spunte sul tiro). In `docs/audit/lingua-layout-noti.json` e `flussi-noti.json` non c'è nessuno dei testi vecchi cercati (Conoscenza (Esoteric), Focus Anti-Meccanico, Infestazioni / spiriti, Channeled Protection, Cardinal Guardians).

Note: tolta anche l'intestazione `// ── CombatColumn (2) ──` di `testoIt.known.ts` (blocco vuoto). Aggiunti anche i selettori di Ala della Gru e Fuoco Volpino (stessa causa, fuori dall'elenco dell'audit). Restano resi dallo slug `fist-damage` e `inline-damage` (fuori elenco). Death from Above: la riga dice «Il Colpo in mischia dopo il balzo ottiene il tratto Letale d8» (description: «You then can make a melee Strike… adding the deadly d8»; il tratto è di quel solo Colpo). La riga di guarigione rapida non ha un test proprio: la copre il testoIt completo (la riga nota è sparita). `MAPPA-APP.md` 2.6: una riga per la tabella nuova.

## Test visti rossi prima del fix
- `situationalRowNames2h.test.ts` › «nomi di riga approvati», «selettori, tipi e conoscenze», «righe e spunte di schede vere» › «BE-23…».
- «Forma di Gas Palustre»: rosso al primo giro, ma la prima versione del test era sbagliata (la riga non si costruisce dal solo talento). La versione finale controlla la regola servita dal loader ed è nata insieme al fix: non è stata vista rossa in quella forma.

## Da ricontrollare nel browser
- Scheda, pannello situazionale in italiano (1440 e 375): un PG con Cardinal Guardians o Channeled Protection → riga col nome italiano; Occhiali dell'Alchimista → «Danni: Bomba Alchemica».
- Tendine delle scelte: Five-Gods Ram («Primo Colpo / Secondo Colpo»), Palatine Enchantment («Tocco Spettrale / Vitalizzante»), Worldsphere Gravity («Tempo Fluente»).
- Taumaturgo, colonna Combattimento: «Conoscenza Esoterica».
- Pannello Difese: resistenze di Capriola del Giullare e Cammino dello Spirito.

## Non verificato
- Nessun browser.
- La riga di Forma di Gas Palustre su una scheda: l'effetto Vapor Form non è nella libreria.

## Decisioni richieste
Nessuna: i tre nomi che mancavano in 2a/2b sono approvati e applicati.

## Seguito dopo la revisione (2026-11-30)
Sostituisce, dove differisce, quanto scritto sopra.
- Tre nomi approvati dall'utente (riferito dal coordinatore): «Pantano Gravitazionale», «Dentro la capriola», «Vita» / «Morte», in `en.ts`, `it.ts` e nel glossario. Non restano decisioni richieste.
- Accordo corretto (rilievo basso della revisione): «Protezione Incanalata attiva (+1)», «Guardiani Cardinali attivi». Le altre righe vicine con «attivo» concordano già.
- `testoIt.known.ts`: tolte altre 2 righe («Life», «Gravitational Morass»), 98 in tutto; del pannello ne restano 3.
- Collisioni: `in`, `life`, `death`, `gravitational-morass` come scelte esistono solo in Dodging Roll, Nudge the Scales e Worldsphere Gravity; `death` compare altrove solo come tratto aggiunto da una regola, non come scelta. La chiave è letta anche dalle condizioni «solo se:» di tipo scelta (`useRollAtomFormatter`). Per `in`, l'unica chiave legata a un talento: in tutti i JSON di `src/data` il valore compare solo in `dodging-roll.json`, nessuna scelta scritta a mano nei `.ts`, e l'unico atomo di predicato che finisce in `:in` trovato è `dodging-roll:in`.
- `lingua-layout-noti.json` e `flussi-noti.json`: nessuna voce per i tre testi vecchi.
- 6 test visti rossi prima della correzione (4 voci di tendina, 2 accordi).
- Sullo stato finale: test mirati 70 verdi; `AUDIT_FULL=1` testoIt + testoItEn 85 verdi, 1 saltato (3 file); `npm run audit:effects` intero 693 verdi, 5 saltati.
- Dopo il commit del seguito: test:guardie tutto verde (206 s); check:delegato senza `--audit` verde (`tsc -b` 0 errori, eslint 0 problemi su 17 file).
- I test visti rossi nel primo giro comprendono anche Death from Above e i selettori di Ala della Gru e Fuoco Volpino.

## Advisor
Due consultazioni. Prima del codice: classificare le righe per produttore, tabella per atomo intero a parte, mandare subito i nomi mancanti, non inseguire il conteggio del piano. Prima della PR: controllare la riga di Death from Above sulla description (diceva «i Colpi», è un solo Colpo) e le collisioni delle chiavi di tendina.
