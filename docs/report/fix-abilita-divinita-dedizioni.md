# Abilità fisse delle Dedizioni e abilità della divinità

## Esito

Fatto. Branch `claude/fix-abilita-divinita-dedizioni`, base `origin/lavoro/migliorie-6`. Registro: B780-B788. Due giri:

1. Dedizioni del Chierico e del Campione: addestrano Religione e l'abilità della divinità.
2. Richiesta del coordinatore: Shelyn per le classi Chierico e Campione, e le caselle «abilità già addestrata» di tutte le Dedizioni con un'abilità fissa.

## Regole

- Dedizioni del Chierico (Player Core) e del Campione (Player Core 2, riga 10893 del .txt): «You become trained in Religion and your deity's associated skill; for each of these skills in which you were already trained, you instead become trained in a skill of your choice».
- Shelyn (Player Core, riga 3407): «Divine Skill select Crafting or Performance».
- Le altre Dedizioni: vale la frase della description del JSON di Foundry.

## File e comportamento

- `src/data/featSkillGrants.ts`: concessioni curate per Chierico, Campione, Druido (Natura + abilità dell'ordine), Oracolo (Religione + abilità del mistero), Stregone (le due della stirpe), Duellante Aldori, Cavaliere Infernale, Lama del Leone (Lore fissa: il talento Conoscenza Aggiuntiva concesso ora è quella Lore), Hellbreaker (nuovo `whenAny`).
- `src/utils/featSkillGrantWalk.ts`: le abilità che dipendono da una scelta del talento (patrono, eidolon, ordine, mistero, stirpe) si leggono dal personaggio che ha il talento, anche quando i gradi si giudicano senza (piano). Shelyn: una delle due. Numerazione delle caselle corretta (B782).
- `src/utils/dedicationAnalyzer.ts`, `featPlanChoices.ts`: passano quel personaggio (B785).
- `src/utils/bloodlineSkills.ts`, `skillTrainingSlots.ts`, `secondClassSkills.ts`: le abilità della Dedizione dello Stregone non contano più per le caselle di addestramento al 1° (B786).
- `src/utils/classDeitySkill.ts` (nuovo), `clericDivineFont.ts`, `championFeatEffects.ts`: le classi prendono una sola abilità di Shelyn, quella scelta (B783).
- `src/types/character.ts`: `deitySkillChoice`. `featurePlanChoices.ts`: casella «Abilità divina (scegline una)». `i18n/en.ts`, `it.ts`: `builder.deitySkillChoice`.
- `src/utils/recalcAbilitiesSkills.ts`: abilità divina di classe **prima** dei talenti (B781); stirpe della classe soltanto.
- `src/utils/dedicationSpellcasting.ts`: niente errore se si sceglie una casella prima delle precedenti (B788).
- Test: `dedizioniAbilita.test.ts`, `dedizioniGiaAddestrate.test.ts` (scorre le Dedizioni; una guardia chiede che ogni testo «già addestrato → a scelta» sia nell'elenco o escluso con un motivo), `classDeitySkill.test.ts`.
- Fixture QA `DD1`-`DD6`. Le quattro `O3S4-*` con la Dedizione del Cavaliere Infernale sono rigenerate: la Conoscenza Aggiuntiva concessa ora è «Hell».

## Comandi eseguiti

- `npx vitest run <172 file collegati> --poolOptions.forks.maxForks=2`: 6175 verdi, 32 saltati, 1 rosso (conteggio di `getActiveFeats` in `featLevelReaders.audit.test.ts`, riga aggiornata e file rilanciato: verde).
- Dopo l'ultima modifica: `dedizioniGiaAddestrate`, `skillTrainingSlots`, `qaFixtures` (3553 verdi, 32 saltati); `classDeitySkill`, `dedizioniAbilita`, `featLevelReaders`, `bugRegistryAreas` verdi.
- Prova al contrario: senza concessioni delle Lore, filtro di `choices` e `classOnly` nelle caselle, 6 test rossi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori (60 avvisi).
- 13 file di test degli incantesimi delle Dedizioni (dopo la modifica a `dedicationSpellcasting.ts`): 227 verdi.
- `qaFixtures.test.ts -t DD`: 66 verdi; i controlli di `DD1`-`DD6` contano anche le caselle delle ricette (0, 2, 1, 1, 2, 1).

Terzo giro:

- 324 file di test collegati, a blocchi: 4 rossi (le caselle di grado di Linguista e Mantide Rossa, che il primo tentativo toglieva); caselle rimesse.
- Dopo: `featChoiceDisplay`, `featPlanChoices.rankChoices`, `featSkillEffects`, le tre `dedizioni*`, `qaFixtures`, `featLevelReaders`: 3708 verdi, 32 saltati.
- `npx tsc -b`: pulito. `npm run lint` ed `eslint` sui file toccati: 0 errori.
- `gameDataModuleScan` (configurazione isolata, per il nuovo import in `featSkillGrantWalk.ts`): 2 verdi.
- Aggiunti i casi veri per le Dedizioni Hedge Mage, Magaambyan Attendant, Nantambu Chime-Ringer e Undead Slayer: `dedizioniLoreFisse.test.ts` 94 verdi.

Caselle del grado: 438 file collegati a blocchi, un rosso (`strikeDamageCaratterizzazione`: nell'istantanea mancavano le fixture DD1-DD6 dei primi giri; aggiornata, solo 228 righe in più). `tsc -b` pulito, lint 0 errori.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — troppi file di test in un comando solo: riga di comando troppo lunga, uscita 0 e log vuoto.

## Test visti rossi prima del fix

- `dedizioniAbilita.test.ts`: 18 test rossi prima di ogni modifica; i casi delle due caselle per la classe rossi con le sole concessioni; i casi della numerazione rossi senza la correzione.
- `dedizioniGiaAddestrate.test.ts` sul codice del primo giro: rossi Druido, Oracolo (abilità non addestrata), Stregone, Evocatore, Strega (nessuna casella) e la guardia.
- `classDeitySkill.test.ts`: 4 rossi.
- Errore del Furiasangue: visto con una sonda prima della correzione.

## Checklist

1. Test rosso prima del fix: sì, vedi sopra.
2. Stringhe in entrambe le lingue: `builder.deitySkillChoice` in EN e IT.
3. Nomi inglesi nell'interfaccia italiana: le Lore nuove (Dueling, Hell, Espionage) passano dallo stesso percorso delle altre Lore concesse; da guardare col QA.
4. Slug e `_id`: provate Chierico e Campione con entrambi.
5. Livello: sotto il livello del talento niente, risalendo torna.
6. Righe inerti nel pannello situazionale: n.a.
7. Si salvano solo le scelte del giocatore.
8. Desktop e mobile: stesso dato; da guardare col QA.
9. Doppia applicazione: stirpe dello Stregone tolta dalle caselle del 1° (test).
10. Il report dice quello che fa il codice: sì.
11. Regola: sì, sopra.
12. Advisor: sì.
13. Estensione ad altri oggetti: B782 cambia il numero della casella in tutte le concessioni con due scelte.
14. Test dell'area: vedi sopra (esclusi `src/audit`).
15. Tutte le strade dello stesso dato: piano, finestra del talento, scheda.
16. Collisioni e doppioni: B782, B786.

## Terzo giro: Lore fisse e «esperto se lo eri già»

Richiesta del coordinatore. Registro: B789-B794. La regola è la frase della description di ogni Dedizione.

- **Lore ora addestrate**: Agente di Alkenstar (Malavita o Legge, a scelta), Leone Splendente (Mzali), Harrower (Predizione del Futuro), Sentinella di Lastwall (Non Morti), Guerriero Magico, Mutaforme Melmoso (Melme), Mantide Rossa (Assassini), Segnato dalle Rune (Thassilon), Allievo della Perfezione (Guerra). Sorella delle Erinni d'Oro e Hellbreaker: la Conoscenza Aggiuntiva concessa è già quella giusta.
- **«Addestrato, o esperto se lo eri già»**: corretti Lama del Leone, Leone Splendente, Guerriero Magico, Allievo della Perfezione (nuovo passo `@ownSkill`, sull'abilità scelta nel talento), Lastwall, Mutaforme, Damerino, Propagandista da Campo, Linguista, Mantide Rossa.
- **Caselle tolte**: le due vuote del Damerino (`errataSystem.ts`); le abilità a scelta che il talento non dà (Propagandista, Linguista, Maresciallo dello Scudo, Guerrigliero, Segnato dalle Rune).
- **Caselle del grado tolte** (decisione del coordinatore): Linguista («You become trained in Society; if you were already trained in Society, you instead become an expert»), Mantide Rossa («trained in Stealth and Assassin Lore; if you were already trained, you become an expert instead») e **Animal Actor** («trained in Nature and a Lore skill related to a particular type of animal; if you were already trained in either, you become an expert in that skill instead»). Nessun testo lascia scegliere.
- I test che volevano quelle caselle (`featPlanChoices.rankChoices`, `featSkillEffects`, `featChoiceDisplay`) **difendevano un comportamento sbagliato**: si poteva prendere «esperto» senza essere addestrati. Riscritti o tolti.
- Animal Actor (talento, non Dedizione, stesso difetto): ora ha anche la casella della Lore dell'animale, che mancava.
- Schede salvate con la casella: la vecchia scelta «1» / «2» si toglie al caricamento (`normalizeFeatEntries`); la santificazione della Mantide resta.
- `proficiencyRankOptionLabel` non ha più talenti del dato che la usino: lasciata dov'è (serve solo a non stampare numeri nudi).
- **Maresciallo**: scegliere Intimidire ora addestra (refuso del dato).
- **Danzatore Stellare**: se già esperto in Intrattenere, una scelta tra Natura e Conoscenza (Fate).
- Test: `dedizioniLoreFisse.test.ts` (34 rossi prima delle concessioni; il Maresciallo rosso prima dell'errata). Tre guardie leggono le Dedizioni dal testo del dato: ogni Lore nominata, ogni frase «già addestrato… esperto», ogni Conoscenza Aggiuntiva concessa.
- Fixture rigenerate: `Q33` (le due Lore di Hellbreaker), `FL8` (Conoscenza (Guerra)), `I8c` (Conoscenza (Non Morti)).

### Schede salvate (terzo giro)

- Le Lore fisse arrivano da sole; un'abilità già addestrata altrove diventa esperta.
- L'abilità scelta in una casella in più che il talento non dà (Propagandista, Linguista, Maresciallo dello Scudo, Guerrigliero, Segnato dalle Rune) non è più addestrata.
- Hellbreaker: le Conoscenze Aggiuntive già concesse restano com'erano (vuote o scelte dal giocatore) e restano modificabili finché non sono Devil o Hellknight; quelle fisse valgono per i talenti presi da ora.
- Sorella delle Erinni d'Oro: la Conoscenza Aggiuntiva vuota diventa Diavoli; una già scelta resta.

## Note per il deploy

**Shelyn** (decisione confermata dal coordinatore): i Chierici e i Campioni di Shelyn già salvati perdono le due abilità (Artigianato e Intrattenere) finché non ne scelgono una nel piano, nella casella «Abilità divina (scegline una)».

**Stregone**. Riguarda solo chi aveva usato la casella in più di «Addestramento abilità» che la Dedizione dello Stregone dava al 1° livello.

Riguarda anche **Hellbreaker** con la Dedizione già presa: le due Conoscenze Aggiuntive concesse restano come il giocatore le aveva lasciate (vuote o scelte a mano). Per avere quelle giuste basta scrivere «Devil» e «Hellknight» nelle loro caselle «Lore» (scritte giuste, le caselle spariscono), oppure togliere la Dedizione e riprenderla.

Riguarda anche chi aveva scelto un'abilità nelle caselle tolte (Linguista, Propagandista da Campo, Maresciallo dello Scudo, Guerrigliero, Segnato dalle Rune): l'abilità non è più addestrata, e il suo nome si toglie da sotto il talento al caricamento. La rimozione è senza ritorno (vale anche per le vecchie scelte del grado).

**Lore di un livello successivo** (B803): una sostitutiva salvata che valeva solo perché la stessa Lore arriva a un livello successivo non è più addestrata. La scelta resta salvata.

**Criterio unico** (B806, B810): una sostitutiva salvata che valeva solo grazie al grado dato da una Lore successiva, o la prima di due sostitutive per la stessa Lore dello stesso livello, non è più addestrata. La scelta resta salvata. Al contrario (B807, B808) alcune sostitutive salvate che la scheda ignorava ora valgono.

**Ordine nel livello** (B811, al posto di quello di B810): con due Dedizioni o concessioni dello stesso livello sulla stessa abilità il beneficio è uno solo. Cambiano le schede salvate che ne avevano due: per esempio Commander e Allievo della Perfezione al 2° danno Conoscenza (Guerra) addestrata (non più esperta) più la Conoscenza a scelta. La scelta salvata resta.

**Maresciallo**: chi aveva scelto «Intimidire, addestrato» non lo riceveva; ora sì, e la scelta salvata viene rinominata al caricamento.

- **Cosa vede** (Stregone): nella colonna del piano (su telefono in «Creazione»), al livello 1, la riga «Addestramento abilità» ha un conteggio oltre il massimo e la nota «Uno slot oltre il limite: togli un'abilità.» (due, se erano due). La finestra di addestramento mostra lo stesso avviso accanto a «Selezionate». Nessuna abilità viene cancellata: restano addestrate.
- **Come si risolve**: aprire la riga «Addestramento abilità», togliere un'abilità (quella scelta per la Dedizione), premere «Applica». Poi, sotto la Dedizione dello Stregone al suo livello, scegliere quell'abilità (o un'altra) nella casella «Abilità a tua scelta».

## Unione con la #768 (base `90933120b`)

- `recalcAbilitiesSkills.ts`: versione della #768, più `getBloodlineTrainedSkills(character, { classOnly: true })`.
- `featSkillGrantWalk.ts`: la riga di Shelyn senza `ctx.withIncreases`, che la #768 ha tolto.
- `featLevelReaders.audit.test.ts`: `featSkillEffects.ts` 3, `featSkillGrantWalk.ts` 4.
- `BUG-REGISTRO.md`: le righe della #768 e della #771 (B763-B772), poi le mie (B780-B795); conteggi di testa rifatti su tutte le righe (788); B771 chiuso.
- Unita poi anche la #771 (`7cea582a9`): confliggeva solo il registro.
- `featChoiceParsing.ts`: aggiunto lo spazio in «repeated && choiceIndex».
- **Evocatore, schede vecchie** (rilievo C2 del revisore su B771): `storedGrantPicks` legge per posizione la scelta di cui si era perso il nome.
- Test in `dedizioniGiaAddestrate.test.ts`: le due forme del piano (rosse prima) e quella della vecchia finestra dei talenti (posizioni nei nomi, `choices` spostato). La finestra di oggi non salva scelte.
- Non gestito: una scheda scritta a mano con nomi senza posizione (`grantPick_0`) e la tradizione nascosta; nessun codice dell'app la scrive.
- La vecchia scelta di grado si toglie al caricamento, senza ritorno.
- Audit non lanciati: `archetype-testmatrix` (B2, Linguista alza Società) e `sceltaTalenti` (Maresciallo ha ancora la sua scelta) restano validi a lettura.
- Il passo `byFlag.deity` di `getFeatChoiceTrainings` non si attiva (le due Dedizioni non hanno una scelta «divinità»): nessun doppio con le concessioni curate.
- Controlli sull'albero unito: 461 file di test a blocchi verdi, `tsc -b` pulito, lint 0 errori, `gameDataModuleScan` 2 verdi.

## Rilievi di Gemini sulla #772 (punta `f7258ecb5`)

| Rilievo | Esito | Prova |
| --- | --- | --- |
| 1. Stregone e posti del 1° | vero; `getSkillTrainingPicks` e la finestra contano solo la stirpe di classe | `skillTrainingSorcererDedication.dom.test.tsx` |
| 2. Lore concessa «già addestrata» | vero; per Hellknight, Lama del Leone e Aldori solo nell'ordine inverso a quello indicato (talento preso prima, Lore dopo): con la Lore presa prima la copia non viene concessa | `dedizioniLoreFisse.test.ts`, «la Lore presa a parte e la copia concessa dal talento» |
| 3. Hellbreaker, Lore riscrivibili | vero; bloccate solo quando valgono Devil o Hellknight, le schede con altro restano modificabili | stesso file, «portano la loro Lore» |
| 4. Dandy e caselle tolte | vero; aggiunto il Dandy (due caselle) e la pulizia dei nomi per le cinque caselle di abilità tolte | stesso file, «casella di abilità tolta» e «Dandy» |
| 5. Shelyn in Doppia Classe | vero | `classDeitySkill.test.ts` |

In più, trovato con le prove del 2: con Hellbreaker e una Lore già addestrata, scegliere la sostitutiva raddoppiava la copia «Hellknight» (B798).

- La copia di Conoscenza Aggiuntiva del talento non conta più come «già addestrata» (`loreSources.ts`), salvo se la stessa Lore arriva anche da altro: background, classe, un altro talento Conoscenza Aggiuntiva, apparizioni, un aumento di un livello precedente, un punto di Intelligenza.
- Contano come «altra fonte» anche la concessione curata di un altro talento, il retaggio, la giunzione del Cineta («Lore: X» vale «X Lore») e le regole di grado dei talenti: il passaggio livello per livello tiene il conto di ciò che ha dato (B802).
- Toglie dati salvati al caricamento, senza ritorno: le vecchie scelte di grado e i nomi delle caselle di abilità tolte (non addestravano più niente).

## Rilievi di Gemini su `c06bef1ce`

| Rilievo | Esito | Prova |
| --- | --- | --- |
| 1. Doppia Classe con la Dedizione dello Stregone | **non vero**: `secondClassSkills.ts` passa già `classOnly` (dal commit `77639693c`). Aggiunta la prova, che senza `classOnly` è rossa | `skillTrainingSorcererDedication.dom.test.tsx` |
| 2. Lore di un livello successivo | vero (B803). Con la Conoscenza Aggiuntiva in entrambi gli ordini; con l'Artiglio del Crepuscolo solo se preso prima del talento del 2° (nell'altro ordine non nasce una seconda copia). La scheda legge ora ogni concessione com'è al suo livello, senza le Lore dei talenti successivi | `dedizioniLoreFisse.test.ts`, «livello successivo» |
| 3. Talento senza `_id` | vero nel codice (B804); nessun talento dei dati di gioco ne è privo | stesso file, «senza _id» |

Revisione Claude su `c06bef1ce`:

- **B1** (bassa): lo stesso nodo del rilievo 2 (B803), corretto insieme; aggiunto il suo scenario (Lore spostata dal 1° al 4°). La scelta salvata resta scritta sotto il talento e torna a valere se la Lore torna sotto il livello del talento.
- **C1** (cosmetica, B805): dentro lo stesso livello i talenti con la Lore gratuita passano per ultimi, così contano tutte le altre concessioni del livello, come nel piano. Restano fuori le sole regole di grado dello stesso livello, applicate dopo le concessioni.

## Rilievi di Gemini su `9bdc2a4eb`

| Rilievo | Esito | Prova |
| --- | --- | --- |
| 1. Grado di una Lore gonfiato da una Conoscenza Aggiuntiva successiva (Officer's Expertise, al 12°) | vero (B806) | `dedizioniLoreFisse.test.ts`, «sopra Officer’s Expertise» |
| 2A. Stesso livello, fonte elencata dopo il talento | vero (B807) | stesso file, «Officer’s Expertise e Student of Perfection» (scheda del revisore), «elencata prima di Avowed Insight», «l’ordine delle voci» |
| 2B. Stesso livello, regola di grado | vero (B808) | stesso file, «Natural Skill su «Espionage»» |
| 3. Piano senza `rawId` | vero nel codice (B809) | stesso file, «il piano non toglie dalla base» |

**Un criterio solo per piano e scheda** (sostituisce i rimedi di B802, B803, B805): «già addestrato» si legge sulla scheda **senza il talento** (e senza ciò che concede), al livello del talento, prima dell'aumento di quel livello (dopo, per Magical Knowledge). La funzione è una, `characterWithoutEntry` (`recalcAbilitiesSkills.ts`): la usano il piano e il passaggio livello per livello. Per i picchi del retaggio vale la scheda al 1° senza talenti, come nel piano. Per non ricorrere all'infinito la scheda si ferma a due talenti tolti; costo misurato con 8 concessioni curate: ricalcolo 19 ms contro 12 senza.

**Due talenti dello stesso livello sulla stessa abilità** (B810, trovato scrivendo le prove): senza un'eccezione ciascuno vedrebbe l'altro e avrebbero entrambi la sostitutiva, un'abilità in più (il piano lo faceva già). Ora il primo in elenco non vede il secondo: la sostitutiva va al secondo.

Revisione Claude su `9bdc2a4eb` (0 alte, medie, basse):

- Sui punti 1 e 2A di Gemini il primo giudizio era opposto; riprodotti poi anche dal revisore (discussione con Gemini), con schede giocabili. Le stesse due schede sono ora prove.
- **C1** (cosmetica): una sostitutiva salvata che non vale più resta sotto il talento, attenuata e con la nota «non attiva» (EN «not active»), nella lista dei talenti.

## Rilievi di Gemini su `d17c4f002`

| Rilievo | Esito | Prova |
| --- | --- | --- |
| 1. Stesso livello: l'eccezione di B810 era troppo stretta | vero (B811), sia con «addestrato o esperto» sia con le abilità da una scelta | `dedizioniLoreFisse.test.ts`, «Commander e Student of Perfection», «Harrower e Witch» |
| 2. Limite di profondità | vero (B812) | stesso file, «catena Lama del Leone, Commander, Aldori» |
| 3. «Fishing Lore, non attiva» | vero (B813); il test controlla il testo intero | stesso file, «la lista dei talenti la dice intera» |
| 4. Picchi del retaggio giudicati sulla scheda al livello del personaggio | vero nel codice (B814); la scheda finale non cambia nei casi provati | stesso file, «Lorekeeper Shisk» |
| 5. Evocatore, sostitutiva non segnata | vero (B815) | stesso file, «Evocatore con eidolon non drago» |

**Ordine nel livello** (sostituisce l'eccezione di B810). I talenti dello stesso livello con una concessione curata si giudicano in un ordine fisso, e nessuno vede quelli dopo di lui: prima quelli con soli gradi fissi, poi quelli il cui grado dipende da quello che si ha («addestrato, o esperto se lo eri già»), per ultimi quelli che danno una scelta al posto («se già addestrato, un'altra abilità»); a parità, l'ordine dell'elenco. Talenti senza concessione curata, regole di grado, Conoscenze Aggiuntive e addestramenti si vedono sempre, come prima. L'ordine vale solo per le concessioni curate, non per le scelte di grado fatte con le regole proprie di un talento.

**Niente limite di profondità.** La scheda senza un talento si riusa fra i ricalcoli (vedi i rilievi su `33b542959`: solo per una build con gli stessi talenti). Piano e scheda fanno lo stesso calcolo. La causa comune di 1 e 2: la base di un talento dipendeva da chi la chiedeva (eccezione parziale tra pari livello, taglio a due livelli).

La revisione 772-d conferma i cinque punti (discussione con Gemini). La scheda legale del revisore per il punto 2 (Lama del Leone al 2°, Conoscenza Aggiuntiva al 4°, Commander al 6°, Aldori al 10°) è ora un test.

**Costo (C1, B816).** Tre modifiche: la scheda senza un talento si calcola solo per le concessioni che leggono un grado; quella prima del retaggio una volta sola, e solo se serve; il piano condivide le basi fra tutti i suoi ricalcoli. Prima (`d17c4f002`, in una copia temporanea) e dopo, stessa scheda e stesso PC, Guerriero 20 con Archetipo libero, mediane di due giri alternati:

| Concessioni curate | 4 | 10 | 20 |
| --- | --- | --- | --- |
| Abilità della scheda | 2 → 1 ms | 11-15 → 4-5 ms | 83-84 → 14-18 ms |
| Ricalcolo completo | 9-12 → 10 ms | 22-34 → 15 ms | 98-101 → 30 ms |
| Piano a freddo | 23-31 → 24-29 ms | 103-135 → 77-109 ms | 561-594 → 225-228 ms |

Contato: nella scheda una sola «scheda senza talento» per ogni concessione che legge un grado (prima una per ogni coppia), e nel piano le stesse, una volta per tutti i talenti. Il tempo cresce ancora più che in proporzione (ogni scheda senza un talento è essa stessa un ricalcolo delle abilità, e il piano fa un ricalcolo completo per talento), ma resta vicino a quello che il revisore misurava su `9bdc2a4eb` (con 20 concessioni 17 ms di ricalcolo e 224 ms di piano, con una sua scheda).

**Passata a coppie** (`concessioniCoppie.test.ts`): 165 coppie di concessioni curate che nominano la stessa abilità, allo stesso livello nei due ordini e a due livelli diversi, con le caselle riempite dal piano, poi togliendo uno dei due talenti. 547 caselle riempite e 215 scelte rimaste senza casella: piano e scheda concordano ovunque. Con l'ordine spento la passata dà 99 rilievi. Dura circa 40 secondi.

**Prova a caso** (temporanea, non nel repo): 1000 terne di concessioni, anche su abilità `@…`, a livelli e ordini casuali, su Guerriero, Doppia Classe Guerriero + Ladro e Lorekeeper Shisk; poi un talento tolto, la scheda abbassata al 3° e rialzata, e le scelte salvate solo per posizione (scheda vecchia). 3000 schede, 0 rilievi: ogni scelta con la casella conta, ogni scelta senza casella non cambia niente ed è segnata «non attiva», abbassare e rialzare ridà gli stessi gradi. La seconda scelta di Studi Doppi è esclusa: va all'eidolon e non si applica.

## Rilievi di Gemini su `33b542959`

Confermati dal revisore (772-e, «Discussione con Gemini»).

| Rilievo | Esito |
| --- | --- |
| Media (B817, regressione di `0805695d2`): la base di un talento **non curato** (Skill Training) tiene le concessioni del suo livello; calcolandola, il piano salvava per Harrower una base senza Skill Training e la riusava | corretto |
| Bassa, solo nel test: `concessioniCoppie` toglieva la Dedizione lasciando orfana la sua Conoscenza Aggiuntiva, e controllava solo «non addestrata» | corretto |

**Riproduzione.** Guerriero Goblin 5: Skill Training (Occultismo) e Dedizione dell'Arlecchino (Harrower, sostitutiva Acrobazia) al 2°, Bouncy Goblin (sostitutiva Furtività) al 5°. Due test rossi prima del fix: a Bouncy Goblin mancava la casella; con un secondo Skill Training al 4° la sua casella offriva Acrobazia. Il test chiede che piano (a memoria fredda e calda), lista e scheda concordino.

**Ipotesi** (scritte prima del fix, con la previsione di ognuna):

1. La mappa ha per chiave solo il talento, ma la scheda senza di lui dipende da chi la chiede: riusarla solo con gli stessi talenti fa passare i due test. **Confermata.**
2. La memoria del piano (`planRecalc`) conserva un ricalcolo sbagliato: con la 1 corretta, a memoria calda resterebbe diverso. Esclusa: caldo e freddo coincidono.
3. Togliere le concessioni del livello anche dalla base dei non curati: i test passerebbero, ma Skill Training offrirebbe abilità che la Dedizione dello stesso livello addestra. Scartata.

**Causa e rimedio.** La mappa aveva per chiave solo il talento. Ora una scheda già calcolata vale solo per una build con **gli stessi talenti** (`sameFeats`), chiunque la chieda; per ogni talento si tengono le versioni diverse. Scartati: condividere la mappa solo fra le basi dei talenti curati (lascia al chiamante la responsabilità di non sbagliare); togliere le concessioni del livello anche dalla base dei non curati (Skill Training offrirebbe abilità che la Dedizione dello stesso livello addestra).

**Ricerca di altre schede.**

- Nel repo, forma a tre talenti (`concessioniCoppie`): Skill Training, una concessione dello stesso livello sulla stessa abilità nei due ordini, un Skill Training dopo. Senza il rimedio dà 78 rilievi.
- Prova a caso temporanea: talenti con e senza concessione (Skill Training, Natural Skill, Dedizioni non curate), 4-6 per scheda, anche in Doppia Classe; poi livello abbassato e un talento tolto. 960 schede: piano con la mappa e senza **sempre uguale**, a memoria fredda e calda. Delle 894 scelte con la casella controllate (su tutte le schede) non ce n'è una che non conti, con queste esclusioni: la seconda di Studi Doppi (va all'eidolon); 38 con l'abilità addestrata anche senza quel talento (scelta a caso ripetuta, o resa doppia da una successiva a un livello più basso); 3 «riprese» da un altro talento dello stesso livello (Arcane Evolution «Natura» con l'Evocatore fatato: senza la scelta l'Evocatore addestra Natura, e la sua sostitutiva cade ed è segnata «non attiva»).

**Passata a coppie, più severa.** Il talento si toglie con «Svuota» dell'app (la copia condivisa passa all'altro, caso Lama del Leone + Artiglio del Crepuscolo con un test suo); nelle coppie passate ogni scelta con la casella deve alzare il grado dell'abilità (con scelte libere non vale sempre: vedi la terza esclusione della prova a caso); un test a parte chiede il grado esatto alle sei concessioni che promuovono. I controlli nuovi sono stati visti rossi con un guasto temporaneo (Sesto Pilastro che dà «addestrato»; la copia che non passa).

**Costo**, contro `33b542959` sullo stesso PC: invariato senza talenti non curati (20 concessioni: ricalcolo 31 → 33 ms, piano 203-258 → 213-233 ms). Con 20 concessioni e 10 Skill Training agli stessi livelli il piano calcola 29 schede invece di 19 (quelle che prima riusava a torto) e impiega 396 ms contro 348-500.

## Rilievi di Gemini su `30be9684d` (solo test)

Ognuno provato con un guasto temporaneo, prima e dopo la correzione. Codice di produzione invariato.

| Rilievo | Prova che è vero | Dopo |
| --- | --- | --- |
| Bassa: l'insieme `promoted` era di modulo (lo riempiva la passata a coppie), Golden League Xun non provava il ramo «già esperto», Officer's Expertise e Mastery solo una Lore non addestrata | con la casella di Rose Warden mai aperta, Xun che dà «addestrato» a chi è già esperto e le due Officer che danno sempre «addestrato»: file verde, 5 su 5 | ogni caso dichiara i passaggi di grado esatti (anche addestrato → esperto ed esperto → maestro), senza insieme condiviso; i quattro guasti, uno alla volta, sono rossi |
| Bassa: spy su `newSkillBaselines` senza `try/finally` | un test fallito lasciava lo stub attivo nel file eseguito dopo, nello stesso worker | `try/finally` nei tre punti; stesso guasto, il file dopo passa |
| Bassa: «memoria calda» fatta di due piani completi di fila | un guasto che scatta solo nell'anteprima di un talento: test verde | la memoria si scalda con le anteprime (`onlyEntryIndex`): con lo stesso guasto 87 rilievi |
| Cosmetica: «Lore Aggiuntiva» nel titolo | `feats.it.json`: «Conoscenza Aggiuntiva» | corretto nel titolo, in questo report e nel testo della PR |

## Rossi della CI su `f7258ecb5`

| Test | Causa e rimedio |
| --- | --- |
| `rollAtomEnglish` (`marshal-skill:…`) | le due condizioni venivano solo dal predicato scritto in `errataSystem.ts`. Ora l'errata corregge il valore dell'opzione («imtimidation» → «intimidation»), il predicato dei dati resta com'è e le scelte salvate col refuso si rinominano al caricamento. Niente da tradurre |
| `ruleFields`: `adjustName` 484 → 479, `ChoiceSet.priority` 11 → 10 | sono le cinque scelte del grado tolte in errata (Dandy due, Linguista, Mantide Rossa, Animal Actor): non ci sono più, non sono «ora lette» |
| `ruleFields`: «campo di sola presentazione» | stesso calo di `adjustName`: si risolve col numero giusto |
| `sceltaTalenti` 257 → 256 | è uscito `dandy-dedication`, che non ha più scelte (controllato rimettendo le regole grezze: è l'unico talento che cambia) |

## Da ricontrollare nel browser

Importa la fixture da Menu → «Importa da JSON». Ogni riga a 1440 e 375, in IT ed EN. Le caselle stanno nel **piano dei livelli**, rientrate sotto il talento (quella della classe sotto il livello 1): a 1440 la colonna a sinistra (se è nascosta, «Mostra piano»), a 375 la sezione «Creazione» (EN «Build»). Le abilità a 375 stanno nella sezione «Abilità».

1. **DD1** (`DD1-guerriero-dedizione-chierico-L2`): sulla scheda Religione **+6** e Intimidire **+4**, addestrate. Piano, Livello 2: nessuna casella «Abilità a tua scelta» sotto Dedizione del Chierico.
2. **DD2** (`DD2-campione-dedizione-chierico-L2`): piano, Livello 2: **due** caselle «Abilità a tua scelta» (EN «Skill of your choice»). Nessuna propone Religione, Intimidire o Atletica. Scegli Arcano nella prima: la seconda non lo propone più. Scegli Società nella seconda: Arcano **+4** e Società **+4**, addestrate.
3. **DD3** (`DD3-guerriero-dedizione-campione-shelyn-L2`): sulla scheda Religione **+5**, Artigianato **+0**, Intrattenere **+2**. Piano, Livello 2: **una** casella con le sole voci Artigianato e Intrattenere. Scegli Intrattenere: **+6** addestrato, Artigianato resta +0.
4. **DD4** (`DD4-chierico-shelyn-L1`): sulla scheda Religione **+5**, Artigianato **+0**, Intrattenere **+1** non addestrate. Piano, Livello 1: casella «Abilità divina (scegline una)» (EN «Divine skill (choose one)») con due voci. Scegli Intrattenere: **+4** addestrato. Cambia in Artigianato: Artigianato **+3**, Intrattenere torna **+1**.
5. **DD5** (`DD5-guerriero-dedizione-evocatore-L2`): sulla scheda Intimidire **+6**, Natura **+5**. Piano, Livello 2: **due** caselle «Abilità a tua scelta» sotto Dedizione dell'Evocatore. Scegli Arcano e Società: **+4** ciascuna, addestrate.
6. **DD6** (`DD6-guerriero-dedizione-druido-L2`): sulla scheda Natura **+6**, Atletica **+8** (già dal background). Piano, Livello 2: **una** casella «Abilità a tua scelta» sotto Dedizione del Druido (al posto di Atletica). Scegli Arcano: **+4** addestrato.

### Ricette del terzo giro (1440 e 375, IT ed EN)

7. **FL8** (`FL8-monaco-perfezione-L5`): tra le abilità c'è **Conoscenza (Guerra)** addestrata (EN Warfare Lore).
8. **I8c** (`I8c-leshy-sentinella-L4`): c'è **Conoscenza (Non Morti)** addestrata (EN Undead Lore).
9. **Q33** (`Q33-guerriero-hellbreaker-L10`): tra i talenti le due Conoscenze Aggiuntive dicono **Diavoli** e **Cavalieri Infernali**, senza caselle da compilare.

10. **Mantide, Linguista, Animal Actor** (scheda nuova, Guerriero): preso il talento, nessuna casella «grado»; l'abilità è addestrata (esperta se lo era già). Mantide: resta la casella della santificazione («Empio» / «Nessuna»). Animal Actor (talento di archetipo, livello 4): una casella per la Lore dell'animale.

11. **Hellbreaker** (scheda nuova, Guerriero 10): preso il talento, le due Conoscenze Aggiuntive dicono Diavoli e Cavalieri Infernali, senza caselle.
12. **Lama del Leone** (scheda nuova): preso il talento e poi «Conoscenza Aggiuntiva (Spionaggio)» al 1°, sotto Dedizione compare la casella della Conoscenza a scelta; tolta quella del 1°, casella e Conoscenza scelta spariscono.
13. **Stregone** (scheda nuova, Guerriero): Intimidire e Occultismo al 1°, Dedizione dello Stregone (Aberrante) al 2°: le due restano scelte nella finestra di addestramento e «Applica» non le toglie.

14. **Maresciallo** (scheda nuova, Guerriero 2): Dedizione del Maresciallo con «Intimidire, addestrato»: Intimidire risulta addestrato.
15. **Lore da un'altra fonte** (Ladro 2, retaggio con la Conoscenza a scelta): presa la Lama del Leone, scegliere «Spionaggio» nel retaggio: sotto la Dedizione compare la casella della Conoscenza a scelta, e la scelta conta.
16. **Lore di un livello successivo** (Ladro 4): Lama del Leone al 2°, poi «Conoscenza Aggiuntiva (Spionaggio)» al 4°: sotto la Dedizione al 2° non compare nessuna casella.

17. **Sostitutiva non attiva** (Ladro 4): Lama del Leone al 2° con «Conoscenza Aggiuntiva (Spionaggio)» al 2°, scegliere una Conoscenza nella casella sotto la Dedizione; poi togliere la Conoscenza Aggiuntiva. Nella scheda dei talenti la Conoscenza scelta resta tra parentesi, attenuata, con «non attiva».

18. **Stesso livello** (Guerriero 12, Archetipo Gratuito acceso): Dedizione del Comandante al 2°; al 12° Competenza dell'Ufficiale (Officer's Expertise, casella di classe) e Dedizione dell'Allievo della Perfezione (casella dell'archetipo gratuito), prima in un ordine e poi nell'altro. In entrambi: sotto Officer's Expertise c'è la casella della Conoscenza a scelta, e la Conoscenza scelta risulta addestrata.
19. **Due talenti sulla stessa Lore** (Ladro 4, Archetipo Gratuito acceso): Dedizione della Lama del Leone e Dedizione Artiglio del Crepuscolo al 4° (l'app segnala il prerequisito mancante): una sola casella di Conoscenza a scelta, sotto il secondo preso.

20. **Ordine nel livello** (Guerriero 2, Archetipo Gratuito acceso): Dedizione del Comandante e Dedizione dell'Allievo della Perfezione al 2°, in un ordine e poi nell'altro. In entrambi: Conoscenza (Guerra) addestrata (non esperta) e, sotto il Comandante, la casella della Conoscenza a scelta.

Il rilievo 5 (Evocatore, sostitutiva salvata senza la tradizione nascosta) non ha una ricetta a mano: è coperto dal test.

## Non verificato

- Browser e layout.
- Audit, suite completa, `test:isolated`, `test:guardie`, build: CI.

## Decisioni

- **Shelyn**: nessuna abilità finché non si sceglie, per classe e Dedizioni. Le schede di Chierico o Campione con Shelyn già salvate perdono le due abilità finché non scelgono nel piano.
- **Shelyn con Religione già addestrata** (Dedizione): la scelta che la rimpiazza propone anche Artigianato e Intrattenere.
- **Divinità che ha Religione** (Turvu, Sangpotshi, Vavaalrav): Religione più un'abilità a scelta. **Senza divinità**: solo Religione.
- **Stregone**: una scheda salvata con la vecchia casella in più al 1° la vede ora «oltre il limite»: l'abilità resta addestrata, si toglie e si sceglie sotto il talento.
- **Aldori, Cavaliere Infernale, Lama del Leone**: su una scheda salvata la Conoscenza Aggiuntiva già scelta resta, e in più arriva la Lore fissa.
- **Cavaliere Infernale**: Intimidire diventa esperto se già addestrato, come dice il testo.
- **Pure Legion Enforcer** escluso dalla guardia: la scelta c'è solo se si è già esperti in entrambe.
- **Due talenti dello stesso livello sulla stessa abilità** (B810, B811, scelta rovesciabile): un beneficio solo, secondo l'ordine nel livello (vedi i rilievi su `d17c4f002`). Commander più Allievo della Perfezione finisce con Conoscenza (Guerra) addestrata e la Conoscenza a scelta, non esperta: è la lettura che dà un'abilità in più invece del grado in più. Due Dedizioni allo stesso livello sono una scheda che le regole non permettono; il caso arriva con Archetipo Gratuito e il prerequisito ignorato, o con un talento non Dedizione.
- **Scelta non attiva** (C1): schema nuovo, solo nella lista dei talenti (nel piano la casella non c'è più). Il piano ha per altri casi `stalePick` (nota sotto la casella), che la lista dei talenti non mostra.
- **Costo**: vedi C1 sopra. La condivisione non cambia nessun grado né nessuna casella (`giaAddestratoPianoScheda.test.ts`, anche sulle due catene).

## Visto di passaggio (non corretto)

- Guerrigliero, Maresciallo, Ammaliatore: la casella propria della Dedizione elenca insieme le voci «addestrato» ed «esperto» (doppioni per chi è già addestrato); scegliendo quella giusta il grado è corretto.
- Bandito (racket Avenger) con Shelyn: prende sempre Artigianato.
- Chierico/Campione di classe con l'abilità divina già addestrata: nessuna abilità in sostituzione.
- Il prerequisito «master in Religion or your deity's divine skill» (Mortal Herald) accetta una qualsiasi delle due abilità di Shelyn, anche quella non scelta (non addestra niente). Le schede della divinità (finestra del Chierico, elenco divinità) le mostrano entrambe, come dato.
- Narratore del Falò: la scelta al posto di Religione propone ancora Sopravvivenza.
- Con tutte le abilità addestrate le caselle «a scelta» propongono solo «Lore» (la categoria).
- Una Conoscenza scritta in `manualSkillTraining` non risulta addestrata (il ricalcolo cerca il nome tra le abilità già presenti). Non è raggiungibile dall'interfaccia: finestra di addestramento e caselle del piano escludono le Conoscenze, e nessun import scrive quel campo; solo un JSON modificato a mano.

## Advisor

Quattro consultazioni: prima del primo giro, prima di chiuderlo, prima delle correzioni del secondo e prima di pubblicarlo.
