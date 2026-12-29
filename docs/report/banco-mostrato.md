# Banco, passo 2: confrontare ciò che la scheda mostra

## Esito

Fatto, con i limiti di «Non verificato». Ramo `claude/banco-mostrato`, base `cc2509d85`, niente push. Solo banco e prove: nessuna correzione all'app, nessuna eccezione nuova.

Il giro intero in CI diventerà **rosso** per gli errori veri elencati sotto: non li ho messi in `eccezioni.json`, decide il coordinatore.

## Errori veri trovati (non corretti)

Trovati su bard-01 e rogue-02 (livelli 1, 9 e 20) e, per il n. 5, su tutte le descrizioni dei dati.

| # | Gravità | Errore | Probabilità nel gioco normale | Caso minimo |
|---|---|---|---|---|
| 1 | media | In inglese la scheda del privilegio **Spell Repertoire** mostra «Part One», «Part Two», «Part Three», «Spell Swapping» al posto della regola: i dati hanno solo `@Localize[PF2E.SpecificRule…]` e il testo di Foundry non è nel repo. L'italiano è a posto. | alta: ogni Bardo in inglese dal 1° livello. Oracle, Psychic, Sorcerer e Summoner hanno gli stessi segnaposto nei dati (letti nel JSON, non provati a schermo) | Bardo di 1°, inglese, mobile: Piano → Spell Repertoire |
| 2 | media | **Arcane Tattoos**: nessuno dei 7 trucchetti offerti ha la descrizione. Nella finestra di scelta, premendo Daze o Void Warp, resta il testo del talento. | media: chi prende il talento | PG con Arcane Tattoos (`Dq4JSejEdCzGNeTc`), it o en, scelta del trucchetto |
| 3 | bassa | In italiano la scelta di repertorio `deep-lore-2` offre due volte **«Luce Rivelatrice»**: Faerie Fire (`HRb2doyaLtaoCfi3`) e Revealing Light (`0qaqksrGGDj74HXE`), entrambi di 2° grado. In inglese i nomi sono diversi. | media: Bardo italiano con quella scelta (vista al 20°) | bard-01 al 20°, italiano, Piano → scelta di 2° grado di Deep Lore |
| 4 | bassa | Sul telefono una Canaglia **senza fonti di magia** vede in Incantesimi la testata con CD, attacco e grado «A» (addestrato). La linguetta compare per i rituali; il grado viene dal blocco neutro di `recalcSpells.ts` (`restoreEmptyCastingDefaults`). | media: PG non incantatori con la linguetta Rituali, solo telefono | rogue-02 al 1°, 375 px: Incantesimi → «CD incantesimo CD 14», A acceso |
| 5 | bassa | Un elenco con più paragrafi in una voce si spezza in più voci: `richDescription.ts:253` chiude la voce a ogni `<p>` e `<br>`. Una regola sola sembra fatta di 5 regole. | bassa: 11 voci dei dati (17 casi fra le due lingue) | talento Critical Debilitation: 5 punti invece di 1 |

Voci del n. 5: talenti Play to the Crowd, Debilitating Venom, Coven Spell, Critical Debilitation, Stronger Debilitating Venom; incantesimi Threefold Limb, Pyrotechnics, Personal Runewell, Rusting Grasp, Summon Ancient Fleshforged; azione Drink from the Chalice.

## Confronti nuovi

Tutti in `src/certificazione/strati/mostrato.ts`, chiamati da `comandi.ts` durante le visite che il banco fa già.

1. **Etichetta e valore insieme.** Barra alta, colonna, abilità, CA, PF, tiri salvezza, profilo e modificatori del telefono, testata degli incantesimi, slot, Punti Focalizzazione, riga del Colpo. Il valore giusto accanto all'etichetta sbagliata è rosso. Sul telefono e nella testata la somma delle parti deve dare il totale.
2. **Gradi.** Sigle, lettere accese in ordine fino al grado atteso, `title` e `aria-label`. In Armi il suggerimento è obbligatorio; altrove, se c'è, deve essere giusto.
3. **Finestre.** Descrizione della voce giusta letta con un secondo lettore (il parser del browser): frasi presenti e in ordine, numero di voci di elenco, righe di tabella e titoli, segnaposto di Foundry. Danno della finestra uguale a quello della riga, critico ×2 e triplo ×3. CD e attacco nella finestra degli incantesimi di classe.
4. **Scelte.** Doppioni in ogni menu e finestra; ogni opzione che è una voce dei dati porta la propria descrizione; nella finestra si premono la prima e l'ultima opzione e si controllano titolo e testo.

I numeri attesi vengono dall'oracolo dove li giudica. Altrimenti vengono dallo stato del PG, che lo strato `numeri` confronta già con le tabelle validate: in quel caso qui si controlla che lo schermo dica ciò che dice lo stato, non che lo stato sia giusto.

## File e comportamento

- `src/certificazione/strati/mostrato.ts` (nuovo): i confronti.
- `src/certificazione/strati/mostrato.test.ts` (nuovo): 25 prove sintetiche, suite ordinaria.
- `src/certificazione/strati/comandi.ts`: le chiamate.
- `src/certificazione/strati/numeri.ts`: esporta `gradoEsterno`.
- `src/certificazione/atteso.schema.ts`: la cartella si calcola con `dirname(fileURLToPath(import.meta.url))`. Con happy-dom Vite riscriveva `new URL('.', import.meta.url)` in un indirizzo http e il modulo non si caricava.

`prove.json` non cambia: nessuna prova `*.cert.test.ts` aggiunta o rinominata.

## Durata

Misurata sul PC, avvolgendo ogni confronto con un cronometro. Al 9° livello, due PG, quattro combinazioni: 12,5 s di confronti su 435 s di visita dei comandi (**circa 3%**); nei pannelli quasi nulla. Ai livelli 1 e 20 la quota è fra il 2% e il 3,5%. La voce più cara è la ricerca dei doppioni (7,2 s). In un caso la prima lettura delle tabelle dell'oracolo è costata circa 15 s, una volta per processo.

Applicando il 3% alle parti `comandi` della CI (340-690 s) la più lunga resta intorno a 12 minuti. È una stima: il giro intero non l'ho lanciato.

## Valori attesi nuovi (da passare a Codex)

Tabella `PAROLE` e `TAGLIE` di `mostrato.ts`.

| Valori | Fonte |
|---|---|
| Caratteristiche, Tempra/Riflessi/Volontà, Percezione, CA, PF, CD, Velocità, Gittata, Punti Focalizzazione, trucchetti, grado incantesimo | GLOSSARIO-IT, tabella dei termini (righe 47-75) |
| Gradi per esteso | GLOSSARIO-IT riga 59 |
| Nuoto, Scalata, Volo, Scavo | GLOSSARIO-IT riga 272 |
| Scurovisione (Superiore), Visione crepuscolare, Fiuto, Senso Vitale, Percezione dei Pensieri / Tellurica / delle Onde | GLOSSARIO-IT riga 346 |
| 5 piedi = 1,5 m | decisione utente 2026-11-15 |
| Grado degli incantesimi innati (addestrato, esperto dal 12°) | Player Core pp. 253, 299, già in `numeri.ts` |
| Totale Armi = competenza + il migliore fra For e Des; totale Difesa = sola competenza; +0 senza addestramento | **comportamento attuale dell'app** (`martialExperience.dom.test.tsx` per il +0) |
| Sigle N/A/E/M/L, FOR…CAR, TEM/RIF/VOL, PE, Comp, Liv., Ogg, Arm, Altri; «CD di classe (…)», «Iniziativa (Percezione)»; categorie di armi e armature; Utilizzi, Cariche, Durata, Area, Danni, Guarigione; tipi di danno fisici | **solo dizionario dell'app**: il glossario non le fissa, da validare |
| Ecolocalizzazione, Percezione degli Spiriti, Percezione del Movimento, Visione del Vero, Vedere l'Invisibile; preciso/impreciso/vago | **solo dizionario dell'app**, da validare |
| Taglie italiane, maschile e femminile | nessuna fonte decisa: accettati entrambi i generi |
| Parole inglesi | termini del gioco; non riscontrati uno per uno sul manuale |

## Comandi eseguiti (con risultato)

- `src/certificazione/strati` + `atteso.schema`, `atteso`, `eccezioni` (suite ordinaria): 6 file, 516 test verdi, 160 s.
- `comandi.cert.test.ts`, solo prove sintetiche: 40 verdi, le 2 sui PG interi escluse, 81 s.
- Sonda temporanea sui PG veri (poi cancellata): bard-01 e rogue-02 al 9° (due lingue, due larghezze, 608 s), al 1° e al 20° (876 s).
- test:guardie: esito verde, tre corse su tre, 932 s.
- `check:delegato -- --base cc2509d85 --allow …`: la prima corsa ha trovato un errore di tipo e uno di eslint nei file nuovi, corretti dopo le guardie (un cast nella prova, un carattere segnaposto nel lettore). Seconda corsa verde: `tsc -b` 0 errori, eslint 0 errori, le 2 prove del banco non lanciate.
- `numeri.cert.test.ts` non lanciato: di `numeri.ts` cambia solo un `export`.

## Checklist

1. Test rosso prima del fix: sì, ogni caso sintetico parte da un DOM giusto e diventa rosso con un solo errore.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app; le parole attese sono in it e en.
3. Nomi inglesi nell'interfaccia italiana: n.a. per l'app; i confronti girano nelle due lingue.
4. Slug e `_id`: sì, le opzioni si risolvono con entrambi; uno slug vale solo se il nome mostrato è il suo.
5. Livello: provato su PG a 1, 9 e 20.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; ciò che manca è in «Non verificato».
11. Regola dal manuale: n.a., nessuna regola nuova; fonti nella tabella.
12. Giro di critica: sì. Il lettore delle descrizioni, provato su tutte le 18.244 rese (talenti, incantesimi, azioni, due lingue), dava falsi rossi accanto alle annotazioni. Corretto: ne restano 17, tutti del n. 5. Tre attesi sbagliati miei corretti: selettore desktop senza dettaglio, privilegi comuni a più classi, grado degli innati.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i test di `strati/` e degli attesi; le prove sintetiche di `comandi.cert.test.ts`.
15. Tutte le strade dello stesso dato: in parte, la stampa manca (vedi sotto).
16. Collisioni e doppioni: n.a.

**Altri lettori controllati**: `comandi.cert.test.ts` chiama `pulsanti`, `tiri` e `verificaRiga` con DOM minimi: i confronti nuovi partono solo quando il giro ha un copione, quindi quelle prove non cambiano.

## Test visti rossi prima del fix

Nessuna correzione all'app, quindi nessun test «prima del fix». Le prove di `mostrato.test.ts` provano ogni confronto nei due versi: verde sul DOM giusto, rosso con l'errore introdotto.

## Da ricontrollare nel browser

I cinque errori della tabella, prima di correggerli: li ho visti solo in happy-dom.

## Non verificato

- **Giro intero in CI**: non lanciato. Visti solo bard-01 e rogue-02 a tre livelli. Gli altri 55 PG possono dare altri rossi, veri o miei.
- **Al 1° e al 20° livello** solo italiano a 1440 e inglese a 375. La visita dei comandi di rogue-02 al 1° in italiano a 1440 non è partita: la prima pagina, a freddo, ha superato i 15 s di attesa nella mia sonda.
- **Stampa**: nessun confronto nuovo.
- **Usi**: controllate le etichette delle colonne, gli slot e i Punti Focalizzazione; non il numero di usi degli innati, né le carte delle risorse.
- **Danno**: l'atteso dell'oracolo vale solo per il pugno. Per le altre armi si controlla che finestra e riga coincidano, non che il danno sia giusto.
- **Descrizioni**: le due parole accanto a ogni annotazione e i frammenti sotto le tre parole non si giudicano. Ordine e parole sì, il grassetto no.
- **Anteprime**: solo la prima e l'ultima opzione di ogni finestra.

## Decisioni richieste

1. I cinque errori: eccezioni temporanee o correzione prima del prossimo giro in CI?
2. Armi, categoria senza addestramento: la scheda mostra +0 anche con For o Des positive, mentre il tiro avrebbe il modificatore. È voluto da un test; confermare.
3. «Taglia: Medio» accanto a «Mastodontica» del glossario: quale genere?
4. Il glossario scrive l'etichetta «Senza Addestramento», l'app «Senza addestramento». Il confronto segue l'app.
5. «A mani nude» come categoria di armi: il glossario ha «senz'armi» per gli attacchi.
6. I badge dei gradi in Difesa e in Incantesimi non hanno il suggerimento che hanno in Armi: aggiungerlo?

## Lezione nuova

In un file di prova con `@vitest-environment happy-dom`, `new URL('.', import.meta.url)` diventa un indirizzo http e `fileURLToPath` lancia «The URL must be of scheme file». Usare `dirname(fileURLToPath(import.meta.url))`.
