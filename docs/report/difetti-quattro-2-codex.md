# Difetti delle quattro classi, seconda parte

## Esito

Ramo `claude/codex-difetti-quattro-2`, worktree doppio-1-codex, senza commit. Casi del report del banco a `4ac00da7f`.

Corrette le voci 1, 2, 4, 7 e 8, anche la 5 e tre parti della 6. Le voci 3, 9 e due parti della 6 sono nei [seguiti](seguiti-in-attesa.md). B2190–B2199 corretti, B2200–B2203 aperti. Nessun intervento sul banco o sulle eccezioni.

### Revisione di `f44af40aa`

- B2210. Il test CI originale in `qaN260Spadaccino.dom.test.tsx` e i due nuovi casi in `printLevels.test.ts` mostravano la ripetizione dell'abilità. Rimossa l'aggiunta manuale in `printLevels.ts`. Il Piano fornisce già gli aumenti ai livelli 3, 7 e 15 (indici 2, 6 e 14). Controllate tutte le righe in italiano e inglese con il personaggio a 20, 6, 2 e di nuovo 20. Test CI invariato.
- B2211. Prima della correzione, confermando Natura con `applyFeatSelection` dopo quattro formule, Natura restava senza addestramento sia con slug sia con ID Foundry. In `featSkillGrants.ts` solo per Fabbricante di Munizioni ho attivato `picksByStep`. I due casi in `difettiQuattro.test.ts` verificano anche la riapertura di una scheda con la scelta già salvata. Nel passaggio 20 → 1 → 20 le quattro formule restano intatte, Natura torna addestrata e nessun ID di formula compare tra le abilità.
- 56 prove mirate verdi nei tre file citati e in `munitionsCrafter.test.ts`. Registro ricontato sulla tabella, 1.906 ID distinti.
- Diagnostica TypeScript mirata sui quattro file, zero errori. `check:delegato --base HEAD --no-tsc` sui sette file della revisione, senza audit e con Vitest limitato a due processi senza cache. ESLint pulito, fixture QA e due file di test verdi. `ESITO: VERDE`.

## File e comportamento

- B2190. In `dedicationSpellcastingConfig` Spellshot usa il libro comune delle Dedizioni. Guns & Gears Remastered p. 140, Spellshot Dedication «a spellbook with four common arcane cantrips of your choice» e «You can prepare two cantrips each day from your spellbook». Su una scheda con due noti restano entrambi preparati finché non si cambia la preparazione.

- B2191–B2192. In `featSkillGrants`, Munitions Crafter «You become trained in Crafting» (Guns & Gears Remastered p. 111) e Underworld Investigator «You become trained in Underworld Lore» (Player Core 2 p. 107). Player Core p. 225 dà una scelta per l'addestramento duplicato, limitata a Sapienza quando si duplica una Sapienza. Le risposte convivono con le formule e con le abilità manuali.

- B2193. `characterSelections` richiama la riconciliazione già usata per i talenti entrando e uscendo da Scienze Alchemiche. Player Core 2 p. 104 «in addition to the formulas gained from Alchemical Crafting» e Player Core p. 252 «four common 1st-level alchemical items». Si riprendono solo scelte ancora ammissibili e presenti nel libro.

- B2194. In `feats.it.json` corretti quattro richiami in prosa. Player Core 2 pp. 108, 109, 112 e 113. Lie Detector «your Pursue a Lead investigation bonus», Predictive Purchase «When using Prescient Planner», Share Tincture «to use Quick Tincture», Implausible Purchase «you can use Prescient Planner to pull out a common consumable item». Conservati gli UUID.
- B2195. Empiricism «one Intelligence-based skill of your choice» (Player Core 2 p. 104). `featurePlanChoices` usa il selettore di Sapienza esistente. `Character.empiricismSkill` conserva lo slug ordinario, la categoria in attesa oppure il nome completo. `getMethodologySkill`, `specializationSkills` e `InvestigatorModal` distinguono l'argomento dalla categoria.
- B2196. Alchemical Discoveries «two alchemical items each time you level up instead of one» (Player Core 2 p. 108). Ho contato il passaggio in cui si acquisisce il talento. `investigatorMethodology` e `investigatorVials` usano lo stesso calcolo. A livello 8, con talento al 6°, sono 2 iniziali + 7 ordinarie + 3 extra. Una vecchia scheda con 16 scelte le conserva, anche scendendo al 5° e tornando all'8°. Non aggiunge formule sopra il limite.
- B2197 e B2199. In `featurePlanChoices` le stesse scelte delle finestre di classe. Way of the Pistolero «choose Deception or Intimidation» (Guns & Gears Remastered p. 109), Stylish Tricks «at 3rd level, 7th level, and 15th level» e «only to Acrobatics or the skill from your swashbuckler's style» (Player Core 2 p. 161).
- B2198. Shooter's Camouflage «Choose either natural or urban terrain» (Guns & Gears Remastered p. 118). `featPlanChoices` registra `camouflageTerrain` sulla copia del talento. `featChoiceDisplay` mostra la risposta localizzata.

Altri lettori controllati: `spellListData`, `spellsPanelState`, `SpellsPanel`, `printSpells`, `magusSpellstrikeStrike`, `eldritchShotStrike`, `featSkillGrantWalk`, `recalcAbilitiesSkills`, `skillTrainingSlots`, `skillFeatRestrictions`, `levelSections`, `CraftingPanel`, `GunslingerModal`, `SwashbucklerModal`. Aggiornata la mappa. Il confronto prima e dopo usa schede serializzate nel formato precedente. Oltre alle tre classi con libro, Canaglia, Tiratore e Investigatore conservano gli addestramenti e i quattro posti del talento manuale al cambio di specializzazione e nel percorso 2 → 1 → 2.

### Casi rinviati

- B2200. Basic Wizard Spellcasting (Player Core p. 223) aggiunge due incantesimi per nuovo rango. Le Dedizioni associano i noti di rango agli slot. Servono gestione distinta del libro, preparazioni, migrazione e stampa.
- B2201. Scienze Alchemiche (Player Core 2 pp. 103–104) conserva le formule della metodologia in una lista senza livello. Rimuoverne una sposta le successive. Per le caselle del Piano bisogna prima distinguere le quote dei livelli e le scelte vecchie in eccesso.
- B2202. Thaumaturgic Ritualist (Dark Archive Remastered p. 44) richiede due rituali non comuni, poi uno dall'8° ogni quattro livelli. Servono filtro dei requisiti al livello di acquisto e provenienza per distinguerli dai rituali personali.
- B2203. Guns & Gears Remastered p. 111 e [Archives of Nethys](https://2e.aonprd.com/Feats.aspx?ID=3156) sostituiscono i benefici ordinari contro l'impreparato con una balestra Vile. Il JSON mantiene la gittata. `weaponRange` lavora prima della spunta sul bersaglio in `weaponTraitTicks`. Una condizione sul solo tratto toglierebbe 3 m anche agli attacchi ordinari.

## Test visti rossi prima del fix

- `dedicationCantrips.test.ts` › Gunslinger, libro della Dedizione salvato e riaperto dopo 2 → 1 → 2. Limite assente. Verde dopo, 19/19 compresi i confronti con Guerriero, Canaglia e Ranger.
- `difettiQuattro.test.ts` › sostituisce Artigianato e conserva la formula / sostituisce Malavita con una sola altra Sapienza. Nessuna casella, con slug e ID.
- Stesso file › Scienze Alchemiche ritrova i quattro posti dopo cambio e riapertura. Prima quattro stringhe vuote.
- Stesso file › testo italiano del talento, quattro casi con il richiamo inglese ancora presente nella descrizione caricata.
- Stesso file › Empirismo addestra la Sapienza indicata / parte dal livello di acquisizione. Mancava Lore, entrambi i conteggi davano 16 anziché 12.
- Stesso file › Pistolero cambia la propria abilità / registra il terreno nel piano / Stylish Tricks nel piano. Caselle assenti. Al secondo passaggio il terreno mancava ancora in Talenti e Malavita veniva accettata se digitata a mano. Entrambe le prove sono ora verdi.

## Da ricontrollare nel browser

Per la revisione, a 1440 e 375 px:

- B2210. Rodomonte Braggart al 20°, scegliere in Stile Intimidazione al 3°, Acrobazia al 7° e Intimidazione al 15°. Aprire la stampa per livelli in italiano e inglese. Verificare una sola abilità tra parentesi per ogni aumento, anche riportando il personaggio al 2°.
- B2211. Tiratore al 20° già addestrato in Artigianato, Fabbricante di Munizioni nello spazio di classe del 2°. Scegliere prima quattro formule diverse nel Piano, poi confermare Natura nel talento. Riaprire la scheda, scendere al 1° e tornare al 20°. Verificare le stesse quattro formule, Natura addestrata al 20° e nessun ID nell’elenco delle abilità.

Aprire ciascun JSON da `scripts/qa/fixtures/difetti-quattro-2/` con il kit QA, a 1440 e 375 px in italiano. Ripartire dalla scheda originale per ogni riga.

| Scheda | Passi | Atteso |
|---|---|---|
| spellshot.json, 2° | Incantesimi → Trucchetti. Aggiungere Frastornare e Individuazione del Magico. Sostituire Scudo con Frastornare nel primo menu, riaprire e controllare anche l'anteprima di stampa degli incantesimi. | Incantesimi conosciuti da 2/4 a 4/4. Trucchetti preparati 2/2, Frastornare e Luce. Scudo resta tra i quattro noti. |
| spellshot.json | Piano → 1° → Fabbricante di Munizioni → Abilità a tua scelta → Natura. Riaprire il Piano e poi Abilità. | Formula 1–4 ancora disponibili. Natura e Artigianato addestrati. La scelta del 2° della Dedizione è distinta. |
| empirismo.json, 16° | Piano → 1° → Investigatore del Sottosuolo → Un'altra Sapienza a tua scelta. Selezionare Miniere. Sempre al 1° → Empirismo → Addestramento abilità → Sapienza a tua scelta → Guerra. Aprire Abilità e Investigatore → Panoramica. | Sapienza (Malavita), Sapienza (Miniere) e Sapienza (Guerra) addestrate una volta ciascuna. In Panoramica compare Sapienza (Guerra). Cambiare Empirismo in Arcano nel menu dell'abilità rimuove solo Guerra. |
| scienze.json, 12° | Creazione → Formulario → Creazione Alchemica. Piano → 1° → Metodologia → Empirismo. Riaprire la scheda, ripristinare Scienze Alchemiche e tornare al Formulario. | Stessi quattro posti nell'ordine Soppressore di Afflizioni (Inferiore), Miccia Alchemica, Repellente per Animali (Minore), Antidoto (Inferiore). Nessuna nuova conferma. |
| scienze.json | Investigatore → Metodologia. Leggere Formule del formulario. Scendere al 5°, poi salire al 6° e al 12° riaprendo la stessa finestra. | 0 / 20, 0 / 6, 0 / 8, 0 / 20. Le quattro formule di Fabbricare Oggetti Alchemici restano separate. |
| empirismo.json e scienze.json | In Talenti aprire Rilevatore di Bugie, Acquisto Profetico (Investigatore) e Acquisto Inverosimile (Investigatore) sulla prima scheda, Condividi Tintura sulla seconda. | Nel testo «bonus di Seguire una Pista», «Quando usi Pianificatore Preveggente», «puoi usare Pianificatore Preveggente per estrarre», «per usare Tintura Rapida». |
| pistolero.json, 12° | Piano → 1° → Abilità via, cambiare Inganno in Intimidazione. Piano → 12° → Mimetismo del Tiratore → Terreno → Urbano. Riaprire Tiratore → Panoramica e poi Talenti. | Intimidazione nella Via, Urbano accanto al talento. Passando in inglese la risposta è Urban. |
| rodomonte.json, 7° | Piano → 7° → Trucchi Eleganti → Aumento abilità → Intimidazione. Scendere al 6° e risalire al 7°. | Le sole opzioni sono Acrobazia e Intimidazione. Intimidazione passa da esperto a maestro, torna esperto al 6° e maestro al 7°. Intatto il posto al 3°. |

## Checklist

1. Rosso prima del fix sì, dettagli sopra. Confronti e controllo delle fixture sono prove di conservazione.
2. IT ed EN sì, riuso delle chiavi e dei nomi esistenti.
3. Nomi a schermo sì, controllate le quattro descrizioni caricate e il terreno nelle due lingue.
4. Slug e ID sì, comprese le due forme di Shooter's Camouflage.
5. Livello sì, ritorno sotto soglia e risalita.
6. Pannello situazionale non interessato.
7. Inventario non interessato.
8. Desktop e mobile condividono il Piano. Nessuna prova a schermo, ricette sopra.
9. Doppia applicazione controllata su addestramenti, posti e conteggio delle formule.
10. Report confrontato con test, diff e fixture.
11. Manuali e description complete verificati. Durate e critici non interessati.
12. Giro di critica eseguito. Trovati l'inserimento manuale di Malavita e il terreno assente in Talenti.
13. Nessuna estensione in blocco.
14. Prove mirate dell'area e controlli richiesti. Nessuna suite.
15. Lettori elencati sopra.
16. Collisioni controllate su risposte, fonti manuali, nomi e riapertura.

## Comandi eseguiti

Vitest con un comando per volta, minimo un fork, massimo due e `--no-cache`. Gruppi mirati verdi di 282 e 328 prove, con sovrapposizioni. Controllo finale su libro, registro, etichette dei talenti e regressioni del lotto, 42/42.

- `src/audit/featSlugOnly.audit.test.ts` con configurazione audit, 4/4. Il primo tentativo non poteva scrivere il grezzo in audit-out, ripetuto con AUDIT_OUT nello scratchpad.
- `src/data/i18n/`, `src/certificazione/dati/etichette.test.ts`, `src/certificazione/banco/piano.test.ts`, regressioni del lotto e `featChoiceDisplay.test.ts`, 802/802. A parte `src/data/i18n/index.test.ts` con configurazione isolata, 2/2.
- test:guardie: non eseguito, il brief limita i controlli alle prove mirate e a check:delegato senza audit.
- Diagnostica sintattica e semantica con API TypeScript e opzioni del progetto su 19 file modificati, comprese le cinque fixture e il JSON italiano. Zero diagnostiche. Verificati anche JSON, fine riga LF delle fixture e `git diff --check`.
- `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow "<23 file del lotto>"`, senza audit. ESLint su 13 file senza errori o avvisi nuovi, fixture QA e 34 file vicini verdi. Argomenti dei sottocomandi Vitest limitati a due fork senza cache con precaricamento temporaneo nello scratchpad. Nessuna prova del banco o dell'emulatore modificata. Riga finale integrale `ESITO: VERDE`.

## Non verificato

Browser, suite, build, tsc -b, audit interi e giri del banco esclusi dal brief. Le prove mirate non certificano un giro del banco. Non si può ricostruire da un vecchio libro privo di associazioni quali formule occupassero i posti prima del salvataggio.

## Decisioni richieste

Nessuna.
