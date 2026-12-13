# Fix del QA ondata 3 giro 2, area testi e ricette (R1)

## Esito
Fatti tutti i punti A1-A6 e B. Branch `claude/fix-o3-r1` da `origin/lavoro/migliorie-6` (ba402ebef), PR in bozza verso `lavoro/migliorie-6`. A4 non richiedeva modifiche (vedi sotto).

## File e comportamento
**A. Testi**
1. `src/data/i18n/criticaldeck.it.json:257`: carta 43 «I Miei Denfi!» → «I Miei Denti!» (A FL-A6).
2. `src/components/desktop/DefensePanel.tsx` (tabella delle armature in Difesa) e `src/components/desktop/impulses/ImpulseProficiencyHeader.tsx` (intestazione degli impulsi del Cineticista, stesso schema): le lettere `['T','E','M','L']` scritte a mano diventano `t('prof.short.trained|expert|master|legendary')`, come già facevano Incantesimi e Armi. In italiano «A E M L» (`prof.short.trained` = «A»), in inglese resta «T E M L» (D FL-1).
3. Inventore (D FL-2): un solo nome, **«Sovraccarico»**, quello già usato dall'interfaccia della classe (`inventor.overdrive*`, righe del pannello `situational.situation.self:effect:overdrive-*`) e indicato nel glossario (riga dei tratti Traboccante: «Sovraccarico … Overdrive dell'Inventore»). Cambiati i nomi: `actions.it.json` `names.Overdrive` e `classFeatureNamesIt.ts` (Overdrive, Expert/Master/Legendary Overdrive → «Sovraccarico», «Sovraccarico Esperto / Maestro / Leggendario»). La fonte della riga del pannello ora è «(Sovraccarico)». Dopo la revisione (#445, basso) anche **tutte le citazioni del nome con la maiuscola** nei testi sono «Sovraccarico», con gli articoli accordati («non puoi usare Sovraccarico», «Al termine del Sovraccarico», «sotto gli effetti del Sovraccarico», «il tuo Sovraccarico», «durante lo stesso Sovraccarico», «i tuoi Sovraccarichi»…) in `actions.it.json`, `feats.it.json`, `classSpecializationDescriptionsIt.ts`, `classFeatureDescriptionsIt/inventor.ts`: grep, 0 «Sovralimentazion» con la maiuscola rimasti. Resta la prosa minuscola («sovralimentazione critica», «sovralimentazione esperta», «Alleato Sovralimentato»): seguito proposto sotto.
4. Unguento Suturante (D FL-3): **nessuna modifica, non è un difetto.** Testo dell'oggetto (`skinstitch-salve.json`): «Administer Stitch» = Somministrare Primo Soccorso con +2 di oggetto; «Stitch Wounds» (Trigger: Treat Wounds o Battle Medicine) = +2 **e** successo → critico. La riga del pannello «successo → un grado migliore – Medicina (…; solo se: Azione: Curare Ferite, Azione: Medicina da Battaglia)» è quindi giusta senza Somministrare Primo Soccorso; la nota dell'effetto cita le tre azioni perché parla del +2, che vale per tutte e tre.
5. Creature (EF e G):
   - Shade (Astral Plane), «Linguaggi: (any one spoken in life (such as common))»: `src/utils/monsterTextIt.ts` `monsterLanguagesTextIt` traduce ora le note fisse delle lingue (tabella `LANGUAGE_NOTES_IT`): «(una lingua parlata in vita (come il Comune))». Nei dati la stessa frase esatta compare in 3 creature; le varianti («…by their murderer (typically common)», 4 testi) restano in inglese (seguito).
   - Seugathi, «+1 status to all saves vs. magic»: nuova `monsterSaveNoteIt` (stesso file), usata dallo statblock del GM (`GMMonsterStatBlock.tsx`, solo la riga della nota dei TS, con `shown()` come le altre righe): «+N (di stato / di circostanza / di oggetto) a tutti i tiri salvezza contro la magia / il veleno / gli effetti di morte / le malattie / la paura / gli effetti mentali / gli effetti di emozione». Copre la forma più frequente nei dati (393 note «+1 status to all saves vs. magic», 27 «+2 …», 15 «+1 to all saves vs. magic»); le altre note restano com'erano (mai frasi miste).
   - «Hold di Belkzen» → «**Roccaforte di Belkzen**» (glossario, riga «Testo misto (lotto 3E, T21)»: Hold of Belkzen = Roccaforte di Belkzen) in `backgrounds.it.json:653` e `equipment-combat.it.json:155` («della Roccaforte di Belkzen»).
   - Bisonte: **nessuna modifica** (revisione #445, medio): il campo `en` di `creatures-descriptions/d01.it.json` è la chiave di ricerca e deve restare identico al testo di Foundry (`bison.json:268`, refuso «upwards1» compreso), altrimenti la descrizione italiana non si trova; in inglese il testo si mostra com'è. La prima versione lo aveva corretto: ripristinato, con un test (`creatureD1.test.ts`) che dalla descrizione caricata dai dati ricava la traduzione italiana, senza refuso.
6. VA6 (catalogo talenti): `src/components/desktop/FeatBrowser.tsx`: sulla riga di un talento selezionabile con prerequisiti non verificabili compare un'icona di avviso (`Icon warning`) con lo stesso testo del dettaglio nel `title` e nell'`aria-label` («Non verificabile in automatico, controlla tu: …»). Usa la classe già esistente dei segni di riga `item-level-warning` (la stessa di «Manca: …» e del livello troppo alto) più `item-prereq-unverifiable`: **nessun CSS nuovo**.

**B. Ricette** (`docs/report/ricette-qa-ondata3.md`, più `docs/report/fix-st2.md` per ST2)
- 3B4: a 1440 l'atteso è 44 px per il CSS di base (`.fighter-tab` padding 12+12 e riga di 20, `fighter-modal.css:16-23`), con le misure viste nel giro 2; il non-esito diventa «`min-height` calcolato 44px» invece di «alta 44»; lo spostamento verticale a 1440 è segnato come DIF bassa nota, non come passo.
- 3E3 passo 5: niente interruttore 1M/2M (`WeaponsPanel.tsx:798`, solo armi «a due mani»); «Vigorosa (2 mani)» resta ai test.
- VC4: testo esatto della seconda riga dell'Unguento, con il motivo dal testo dell'oggetto.
- CC3: nome in grassetto (`gm-roll-who`) e titolo senza «Nome: » (`SessionPanel.tsx:708-713`), in italiano e in inglese.
- CC4: due casi espliciti (verificati da F1): mostro a mano + copia dall'archivio → «Wolf 1» / «Lupo 2» (il caso della ricetta); due mostri a mano → «Wolf 1» / «Wolf 2».
- 3T2: la Spada Corta impugnata non ha riga in Equipaggiamento; tolto il passo delle righe «Danno Base…» (`DamageBreakdown.tsx` non montato), resta il danno «2d6+2» con i due chip.
- ST2 (`fix-st2.md`): passo 6 «Riponi» dalla carta del Martello in Armi, «Impugna» dal dettaglio della riga «Arco Lungo» in Equipaggiamento; passo 9 con la linguetta a 375.
- 3D6: come avere il secondo giocatore (terzo account Google in un altro profilo: un giocatore per `uid`, `gmSession.ts:26`; il GM che entra nella propria sessione resta GM, `gmSession.ts:87`); senza, NP con motivo.
- CA3 F: creatura con Guarigione Rapida = «Mefit dell'Aria» (Air Mephit, livello 1, «Fast Healing 2 (In Open Air)») → «Guarigione Rapida 2 (all'aria aperta)»; alternativa «Azuretzi» (livello 5).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/monsterTextIt.test.ts` (maxForks=2): 25 verdi.
- `npx vitest run src/data/i18n/luoghiGolarion.test.ts src/components/desktop/WeaponsPanelLabels.test.tsx`: 14 verdi.
- `npx vitest run src/data/i18n/fixQaO3G2Testi.test.ts`: 4 verdi.
- `npx vitest run src/components/desktop/FeatBrowserUnmetPrereq.test.tsx`: 9 verdi.
- `npx vitest run` su Defense*, impulses, GMMonsterStatBlock*, monsterTextIt*, criticalDeck*: 16 file, 186 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori, 1 avviso già presente (`GMMonsterStatBlock.tsx:182`, non toccato).
- test:guardie: esito verde (main 63 file, audit 12 file, isolati 1 file).

## Checklist
1 sì (guardie nuove). 2 sì (en/it: le lettere vengono da `prof.short.*` in entrambe le lingue; nessuna chiave nuova). 3 sì. 4 n.a. 5 n.a. 6 n.a. 7 n.a. 8 sì (icona con classe esistente, nessun CSS). 9 n.a. 10 sì. 11 sì (testo dell'Unguento letto). 12 n.a. 13 n.a. 14 sì. 15 sì (`checkPrerequisites` lettore unico, la riga riusa `warnings`). 16 n.a.

## Test visti rossi prima del fix
- `src/data/i18n/fixQaO3G2Testi.test.ts` (nuovo): carta 43, nomi di Overdrive, lettere T/E/M/L a mano, «upwards1»: rossi sullo stato di partenza (testi letti dai file).
- `src/utils/monsterTextIt.test.ts` › «QA giro 2 (EF/G)…»: `monsterSaveNoteIt` non esisteva; la nota delle lingue restava inglese.
- `src/data/i18n/luoghiGolarion.test.ts`: «Hold di Belkzen» aggiunto ai luoghi vietati (rosso finché i due testi lo contenevano).
- `src/components/desktop/FeatBrowserUnmetPrereq.test.tsx` › «VA6 (QA giro 2)…»: senza l'icona la riga non ha `item-prereq-unverifiable`.

## Da ricontrollare nel browser
- **Difesa, tabella delle armature** (qualsiasi scheda, es. `A-guerriero-rune-incorporate-L5.json`), 1440 e 375: lettere «A E M L» in italiano, «T E M L» in inglese; nessun cambio di larghezza dei pallini (una lettera).
- **Cineticista** (`O3S2-cinetista-acqua-L13.json`), finestra della classe o pannello impulsi: intestazione «Attacco» con «A E M L».
- **Inventore** (fixture dell'Inventore con Sovraccarico, es. quella del QA D): pannello situazionale, riga «Sovraccarico (successo)» con fonte «(Sovraccarico)», mai «(Sovralimentazione)»; finestra della classe: privilegi «Sovraccarico Esperto» ecc.
- **GM → statblock «Seugathi Servant»**, italiano: nota dei TS «+1 di stato a tutti i tiri salvezza contro la magia»; **«Shade (Astral Plane)»**: «Linguaggi: (una lingua parlata in vita (come il Comune))». In inglese entrambe come prima.
- **Catalogo talenti** (Barbaro 20°, slot di classe, cerca «Discordant Voice» / «Voce Discordante»): la riga ha l'icona arancione di avviso; al passaggio del mouse «Non verificabile in automatico, controlla tu: …»; la riga resta selezionabile. A 375 l'icona non allarga la riga.
- **Mazzo dei critici**, carta 43: «I Miei Denti!».

## Non verificato
Browser non aperto (nessun QA richiesto nel brief). Le ricette corrette (B) sono verificate sul codice e sui report del giro 2, non rieseguite; CC4 segue la verifica di F1 (non rieseguita qui).

## Nomi italiani («inglese → proposta»), NON applicati
- «any one spoken in life by their murderer (typically Common)» → «una lingua parlata in vita dal suo assassino (di solito il Comune)» (e varianti con «can't speak» → «non può parlare»): seguito, non applicato.
- Prosa dell'Inventore con «Sovralimentazione» (azione Overdrive, talenti Overdrive Ally e simili, descrizioni dei privilegi): proposta di riscrivere con «Sovraccarico» (es. «sovraccarico critico», «sovraccarico esperto/maestro/leggendario», «le tue Sovraccarichi» → «i tuoi Sovraccarichi»); serve l'ok perché tocca molte frasi.
- Nessun nome nuovo applicato: «Sovraccarico», «Roccaforte di Belkzen», «Comune» erano già decisi.

## Lezione nuova / Candidato strumento
- Candidato strumento: una guardia sui `['T','E','M','L']` (o altre lettere di grado) scritti a mano nei componenti; per ora è in `fixQaO3G2Testi.test.ts` solo per i due file corretti.
