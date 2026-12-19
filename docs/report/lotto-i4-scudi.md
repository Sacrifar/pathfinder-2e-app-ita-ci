# Lotto I4: seguiti degli scudi

## Esito
1. **Scudo di Virgulto espanso e Mettersi al Riparo.** Il testo dell'oggetto (Treasure Vault Remastered): «becomes a tower shield, gaining the corresponding AC bonus, Speed penalty, and ability to Take Cover». Il Tower Shield dice «AC increases to +4 if you are using the Take Cover action». Con Great Shield Mastery (Take Cover continuo con scudo torre alzato) lo Scudo di Virgulto espanso dà ora +4 alla CA (prima +2); chiuso resta +1. Il valore si legge dal testo del Tower Shield (`getShieldTowerCoverBonus`, [itemToggleStats.ts](../../src/utils/itemToggleStats.ts)), stesso meccanismo degli scudi torre veri in [sheetStats.ts](../../src/utils/sheetStats.ts) (`getAC`). **Correzione dopo la revisione del coordinatore:** il Player Core (tabella scudi, nota 2) dice che il bonus maggiore dello scudo torre richiede l'azione Mettersi al Riparo con lo scudo alzato; Great Shield Mastery la rende continua. Prima il +4 dipendeva solo da GSM (nessun modo di confermare l'azione). Ora: nel pannello situazionale compare la riga «Mettersi al Riparo» (`take-cover`) con uno scudo torre vero, Scudo Fortezza o Virgulto espanso alzato e non rotto, senza GSM (con GSM nessuna riga, è continuo); accesa dà +4. `getShieldCoverBonus` e `TAKE_COVER_TOGGLE` in itemToggleStats.ts, riga in situationalEffects.ts, nome in rollOptionToggleName.ts. Test rosso prima («expected +0 to be 2»), verde dopo.
2. **ShieldOptionsModal**: la Durezza mostrata viene ora da `getShieldDraftStats` ([shieldStats.ts](../../src/utils/shieldStats.ts)), cioè `getShieldDisplayStats` applicata alla bozza (runa, materiale, override scelti nel modale): include interruttore (Virgulto +2), Scudo Lanciabile, Scudo Benedetto del Campione, come il pannello difese. I salvataggi usano ancora solo gli override, non la Durezza mostrata.
3. **Altri lettori**: pannello difese, stampa (`printSheet.ts`), PF max per riparare/danneggiare (`getEquippedShieldMaxHp`) usano già `getShieldDisplayStats`; catalogo/browse mostrano la Durezza di catalogo (voluto, scudo non portato). Nessun altro lettore da correggere.

## Test
`src/utils/itemToggleStats.test.ts` (nuovo describe «I4»): visti rossi prima (CA espanso +1 invece di +3; `getShieldDraftStats` assente), verdi dopo. Con `shieldStats.test.ts` e `guardianFixes.test.ts`: 49 test verdi.

## Test visti rossi prima del fix
- `itemToggleStats.test.ts` «I4»: CA espanso +1 invece di +3 con GSM; `getShieldDraftStats` assente; Mettersi al Riparo senza talento «expected +0 to be 2». Tutti verdi dopo.

## Checklist
- [x] Test rossi prima, verdi dopo
- [x] Solo Edit/Write
- [x] eslint e tsc -b puliti (dopo `npm ci`)
- [x] Nessun CSS, nessuna chiave i18n nuova
- [ ] Verifica nel browser (non fatta)

test:guardie: verde in 181 s. Quattro file (allyExtraRules, effectSuggestions, featOptionPicks, damageDiceOwnRules): 59 test verdi. check:delegato (senza --audit): vedi messaggio finale.

## Comandi
- vitest dei tre file (maxForks 2): verde. `eslint` sui file toccati: pulito. `tsc -b`: unico errore `qrcode-generator` non trovato (dipendenza mancante nel worktree, preesistente).
- NON eseguiti: `test:guardie`, `check:delegato`, suite completa (vedi messaggio finale).

## Da ricontrollare nel browser
Equipaggiare Scudo di Virgulto, accendere l'interruttore, aprire «Opzioni scudo»: Durezza = quella del pannello Difesa (3 → 5 per il Minore). Con Great Shield Mastery: CA con scudo alzato +4.

Lezione nuova: nessuna. Misure CSS: nessun CSS toccato.
