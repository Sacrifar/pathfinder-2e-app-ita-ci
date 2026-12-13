# QA nel browser del giro H, terzo giro (correzioni parte C, #184)

Base: `origin/lavoro/migliorie-6` (998972a7b). Branch `claude/qa-giro-h-3`. Dati rigenerati e Vite riavviato. Playwright 1.64.1 headless a **1440x900** e **375x812**, italiano, porta 5181. Fixture modificate solo in memoria (id `qa0h3…`, nome «QA-H3 …», solo nel profilo Playwright dello scratchpad: nessun personaggio nel cloud, nessun login). Nessun codice cambiato.

| # | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|
| 1a | Potent Nectar senza scelta: né schizzo né persistente | OK | OK | OK | Q01 + retaggio Ardande + Caustic Nectar (L1) e Potent Nectar (L17) negli slot di stirpe: il Colpo «Nettare» ha solo «DANNI: 1d4+6», nessun pulsante | – |
| 1b | Scelta sul talento: compare una cosa sola con l'etichetta giusta | OK | OK | OK | Desktop: nella barra livelli la riga di Nettare Potente ha un selettore «Seleziona… / Danno da schizzo / Danno persistente»; scegliendo «Danno da schizzo» il Colpo ha solo «Danno da schizzo 1d4 - Nettare Potente» (salvato `splash`); con «Danno persistente» solo «Danno persistente 1d4 - Nettare Potente» (`persistent`). Mobile: tab Creazione → riga «NETTARE POTENTE — SCELTA» → popup con le due voci → «Accetta»: stessi risultati | – |
| 2 | Il Colpo si chiama «Nettare» | OK | OK | OK | Tab Armi (mobile: Attacco): «Nettare Senz'armi … Incremento di gittata 6 m» | – |
| 3 | Disarm con bravado | OK | OK | OK | Q19a Spadaccino + Disarming Flair. Con Atletica addestrata (`manualSkillTraining: ['Athletics']`) la carta «Disarmare» c'è nel filtro Abilità e il dettaglio dice «Tratti: Attacco Bravado»; senza addestramento la carta non c'è (voluto) | – |
| 4a | Frequenza di Ancillary Motes nel dettaglio di Extraplanar Haze | OK | OK | OK | PG con retaggio Nephilim, Extraplanar Haze e Ancillary Motes negli slot di stirpe → tab Talenti → clic su «Foschia Extraplanare»: «Frequenza: 2 volte al giorno (Particelle Accessorie)» | – |
| 4b | Frequenza di Unbelievable Luck | OK | OK | OK | + Unexpected Sharpshooter Dedication e Unbelievable Luck (slot archetipo) → tab Talenti → clic su «Fortuna Incredibile»: «Tiro Accidentale: una volta all'ora (Fortuna Incredibile)». Il clic apre il dettaglio, non il selettore dello slot | – |
| 5 | Fiala versatile con Firework Technician Dedication | OK | OK | OK | Q01 + Versatile Vial in mano: senza la Dedizione la card ha il badge «Acido»; con la Dedizione «Fuoco» (e niente «Acido») | – |

Nessun overflow orizzontale a 375 px (controllo `scrollWidth`).

## Note basse (nuove)
- Nel dettaglio di Disarm (IT) la riga dice «Abilità: Athletics» con il nome inglese dell'abilità, e il tratto «Bravado» è inglese (il termine italiano, «Spavalderia», non è usato lì).
- Nel dettaglio di Extraplanar Haze (Foschia Extraplanare) compaiono due righe «Frequenza»: «Frequenza: 2 volte al giorno (Particelle Accessorie)» e «Frequenza una volta al giorno» (quella del talento): è il comportamento descritto nel fix, ma il lettore può chiedersi quale valga.
- La mia prima prova con le scelte salvate a mano (`choices: ['splash']`) non produceva il pulsante: la scelta va fatta dall'interfaccia (come sopra), non con quel formato.

## Riepilogo
7 controlli su 7 provati a 1440 e 375 px: tutti OK. Nessun difetto medio o alto. Vite fermato.
