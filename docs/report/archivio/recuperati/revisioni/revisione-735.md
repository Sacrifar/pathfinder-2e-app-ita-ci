# Revisione #735: seguiti dell'Inventore (claude/fix-inventore-seguiti, punta ede4906a3)

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere.**

Ho rivisto in sola lettura il diff `acf45d8a9..ede4906a3` (5 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (ffd8dc477). Non ho lanciato test.

## 1. Regola delle due forme (Guns & Gears, txt ~1233-1243 e ~1432-1450)

- **Torretta.** Il testo dice «While it's a turret, your innovation is immobilized, but the damage die from its projectile launcher increases to 1d6 and the range increment increases to 60 feet».
  - Il codice mette `immobilized` e tutte le Velocità a 0 (terreno, nuoto, scalata, volo), che restano elencate.
  - Il Lanciatore è a 1d6 con gittata 60. ✓
- **Muro.** Il testo dice «While your construct is a wall, it can't take any actions except to use the same activity to transform back, and it can't defend itself easily, making it off-guard and giving it an additional –2 status penalty to its AC».
  - Le Velocità a 0 discendono da «nessuna azione», quindi niente Muoversi. ✓
  - CA −4 (Impreparato −2 di circostanza e −2 di stato). ✓
  - Torretta e muro si escludono a vicenda. ✓
- **Carta e stampa.**
  - Sulla carta: «0 m (Immobilizzato)» oppure «0 m (forma a muro)».
  - In stampa, accanto alle Velocità normali: «(a torretta: 0 m, Immobilizzato; a muro: 0 m)». ✓

## 2. Colpi a muro: B1 (bassa)

- **Problema.** Nel modulo dell'Inventore la scheda del costrutto mostra i pulsanti di tiro (`PetAttackRolls`, `InventorModal.tsx:593-597`) anche con la forma a muro accesa. Per regola, a muro il costrutto non può fare nessuna azione se non tornare normale, quindi nessun Colpo. Oggi l'unico freno è la nota «Muro: nessuna azione se non tornare normale», che sta sopra i pulsanti ancora attivi.
- **Correzione proposta.** Con `constructStats.wall?.active` non mostrare `PetAttackRolls`: restano le righe dei Colpi con i valori e la nota. In alternativa i pulsanti possono restare disabilitati, con la nota come titolo. Aggiungere un test DOM: muro acceso → nessun pulsante di tiro; muro spento → pulsanti presenti.
- **Le altre viste vanno bene.** La torretta non ha questo problema: Immobilizzato non vieta gli attacchi. La stampa elenca i Colpi della forma normale e la riga del muro dice già «nessuna azione», ed è corretto. Il costrutto non compare in altri pannelli con pulsanti di tiro (`ClassCompanionPanel`, `PetsPanel`).

## 3. La regola vietata `visione-al-buio`

- **Cosa colpisce.** Il pattern `\bvisione\s+al\s+buio\b` (senza distinzione tra maiuscole e minuscole, anche nel testo dei collegamenti) colpisce solo la locuzione nominale. «vedere al buio» resta libero, come dice il test, e così anche «visione crepuscolare» e «scurovisione».
- **Occorrenze rimaste.** Dopo la correzione non ce ne sono in `src`. Il glossario ha darkvision = scurovisione (riga 136, sensi riga 317). Non vedo usi legittimi che la regola blocchi: in italiano «visione al buio» rende sempre Darkvision.
- **Fuori da `src`, nessun rilievo.** Restano due righe in `docs/buff-alleati/C2-incantesimi-impulsi.md` (257 e 262: Darkened Sight, Enhance Senses). È una nota di lavoro che la guardia non legge.

## Il resto

- **Le altre tre sostituzioni** (Pet acquatico, talento di scurovisione, retaggio jotunborn) sono coerenti. Anche il Background Esperimento Magico ora dice «la scurovisione». ✓
- **Lanciaproiettili e Lanciatore.** La modifica resta «Lanciaproiettili» e il Colpo «Lanciatore», tenuti distinti nel glossario. ✓

## Non verificato

- **Controlli:** test, guardie e build non li ho lanciati.
- **Browser:** le ricette restano al QA.
