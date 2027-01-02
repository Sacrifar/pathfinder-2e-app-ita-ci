# QA n264 con login (GM 5181, giocatore 5182)

Base `8d7ef78e0`, dev server `qa-gm` (5181) e `qa-giocatore` (5182), browser del pannello, due account diversi. Viewport emulati 1440×900 e 375×812. Comandi dell'app premuti via DOM (JavaScript), stato letto da scheda e salvataggio.

## Primo controllo: chiave Firebase con referrer ristretti

| Porta | Login | Refresh token | Salvataggio Firestore | Rilettura dal server | Errori «API key»/«referer» |
|---|---|---|---|---|---|
| 5181 | attivo | ok | ok | ok | nessuno |
| 5182 | attivo | ok | ok | ok | nessuno |

## Righe

| Riga | Cosa | 1440 | 375 | Note |
|---|---|---|---|---|
| carte 1 | Benedire sparisce, Eroismo resta dopo un turno e «Svuota iniziativa» | OK (IT) | OK (EN; testi letti anche IT) | |
| carte 2 | senza turni, Benedire resta | OK (IT) | OK (EN) | |
| carte 3 | Chiamata alle Armi: carta via, PF temporanei 1 → 0 | OK (IT) | OK (EN; IT) | |
| carte 4 | Benedizione: via carta di chi lancia, offerta e carta dell'alleato | OK (IT) **con riserva** | OK (IT, EN) **con riserva** | la parte dell'alleato è chiusa da console, non dal pulsante (vedi sotto) |
| PF 6 | Incantesimo vampirico: 5 PF temporanei → un turno → «Svuota iniziativa» → 0 | OK (scheda EN, GM IT) | OK (IT) | **diverso dal testo della riga**: subito dopo l'uso, senza turni, i PF restano 5; vanno a 0 solo dopo un turno (regola M1 di #736, successiva al report della riga) |
| PF 7 | Scudi Frantumati: carta accesa e offerta → «Svuota iniziativa» → spariscono entrambe | OK (IT) | OK (IT, EN) | a 375 IT fine scontro chiamata da console (sessione senza GM); a 1440 IT e 375 EN dal pulsante del GM |

Totale: 6 righe, 6 OK (la 4 con riserva), 0 KO, 0 NP.

Lingue e larghezze non sono tutte incrociate: in generale 1440 in italiano e 375 in inglese, più 375 italiano per le righe 1, 3, 4, 6 e 7. A 1440 l'inglese è stato letto per le carte (righe 1-3) e provato per la 6.

### Come è stata provata la riga 4
Con due soli login, la sessione col GM non ha un secondo giocatore che faccia l'alleato (il GM non può entrare come giocatore nella propria sessione). Quindi due prove:
- **Catena intera in una sessione senza GM** (sessioni B e C, Chierico su 5182, alleato su 5181), a 1440 IT, 375 EN e 375 IT: offerta, accettazione dell'alleato, un turno, fine scontro; spariscono carta di chi lancia, offerta, carta e proposta dell'alleato. La sessione senza GM non ha il pulsante, quindi la fine dello scontro è partita chiamando da console `clearSessionInitiative`, la stessa funzione del pulsante del GM (`GMSessionManager.tsx:878`).
- **Pulsante vero «Svuota iniziativa»** in sessione col GM (sessione A), a 1440 IT: carta di chi lancia e offerta spariscono.

### Ricette usate (in memoria, non salvate nel repo)
- Riga 4: `G-chierico-L5` + `HGSCofGACf1TVH55` (Benediction) in `knownSpells` e `preparedSlots['1']`.
- Riga 6: `H-necromante-L5` + talento `vampiric-spell` (livello 4).
- Righe 1-3: `A-guerriero-rune-incorporate-L5`. Riga 7: `G-cineta-scudi-frantumati-L12`.

## KO

Nessuno.

## Fuori lista

1. **Sessione senza GM: non c'è modo di svuotare l'iniziativa.** `SharedInitiativeTable.tsx` non ha il pulsante, e `SheetInitiativePanel.tsx:199` lo mostra solo con `active.gm`. Senza, in quelle sessioni le carte e i PF temporanei «di scontro» di #733/#736 non si chiudono mai da soli (restano X, conto dei round, riposo). Visto sulla pagina `/gm/session` a 1440; a 375 dedotto dal codice. Gravità: **media**. Non so se sia una scelta voluta.
2. **Conferma «Sì, svuota» alta 32 px a 375** (`gm-session.css:525`, `.gm-tools-panel .gm-confirm-btn { min-height: 32px }`), sotto i 44 px di un bersaglio di tocco. Controllato che il `::after` non allarghi l'area in alto (`elementFromPoint` 2 e 5 px sopra non colpisce il pulsante). Misurata anche «Yes, clear» (32 px). Gravità: **bassa**.
3. **Kit QA:** `scripts/qa/fixtures/H-necromante-L5.json` è in realtà di livello 16 e senza talenti, nonostante il nome. Gravità: **bassa**.

## Non coperto
- Riga 4: pulsante del GM e alleato nella stessa sessione insieme (servirebbe un terzo account).
- Console: letta a inizio giro e a fine giro, senza errori; i messaggi intermedi sono stati scartati dal buffer del pannello.

## Note operative
- L'app ha fermato due volte i server di QA mentre la sessione era ferma; i login sono rimasti. Vanno riavviati a ogni brief.

## Dati di prova creati nel cloud
Non cancellati. I cinque personaggi compaiono negli elenchi veri dell'utente sui due account: decidere se toglierli.
- Personaggi account di 5181: `qa0n264gm` «QA n264 GM».
- Personaggi account di 5182: `qa0n264pl` «QA n264 Giocatore», `qa0n264nec` «QA n264 Necromante», `qa0n264cin` «QA n264 Cineta», `qa0n264chi` «QA n264 Chierico».
- Sessioni (codici tolti dal report): A (col GM, chiusa), B e C (senza GM, lasciate da entrambi).
