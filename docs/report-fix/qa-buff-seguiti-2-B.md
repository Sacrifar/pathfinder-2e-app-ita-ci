# QA seguiti buff 2, parte B (V5-V8), 2026-11-13

- Porta: **5222** (la 5221 era già occupata da un vite di questo worktree non avviato da questa sessione: non toccato). Dev server 5222 fermato, porta verificata libera, nessun Chromium residuo. Branch `fix/buff-seguiti-2`. Desktop 1440x900 esplicito; 375x812 per la riga di V7. Lingua IT. Un solo Chromium.
- Metodo: Cineticista di metallo seminato da `E-cineta-weapon-infusion-L5.json` (livello 12/14/18, `classSpecializationId` = Metal Gate `21JjdNW0RQ2LfaH3`, talenti Consume Power, Molten Wire, Retch Rust, Rain of Razors, Hell of 1,000,000 Needles, Turn the Wheel of Seasons); Chierico L7 e Stregone/Psichico L7 creati dall'interfaccia, con buff "+1 stato danni" (selettore `damage`) e slot/incantesimi seminati in `localStorage`. Script nello scratchpad (`qaB`).
- Stato: **PARZIALE, budget di sessione esaurito**. V5 OK, V6 OK, V7 KO parziale, V8 KO parziale (innato NON PROVATO, modale/anteprima Psichico NON PROVATI, mobile Psichico NON PROVATO).
- Nota screenshot: nella cartella `qa-buff-seguiti-2-shots/` ci sono altri file `b-*` non miei (bardo/blast/dice/v6): di un'altra sessione. I miei: `b-v5-base-L12-*`, `b-v5-buff-L12-cards`, `b-v5-buff-L18-*`, `b-v5-inno-*`, `b-v7-*`, `b-v8-*`, `b-v8p-spells`.

## Percorsi

### V5 — Impulsi di metallo
- Esito: **OK** (con una nota su Rain of Razors)
- Consume Power, L12 (metà livello = 6): spunta "Consuma Potere" nel blocco Metallo. Card Filo Fuso (Molten Wire) `3d6` → `3d6+6`; Rigurgito di Ruggine `6d10` → `6d10+6`; Pioggia di Rasoi `9d6` → `9d6+6`; Esplosione 2 azioni `3d8+5` → `3d8+6` (stato non si somma a Cos). Tiro di Filo Fuso: modificatore `+6`, titolo "Filo Fuso". Impulsi non di metallo (Boomerang Aereo `7d4`, Scatto Fulmineo `4d12`) invariati.
- Con buff +1 di stato ai danni: prima di CP `3d6+1`, dopo CP `3d6+6` (non `+7`), tiro `+6`. Senza CP tiro `+1`.
- Con Inno Coraggioso attivato da +Bonus → Effetti (+1 attacco/danni stato): card `3d6+1` (attacco +22 → +23), con CP `3d6+6` (non +7), tiro `+6`.
- Hell of 1,000,000 Needles L18: card `13d6` (numerica). Rain of Razors L12 `9d6`, L14 `10d6`, L18 `12d6`; Turn the Wheel `5d6`.
- **Nota/possibile KO minore**: Pioggia di Rasoi, tiro del danno = card + il danno del terreno pericoloso (parte piatta della descrizione): senza CP L14 tiro `+4`, L18 `+6`; con CP L12 `+9` (6+3), L14 `+11` (7+4) mentre la card mostra `9d6+6` / `10d6+7`. Card e tiro non coincidono (la card omette la parte piatta del terreno, che il tiro somma come modificatore). Da decidere se voluto.
- Fuori lista: "Estrarre l'Elemento" (6d4) con CP riceve `+6` (ha il tratto metallo nel gruppo Metallo): coerente col testo "prossimo impulso di metallo", segnalo solo.
- Screenshot: b-v5-base-L12-cards.png, b-v5-base-L12-FiloFuso.png, b-v5-buff-L12-cards.png, b-v5-inno-dadi.png, b-v5-inno-tiro.png
- File sospetto: (nota Rain of Razors) `ImpulsePanel.tsx` / `impulseRollModifiers.ts`
- Gravità: bassa (solo la nota)

### V6 — Danno persistente
- Esito: **OK**
- Cineticista L18, buff +1 di stato ai danni, CP spenta: Rigurgito di Ruggine (persistente 7d4) card `9d10+1`, tiro modificatore `+1`; Girare la Ruota delle Stagioni (persistente 2d6) card `5d6+1`, tiro `+1`. Il +1 sta solo sul danno iniziale; il persistente non è modificato.
- Screenshot: b-v5-buff-L18-cards.png, b-v5-buff-L18-RigurgitodiRuggine.png
- Gravità: —

### V7 — Guarigione
- Esito: **KO parziale (+8 per rango)**; il resto OK
- PG: Chierico L7 (creato da interfaccia), Guarigione conosciuta e preparata a rango 1 e rango 3 (seminati `preparedSlots`), buff +1 stato danni.
- OK: riga rango 1 `1d8 vitalità · Danni: 1d8+1 vitalità`; rango 3 `3d8 vitalità · Danni: 3d8+1 vitalità`. Finestra dadi: bottoni "Danno" e "Cura", titoli "Tiro del danno: Guarigione" (tiro `+1`) e "Cura: Guarigione" (Cura senza modificatore). Anteprima del browser incantesimi mostra `1d8 vitalità · Danni: 1d8+1 vitalità`.
- **KO**: Guarigione rango 3 a 2 azioni: la riga mostra `3d8 vitalità (+8 cura) · Danni: 3d8+1 vitalità` e il tiro "Cura" ha modificatore `+8`, mentre il brief e il report del lotto S attendono `3d8+24` (+8 per ogni rango: `8 × (rango − base + 1)` in `spellVariants.ts`). Danno non riceve +8 (corretto). Lo stesso `+8` (non `+24`) compare nel tiro dello Stregone di V8. Ipotesi non indagata: il rango di lancio non arriva alla variante, oppure lo slot seminato a mano (`preparedSlots[3]`) differisce da uno preparato dall'interfaccia (da riprovare con uno slot preparato da UI).
- Mobile 375x812: la colonna Danni è una card, il testo va a capo (`3d8 vitalità (+8 cura) · Danni: 3d8+1 vitalità`), non tagliato; nessun overflow orizzontale (scrollWidth 375). OK.
- Screenshot: b-v7-spells.png, b-v7-riga-1-2.png, b-v7-dadi-1-2.png, b-v7-tiro-1-2-Cura.png, b-v7-mobile-riga2az.png
- File sospetto: `spellRollModifiers.ts` (`resolveSpellDamage` extraHealing) / `SpellsPanel.tsx` (`handleOpenDiceBoxForSpell`)
- Gravità: media (cura a 2 azioni sbagliata ai ranghi alti)

### V8 — Potenza e Psiche
- Esito: **Stregone OK; Psichico PARZIALE**
- Stregone L7 (lignaggio `bloodline_angelic` seminato), Guarigione intensificata a rango 3, 2 azioni, buff +1: finestra dadi con due spunte, "+2 Potenza Stregonesca (solo se: Spell Slot)" (danno, ridotta) e "+3 Potenza Stregonesca (cura) (solo se: Spell Slot)" (cura, intera). Armata la spunta cura e premuto "Cura": totale con modificatore `+11` (= +8 variante a 2 azioni + 3 Potenza), titolo "Cura: Guarigione (Rango 3) (+3 Potenza Stregonesca)": suffisso in italiano OK (vedi però il KO +8 di V7).
- Psichico L7 con Psiche scatenata (seminata `psychicUnleashPsyche` attiva) e buff +1: riga di Sbarramento di Forza (varianti 1/2/3 az.) mostra `1d4+3 forza` a rango 1 (= +2 Psiche, stato non somma il +1 del buff). Corretto.
- **NON PROVATO**: tiro e modale dettaglio dello Sbarramento di Forza (l'ultimo script è stato fermato dal budget), riga di un incantesimo innato (un innato seminato a mano viene scartato dal ricalcolo: serve una fonte reale, es. una stirpe/eredità), anteprima del browser col Psichico.
- Screenshot: b-v8-riga-rango3.png, b-v8-dadi-spunte.png, b-v8-cura-tiro.png, b-v8p-spells.png
- Gravità: —

## Console
Nessun `pageerror` notato a video; i log degli script sono in `console.log` della cartella di lavoro (`scratchpad/qaB/console.log`), non analizzati riga per riga.

## Fuori lista
- Nel pannello situazionale, con Chierico compare "Allievo del Canone" (di default): niente da segnalare.
- 5221 occupata da un vite non mio (PID 27016, worktree del coordinamento): lasciato com'era.

## Per chi riprende (V8 residuo)
Profilo `scratchpad/qaB/c` (Chierico, Stregone e Psichico già creati; script `v8p.mjs` pronto, locator già corretto su "Sbarramento di Forza"). Da fare: tiro e modale dettaglio dello Sbarramento di Forza con Psiche attiva (confronto riga/modale/tiro), un innato con fonte reale, ricontrollo di V7 +8 con slot preparato da UI.
