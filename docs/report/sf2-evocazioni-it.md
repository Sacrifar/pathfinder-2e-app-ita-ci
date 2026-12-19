# Report sf2-evocazioni-it (P4 di qa-sf2-3-modali.md)

Branch `lavoro/sf2-evocazioni-it` (da `lavoro/seguiti-finali-2`). Nessun push.

## Esito
Tre punti chiusi, test verdi (`monsterTextIt`, `summonLocalization`, `monsterTextItScan`: 38 test), `check:delegato` VERDE (tsc 0 errori, eslint pulito).

## 1 (P4-a, «Alce»)
- Verifica: `alce.json` (Monster Core) è il **grifone senz'ali**: tratti Beak/Talon/Pounce/Regal Shriek, `publicNotes` «Wingless griffons, known as alces»; `PF 2e - Monster Core.txt` r. 14912 conferma. **Il dato EN è corretto**: «Alce» è il nome inglese ufficiale. Non va corretto in EN (e non si tocca `src/data/pf2e`); il «nome italiano in inglese» segnalato dal QA è una coincidenza di parole, non un errore.
- Il difetto reale era solo in IT: prima «Grifone Senz'Ali» senza legame al nome ufficiale. Ora `"Alce": "Grifone Senz'Ali (Alce)"` (il QA aveva atteso questa forma); Moose resta «Alce»: nessuna ambiguità, nessun doppione (test dei doppioni verde).
- Decisione (modificabile): il glossario diceva «senza (Alce)» (scelta di un delegato del 2026-11-18, non dell'utente); la sostituisco perché il suffisso collega la voce italiana al nome inglese ufficiale. GLOSSARIO-IT.md aggiornato in entrambi i punti.

## 2 (P4-b, «fleas»)
- Gli effetti extra del Colpo («plus knockdown», «plus grab»…) li traduce `parseAttackEffects` del glossario mostri (Sgambettare…); gli effetti senza voce in glossario restano in inglese per intero. Aggiunta in `monsterTextIt.ts` la tabella `ATTACK_EXTRA_EFFECTS_IT = { fleas: 'pulci' }` (come la capacità «Pulci» già in `creatures-summon-abilities.json`). Lupo Rognoso: «1d6+1 perforante più pulci»; dati salvati invariati in inglese.
- Voluto restare stretto: gli altri effetti propri (veleni, malattie…) restano inglesi come da decisione precedente.

## 3 (nomi inglesi nell'elenco IT)
- Vampire Servant = **Servitore Vampiro** (liv. 2, come «Servant» = «Servitore» in retroscena/talenti/incantesimi: rilievo basso del reviewer, corretto), Vampire Servitor = **Servo Vampiro** (liv. 4): i due nomi inglesi sono distinti nei dati e devono esserlo anche in IT (test doppioni); scelta di terminologia da confermare; Evasive Vampire Count = **Conte Vampiro Evasivo** (+ Weak Evasive Vampire Count = «Conte Vampiro Evasivo Debole», stessa famiglia).
- Zrukbat: **lasciato** come nome proprio di una specie fey (Agents of Edgewatch), come Mimic/Abrikandilu; aggiunta la voce identità `"Zrukbat": "Zrukbat"` per documentare la scelta.

## Prove
- `summonLocalization.test.ts`: IT Alce/Moose/Servo/Servitore/Conte/Zrukbat attesi; in EN `localizedCreatureName` restituisce il nome invariato.
- `monsterTextIt.test.ts`: Lupo Rognoso `Jaws` salvato «1d6+1 piercing plus fleas», reso «1d6+1 perforante più pulci»; `fleas, knockdown` → «pulci, Sgambettare».

## Terminologia nuova (da riportare)
Servitore Vampiro (Servant) / Servo Vampiro (Servitor) / Conte Vampiro Evasivo (+Debole); «Grifone Senz'Ali (Alce)»; «pulci» come effetto del Colpo.

## Non verificato / fuori ambito
Descrizioni a corpo libero delle abilità (SF2-L12) e Guarigione Animale non toccate. Nessuna prova nel browser (solo resa di testo, coperta dai test). Suite completa non lanciata (spetta al coordinatore).

## Lezione nuova
Nessuna. (Nota: dopo un `cd` in Bash la cartella di lavoro è rimasta spostata anche per i comandi successivi: già in lezioni, nessuna riga nuova.)
