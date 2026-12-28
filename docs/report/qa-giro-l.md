# QA giro L (breve, con login)

Base: `origin/lavoro/migliorie-6` a 17d3d5534 (contiene #234 L1 e #235 L2). Branch `claude/qa-giro-l`. Porte 5181 (GM, «Fabio Gatti») e 5182 (giocatore, «Sacrifar»), Vite del worktree, dati rigenerati. 1440 (pannello a 1024 di larghezza reale) e 375, lingua IT. Solo report: nessun fix al codice. Pannello del browser nascosto: tutto letto dal DOM, nessuno screenshot. PG seminati da `scripts/qa/fixtures/` con `id` nuovo `qa0l-*`.

## Tabella

| # | Riga | Esito | Larghezza | Osservato |
|---|---|---|---|---|
| 1a | L1: Colpo con danno persistente a N dadi (Augnagar, Jaws e Sting) | OK | 1440 e 375 | «3d6 danni persistenti da» + icona sanguinamento (aria-label «…3d6 danni persistenti da sanguinamento») |
| 1b | L1: persistente con 1 (Gristleburst, «Lesser Alchemist's Fire») | OK | 1440 | «1 danno persistente da» + icona fuoco (singolare); con dado: «1d6 danni persistenti da» (acido) a 1440 e 375 |
| 1c | L1: rimando «Effetto: …» in un mostro (Barcumbuk) | OK | 1440 e 375 | «Effetto: Laccio di Corda» (era «Corda» nel ripiego del parser) |
| 2a | L2: modale del Magus, titolo e tab «Colpo Magico» | OK | 1440 e 375 | «Gestione Magus · Colpo Magico», tab Panoramica / Studio Ibrido / Colpo Magico / Talenti |
| 2b | L2: carico / scarico / ricarica | OK | 1440 e 375 | «Carico» + «Segna come usato» → «Scarico» + «Ricarica Colpo Magico» → «Carico»; sottotitolo «Talenti Colpo Magico» |
| 2c | L2: talenti nel modale (Magus L16) | OK | 1440 e 375 | Colpo Magico Espansivo, Devastante, in Affondo, Meteorico, Travolgente |
| 2d | L2: stessi nomi in Sfoglia → Talenti (cerca «Spellstrike») | OK | 1440 | Colpo Magico Devastante/Dissolvente/Distraente/Diviso/Espansivo/in Affondo/in Corsa/Meteorico/Supremo/Travolgente/Versatile, uguali al modale |
| 2e | L2: scheda del Magus, righe «Colpo Magico» e «Doppio Colpo Magico» | OK | 1440 | Armi, Azioni e Talenti hanno «COLPO MAGICO» e «DOPPIO COLPO MAGICO» (vedi anomalie 1 e 2) |
| 3a | L2: Sfoglia oggetti, nomi | OK | 1440 | 12 righe: «Bastone Colpo Magico» (+ Maggiore, Superiore) e «Munizioni Colpo Magico (Tipo I…IX)», con l'inglese accanto |
| 3b | L2: descrizioni degli oggetti | OK con 1 residuo | 1440 | Munizioni IX/V/VIII: «munizioni/munizione Colpo Magico»; bastone Superiore e Maggiore: «Usi Colpo Magico…»; **Bastone Colpo Magico base: «Un bastone del colpo incantato»** (anomalia 3). Nessun «Colpomagico» né «Incantesimo-Colpo» in nessuna delle 12 voci |
| 4a | L2: menu «Pacchetto personalizzato» → «Esporta pacchetto / Importa pacchetto / Rimuovi pacchetto» | OK | 1440 | Menu: «Pacchetto personalizzato»; modale con i tre pulsanti |
| 4b | L2: compagno con definizione mancante (Ranger con compagno custom, senza pacchetto) | OK | 1440 | «Definizione del pet non trovata: … Importa il pacchetto (Pacchetto personalizzato > Importa pacchetto) per vederne le statistiche.» |
| 5a | L2: Animista, frase della classe | OK | 1440 | «…ottenendo abilità di Conoscenza e incantesimi da ciascuna» (nessun «competenze Lore») |
| 5b | L2: editor incantesimi personalizzati, lista «Focalizzazione» | OK | 1440 | Liste: Arcana / Divina / Occulta / Primordiale / Focalizzazione |
| 5c | L2: home «Adattivo» (`home.feature.responsive`) | non verificabile | – | la chiave non è usata da nessun componente (grep su `src`): nella home non compare alcun testo «Adattivo» né «Responsive» (`it.ts:1271`) |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Scheda del Magus, tab Armi, riga di «Colpo Magico Devastante»: «Spellstrike Devastante: Emanazione di 5 ft attorno al bersaglio (escluso): 4», con «Spellstrike» e «5 ft» in inglese in una scheda italiana (non è nei contenitori `.character-tab`: non ho trovato l'elemento con la ricerca per classe).
2. Scheda del Magus, tab Azioni: una voce «Double Spellstrike» in inglese accanto a «DOPPIO COLPO MAGICO».
3. Sfoglia, «Bastone Colpo Magico» (base): la descrizione comincia «Un bastone del colpo incantato è di ferro battuto…», mentre quelle di Maggiore e Superiore dicono «Un bastone Colpo Magico…» (il report L2 dice di aver cambiato `equipment-combat.it.json` 1047).
4. `home.feature.responsive` / `responsiveDesc` («Adattivo», «Funziona perfettamente su PC e dispositivi mobili») sembrano chiavi non usate (nessun riferimento in `src`, né `.tsx` né `.ts`): nulla da vedere a schermo.

## Dati lasciati nel cloud (da cancellare)
Account GM («Fabio Gatti», 5181): personaggi `qa0l-magus`, `qa0l-ranger`, `qa0l-animista` («QA-L …»), più quelli del giro K (`qa0k-*`, vedi `qa-giro-k.md`), il mostro «QA Goblin» e le righe di iniziativa dei mostri nella sessione E86D9732 (Pitborn Adept 1/2/3, Mostro senza nome 1/2, QA Goblin) e i tiri di mostro nel registro. Account giocatore («Sacrifar»): `qa0k-mago` (giro K). Il GM è ancora dentro la sessione E86D9732.

## Non verificato
- «Adattivo» in home (chiave inutilizzata). Nessun controllo del solo italiano su tutta la tab Armi/Azioni del Magus oltre alle due righe sopra.
- Sfoglia a 375: stessa funzione e stesso elenco dei 1440, non riletto a 375. La Sfoglia a 375 dei nomi del Magus non è stata provata.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
