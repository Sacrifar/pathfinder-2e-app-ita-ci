# Monaco, Colpi senz’armi in posizione

## Esito

Corretti B1465 e B1466 su `claude/codex-seguiti-monaco`, base `c4a0550f3`. Modifiche locali senza commit, push o PR. Nessuna voce del brief rimasta aperta. In `seguiti-in-attesa.md` non ho trovato una riga corrispondente. Fuse Stance è una richiesta distinta e resta aperta.

## File e comportamento

- B1465. Il ritorno anticipato in `getEquippedStrikeItems` saltava i privilegi. In `src/utils/strikeData.ts` ogni Colpo sostitutivo passa da `applyMonkStrikeAlterations` anche senza regole attive. Il ramo normale continua a gestire il Pugno, i Colpi concessi e le posizioni aggiuntive. Magico dal 3°, Ferro freddo e Argento dal 9°, Adamantio dal 17°. I privilegi sono permanenti al livello raggiunto, non danno bonus al tiro né dadi extra e non dipendono dal grado di successo.
- B1466. Lo stesso ritorno saltava il passo del dado di Pugni di Diamante. Il lettore dedicato ora valuta il Colpo prima di `AdjustStrike` e `ItemAlteration`. Così un tratto aggiunto dallo stesso talento non fa crescere il dado della Tigre. Aumenta una volta quello della Montagna (Impeto) e quello del Cobra (Micidiale d10). La deduplica esistente conserva un solo Micidiale, col dado più grande.
- `src/utils/strikeData.monkStances.test.ts` copre le 23 voci di `STANCE_STRIKES` (21 esclusive e due aggiuntive), Sky and Heaven da carta effetto e i controlli di confine. Registro in `docs/BUG-REGISTRO.md`. Nessun campo di Character, dato salvato, testo dell’interfaccia o CSS nuovo.
- In `docs/MAPPA-APP.md` §2.1 ho distinto i due percorsi delle posizioni, indicato l’ordine dei lettori e allineato la riga sulle rune al comportamento già presente da D6.

## Regole e casi limite

Player Core 2, pp. 116–117, progressione e privilegi. Frammenti delle description Foundry e conseguenze verificate.

| Fonte | Frammento | Prova |
|---|---|---|
| Mystic Strikes, p. 116 | “Your unarmed attacks become magical” | Tigre e Pugno a 2 e 3 |
| Metal Strikes, p. 117 | “Your unarmed attacks are treated as cold iron and silver.” | 8 e 9 |
| Adamantine Strikes, p. 117 | “Your unarmed attacks are treated as adamantine.” | 16 e 17, discesa e risalita |
| Diamond Fists, p. 127 | “Any that already had one or both of these traits increase their weapon damage dice by one step.” | Montagna a 17 e 18, Cobra e Tigre col critico |
| Effortless Reach | “Your unarmed attacks gain the reach trait.” | Una sola Portata, 10 piedi |
| Deadly Strikes | “Your unarmed attacks gain the deadly d10 trait” | In combinazione con Golden Body rimane il d12 |
| Golden Body | “Your unarmed Strikes gain the deadly d12 trait” | Un solo +1d12 sul critico |

Altri lettori controllati: `getGrantedUnarmedStrikes`, `getActiveStrikeStance`, `monkStrikeAlterations`, `grantedStrikeAlterations`, `getStrikeTraits`, `getStrikeLine` e `WeaponsPanel` condiviso dalle due schede, `buildWeaponStrikeViews`, `getStrikeRows` in IT ed EN, `battleFormView`. La forma dell’orso usa i propri Colpi. L’anteprima delle opzioni dell’arma riguarda lo zaino. Le rune dei Bendaggi e quelle virtuali continuano a essere risolte una volta.

Il Barbaro in Furia bestiale passa dallo stesso ramo e mantiene i due dadi dell’orso senza materiali del Monaco. Il Guerriero con Clawdancer mantiene l’Artiglio ordinario. La presa agile del Campione e del Guerriero dentro il lettore dedicato controlla solo umbone e punte. Le modifiche dell’Inventore e dell’arma favorita di Chierico, Campione e Vendicatore sono a monte per armi impugnate o Pugno. I tratti di Esemplare, Magus e santificazione del Campione passano da `getStrikeTraits` dopo entrambi i rami. Nessuna estensione delle regole delle armi o degli effetti con scelta di un oggetto. Resta l’eccezione esistente di Armamento Monastico per le armi da Monaco (Player Core 2, pp. 118–119 e predicato Foundry `item:trait:monk` con `feat:monastic-weaponry`). La spada lunga ordinaria non riceve i privilegi neanche con quel talento. Nessun cambiamento alle varianti.

## Test visti rossi prima del fix

`src/utils/strikeData.monkStances.test.ts` sulla base con le sole prove nuove, 29 rossi su 33. Al primo giro ho corretto l’ordine atteso nel nuovo test delle due posizioni aggiuntive (Pugno prima del Colpo aggiuntivo) e aggiunto la sequenza 17/18.

- B1465, «Tigre e Pugno seguono le soglie anche scendendo di livello e risalendo», 21 casi «conserva i tratti propri e applica una sola volta i privilegi», stampa Sky and Heaven, Tigre dalla finestra del Monaco, riapertura con arma e seconda classe attiva. Al 3° la Tigre non mostrava Magico. In stampa Taglio Celeste aveva solo Versatile P, Disarmato e Non letale.
- B1466, «Montagna con talenti salvati come slug» e casi Montagna e Cobra dalla finestra del Monaco. Risultati iniziali 1d8 anziché 1d10 e 1d4 anziché 1d6.
- Già verdi le due posizioni aggiuntive, il controllo Guerriero/Barbaro e la forma. Dopo la correzione 33 verdi. Nessuna aspettativa preesistente cambiata.

## Comandi eseguiti

- Generatore del worktree con uscita nello scratchpad `qa-codex/seguiti-monaco`, 17.905 JSON e 543 effetti. Il modulo già presente nel worktree era diverso. `one.cjs` nello scratchpad fa leggere a Vitest il modulo rigenerato e impone `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1` anche nei sottocomandi.
- Vitest sui nuovi casi, `strikeStanceRunes` e `strikeDamageCaratterizzazione`, 39/39. Fotografia `strikeDamage.json` invariata, zero righe da elencare.
- Vitest con un fork e `--testTimeout=120000` sui 31 file dell’area, 716/716 in 146,90 s. Compresi `importCycles`, `bugRegistryAreas`, stampa, forme, rune, Barbaro e talenti. I conteggi dei giri si sovrappongono.
- TypeScript mirato con configurazione del progetto e diagnostica per i due file TS, zero errori anche dopo l’aggiunta della prova sulla Dinamo. `git diff --check` verde e nessuno spazio finale nei nuovi file.
- `npm.cmd run check:delegato -- --base c4a0550f3 --no-tsc --allow "src/utils/strikeData.ts,src/utils/strikeData.monkStances.test.ts,docs/BUG-REGISTRO.md,docs/MAPPA-APP.md,docs/report/seguiti-monaco-codex.md"` senza audit. Verdi area, residui, sezioni, parità, fixture QA e tre file vicini, incluso il nuovo file ora con 34 casi. ESLint su due file, zero errori e nessun nuovo avviso. TypeScript verificato separatamente per evitare il controllo globale. Nessuna prova del banco o dell’emulatore segnalata come saltata. Riga finale integrale `ESITO: VERDE`.
- test:guardie: non eseguito, nessuna PR in questo lotto.

## Checklist

1. Sì, riprodotti entrambi i difetti prima del fix. I controlli di non regressione sono separati.
2. N.a. per testi nuovi. Stampa provata in italiano e inglese.
3. Sì, controllate le quattro etichette italiane su Taglio Celeste.
4. Sì, id Foundry da `talento` e slug salvati di Tigre e Pugni di Diamante. Forest’s Heart copre l’apostrofo.
5. Sì, 2/3, 8/9, 16/17, 17/18 e ritorno.
6. N.a. per il pannello situazionale.
7. Sì, solo copie dei Colpi, nessuna scrittura nello zaino.
8. Sì per il lettore comune delle schede, prova visiva da fare.
9. Sì, `monkStrikeAlterations` prima di `grantedStrikeAlterations`, verifica del dado e del critico.
10. Sì, file e risultati ricontrollati sul diff e sulle uscite dei comandi.
11. Sì, soglie, cumulo, permanenza e critico nei casi sopra.
12. Sì, riapertura, spegnimento, cambio di livello, combinazione dei quattro talenti e seconda classe attiva e spenta. Nel giro di critica ho aggiunto il controllo dell’Argento già presente sulla Dinamo dopo la Gru.
13. N.a. per nuovi oggetti. La medesima regola di classe vale su tutti i Colpi senz’armi.
14. Sì, ricerca di nomi e slug, test dei lettori e di caratterizzazione.
15. Sì, carta, formula, critico, stampa e confronto con la forma separata.
16. Sì, le chiavi dei tratti e dei materiali compaiono una volta, anche con Magico già sulla Pietra.

## Da ricontrollare nel browser

- B1465, fixture `Q05-monaco-posizioni-L14.json`, a 1440 nella scheda Armi e a 375 in Attacco (Colpi nella nuova interfaccia telefono). Premere Posizione della Tigre. Rimane Artiglio della Tigre con Magico, Ferro freddo e Argento una volta ciascuno, senza Adamantio. Passare alla Posizione del Drago. Stessi tre tratti su Coda del Drago. Premere ancora per uscire. Li ha Pugno, il Bastone ordinario ne è privo. Alzare il livello a 17 e rientrare nella Tigre. Si aggiunge Adamantio. In EN verificare Tiger Claw, Magical, Cold Iron, Silver, Adamantine.
- B1466, stessa fixture e larghezze. Portare il livello a 18. In Creazione scegliere Posizione della Montagna nello spazio talento di classe di livello 16 e Pugni di Diamante in quello di livello 18. In Armi o Attacco premere Posizione della Montagna. Pietra Cadente usa 1d10, ha Impeto e Micidiale d10 una volta ciascuno. Passare alla Tigre, Artiglio della Tigre usa 1d8 con gli stessi due tratti. In EN controllare Falling Stone, Tiger Claw, Forceful e Deadly d10.

## Non verificato

Browser escluso dal brief. Suite completa, audit, banco, build e tsc globale riservati alla CI.

## Decisioni richieste

Nessuna.

## Candidato strumento

Per il banco, confrontare su ogni classe i tratti e i materiali permanenti del Pugno con quelli di ciascun Colpo senz’armi sostitutivo, distinguendo i tratti propri e le proprietà non trasferibili. Il confronto delle sole formule di danno lascia passare B1465.
