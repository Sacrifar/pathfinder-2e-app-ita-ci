# QA nel browser del giro H, sesto giro (tattiche del Commander in italiano, #190)

Base: `origin/lavoro/migliorie-6` (83cadb072). Branch `claude/qa-giro-h-6`. Dati rigenerati, Vite riavviato dalla radice del repo. Playwright 1.64.1 headless a **1440x900** e **375x812**, porta 5181. Fixture `Q21a-comandante-L5` modificata in memoria (id `qa0h6t…`, nome «QA-H6 tattica», prime 4 tattiche del catalogo conosciute e preparate): solo nel profilo Playwright dello scratchpad, nessun login, nessun personaggio nel cloud. Nessun codice cambiato.

Metodo: tab Azioni → pannello Tattiche; per ognuna delle prime 4 tattiche testo della lista e del dettaglio (apertura con il clic sul nome); controllo di annotazioni grezze (`@UUID`, `@Damage`, `@Check`, `@Template`, `@Localize`, `[[`, `Compendium.`, `{parola}`) e un conteggio di parole funzionali inglesi/italiane.

| # | Controllo | Desktop 1440 | Mobile 375 | Esito | Dettaglio | Gravità |
|---|---|---|---|---|---|---|
| 1 | IT: nome e descrizione in italiano in lista e dettaglio, nessuna annotazione grezza, almeno 3 tattiche | OK | OK | OK | «Coordinare le Manovre», «Ritirata Difensiva», «Radunarsi a Me!», «Addestramento Alpinistico»: testo italiano («La tua squadra si adopera per mettere i nemici in una posizione svantaggiosa. Dai un segnale…»), etichette «Grado: BASE (LIVELLO 1+)», «Categoria: MOBILITÀ»; nessuna annotazione grezza né in lista né in dettaglio. L'unica parola «inglese» contata nel testo è «aura», che è anche italiana | – |
| 2 | EN: le stesse tattiche in inglese | OK | OK | OK | «Coordinating Maneuvers», «Defensive Retreat», «Gather to Me!», «Mountaineering Training»: testo inglese, etichette «Tier: BASIC (LEVEL 1+)», «Category: MOBILITY»; nessuna parola italiana, nessuna annotazione grezza | – |

Nessun overflow orizzontale (1440/1440 e 375/375, in IT e in EN).

## Fuori elenco
- Nessuna cosa preesistente nuova da segnalare. (La nota del quinto giro sul testo inglese delle tattiche in italiano è risolta da questo lotto.)

## Riepilogo
2 righe su 2 OK a 1440 e 375 px, 4 tattiche per lingua. Nessun difetto. Vite fermato.
