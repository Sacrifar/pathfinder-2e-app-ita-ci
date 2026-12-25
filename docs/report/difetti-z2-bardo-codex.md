# Libro del Cultore dell'Esoterismo

## Esito

B1–B8 ed etichetta corretti su `claude/codex-z2b`, senza commit. Verdi le 19 prove sulla scheda e le 11 di utilità. Aggiornate la decisione e la mappa, nessun CSS modificato.

## File e comportamento

Player Core p. 101, Esoteric Polymath. «Add all the spells in your repertoire to this book for free.» «If that spell is already in your spell repertoire, you can treat it as an additional signature spell that day. If it isn't in your repertoire, treat it as though it were until your next daily preparations.» Vedi [decisione del 25/12](../DECISIONI-UTENTE.md). Lette anche le descrizioni di Eclectic, Impossible e Ultimate Polymath.

Concessioni provate in `esotericPolymath.test.ts` (B7), oltre a «Muse Spell» di Polymath e Maestro.

- Faceless Trickster, Feybound p. 37. «You add pest form and animal form to your spell repertoire as occult spells.»
- Deep Lore, Player Core p. 107. «Add one spell to your repertoire of each spell rank you can cast.»
- Sacred Spells, Book of the Dead p. 25. «add two of the spells from the list of sacred spells to your repertoire». Contano le scelte, non l'intera lista.

## Test visti rossi prima del fix

In `CharacterSheetPage.libroBardo.dom.test.tsx` sono fallite 12 prove nel primo giro. Con la decisione definitiva sono state sostituite le sole bozze di B7, senza cambiare gli attesi presenti su HEAD. Viste rosse altre cinque prove fra scheda e `esotericPolymath.test.ts` per il grado sospeso, Servitore Fantasma, il cambio di musa, Faceless Trickster e le concessioni insieme agli oggetti.

| Prova | Causa e correzione |
|---|---|
| B1, Lenire e pergamena poi imparata | I due comandi di rimozione scrivevano nei conosciuti. Ora uno solo toglie le aggiunte e manca sulle scelte di livello. Dopo aver dimenticato la scelta resta l'eventuale copia manuale. |
| B4, aggiunta senza spunta | Anche la conversione in automatico scriveva nel repertorio. Eliminata la conversione, la spunta indica solo la provenienza. |
| B5, imparare e dimenticare Lentezza | Il modale copiava i conosciuti alla prima apertura. Ora legge le scelte correnti e le aggiunte senza doppioni. La scelta di 3° grado esce al 4° livello e torna al 5°. |
| B7, Servitore Fantasma | La musa e alcuni talenti mancavano da `knownSpells`. Il libro comprende il repertorio prima della preparazione. Servitore Fantasma è protetto e preparandolo diventa distintivo. Con la musa Maestro lo sostituisce Lenire. Provate la sospensione e la rimozione di Faceless Trickster e l'esclusione degli oggetti. |
| B6, lentezza e slow | Il filtro leggeva solo il nome inglese. Ora condivide la ricerca di `spellOffers`. |
| Etichetta di distintivo | Il modale la mostrava su tutti i conosciuti. Ora serve anche la preparazione corrente. |
| B2, Invisibilità | Il libro salvava ogni grado superiore anche per il prestito. Ora dà solo la base, senza comandi per mutare il repertorio. |
| B3, vecchia scheda e Lenire dimenticato e reimparato | I gradi sopravvivevano alla scelta. Il ricalcolo elimina solo quelli marcati, conserva i gradi pagati e chiude la preparazione se la voce scompare. |
| B8, 5° → 3° → 5° | I gradi salvati ignoravano il livello. Il distintivo dipende dal talento attivo e torna risalendo. |
| Riposo lungo | Mancava l'azzeramento in `resetUsesOnRest`. Provata una nuova scelta il giorno dopo. |

In `esotericPolymath.test.ts` sono fallite inizialmente anche le prove su concessioni, rimozione e ripresa del talento, lettura diretta dei gradi obsoleti ed Evoca. Il libro resta se si toglie il talento, la preparazione finisce.

Il giro di critica ha trovato altri cinque casi rossi. Nella scheda, Invisibilità **già conosciuta** perdeva il 3° perché manca la progressione nel dato. Ora il distintivo giornaliero vale anche in questo caso. Nelle prove di utilità la stampa mostrava il prestito su entrambe le classi e perdeva la scelta della seconda. Un vecchio distintivo dimenticato potenziava il prestito. Lo slot e la linguetta di evocazione ignoravano la base temporanea, come il Colpo dell'Arciere Mistico. Ora i lettori usano la preparazione del Bardo e i relativi gradi.

Nel secondo giro è fallita anche la prova B7 con il Bardo secondo. Deep Lore finiva nel blocco della prima classe. Ora segue il Bardo insieme alla musa. Le due prove T02 in `lotto2lTesti.dom.test.tsx` hanno mostrato che la lista perdeva Lenire prima dell'inizializzazione degli slot. Il grado massimo del Bardo ora segue il livello.

Altri lettori controllati: `SpellRow`, `SpellsPanel` (desktop e mobile), `spellListData`, `signatureSpellRules`, `printSpells`, `summonSources`, `sheetTabs`, `restrictedSlotSpells`, `eldritchShotStrike`, `effectSuggestions`, `RestModal` e l'import di `canCastAsSignatureFromEsotericPolymath` nel banco.

**Schede salvate.** Restano le pergamene e le voci presenti solo nel libro. Gli incantesimi già nei conosciuti per B4 sono indistinguibili dalle scelte di livello e restano nel repertorio. Anche per Deep Lore in Classe Doppia non si cancellano eventuali copie pregresse nella prima classe. I gradi automatici obsoleti non danno più lanci.

## Comandi eseguiti

Vitest con due fork al massimo. Al primo giro 16 rosse su 21 e `EPERM` sulla scrittura di `node_modules/.vite/vitest/results.json`. Giri successivi senza cache.

- `vitest run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 51 file, comprese fixture QA, parità EN/IT e cicli d'importazione. 5.001 prove superate, 32 escluse nelle fixture, 171,70 secondi.
- ESLint sui 19 file TS/TSX e `git diff --check` verdi. `tsc -b` mirato verde con configurazione nello scratchpad che estende quella del progetto. Inclusi i 19 file, `vite-env.d.ts` e i tipi di `type-fest` per ESNext. Senza questi ultimi il controllo parziale segnalava nove errori nelle dipendenze per API successive a ES2020.

## Checklist

1. Rosso prima del fix — sì, casi sopra.
2. EN e IT — sì, modale in entrambe le lingue.
3. Nomi italiani — sì, verificati sulla scheda.
4. Slug e ID — sì, talento tolto e ripreso.
5. Livello — sì, discesa e risalita.
6. Pannello situazionale — non applicabile.
7. Dati derivati — sì, nessun grado del libro salvato.
8. Desktop e mobile — pannello comune, verifica visiva da fare.
9. Doppia applicazione — sì, la musa non dà un secondo posto e i gradi pagati restano.
10. Report — sì, verificato sul diff.
11. Manuale — sì, p. 101 e decisione sul contenuto del libro.
12. Giro di critica — sì, inclusi Bardo secondo e schede senza slot inizializzati.
13. Estensioni ad altri talenti — sì, concessioni elencate sopra.
14. Test dell'area — sì, mirati e vicini.
15. Lettori — sì, elencati sopra.
16. Doppioni — sì, provate riapertura e pergamena poi imparata.

## Da ricontrollare nel browser

A 1440 e 375 px con `Q12-bardo-composizioni-L20.json`, aprire Incantesimi → Preparazione giornaliera. Verificare che su Benedizione manchi «Rimuovi dal libro». Con Aggiungi cercare «lentezza», scegliere Lentezza e controllare che abbia il comando di rimozione. In Preparazione scegliere Benedizione, tornare al libro e verificare che solo Benedizione mostri «Incantesimo distintivo». Controllare che testi e pulsanti siano leggibili.

## Non verificato

Nessun browser, suite completa, build, audit, banco o CI. `test:guardie` non eseguito, il brief limita ai test pertinenti e non prevede PR. `check:delegato` non eseguito perché lo script imposta tre fork per i test vicini, oltre il limite di due. Eseguiti separatamente controlli mirati, lint e fixture. Le regole aggiuntive di Eclectic e Impossible Polymath non rientrano nei difetti di questo giro.

## Decisioni richieste

Nessuna.
