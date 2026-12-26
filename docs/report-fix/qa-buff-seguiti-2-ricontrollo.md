# QA ricontrollo seguiti buff 2 (W1-W5), 2026-11-13

- Branch `fix/buff-seguiti-2` (a6ec1d9c). Porta **5223** (dev server fermato a fine lavoro). Desktop 1440x900 esplicito; 375x812 per W1. Lingua IT. Un solo Chromium.
- PG creati dall'interfaccia (livello 7, Umano/Accolito): Chierico, Stregone, Psichico; più uno Psichico Lucertoloide Makari (W5). Incantesimi **scelti dall'interfaccia**: Guarigione preparata nei slot di rango 1 e 3 del Chierico cliccando la riga "Non preparato" → picker → "+ Prepara" (nessun `preparedSlots` seminato). Seminati solo: lignaggio angelico dello Stregone (`classSpecializationId = bloodline_angelic`) e `knownSpells` (come l'UI), Psiche scatenata attiva (`psychicUnleashPsyche`). Nessun buff +1 in questo giro.
- Esito: **W1 OK, W2 OK, W3 OK, W4 OK, W5 OK.** Il KO di V7 (+8 invece di +24) risulta corretto dal fix.
- Screenshot in `qa-buff-seguiti-2-shots/` con prefisso `r-`.

## Percorsi

### W1 — Guarigione a 2 azioni (Chierico, slot preparati da UI)
- Esito: **OK**
- Passi: Chierico L7, Guarigione preparata dall'UI in rango 3 e rango 1; per ogni riga selezionato 1/2/3 az. dal select "Azioni spese", letta la colonna Danni, poi finestra dadi → "Cura".
- Atteso / osservato:
  - Rango 3: 1 az. `3d8 vitalità` → Cura senza modificatore (totale 16 = solo dadi); **2 az. `3d8 vitalità (+24 cura)` → tiro Cura `+24` (totale 37)**; 3 az. `3d8 vitalità`, nessun modificatore.
  - Rango 1: 1 az. `1d8 vitalità`, nessun +cura; **2 az. `1d8 vitalità (+8 cura)` → tiro Cura `+8`**; 3 az. `1d8 vitalità`.
  - Finestra dadi: bottoni "Danno" e "Cura"; titolo "Cura: Guarigione (Rango 3)" / "Cura: Guarigione".
  - Mobile 375x812: la colonna Danni a 2 az. rango 3 è `3d8 vitalità (+24 cura)` a capo, non tagliata; `scrollWidth = innerWidth = 375` in tutte le sei combinazioni.
- Screenshot: r-w1-d-r3-2az.png, r-w1-d-r3-2az-cura.png, r-w1-d-r1-2az-cura.png, r-w1-m-r3-2az.png, r-w1-m-r1-2az.png
- File sospetto: n.d.
- Gravità: —

### W2 — Stregone, Potenza stregonesca + Guarigione rango 3, 2 azioni
- Esito: **OK**
- Passi: Stregone L7 (lignaggio angelico seminato, Guarigione conosciuta), Guarigione intensificata a rango 3, 2 az., apri finestra dadi, arma la spunta, "Cura".
- Atteso / osservato: riga `3d8 vitalità (+24 cura)`. Spunta "+3 Potenza Stregonesca (solo se: Spell Slot)" disarmata → Cura `+24` (totale 33); armata → Cura **`+27` (= +24 +3)**, titolo "Cura: Guarigione (Rango 3) (+3 Potenza Stregonesca)" (suffisso in italiano).
- Nota: senza il buff +1 danni (giro precedente lo aveva) la finestra mostra **una sola** spunta (+3, quella della cura) e non più "+2 Potenza (danno)"; qui l'incantesimo è curativo, quindi plausibile. Etichetta senza la dicitura "(cura)" che aveva nel giro precedente. Non indagato.
- Screenshot: r-w2-riga-rango3.png, r-w2-dadi-spunte.png, r-w2-cura-tiro.png
- File sospetto: n.d.
- Gravità: —

### W3 — Psichico L7, Psiche scatenata attiva: tiro e modale di Sbarramento di Forza
- Esito: **OK**
- Passi: Psichico L7, Psiche attiva, Sbarramento di Forza, select azioni 1/2/3, finestra dadi → "Danno"; poi modale di dettaglio.
- Atteso / osservato: righe `1d4+3 forza` (1 az.), `2d4+4 forza` (2 az.), `3d4+5 forza` (3 az.); tiro del danno con modificatore `+3` / `+4` / `+5`, cioè coincide con la riga (base +1 per dardo, più +2 di Psiche una volta). **Modale di dettaglio**: campo DANNI `1d4+3 forza` (mostra il +2 di Psiche, coerente con la riga a rango 1). Il testo descrittivo del modale resta quello originale ("infligge 1d4+1 danni di forza"), come atteso.
- Screenshot: r-w3-spells.png, r-w3-tiro-az1.png, r-w3-tiro-az2.png, r-w3-tiro-az3.png, r-w3-dettaglio.png
- File sospetto: n.d.
- Gravità: —

### W4 — Psichico: anteprima del browser incantesimi con Psiche attiva
- Esito: **OK**
- Passi: "+ Aggiungi incantesimo" → ricerca "Sbarramento di Forza" → clic sulla voce (pannello di anteprima nel modale; l'hover non mostra tooltip).
- Atteso / osservato: anteprima `DANNI 1d4+3 forza`, uguale alla riga `1d4+3 forza` (stesso rango 1).
- Screenshot: r-w4-anteprima.png
- File sospetto: n.d.
- Gravità: —

### W5 — Riga innata con danno con Psiche attiva (fonte reale)
- Esito: **OK**
- Fonte: retaggio **Lucertoloide Makari** scelto dall'UI (`heritageId e6ykfotynKPzR2PT`) → slot "Lizardfolk Makari — Trucchetto" → **Lancia Divina** (innato `sourceType: heritage`, generato dal ricalcolo, non seminato). Psichico L7, Psiche attiva.
- Atteso / osservato: Incantesimi innati: riga `Lancia Divina … 5d4+8 spirito` (cantrip rango 4: 2d4 +3d4 +2×4 di Psiche); finestra dadi → "Danno": tiro `+8` (totale 22/23 su 5d4); modale di dettaglio DANNI `5d4+8 spirito`. Riga, tiro e modale coincidono.
- Screenshot: r-w5-innato.png, r-w5-tiro.png, r-w5-dettaglio.png
- File sospetto: n.d.
- Gravità: —

## Console
Nessun `pageerror` né `error` in tutti gli script (solo warning: `[proficiency] Exemplar: …` e la deprecazione del meta `apple-mobile-web-app-capable`).

## Fuori lista (non indagato)
- Innato Lancia Divina (Psichico Lucertoloide): la striscia delle statistiche in cima alla sottotab "Incantesimi innati" mostra `Attacco incantesimo +11 | CD 21`, mentre la finestra dadi dello stesso incantesimo mostra `Attacco incantesimo (+10)` e `CD incantesimo 20`. Differenza di 1: da verificare se voluta (Psichico con retaggio arcano, caratteristica Car +0).
- Nelle righe degli incantesimi innati il clic sull'icona azioni apre la finestra dadi (il selettore `.spell-row-actions.clickable` non esiste su quelle righe; il "Lancia" è solo il consumo): nessun difetto, solo nota per gli script.

## Non verificato
- Guarigione a 2 azioni con rango > 3 e con buff +1 danni nello stesso giro (già coperto dal giro precedente B).
- Il lignaggio dello Stregone e `knownSpells` sono seminati, non scelti dall'interfaccia.

## Chiusura
Dev server 5223 fermato; Chromium chiuso da `done()` a ogni script.
