# B373 giro 2: interruttore manuale «Forma da battaglia attiva»

Esito: fatto. Test mirati verdi, `tsc -b` pulito.

## Cosa è cambiato
- `Character.manualBattleForm?: boolean` (`src/types/character.ts`, sanificato in `migrateCharacter` se non è booleano; campo opzionale, nessuna migrazione).
- `inventorArmor.ts`: `isInBattleForm` = Forma Selvatica del Druido (non Umanoide) OPPURE `manualBattleForm`. `getEffectiveArmorPenalties` era già l'unico punto da cui passano riquadro Difesa, layout desktop, movimento, `calculateSkills` e personaggi di riferimento: acceso, penalità alle prove (Furtività e Rumorosa comprese) e riduzione di velocità sono 0 (Player Core 2, Sacred Form, r. 15166: «Ignore your armor's check penalty and Speed reduction»; stessa frase negli incantesimi di forma da battaglia). Nota: nel brief `isInBattleForm` era indicata in `armorPenalties.ts`, sta in `inventorArmor.ts`.
- Nuove `setManualBattleForm(character, on)` (spento toglie il campo) e `showManualBattleFormToggle(character)`.
- `SituationalEffectsPanel.tsx`: una riga con spunta «Forma da battaglia attiva / Battle form active» (stessa grafica delle spunte del pannello, conta nel badge delle situazioni attive). Compare solo se serve davvero: l'interruttore è già acceso, oppure l'armatura indossata ha qualcosa da ignorare (penalità alle prove, riduzione di velocità o tratto Rumorosa). Non compare mai con la Forma Selvatica del Druido attiva (lì lo stato lo guida `druidWildShape`) e non esiste altrove. Nessuna riga informativa: solo un `title` col suggerimento.
- `en.ts`/`it.ts`: `situational.battleForm`, `situational.battleFormHint` (IT: «forma da battaglia» come già in kineticist.ts).

## Prove
- `inventorArmor.test.ts` (+5): Mago in Armatura Completa For 8, interruttore spento → penalità e −10 ft come prima; acceso → 0/0, Atletica e Furtività (cotta di maglia Rumorosa, For 16: −2 spento, 0 acceso) senza penalità; spegnendo il campo sparisce; Forma Selvatica Animale/Umanoide invariate; visibilità della riga (Armatura Completa sì, senza armatura no, Cuoio no, già acceso sì, Forma Selvatica no).
- `SituationalBattleForm.test.tsx` (nuovo, 4): la riga compare in EN/IT per il Mago in Armatura Completa, spunta e badge da acceso, nessuna riga con Cuoio e nessun pannello per un PG vuoto.
- Eseguiti: `inventorArmor.test.ts`, `armorPenalties.test.ts`, `SituationalBattleForm.test.tsx`, `SituationalOnlyIfText.test.tsx` (39 test verdi), `npx tsc -b`.

## NON verificato
- Mai provato nel browser. `SituationalEffectsPanel` è montato solo da `DesktopCharacterLayout` (nessun riferimento in `components/mobile`); le lezioni dicono che su mobile sta nella tab Difesa, quindi il layout mobile dovrebbe riusarlo: da vedere a schermo a 375 px.
- `npm run check:delegato -- --base lavoro/fase5`: VERDE (residui, stili, i18n, dati, tsc, eslint su 7 file; area saltata senza `--allow`). Suite completa non lanciata (la fa il coordinatore).

## Da ricontrollare nel browser
- Mago L5 con Armatura Completa e For 10, scheda a 1440 e 375: nel pannello «Effetti situazionali» compare «Forma da battaglia attiva» spenta; accendendola il riquadro Difesa passa a «Penalità 0 • Velocità 0 ft» e Atletica/Furtività perdono la penalità; il badge del pannello conta 1.
- Spegnendola tutto torna com'era; dopo ricarica della pagina lo stato resta.
- Druido con Forma Animale: la riga NON compare.
- PG in armatura di cuoio / senza armatura: la riga non compare.

## Giro 3 (correzioni dalla revisione)
Esito: fatto. Test mirati verdi (43), `npx tsc -b` pulito, `npm run check:delegato -- --base lavoro/fase5` VERDE.

- **Riga solo con una fonte di forma da battaglia** (`inventorArmor.ts`): nuove `hasBattleFormSource(character)` e, in `showManualBattleFormToggle`, la condizione «ha una fonte» prima di guardare l'armatura. Fonte = incantesimo con tratto `polymorph` e «battle form» nel testo (23 incantesimi nei dati: Forma Animale, Forma Ooze, Forma Drago…) presente in uno qualunque di: incantesimi conosciuti/del repertorio (anche delle voci di archetipo), preparati (slot e slot divisi), innati, focus (anche archetipo, devozione, Custom Pack), concessi da privilegi/oggetti, grimorio del Mago, incantesimi intensificati; oppure un talento con tratto `polymorph` e «battle form» nel testo (Rat Form, Worm Form). Tratto polymorph senza «battle form» (Humanoid Form) non conta. Se l'interruttore è già acceso la riga resta comunque (per spegnerlo); con la Forma Selvatica attiva resta nascosta.
- **Badge** (`SituationalEffectsPanel.tsx`): conta l'interruttore solo se la riga è mostrata E accesa, tramite la nuova `isManualBattleFormRowOn`. Prima contava `manualBattleForm` anche a riga nascosta (Forma Selvatica attiva).
- **Prove**: `inventorArmor.test.ts` (+2 e 1 adattato): Guerriero in Armatura Completa senza fonti → nessuna riga; Mago con Forma Animale conosciuta → riga; fonte preparata in slot / innata / focus → riga; Humanoid Form e Fireball → nessuna fonte; talento Rat Form (per `_id` e per slug) → fonte; interruttore acceso senza fonte → riga; badge: acceso e mostrato sì, spento no, riga nascosta da Forma Selvatica con interruttore residuo no. `SituationalBattleForm.test.tsx` (+2): Guerriero senza fonti → nessun pannello; interruttore acceso senza fonte → riga e badge.
- Nota: gli id degli incantesimi sul personaggio sono i Foundry `_id` (`wp09USMB3GIW1qbp` = Animal Form), non gli slug; `getSpellById('animal-form')` non trova nulla.

NON verificato: sempre nulla nel browser (vedi sopra). Il testo «battle form» è cercato nell'EN originale; incantesimi/talenti custom del Custom Pack senza quel testo non danno la riga (si può sempre accendere l'interruttore da una fonte reale, oppure non c'è fonte e la riga non serve).

Da ricontrollare nel browser (aggiunte): Guerriero in Armatura Completa senza incantesimi → nessuna riga «Forma da battaglia attiva»; Mago con Forma Animale nel libro/preparata → riga presente e badge 1 da accesa.
