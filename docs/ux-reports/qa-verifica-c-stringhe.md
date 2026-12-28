# QA verifica C1 (stringhe/logica) – 1366x768, Playwright, porta 5181

Solo report, nessuna modifica al codice. Personaggi creati via localStorage (profilo Chromium dedicato).

## Esiti fix C1

| Voce | Esito | Evidenza |
|---|---|---|
| Stylish Combatant, Velocità Fencer L11, Panache spento | OK | Velocità 35 ft (25 base + 10); etichetta "Modificatore +10 Stato – Velocità (Combattente Elegante)" |
| Con Panache ATTIVO | OK | Velocità 45 ft (totale +20); l'etichetta resta "+10" = delta aggiunto dal toggle, coerente |
| Sorgente effetto localizzata | OK | "Combattente Elegante" (EN: "Stylish Combatant") |
| "Incontro" e predicato Bravado | OK | "(Combattente Elegante: Oggetto con tratto: Bravado, Incontro, Brio Continuo)" |
| Riposo lungo e Panache | OK | Panache ATTIVO + 45 ft → Riposo lungo → Velocità 35 ft, toggle spento |
| Guerriero della Leggenda, toggle "Condannato" | OK | IT: "Modificatore + valore di Condannato Senza tipo – Danni delle armi del gruppo: Armi ad asta, … Lance"; EN: "+ Doomed value … Polearm weapon group damage, Spear …". Niente più "+0" né gruppi in inglese |
| Doppio Taglio (L-1 precedente) | OK | "Modificatore -2 Senza tipo – Tiri per colpire dei Colpi in mischia" |

## Regressioni (IT, desktop)

- Rogue, Fighter, Guardian, Gunslinger, Witch, Swashbuckler a L1/L11/L20: foglio e tutti i tab del modale di classe scansionati con regex per parole inglesi e chiavi grezze (`x.y`): 0 chiavi grezze, 0 errori console. Le uniche righe sospette sono quelle in "Nuovi bug".
- Builder-mode: L11→L1→L11 con i pulsanti −/+ su tutte e 6 le classi (talenti aggiunti: Double Slice, Dueling Parry, Minor Magic, Punishing Shove, Cackle, Flying Blade…): feat e scelte identiche prima/dopo, zero errori.

## Nuovi bug / residui

- **L-1 (LOW, già noto, non risolto)** Modale Rogue, tab Talenti: `rogue.noFeats` = "Nessun feat Ladro selezionato" ([it.ts:2748](src/i18n/it.ts:2748)). Atteso: "Nessun talento del Ladro selezionato".
- **L-2 (LOW)** Modale Fighter, tab Posizioni: "Seleziona feat di Posizione per aggiungerle a questa lista" (visto nella scansione; [FighterModal.tsx:337](src/components/desktop/FighterModal.tsx:337)): "feat" e concordanza. Stesso file riga 411: "Feat Temporanei" (atteso "Talenti Temporanei").
- **L-3 (LOW, già noto)** Nomi incoerenti: "Intercettare l'Attacco" (it.ts:2370) vs "Intercetta Attacco" nelle righe; "Alzare uno Scudo" (it.ts:844/846, translations.ts:3604) vs "Alza lo Scudo" nel pulsante Difesa.
- **L-4 (LOW)** Pulsante "+Bonus" nella barra sheet: prestito inglese (verificare se voluto).

## Non verificato

- Scansione EN: solo Swashbuckler L11 e Fighter WoL L11 in inglese; le altre classi non riscansionate in EN.
- Prompt Spellshot (concordanza "Arcana addestrata") nel modale di scelta talento e Concealable su arma in inventario.
- Layout N-1 Gunslinger tab Via (non in scope C1) e QA mobile.
- Riposo lungo per le altre classi; Guardian "Ever Ready", Witch "Counterspell" e Swashbuckler "Twirl" non trovati come nome di talento nel dataset (non aggiunti).
- Stile Swashbuckler impostato solo via dati (la scheda mostrava "Stile — scelta: non selezionato"); la Velocità Stylish Combatant non dipende dallo stile.
