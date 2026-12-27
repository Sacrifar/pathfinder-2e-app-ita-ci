# QA nel browser: chiusura buff (lotti F1 e F2), 2026-11-13

- Branch `fix/buff-chiusura` (worktree condiviso), solo report, nessuna modifica a `src/`.
- Dev server **porta 5240**, un solo Chromium (Playwright 1.64.1, profili `qd` desktop 1440×900 e `qm` mobile 375×812), lingua italiano.
- PG seminati in `localStorage['pf2e-characters']` (nessun PG creato dall'interfaccia): Cineticista L18 `cin.json` (id Foundry degli impulsi `mGGnDgk4wWpCMon8` / `1gtWb6lKWMw1Wp1q`) e Bardo L18 con Dedica del Cineticista `bard.json`, preparati dal giro `qa-buff-seguiti-3`. Per Q1-Q3 il Cineticista senza il talento Diehard (con Diehard il massimo di Morente è 5: non è il caso del brief). Condizioni seminate con gli id Foundry (Dying `yZRUzMqrMmfLu0V1`, Doomed `3uh1r86TzbQvosxv`, Wounded `Yl48xTdMh3aeQYL2`, Unconscious `fBnFDH2MTzgFijKf`, Prone `j91X7x0XSomq8d60`).
- Script e log in `scratchpad/qa` della sessione (fuori dal repo); screenshot in `docs/report-fix/qa-buff-chiusura-shots/`.

## Esiti

### Q1 — Condannato e Morente (1440 e 375, tab Difesa)
- Esito: **OK**
- Passi: 1) Morente 1 + Condannato 1, PF 278, clic su "+" di Morente finché si disabilita. 2) Ferito 2 + Condannato 1, clic su "+" di Ferito. Stessi passi a 375 nella tab DIFESA.
- Atteso / osservato: il "+" di Morente si ferma a 3 e la nota dice "muori a morente 3" / Morente 1 → 2 → 3, "+" disabilitato a 3; nota "CD della prova di recupero 10/11/12 - muori a morente 3" (stessa cosa a 375). Ferito 2 + Condannato 1: "+" attivo, Ferito 2 → 3, poi "+" disabilitato a 3 (massimo 4 − 1). Identico a 1440 e 375.
- Screenshot: `shots/Q1-dying-doomed-375.png`, `Q1-dying-doomed-1440.png`, `Q1-wounded2-doomed-375.png`, `Q1-wounded2-doomed-1440.png`
- File sospetto: n.d.
- Gravità: –

### Q2 — "+" su Morente
- Esito: **OK**
- Passi: Morente 1 + Ferito 1 (PF 0), "+" su Morente; letto lo stato salvato.
- Atteso / osservato: Morente 2, Ferito resta 1 / `conditions` = Morente 2, Ferito 1 (nessun Ferito sommato). Desktop e mobile.
- Screenshot: `shots/Q2-1440.png`, `Q2-375.png`
- File sospetto: n.d.
- Gravità: –

### Q3 — Guarigione da 0 PF
- Esito: **OK**
- Passi: PF 0; (a) Morente 2 + Privo di sensi + Prono espliciti, senza Ferito; (b) Morente 2 + Ferito 1 + Privo di sensi. Dal campo PF (barra PF → input → secondo "Applica") cura di 5.
- Atteso / osservato: (a) PF 5, spariscono Morente, Privo di sensi e i loro concessi (Accecato), resta Prono, compare Ferito 1; (b) Ferito 1 → 2, Prono resta. Stesso esito su desktop e mobile (tab DIFESA, bottone PF).
- Screenshot: `shots/Q3-morente2-unc-1440.png`, `Q3-morente2-ferito1-1440.png`, `Q3-*-375.png`, `Q3-modalePF-*.png`
- File sospetto: n.d.
- Gravità: –

### Q4 — Spunta situazionale "Privo di sensi"
- Esito: **NON PROVATO** (nessun PG può mostrarla)
- Motivo (letto nel codice e nei dati, solo lettura): il pannello situazionale crea una spunta `self:condition:<slug>` solo per regole `FlatModifier`/`DamageDice`/… (`EFFECT_KEYS` in `situationalEffects.ts`) il cui predicato ha l'atomo in positivo. Nei JSON in `src/data/pf2e` `self:condition:unconscious` compare solo dentro `not` (Aura del Campione e talenti collegati, tipo `Aura`) e dentro `nor` in Vanara Battle Clarity (`ActiveEffectLike`, non in `EFFECT_KEYS`): nessuna regola lo richiede in positivo. Non c'è altro (nessun custom item né voce di libreria). Coerente con il giro precedente (Guerriero e Campione L12: nessuna riga). Lo spegnimento è coperto da `situationalToggles.test.ts` ("Privo di sensi acceso e spento: Prono concesso resta").
- Screenshot: –
- File sospetto: –
- Gravità: –

### Q5 — "Concessi da oggetti" con selettore azioni
- Esito: **OK sul comportamento (riga innata da oggetto personalizzato)**; la riga "Concessi da oggetti investiti" in senso stretto **NON PROVABILE**
- Passi: Chierico (fixture `all-chars.json` del giro precedente), oggetto personalizzato "Anello di Cura" indossato e investito con Guarigione a volontà (rango 1); Guarigione preparata dall'interfaccia nello slot di rango 1 (riga di classe); riga di classe portata a 2 azioni; tab Incantesimi → sottotab "Incantesimi innati"; bottone "Lancia" della riga da oggetto → finestra dadi.
- Atteso / osservato: riga di classe a 2 azioni "1d8 vitalità (+8 cura)"; riga da oggetto ancora a 1 azione, selettore a "1", testo "1d8 vitalità" senza "+8 cura"; finestra dadi della riga da oggetto: "Tiro del danno: 1d8 vitalità" / "Cura: 1d8 vitalità" (variante a 1 azione), il tiro funziona (totale 6). Cioè lo stato delle azioni delle due righe è indipendente.
- Discrepanza col brief: la sezione "Concessi da oggetti investiti" (`SpellsPanel.tsx`, `itemSpellRows`, `.item-granted-spells`) esclude di proposito gli oggetti personalizzati (`filter(e => !e.itemGrantKey)`: hanno già la riga innata castabile) e contiene solo oggetti ufficiali di `spellGrantingItems*.ts`; nessuno concede Guarigione, Oltraggio o Raffica di Forza (le uniche varianti ad azioni, `ACTION_VARIANT_SPELLS`). Quindi quella riga non può mostrare il selettore a schermo con i dati attuali (nessuna intestazione di sezione compariva: `[]`). Il selettore esiste solo nel codice (chiave `item:<id>`).
- Screenshot: `shots/Q5-classe-2az.png`, `Q5-innati.png`, `Q5-innata-dadi.png`, `Q5-innata-tiro.png`
- File sospetto: n.d.
- Gravità: –

### Q6 — Tiri a parte degli impulsi (1440 e 375)
- Esito: **OK**
- Passi: Cineticista L18 (Inferno di 1.000.000 Aghi `mGGnDgk4wWpCMon8`, Pioggia di Rasoi), tab Impulsi (1440) / ATTACCO (375); misura dei `.blast-dice-btn` (posizione, ingombro, taglio, sovrapposizioni, scroll orizzontale) nella card; clic sul nome per il dettaglio (modale) e stessa misura.
- Atteso / osservato: card a 1440: "13d6", "Danno al mantenimento · 3d12", "Danno terreno · 6" uno per riga (274×32 px ciascuno, stessa x), testo intero, nessuna sovrapposizione né taglio (`scrollWidth` = `clientWidth`), nessuno scroll orizzontale (documento 1440/1440). A 375: tre bottoni 322×44 px uno per riga, testo intero su una riga, documento 375/375. Pioggia di Rasoi: "12d6" e "Danno terreno · 6" uno per riga, a 1440 e 375. Dettaglio (modale): "Tira" accanto a "DANNO 13d6", poi "Danno al mantenimento · 3d12" e "Danno terreno · 6" ciascuno a tutta larghezza (442 px a 1440, 319 a 375), niente taglio né overflow. Il "a capo tra le parole" non è stato esercitato: a queste larghezze il testo sta su una riga.
- Screenshot: `shots/Q6-card-Inferno-di-1440.png`, `Q6-card-Inferno-di-375.png`, `Q6-card-Pioggia-di-Rasoi-*.png`, `Q6-dettaglio-*-1440.png`, `Q6-dettaglio-*-375.png`
- File sospetto: n.d.
- Gravità: –

### Q7 — Cure degli impulsi
- Esito: **OK**
- Passi: Cineticista L18 (Dash of Herbs `azyp4nQgAPDI6nKv`, Oceans Balm `1gtWb6lKWMw1Wp1q`, Inferno di 1.000.000 Aghi); finestra dadi dai bottoni della card; tiro del primo bottone.
- Atteso / osservato: Dash of Herbs (in italiano "Tocco di Erbe"): bottoni della card "8d8+4" e "Cura alternativa · 8d10+4": in entrambi i casi un solo bottone "Cura: 8d8+4" / "Cura: 8d10+4", nessun "Critico"; tiro riuscito (totale 45 con +4; 52 per la cura alternativa). Balsamo dell'Oceano: solo "Cura: 9d8", tiro 38. Inferno di 1.000.000 Aghi: restano "Danno" e "Critico" (anche per mantenimento e terreno: "Tiro del danno: 3d12" / "Danno critico: 2× 3d12", "6" / "2× 6").
- Screenshot: `shots/Q7-Erbei-0.png`, `Q7-Balsamoi-0.png`, `Q7-Infernodii-0.png`
- File sospetto: n.d.
- Gravità: –

### Q8 — Inno Coraggioso sul danno persistente (Retch Rust)
- Esito: **OK (con una nota)**
- Passi: Bardo L18 con Dedica del Cineticista (scelta Metal Gate), Retch Rust (card "Rigurgito di Ruggine", `9d10 + 7d4`); finestra dadi → spunta "+1 Inno Coraggioso" → "Danno"; ripetuto richiudendo e riaprendo la finestra (la spunta resta armata).
- Atteso / osservato: il tiro riesce con un solo "+1" nel modificatore (totali 72 e 81, 9d10 + 7d4 + 1), non +2: il bonus non va anche sul persistente. Il titolo del bottone resta `Tiro del danno: 9d10 + 7d4` anche con la spunta armata (non mostra "9d10+1"): la formula con "+1 sulla parte iniziale" non si legge nella finestra, si vede solo il "+1" nel risultato. Che il +1 stia proprio sulla parte iniziale è coperto dai test di F2 (`impulseRollModifiers.test.ts`), non dimostrabile a schermo.
- Screenshot: `shots/Q8-finestra-spunta.png`, `Q8-tiro.png`, `Q8-riaperta.png`
- File sospetto: `src/components/common/GlobalDiceDisplay.tsx` (titolo dei bottoni d'impulso, solo se si vuole la formula col +1 nel titolo)
- Gravità: cosmetica

## Console
Nessun `pageerror` e nessun errore in console in tutti i giri (solo i warning `[proficiency]` del validatore di sviluppo e il meta `apple-mobile-web-app-capable`).

## Fuori lista (una riga l'una)
- Il titolo della finestra dadi di un impulso (`.weapon-actions-title`) è in inglese nell'interfaccia italiana ("DASH OF HERBS", "OCEAN'S BALM", "HELL OF 1,000,000 NEEDLES", "RETCH RUST"), mentre la riga di titolo del tiro è in italiano (D3 già noto: testo inglese nella UI italiana).
- Il brief chiama l'impulso "Pizzico d'Erbe"; nell'app italiana si chiama "Tocco di Erbe".

## Non verificato
- Q4 (vedi sopra, nessun PG può mostrare la spunta).
- Q5: la riga "Concessi da oggetti investiti" con il selettore azioni (nessun oggetto ufficiale concede un incantesimo a più azioni).
- Il ritorno a capo tra le parole del bottone "Danno al mantenimento" (a 375 il testo sta su una riga; servirebbe una formula più lunga o una larghezza minore).
- Q1-Q3: solo il Cineticista senza Diehard (Morente massimo 4); Robusto/Diehard (massimo 5) non provati a schermo (coperti dai test).

## Stato
Dev server sulla porta 5240 fermato a fine lavoro; un solo Chromium (profili `qd`/`qm` nello scratchpad), chiuso da `done()` a ogni script.
