# QA Seguiti K16 (scudo concesso inattivo, selettore Evoca)

Solo report, nessun fix, nessun commit. Branch `lavoro/k16-seguiti` (punta 0b690b991). Screenshot in `docs/report/qa-seguiti-k16/` (non committati).

- Porta: 5191 (dev server avviato da questa sessione e fermato a fine lavoro, porta libera). Un solo Chromium (Playwright 1.64.1 con il Chromium di sistema in cache), chiuso a ogni script.
- Viewport: 1440x900 e 375x812 (touch) per ogni percorso. Lingua IT.
- Personaggi seminati in `localStorage['pf2e-characters']` da JSON derivati dalle fixture di `scripts/qa/fixtures/` (script e JSON in scratchpad, non nel repo).
- Console: nessun `error`/`pageerror`/`dialog` in nessuno script. Solo i soliti ~228 warning `[proficiency]` del validatore dev (noti).

## Sintesi

| P | Esito desktop | Esito mobile |
|---|---|---|
| 1 | OK (con modulo riscritto nel browser, vedi nota) | OK |
| 2 | OK (stessa nota) | OK |
| 3 | OK | OK |
| 4 | OK | OK |
| 5 | OK | OK |
| 6 | OK | OK |
| 7 | OK | OK |
| 8 | OK | OK |

Nessun difetto funzionale. Solo osservazioni di aspetto/uso in fondo (basse).

## Come sono stati riprodotti gli stati

- **Scudo concesso (P1, P2)**: nessun talento reale concede uno scudo (grep sui GrantItem di talenti, retaggi, background e stirpi: nessuno). Lo stato seminato da solo non basta: la fonte deve esistere. Si è usato lo stesso espediente del test `grantedItemsShield.test.ts` ma nel browser: `page.route` riscrive solo la risposta servita dal dev server di `src/utils/activeRules.ts`, aggiungendo a `getActiveRules(…, ['GrantItem'])` un talento finto `fake-shield-grant` (livello 5) che concede uno Steel Shield. Nessun file del repo è stato toccato. Il PG è un Guerriero L6 (da `A-guerriero-hardlight-buckler-L6`) con la voce Steel Shield `grantedBy: 'feat:fake-shield-grant'` (+ chiave nel `grantedItemLedger`), imbracciata e alzata, PF 20/20. Conclusione valida per il codice di sync/UI, non per la presenza di un talento reale (che non esiste).
- **P3**: talento reale Contract Blade (livello 4, concede l'arma Contract Blade) su Guerriero L6; l'arma è impugnata.
- **P4**: `E-cineta-senza-weapon-infusion-L5` portato a livello 13 (Silfo, ha già Summon Air Elemental al livello 13).
- **P5 (deviazione dal brief)**: il «Silfo L13 con Summon Animal preparato» non si può seminare sul Cineticista: il ricalcolo azzera lancio e slot di una classe senza magia (verificato: `preparedSlots` e `knownSpells` tornano a quelli di prima). Si è usato un **Chierico L13 con retaggio Silfo** + talento Summon Air Elemental e Summon Animal preparato in uno slot di rango 3. Stesso risultato atteso (innato + preparato).
- **P6**: Bardo (da `G-bardo-composizioni-L5`) con Summon Animal nel repertorio come incantesimo di firma (ranghi 1-3); Chierico L5 (da `G-chierico-L5`) con Summon Animal preparato a rango 1 e 2 (sostituto del Druido).
- **P7**: Strega L5 con famiglio (`D-strega-famiglio-L5`), nessuna fonte di evocazione.
- **P8**: i PG di P5 (riga innata e riga preparata), più i PG di P6 per le righe normali.

## Percorsi

### P1 — Scudo concesso imbracciato e alzato: scendi sotto la fonte
- Esito: OK (desktop e mobile)
- Passi: 1) Guerriero L6, Steel Shield concesso imbracciato e alzato; Difesa: «5+2 CA», «Scudo alzato (+2 CA)», CA 20. 2) Pulsante «Scendi di livello» due volte → L4. 3) Difesa e Equipaggiamento.
- Atteso / osservato: slot Scudo vuoto, CA senza +2, inventario «Inattivo» / sì: riquadro Scudo ridotto a «Equipaggia scudo», CA 16 (20 meno 2 dello scudo meno 2 del livello), nessun «Alzare uno Scudo»; inventario: «Scudo d'Acciaio · Concesso · Inattivo» con classe `granted-inactive`. Stato salvato: `equippedShield` vuoto, `shieldState` vuoto, voce con `grantedInactive: true`, `releasedFromSlot: 'shield'`, PF 20 conservati. Mobile uguale (CA 16 nella tab Difesa).
- Screenshot: `p1-d-l6-scudo-alzato.png`, `p1-d-l4.png`, `p1-d-l4-inventario.png`, `p1-m-l4.png`, `p1-m-l4-inventario.png`
- File sospetto: n.d.
- Gravità: –

### P2 — Stesso PG, risali di livello
- Esito: OK (desktop e mobile)
- Passi: da L4 «Sali di livello» due volte → L6, Difesa.
- Atteso / osservato: scudo nello slot, abbassato, stessi PF / sì: «Scudo d'Acciaio · PF 20/20», pulsante «Alzare uno Scudo» (quindi abbassato), CA 18 (senza +2 finché non si alza), voce senza `grantedInactive` né `releasedFromSlot`, stessa `instanceId`, `shieldState {currentHp: 20, raised: false}`.
- Screenshot: `p1-d-l6-di-nuovo.png`, `p1-m-l6-di-nuovo.png`
- File sospetto: n.d.
- Gravità: –

### P3 — Voce concessa inattiva (arma): pulsanti disabilitati con cursore «non consentito»
- Esito: OK (desktop e mobile)
- Passi: Guerriero L6 con Contract Blade concessa e impugnata → L3 (sotto il livello 4 del talento) → di nuovo L6; lette le card in Armi/Attacco e le righe in Equipaggiamento (stato disabilitato e `getComputedStyle(cursor)`).
- Atteso / osservato: a L3 la card Armi ha classe `weapon-card granted-inactive`, etichetta «Inattivo (livello 4)», attacco «—», e i pulsanti Opzioni arma, Riponi e Tira attacco sono `disabled` con cursore `not-allowed` e title «Oggetto inattivo: non si può impugnare né indossare». «Rimuovi» resta attivo (voluto: l'unica azione ammessa). Anche in mobile i pulsanti «Sposta su/giù» sono disabilitati (lo sono anche a L6 perché la voce è sola). Voce in Equipaggiamento (quando riposta, ramo `gear-item`): «+» `disabled` con `not-allowed`, «−» attivo. A L6 di nuovo tutto torna attivo (attacco +11/+6/+1, cursore `pointer`). Armatura concessa non provata (nessun talento reale la concede sopra il livello 1: Reinforced Chassis è di livello 1).
- Screenshot: `p3-d-L3inattiva-weapon-card.png`, `p3-d-L3inattiva-gear-item.png`, `p3-m-L3inattiva-weapon-card.png`, `p3-m-L3inattiva-gear-item.png`
- File sospetto: n.d.
- Gravità: –

### P4 — Silfo L13 con Summon Air Elemental innato → Compagni → «Aggiungi evocazione»
- Esito: OK (desktop e mobile)
- Passi: tab Compagni → «+ Aggiungi evocazione» → lette le select e l'elenco.
- Atteso / osservato: Incantesimo «Evoca Elementale» (unica voce), Rango 5 (unica voce), Elemento «Aria» (unica voce), tutte e tre disabilitate; «Creature: 12 · livello massimo 5»; elenco solo elementali dell'aria da livello 0 a 5 (Wisp dell'Aria, Despairing Pall, Mefit/Scamp dell'Aria, Spark Moth, Falco Zefiro, Falco Zefiro (BB), Jann, Tuono Vivente, Comozant Wyrd, Jaathoom, Turbine Vivente). Pulsante Evoca disabilitato finché non si sceglie una creatura. Nessun elemento diverso dall'aria.
- Screenshot: `p4-s4-silfo-innato-d-picker.png`, `p4-s4-silfo-innato-m-picker.png`, `p4-s4-silfo-innato-d-pet.png`
- File sospetto: n.d.
- Gravità: –

### P5 — Innato + Summon Animal preparato a rango 3 (su Chierico Silfo L13, vedi deviazione)
- Esito: OK (desktop e mobile)
- Passi: tab Compagni → «+ Aggiungi evocazione» → cambiato il menu incantesimo tra le due voci.
- Atteso / osservato: menu incantesimo con due voci («Evoca Animale», «Evoca Elementale»), abilitato. Apre su Evoca Animale: rango 3 (disabilitato, una sola voce), nessun elemento, «Creature: 174 · livello massimo 2». Passando a Evoca Elementale: rango 5 (disabilitato), elemento Aria (disabilitato), «Creature: 12 · livello massimo 5». Tornando indietro riparte da 3.
- Screenshot: `p5-s5-silfo-prep-d-picker-summon-animal.png`, `p5-s5-silfo-prep-d-picker-summon-elemental.png`, `p5-s5-silfo-prep-m-picker-summon-elemental.png`
- File sospetto: n.d.
- Gravità: –

### P6 — Bardo / Chierico con Summon Animal: il menu rango mostra solo i ranghi ammessi
- Esito: OK (desktop e mobile)
- Passi: tab Compagni → «+ Aggiungi evocazione» (e righe «Evoca…» in Incantesimi) per Bardo di firma e Chierico preparato.
- Atteso / osservato: Bardo (slot fino al rango 3, Summon Animal di firma): rango 1, 2, 3 (non fino a 10), apre su 3 dalla tab Compagni e su 1 dalla riga del repertorio; incantesimo unico e disabilitato. Chierico (preparato a rango 1 e 2): rango 1, 2; incantesimo unico disabilitato; due righe «Evoca…» in Incantesimi, ciascuna apre al proprio rango (1 e 2) con il menu rango a 1 e 2. Conteggi coerenti: rango 1 → 39 creature, livello massimo −1; rango 2 → 116, massimo 1; rango 3 → 174, massimo 2.
- Screenshot: `p5-s6a-bardo-firma-d-picker1.png`, `p5-s6b-chierico-prep-d-picker1.png`, `p8-s6b-chierico-prep-d-riga1.png`, versioni `-m-`
- File sospetto: n.d.
- Gravità: –

### P7 — PG senza fonti di evocazione ma con un Pet normale
- Esito: OK (desktop e mobile)
- Passi: Strega L5 con famiglio «Mimì»; tab Compagni.
- Atteso / osservato: solo «+ Aggiungi famiglio» e la card del famiglio; nessun pulsante «Aggiungi evocazione» (conteggio 0).
- Screenshot: `p4-s7-strega-d-pet.png`, `p4-s7-strega-m-pet.png`
- File sospetto: n.d.
- Gravità: –

### P8 — Riga innata e riga normale → «Evoca…»
- Esito: OK (desktop e mobile)
- Passi: (PG di P5) Incantesimi → sottotab «Incantesimi innati» → «Evoca…» sulla riga innata; sottotab Chierico → «Evoca…» sulla riga preparata. Il pulsante in italiano è «Evoca…» (non «Summon…»).
- Atteso / osservato: riga innata: incantesimo Evoca Elementale, rango 5, elemento Aria, tutto disabilitato, 12 creature. Riga normale (Summon Animal r3): parte da Evoca Animale rango 3 e il menu incantesimo è abilitato; scegliendo Evoca Elementale passa a rango 5 / Aria bloccati. Per Bardo e Chierico (P6) la riga normale parte dal proprio rango e l'incantesimo è unico.
- Screenshot: `p8-s5-silfo-prep-d-incantesimi-sub.png`, `p8-s5-silfo-prep-d-riga0.png`, `p8-s5-silfo-prep-m-riga0.png`
- File sospetto: n.d.
- Gravità: –

## Osservazioni fuori lista (basse, non indagate)
1. Mobile, selettore Evoca (375 px): con l'anteprima «Scegli una creatura» aperta l'elenco creature mostra solo ~2 righe visibili (l'anteprima occupa metà schermo). Usabile ma stretto. Gravità bassa. File sospetto: `src/styles/summon-picker.css`.
2. Mobile: nei menu disabilitati il testo si taglia («Evoca Element…»). Cosmetica.
3. Elenco creature: nomi inglesi senza traduzione (Despairing Pall, Spark Moth, Comozant Wyrd, Bloodseeker…) e voce «Falco Zefiro (BB)» duplicata accanto a «Falco Zefiro» (variante di un altro manuale). Le traduzioni sono non ufficiali e note; il suffisso «(BB)» è solo informazione sulla fonte. Cosmetica.
4. Intestazione tab Compagni: «Famigli & Compagni» (con «&») mentre il resto della UI usa parole italiane piene. Cosmetica.

## Cosa NON è stato verificato
- Scudo concesso con un talento reale: non esiste; P1-P2 si basano sul talento finto iniettato solo nel browser (equivale al mock del test B503).
- Armatura concessa inattiva (nessuna fonte reale sopra il livello 1).
- Il Druido non è stato provato (sostituito dal Chierico preparato); Bardo e Chierico hanno solo Summon Animal.
- Il «Cineticista con Summon Animal preparato» non è riproducibile (il ricalcolo azzera la magia); sostituito dal Chierico Silfo L13.
- L'esecuzione dell'evocazione (pulsante Evoca, creazione della card) non era nella lista e non è stata provata.
