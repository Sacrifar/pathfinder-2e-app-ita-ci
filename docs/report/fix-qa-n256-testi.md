# Fix QA n256: testi italiani e rune

## Esito
Fatto, FL8 compreso. Branch `claude/fix-qa-n256-testi`, base `origin/lavoro/migliorie-6` dacbb1711.

## File e comportamento
- `armorRunes.ts` (FL1): Ombra, Scivolosità, Invisibilità (+Superiore, tre al giorno), Fortificazione (prova semplice CD 17/14, +1 Volume e Forza), Emostatico (CD 12/10; è la «Stagnante» del brief), Pronto, Alato, Planante, Volo riscritte da Foundry e GM Core pp. 226-227, in EN e IT.
- R2: «tiri di Riflessi / Volontà», «prova di Tempra / Volontà» per un tiro salvezza (rune armatura e scudo, Nauseato, incantesimi dei necromanti, posizione del monaco, un commento).
- FL13: «CD su Tempra/Riflessi/Volontà» in it.ts, translations.ts, equipment, equipment-combat, feats, fighterStanceSystem, un commento.
- Guardia: le due regole nuove stanno in `src/i18n/formeTestiIt.test.ts` (non in salvezzaSu), perché scansiona già tutti i JSON, it.ts e i moduli .ts.
- FL2 Fucile Ragno senza ripetizione. FL3 «mutageno Cuore di Drake» (anche Superiore e Moderato) e «Ultima Ondata» (nome dell'azione in actions.it.json). FL4 «hai trascorso», «Quando usi … sui tuoi fratelli». FL5 il collegamento «Beneficio da Adepto del Tomo» è dentro la frase. FL7 «-10 ft» in swashbuckler.ts (convertito in metri a schermo, la parità EN/IT vuole il 10), «+3 m» nei due talenti. FL9 nomi di incantesimo maiuscoli in psychic.ts.
- FL12: ancestry → «stirpe» in feats, spells, equipment, equipment-combat, backgrounds, deities, testi creature, it.ts, prerequisiti.

Lasciati «ascendenza»: `Ascendenza del Sangue` (nome di Blood Ascendancy); descrizioni creature dove vuol dire discendenza (n1a-02 vampirica e «diffidenza verso l'ascendenza», n2a-04 metafisica, n2c-02, n3a-02 draconica, n3b-01 e n5a-04 «ascendenza comune», n3b-02 immonda, n5a-01 fatata); commenti del codice e fixture di test.

## Note e limiti delle fonti
- Fortificazione: Foundry dice Forza richiesta +1, il testo di GM Core +2 (punteggio pre-modificatore): seguito Foundry (modificatore).
- GM Core letto per Fortificazione, Invisibilità, Pronto, Ombra, Scivolosità, Alato; Emostatico, Planante e Volo controllate solo su Foundry.
- `shieldRunes.ts` Fortificazione: corretta solo la forma («su Riflessi»); la meccanica resta, la voce è `unsupported: 'unknown'` e non compare.
- Aspettative di `prerequisitesT1It.test.ts` cambiate per il termine «stirpe».
- FL7: `classFeatureDescriptionsIt/index.ts:78` passa i testi in `convertFeetInItalianText` (letto nel codice, non provato a schermo).
- La sostituzione in blocco aveva rotto «Trascendenza» in feats.it.json: trovata e ripristinata (grep `[lettera]stirp` ora trova solo «estirpare» e titoli di test).
- Altri lettori controllati: chiavi `gm.*DC` anche in translations.ts; test che citano i testi cambiati (159 file).
- Advisor: 1 consultazione (ha trovato «Trascendenza», nomi Messaggio/Scudo, fonti da dichiarare).

## Comandi eseguiti
- 159 file di test pertinenti + `src/i18n/`: 6 rossi (parità EN/IT di due privilegi, prerequisiti T1), corretti; rilancio di 27 file: 1 rosso (spazio perso in prerequisitePhrasesIt), corretto.
- `npx eslint` su cinque file toccati: pulito.
- `tsc -b` e `check:delegato` (senza audit): verdi.
- test:guardie: verde (75 + 12 + 2 file, circa 6 minuti).

## Checklist
1 sì (formeTestiIt); 2 sì; 3 sì; 4-7 n.a.; 8 n.a. (solo testi); 9 n.a.; 10 sì; 11 sì per le rune; 12 vedi risposta finale; 13 sì (ogni runa letta); 14 sì; 15 sì; 16 n.a.

## Test visti rossi prima del fix
`src/i18n/formeTestiIt.test.ts` › «nessuna forma vietata nei valori di it.ts» e «…nel testo grezzo dei moduli». Rune, FL2-FL9 e stirpe: solo testi, nessun test nuovo.

## Da ricontrollare nel browser
- Finestra rune dell'armatura (1440 e 375): testi di Fortificazione, Ombra, Scivolosità, Invisibilità, Volo.
- Implemento Tomo (Adepto): la frase col collegamento.
- Promemoria del GM, voce Nauseato: «tiro salvezza su Tempra»; bersaglio dello Spingere: «CD su Tempra del bersaglio».
- Sessione GM a 375: le etichette «CD su Tempra / Riflessi / Volontà» (più lunghe) non vanno a capo male.
- Editor dei pacchetti personalizzati: scheda «Stirpi», campo «Stirpe».
- Sfoglia, background Legame Stretto e arma Fucile Ragno: frasi corrette.

## Non verificato
Browser; suite completa, build e audit. Le altre descrizioni di rune non elencate nel brief.

## FL8 (decisione del coordinatore)
Tratto bravado = «Spavalderia» (forma già usata in feats.it.json): `traitLabel.ts`, chiavi `swashbuckler.*` di it.ts e le due modali dello Spadaccino. Aspettative di `traitLabel.test.ts` (diceva «prestito voluto») e `choiceLabel.test.ts` cambiate di conseguenza. 33 file di test verdi.
Da ricontrollare nel browser: Spadaccino, riga del pannello situazionale e modale: «Spavalderia», mai «Bravado».
