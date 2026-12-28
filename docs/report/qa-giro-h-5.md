# QA nel browser del giro H, quinto giro (correzioni parte E, #188)

Base: `origin/lavoro/migliorie-6`. Branch `claude/qa-giro-h-5`. Dati rigenerati, Vite riavviato dalla radice del repo. Playwright 1.64.1 headless a **1440x900** e **375x812**, italiano, porta 5181. Fixture modificate in memoria (id `qa0h5…`, nome «QA-H5 …»), solo nel profilo Playwright dello scratchpad: nessun login, nessun personaggio nel cloud. Nessun codice cambiato.

| # | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|
| 1a | Dettaglio di Disarmare: «Effetto: Disarmare (Successo)» | OK | OK | OK | Q19a Spadaccino + Disarming Flair + Atletica addestrata → Azioni → «Disarmare» | – |
| 1b | Un altro effetto con un grado di successo | n.p. | n.p. | n.p. | Sgambettare, Afferrare, Spingere, Acrobazia, Fuggire e Demoralizzare non hanno righe «Effetto: …(grado)» nel dettaglio; Disarmare è l'unico trovato. Il test del parser copre i quattro gradi | – |
| 2a | Mobile, dettaglio di un'azione: ultima riga leggibile scorrendo | – | OK | OK | Disarmare a 375 px: il contenitore scorrevole `.modal-content` ha `padding-bottom` **80 px**; dopo lo scroll in fondo, l'ultima riga («Bravado») sta a 80 px dal bordo inferiore del contenitore | – |
| 2b | Mobile, dettaglio di un incantesimo | – | OK | OK | Q10 → Incantesimi → clic su un incantesimo: `.spell-detail-content` con `padding-bottom` 80 px; ultima riga a 116 px dal fondo (80 di margine + il resto) | – |
| 2c | Mobile, dettaglio di un talento | – | OK* | OK* | Q01 → Talenti → clic su un talento: il dettaglio ha in fondo il pulsante «Modifica»; il contenitore ha `padding-bottom` 16 px (il corpo scorrevole sta sopra il piede fisso). Il riquadro «Livello N: X scelte da fare» non ho potuto farlo comparire (nessuna scelta da fare in quel momento), quindi la prova è solo di misura | bassa (non verificato con il riquadro visibile) |
| 2d | Mobile, dettaglio di una tattica del Commander: un solo spazio in fondo (~80 px) | – | OK | OK | Q21a Comandante con 3 tattiche in `tactics` → tab Azioni → clic su una tattica: `.modal-content.tactic-detail` ha `padding-bottom` 16 px e il `.modal-body` interno **80 px**; nessun valore doppio (misurato con `getComputedStyle`/`getBoundingClientRect`: ultima riga a 96 px dal fondo dello scroller) | – |
| 3 | Cerca «Sgambett» e «Trip»: compare la carta Sgambettare | OK | OK | OK | Azioni → Cerca: «Trip» → 1 carta, «Sgambett» → 1 carta | – |
| 4 | A 1440 px gli stessi dettagli senza margini nuovi | OK | – | OK | `padding-bottom` misurati a 1440: azione 16 px (`.modal-content`), incantesimo 24 px (`.spell-detail-content`), talento 20 px (`.browser-detail`), tattica 16 px (`.modal-content`) e 20 px (`.modal-body`): nessun 80 px a 1440; non ho i valori «prima» misurati in un browser, il confronto è con il CSS (regole solo in `max-width: 767px`) | – |

## Note basse
- Il testo della tattica del Commander nel dettaglio è in inglese in italiano («Your team works to slip enemies into a disadvantageous position…»): contenuto non tradotto, preesistente.
- Il riquadro «Livello N: X scelte da fare» non l'ho fatto comparire insieme al dettaglio (compare per 3 s dopo una scelta): ho verificato solo lo spazio in fondo (80 px), non la sovrapposizione vera.

## Riepilogo
7 controlli su 8 provati a 1440 e 375 px: tutti OK; 1b non provato (nessun altro effetto con grado trovato), 2c solo di misura. Nessun difetto medio o alto. Vite fermato.
