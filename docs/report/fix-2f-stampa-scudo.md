# Lotto 2F «stampa e scudo» (ondata 2, giro 3)

## Esito

Fatto. Branch `claude/fix-2f-stampa-scudo` (base `origin/lavoro/migliorie-6`, 46b8a0b72).

| Chiave | Casi normali / completi: prima → dopo |
|---|---|
| K9-02 (distintivo «+N CA») | 2 / 2 → 0 (riga tolta) |
| K9-03 (Soglia di Rottura) | 6 / 6 → 0 (riga tolta) |
| K9-04 (taglia in stampa) | 3 / 16 → 0 (riga tolta) |

`KNOWN_BUGS` e `KNOWN_CASES` di `k9Parity.known.ts` sono ora vuoti.

## File e comportamento

- `utils/shieldStats.ts`: `getShieldDisplayStats` restituisce anche `brokenThreshold`, unica fonte per pannello Difesa (etichetta, stato «rotto», pulsanti dei danni), CA (`getAC`) e stampa. Tolta `getShieldRaisedBonus`, senza lettori nell'app.
- `utils/sheetStats.ts`: nuova `getRaisedShieldAcBonus` (interruttore dell'oggetto, Mettersi al Riparo, Fibbia Elegante), estratta da `getAC`.
- `components/desktop/DefensePanel.tsx`: distintivo, pulsante «Scudo alzato +N», suggerimento e Soglia di Rottura leggono le due funzioni.
- `utils/armorClassBreakdown.ts`: «Con scudo alzato» di «Opzioni armatura» usa lo stesso bonus. «Opzioni scudo» mostra solo PF e Durezza, già dalla stessa fonte: non è cambiata.
- `utils/printSheet.ts`: taglia da `getCharacterSize` (come la scheda viva); Soglia di Rottura dalla fonte comune.
- `data/shieldRunes.ts` non è stato toccato (l'avevo annunciato al coordinatore): bastano i dati che ha già.

### Regola della Soglia di Rottura con la runa di rinforzo

GM Core p. 232 (rimando di Player Core 2), «Shield Rune» (.txt, riga 13354 e seguenti): ogni runa aumenta Durezza, PF e SR, ciascuno con un massimo («its BT increases by 22 (maximum 8 Hardness, 64 HP, and 32 BT)»). L'aumento di SR è la metà dei PF aggiunti, e il massimo di SR è la metà del massimo di PF.

Una differenza tra le fonti, per la runa superiore: il .txt scrive «BT increases by 42», la description dei dati (`reinforcing-rune-greater.json`) «BT increases by 40». **Scelta: 40**, cioè i dati (80 PF / 2, coerente con le altre cinque rune e con il massimo di 60 su 120 PF). Un test fissa il valore.

Effetto sui numeri: per gli scudi senza SR propria il risultato resta la metà dei PF (coppia «catalogo ↔ scheda» senza differenze). Cambiano solo i materiali del Custom Pack con SR propria:
- senza runa, CA e stampa ora usano la SR del materiale, come il pannello;
- con la runa, la SR è `max(SR del materiale, min(SR del materiale + PF della runa / 2, PF massimi della runa / 2))` (prima il pannello usava la metà dei PF, salvo PF coincidenti con quelli del materiale);
- senza runa e con i PF scritti a mano, la SR torna alla metà (come prima).

### Modifiche sotto `src/audit`

- `k9Parity.known.ts`: tolte le tre righe e i conteggi.
- `k9Shield.audit.test.ts`, `k9Stats.audit.test.ts`: quattro coppie passano da «discrimina» a «guardia» (ora i due lati leggono la stessa funzione).
- `k9ParityLib.audit.test.ts`: le prove del cricchetto usavano le righe vere (K9-04): ora una riga di esempio `SAMPLE_BUG`. La prova «stampa che scrive un'altra taglia resta scoperta» usa il caso vero «Piccolo / Medio».
- `obsidianEsporta.audit.test.ts`: chiedeva almeno una nota di parità K9 (previsto dal piano, «OBS»); ora le note devono coincidere con `KNOWN_BUGS` della parità, anche se vuoto.

Fotografie riscritte: nessuna. `archetype-testmatrix.md`: invariato.

### Test esistenti cambiati

`utils/shieldStats.test.ts`: due `toEqual` con il campo nuovo `brokenThreshold` (valore = metà dei PF); il blocco di `getShieldRaisedBonus` ora prova `getRaisedShieldAcBonus` con gli stessi tre valori.

## Comandi eseguiti

- `AUDIT_FULL=1`, audit `k9Shield`, `k9Stats`, `k9ParityLib`: 3 file, 26 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- **test:guardie: verde** (63 file / 3709 test, 12 / 159, 1 / 2; circa 3,5 minuti), sul commit `2cb0812f4`.
- `npm run audit:effects`: 63 file verdi, 1 rosso (`obsidianEsporta`, vedi sopra); dopo la correzione quel file rilanciato da solo è verde.
- Test dell'area (58 file, trovati con grep): un solo rosso, il caso Scudo Benedetto appena aggiunto (preparazione del personaggio sbagliata); corretto, poi i tre file del lotto verdi. Il 59° file trovato, `gameDataModuleScan.test.ts`, è della config isolata e gira in `test:guardie`.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE sul commit `26d571bac` (15 file). Lint dei due file del secondo commit: pulito.
- `situationalNoChange`, `testoIt`: non lanciati (pannello situazionale e stringhe non toccati).

Altri lettori controllati: grep di `acBonus || 2` (solo `getShieldAcBonus` e aspettative di test), di `defense.shieldRaised` e `raiseShieldTitle` (solo `DefensePanel`), nessun «+N» scritto a mano. `getShieldAcBonus` resta letta da `getRaisedShieldAcBonus`, dalla riga «Mettersi al Riparo» (`situationalEffects`) e da Sparkling Targe (`classFeatureChoices`). `isShieldBroken` ha un solo lettore nell'app (`getAC`). Il telefono monta lo stesso pannello (`panels.defense` da `SheetTabContent`); in `components/mobile` non c'è una seconda carta dello scudo. Il catalogo usa `getCatalogShieldStats`. `getEquippedShieldMaxHp` non ha più lettori nell'app: la usano solo test esistenti e l'ho lasciata.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto; i casi runa superiore e Scudo Benedetto sono aggiunti dopo il codice.
2. Stringhe EN e IT: n.a., nessuna stringa nuova.
3. Inglese nell'interfaccia italiana: n.a.; la taglia in stampa è provata in italiano e inglese.
4. Slug e `_id`: sì, la lettura di Fibbia Elegante (entrambi) è quella di prima, solo spostata.
5. Livello: la Fibbia Elegante continua a passare da `getEffectiveFeats`; Scudo Benedetto provato al 12º.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati non salvati: sì, SR e bonus si calcolano a ogni lettura.
8. Desktop e mobile: stesso `DefensePanel`; da ricontrollare nel browser.
9. Doppia applicazione: sì, la Fibbia Elegante e il Riparo stanno in una sola funzione; `getShieldAcBonus` è invariata (la riga «Mettersi al Riparo» ne usa la differenza).
10. Report = codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test dell'area: sì.
15. Strade dello stesso dato: sì per SR (pannello, danni, CA, stampa) e bonus (pannello, CA, «Opzioni armatura»). Il catalogo usa la metà dei PF (non ha materiali del pacchetto). Sparkling Targe: vedi «Decisioni richieste».
16. Collisioni: n.a.

## Test visti rossi prima del fix

- `ShieldSameNumbers.dom.test.tsx`: nove casi rossi prima del codice: i quattro «materiale/SR propria…», «scudi senza materiale proprio…» (rosso perché il campo non c'era), «materiale con SR propria e PF scritti a mano…» (idem), «i danni che portano lo scudo alla SR propria lo abbassano», «Fibbia Elegante…», «scudo torre con Mettersi al Riparo…».
- Runa superiore e Scudo Benedetto: aggiunti dopo il codice, per i casi limite chiesti dall'advisor; non sono stati visti rossi per la regola (il secondo è fallito una volta solo per la preparazione sbagliata del personaggio).
- `printSheetSize.test.ts` › «Goblin senza taglia scelta» e «Minotaur senza taglia scelta»: visti rossi rimettendo per prova la vecchia lettura.

## Da ricontrollare nel browser

A 1440 e 375:
- Difesa, Spadaccino con Fibbia Elegante e buckler alzato: distintivo, pulsante e suggerimento dicono +2.
- Difesa, scudo torre alzato con «Mettersi al Riparo» accesa: distintivo e pulsante +4; spunta spenta +2.
- Opzioni armatura con la Fibbia Elegante: «Con scudo alzato» uguale alla CA a scudo alzato.
- Stampa di un goblin senza taglia scelta: «Piccolo».
- Stampa e Difesa con uno scudo di materiale del pacchetto con SR propria: stesso «Rott.».

## Non verificato

Browser (nessuna prova). `lingua-layout-noti.json` e `flussi-noti.json` non toccati. Suite completa e build non lanciate.

## Decisioni richieste

**Sparkling Targe (Magus), fuori lotto, non modificato.** La description dice: «When you're in Arcane Cascade stance with your shield raised, your circumstance bonus to AC from your shield also applies to your saves against spells and other magical effects». I TS usano ancora `getShieldAcBonus` (`classFeatureChoices.ts`), quindi non seguono Mettersi al Riparo con uno scudo torre (+4) né la Fibbia Elegante (talento da Spadaccino, +2). Per il testo dovrebbero seguirli. Cambia numeri visibili: se approvato, è una sostituzione con `getRaisedShieldAcBonus` (da controllare il ciclo di import).

## Advisor

Tre consultazioni. (1) Prima del codice: una sola fonte per SR e bonus senza cambiare `getShieldAcBonus`, controllo di «Opzioni armatura», differenza 42/40 da dichiarare. (2) A lavoro in commit: rilancio dei test dell'area, test per runa superiore e Scudo Benedetto, Sparkling Targe tra le decisioni. (3) Prima del push: verifica del telefono e completamento del report; nessun rilievo sul codice.
