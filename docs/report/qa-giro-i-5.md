# QA nel browser del giro I, quinto giro (rimandi agli effetti, correzioni #221)

Base: `lavoro/migliorie-6` a bb31e4680, branch `claude/qa-giro-i-5`. Lingua IT. Viewport 1440x900 e 375x812.
Porte: Vite 5181 e 5182 riavviati sulla nuova base dopo aver rigenerato i dati (i miei vecchi Vite chiusi per PID). Playwright 1.64.1 fuori dal repo. Nessun login. Personaggi: fixture del repo modificate in memoria (`qai5-…`, «QA-I5»), solo nei profili Playwright, con gli oggetti aggiunti all'inventario. Schermate fuori dal repo: `C:\Users\sacri\AppData\Local\Temp\claude\158789e88328ec52\ab4a9fa9-2d84-4729-9619-726571d01193\scratchpad\qa\shots` (`n23-*`).

**Sintesi:** 6 controlli: **6 OK**, nessun KO, nessun overflow, nessun codice grezzo, nessun «Effect:» inglese.

## Tabella dei controlli

| # | Controllo | Sfoglia 1440 / 375 | Scheda 1440 / 375 | Osservato | Gravità |
|---|---|---|---|---|---|
| 1 | Bomba di Zolfo (Inferiore) | OK / OK | OK / OK | «Effetto: Bomba di Zolfo» (era «Sulfur Bomb»). | – |
| 2a | Altri 3 effetti per nome base | OK / OK | OK / OK | Antidoto (Inferiore): «Effetto: Antidoto»; Manette (Buone in Sfoglia, Discrete nella scheda): «Effetto: Manette»; Corona dell'Istinto (Animale): «Effetto: Corona dell'Istinto» (solo Sfoglia, la scheda non l'ha aperta). | – |
| 2b | Suffissi «- Armatura» / «- Arma» | OK / OK | OK / OK | Sfera d'Argilla: «Effetto: Sfera d'Argilla - Armatura» e «- Arma»; Sigillo del Domatore: «- Armatura», «- Arma da Mischia», «- Arma a Distanza». Stesso trattino. | – |
| 3 | Maschera Everair (Moderata) | OK / OK | OK / OK | Nome «Maschera Everair (Moderata)» in lista, dettaglio e inventario, come Inferiore/Maggiore (non più «Maschera Aerea»). | – |
| 4 | Non regressione: Colpi, incantesimi, Sfoglia talenti | OK | OK | Necromante L5 e Guerriero L12: tutte le tab a 1440 e 375, 0 righe con codici (`@UUID`, `[[`, `undefined`, `NaN`…), 0 righe inglesi, `scrollWidth` = larghezza del viewport. | – |

## Anomalie fuori lista

- **Sigillo del Domatore**: nella descrizione compare «Evoca Animale di 2° rango per evocare un Hunting Spider (armatu…» con il nome della creatura in inglese. Bassa; nome di creatura, non un rimando a effetto.
- Nessun'altra anomalia.

## Dati lasciati nel cloud e nel browser

Nessun dato nuovo nel cloud. Restano quelli dei giri precedenti (sessione E86D9732, «QA-I Bacchette» account «Sacrifar», creatura «Pitborn Adept» bestiario «Fabio Gatti»). I personaggi `qai5-…` stanno solo nei profili Playwright. Due Vite (5181, 5182) in ascolto sulla nuova base.

## Cosa non è verificato

- Corona dell'Istinto non aperta dalla scheda a 1440/375 (provata in Sfoglia a entrambi).
- Il giro di non regressione controlla testo, codici, inglese e overflow delle tab su due schede; non ho rilanciato tiri e toggle (provati nei giri 2-3b).
- Nessuna prova su Safari/iOS (non richiesta).
