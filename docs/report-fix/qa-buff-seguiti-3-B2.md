# QA seguiti buff 3, sessione B ripresa (percorsi B2-B5)

- Porta: 5232 (dev server avviato da me, vedi "Chiusura"). Viewport: desktop 1440×900 esplicito; mobile 375×812 solo dove indicato (B2-B5 sono desktop nel brief).
- PG: 7 PG L9 seminati in `localStorage` da `all-chars.json` della sessione precedente (Mago, Chierico, Guerriero, Psichico, Stregone, Monaco, Campione). Profilo Chromium proprio (`bd`), un solo Chromium.
- Screenshot: `docs/report-fix/qa-buff-seguiti-3-shots/B2-*.png`.

### B2 — Innati: incantatore e dedica
- Esito: OK
- Passi: 1) Mago L9 seminato, `heritageId` = Lucertoloide Makari, Car +4 (ancestry/background/free/levelUp su `cha`). 2) Slot "Makari — TRUCCHETTO" → Lancia Divina → Accetta. 3) Tab Incantesimi → "Incantesimi innati": lettura della striscia `.innate-stats-strip`. 4) Clic sull'ultima icona `.spell-row-actions` della riga → finestra dadi. 5) Stessi passi con Chierico e con Guerriero (seminati `wizard-dedication` L2, `basic-wizard-spellcasting` L4, `expert-wizard-spellcasting` L8, tutti `source:'class'`/`slotType:'class'`).
- Atteso / osservato:
  - Mago: striscia "Car +4 | Attacco incantesimo +17 | CD incantesimo 27 | Esperto"; finestra dadi "Attacco incantesimo (+17) | CD incantesimo 27". Uguali. OK.
  - Chierico: identico (+17 / CD 27 / Esperto), striscia = finestra dadi. OK.
  - Guerriero con Dedica del Mago a competenza esperta: striscia "Car +4 | +17 | CD 27 | Esperto" (un Guerriero senza dedica a L9 sarebbe Addestrato: l'Esperto viene dalla dedica), finestra dadi +17 / CD 27. OK. Sottotab "Archetipo Mago" presente.
- Screenshot: `B2-Mago-d-lista.png`, `B2-Mago-d-dadi.png`, `B2-Chierico-d-dadi.png`, `B2-Guerriero-d-lista.png`, `B2-Guerriero-d-dadi.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)
- Nota: non ho fatto il controllo "senza Esperto da dedica" (Guerriero con sola Dedica+Basic) per confermare Addestrato.
- Console (`pageerror`): nessuno nei tre giri. Solo i warning `[proficiency] Exemplar: …` noti.

### B3 — Azioni per riga
- Esito: OK per la riga innata (da oggetto personalizzato); "Concessi da oggetti" NON PROVATO
- Passi: 1) Chierico L9 seminato con un oggetto personalizzato indossato ("Anello di Cura", `custom.grantedSpells` = Guarigione, a volontà, rango 1) → genera una riga nella sottotab "Incantesimi innati". 2) Da interfaccia: slot di rango 1 → Guarigione → "+ Prepara" (riga di classe). 3) Selettore azioni della riga di classe → "2 az.". 4) Sottotab "Incantesimi innati": lettura del selettore della riga e clic su "Lancia" (apre la finestra dadi) → "Cura" e poi "Danno".
- Atteso / osservato:
  - Riga di classe a 2 az.: "1d8 vitalità (+8 cura)". OK.
  - Riga innata dell'oggetto: selettore a "1" (1 az.), colonna Danno "1d8 vitalità" senza +8. OK (non segue la riga di classe).
  - Finestra dadi della riga innata: "GUARIGIONE | CD incantesimo 23 | Danno | Cura". Tiro "Cura: Guarigione" = 4 e "Tiro del danno: Guarigione" = 4: con la variante a 2 azioni il minimo sarebbe 9 (1d8+8), quindi tira la variante a 1 azione. OK (la formula non è mostrata in chiaro, la deduco dal totale).
  - "Concessi da oggetti" con selettore azioni: non esiste un oggetto ufficiale che conceda Guarigione, Oltraggio (Harm) o Raffica di Forza (Force Barrage) (verificato in `spellGrantingItems*.ts`: nessuno dei tre id), quindi quella riga non si può far comparire per le tre varianti. Il codice (`SpellsPanel.tsx`, ramo `itemSpellRows`, chiave `item:<id>`) ha il selettore, ma non l'ho potuto vedere a schermo. Inoltre una riga "Concessi da oggetti" viene nascosta se esiste già una riga innata non-da-oggetto dello stesso incantesimo.
  - Innata "vera" (non da oggetto), es. Nagaji Spell Mysteries: non provata (serve la scelta nel modale `FeatInnateSpellModal`, formato di salvataggio non noto; due tentativi di preparazione non fatti, motivo: budget).
- Screenshot: `B2-B3-Chierico-preparato.png`, `B2-B3-Chierico-classe-2az.png`, `B2-B3-Chierico-innata.png`, `B2-B3-Chierico-innata-dadi.png`, `B2-B3-Chierico-innata-tiro.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)

### B4 — Psichico Amp
- Esito: OK
- Passi: 1) Psichico L9 seminato con `psychicConsciousMind = 'the-oscillating-wave'` e `psychicUnleashPsyche = {isActive:true, roundsRemaining:2, roundsUntilRecover:0}` (Psiche scatenata attiva). 2) Tab Incantesimi: lettura della colonna Danno dei trucchetti. 3) Clic sul nome classe "Psichico" nell'intestazione → "Gestione Psichico" → tab "Amp": lettura delle voci e clic su ogni "Tira danni". 4) Ripetuto con `the-distant-grasp` (solo lettura).
- Atteso / osservato (Mente Onda Oscillante, rango trucchetto 5, bonus Psiche +10 = 2×rango, mostrato nel pannello "Bonus di stato di Scatenare la Psiche ai danni degli incantesimi (2 x rango): +10"):
  - Righe dei trucchetti (non potenziati): "6d4+10 fuoco" e "6d4+10 gelo": +10 presente.
  - Pannello Amp: Accensione "Danno da fuoco (a distanza): 5d10+10", "(mischia): 5d12+10", "Spargimento: 5"; Morso Gelido "Danno da freddo: 11d4+10". Stesso +10 delle righe. OK.
  - Tira danni: titolo "Danno da fuoco (a distanza)" TOTALE 45 con modificatore "+10"; "(mischia)" 35 "+10"; "Danno da freddo" 34 "+10". La formula tirata porta il bonus. OK. (Con 3,5 s di attesa il secondo tiro mostrava ancora TOTALE 10 = solo il modificatore: dadi non ancora fermi, non un difetto; con 7 s i totali sono corretti.)
  - Mente L'Afferrare a Distanza: righe "—", "6d6+10 senza tipo", "—"; amp "Danno extra rispetto al non potenziato: 4d6" e "Danno per tipo: 3d6" SENZA +10: è voluto (commento in `psychicAmpDamage.ts`: sono differenze di dadi / tiri per tipo, il bonus non entra), annotato qui perché a colpo d'occhio sembra diverso dalla riga.
- Screenshot: `B2-B4-incantesimi.png`, `B2-B4-amp-the-oscillating-wave.png`, `B2-B4-amp-the-oscillating-wave-tiro0.png`…`tiro2.png`, `B2-B4-amp-the-distant-grasp.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)

### B5 — Potenza stregonesca
- Esito: OK
- Passi: 1) Stregone L9 seminato (nessun incantesimo noto). 2) Tab Incantesimi → "+ Aggiungi incantesimo" → "Tutte le tradizioni" → Guarigione → "+ Impara incantesimo". 3) Icona azioni della riga → finestra dadi: spunta "+1 Potenza Stregonesca (solo se: Spell Slot)". 4) Spuntata, "Cura", poi "Danno", poi di nuovo "Cura". 5) Chiusa e riaperta. 6) Scenario 2: spuntata, chiusa senza tirare, imparato Palla di Fuoco (rango 3) e aperta la sua finestra; poi riaperta Guarigione.
- Atteso / osservato:
  - Dopo la spunta: "Cura: Guarigione (+1 Potenza Stregonesca)" TOTALE 4 con modificatore "+1". La spunta resta accesa dopo il primo tiro (checked = true). OK.
  - Secondo tiro "Danno": "Tiro del danno: Guarigione (+1 Potenza Stregonesca)" TOTALE 9, "+1". Dopo di esso la spunta è spenta (checked = false). OK.
  - Terzo tiro "Cura" (senza riarmare): titolo senza "(+1 Potenza…)", nessun +1. Spunta spenta anche alla riapertura. OK.
  - Scenario 2: spunta armata (true), finestra chiusa senza tirare; aprendo Palla di Fuoco la riga di spunta è "+3 Potenza Stregonesca" con checked = false (non armata); riaprendo Guarigione, "+1 Potenza Stregonesca" con checked = false. OK.
  - Nota di lettura: la riga della spunta resta nell'elenco (non sparisce dal DOM), è lo stato armato che torna spento; per me è il comportamento voluto ("sparisce" del brief = disarmata).
- Screenshot: `B2-B5-picker.png`, `B2-B5-riga.png`, `B2-B5-dadi.png`, `B2-B5-altro.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)

## Console
`pageerror` e `[error]`: nessuno in tutti i giri (B2, B3, B4, B5). Solo warning noti `[proficiency] Exemplar: …` e simili.

## Fuori lista
- Il piano livelli di un Chierico L9 seminato mostra "Scelta richiesta" su Dottrina/Accolito e "Non selezionato" su vari slot: atteso per un PG seminato senza scelte.

## Non verificato
- B3: riga "Concessi da oggetti" con selettore azioni (nessun oggetto ufficiale concede Guarigione/Oltraggio/Raffica di Forza); riga innata "vera" non da oggetto (es. Nagaji Spell Mysteries); la formula del tiro della riga innata è dedotta dal totale (≤ 8), non letta.
- B2: controllo del Guerriero con Dedica ma senza Esperto (Addestrato atteso).
- B4: solo desktop; mobile non richiesto.

## Chiusura
Dev server porta 5232 avviato da me e fermato (PID 36380/32368 e wrapper): porta libera (richiesta HTTP respinta), nessun Chromium Playwright aperto.
