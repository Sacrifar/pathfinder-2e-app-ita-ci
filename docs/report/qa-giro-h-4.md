# QA nel browser del giro H, quarto giro (correzioni parte D, #186)

Base: `origin/lavoro/migliorie-6` (6f3355cbb). Branch `claude/qa-giro-h-4`. Dati rigenerati, Vite riavviato (dalla radice del repo). Playwright 1.64.1 headless a **1440x900** e **375x812**, italiano, porta 5181. Fixture modificate in memoria (id `qa0h4…`/`qa0h3…`, nome «QA-H4 …»), solo nel profilo Playwright dello scratchpad: nessun login, nessun personaggio nel cloud. Nessun codice cambiato.

| # | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|
| 1a | Dettaglio di Disarmare: «Abilità: Atletica», tratti «Attacco Bravado» | OK | OK | OK | Q19a Spadaccino + Disarming Flair + Atletica/Furtività/Acrobazia addestrate (`manualSkillTraining`) → Azioni → «Disarmare» | – |
| 1b | Seconda azione di abilità: Nascondersi → «Abilità: Furtività», tratto «Segreto» | OK | OK | OK | stesso PG → Azioni → cerca «Hide» → «Nascondersi» | – |
| 1c | Sgambetto (Trip) | n.p. | n.p. | n.p. | la cerca «Trip» non trova nessuna carta con quel nome (il nome italiano è diverso): coperto da Disarmare e Nascondersi | – |
| 2a | Extraplanar Haze con Ancillary Motes: una sola riga «Frequenza: 2 volte al giorno (Particelle Accessorie)», senza linea orizzontale in testa | OK | OK | OK | PG Nephilim con Extraplanar Haze e Ancillary Motes negli slot di stirpe → Talenti → «Foschia Extraplanare»: una sola occorrenza di «Frequenza», 0 `<hr>` nel modale; su mobile la riga è nell'intestazione sotto il titolo | – |
| 2b | Senza Ancillary Motes resta la frequenza base | OK | OK | OK | stesso PG senza il secondo talento: «Frequenza una volta al giorno» (1 occorrenza, 1 `<hr>` dopo la riga come nel testo originale) | – |
| 2c | Reliable Luck (Catfolk): dettaglio di Fortuna del Gatto | OK | OK | OK | PG Catfolk con Cat's Luck e Reliable Luck (L17) → «Fortuna del Gatto»: una sola riga «Frequenza: una volta all'ora (Fortuna Affidabile)», poi «Innesco…»; la linea compare tra l'innesco e il testo, non in testa | – |
| 3 | Aspetto della carta azioni e del dettaglio del talento | OK | OK* | OK* | screenshot `h4a2-*-Disarm`, `h4q-*` dello scratchpad; nessun overflow orizzontale (1440/1440 e 375/375) | bassa |

## Note basse
- Nel dettaglio di Disarmare resta in inglese «Effetto: Disarmare (Success)» (la parola «Success» tra parentesi).
- Su mobile, in fondo al dettaglio di Disarmare, il riquadro fluttuante «Livello 16: 35 scelte da fare» si sovrappone alla riga «Abilità: Atletica» (il testo sotto resta leggibile scorrendo; è il promemoria globale, non una novità del lotto).
- Sulla scheda Disarmare «Abilità: Atletica» ha ora l'aspetto di un link azzurro: coerente con le altre azioni di abilità.

## Riepilogo
6 righe su 7 provate a 1440 e 375 px, tutte OK; 1 non provata (Sgambetto, nome da cercare). Nessun difetto medio o alto. Vite fermato.
