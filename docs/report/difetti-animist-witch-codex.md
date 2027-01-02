# Difetti di Animista e Strega

## Esito

Ramo `claude/codex-difetti-animist-witch`, senza commit. Corretti gli otto medi e sei minori. X2 è già risolto da B2140 sulla base. Per A9, A10, A11 e W5 vedere [seguiti](seguiti-in-attesa.md). Riferimento del banco in `b7e0384e9:docs/report/banco-animist-witch.md`. Letti i testi completi Foundry e i passi dei manuali disponibili. WoI indica War of Immortals, PC Player Core.

## File e comportamento

- B2150 · A1. WoI p. 22, Circle of Spirits, «whichever is higher (maximum 3)». In `focusCalculator.ts` i legami attivi distinti danno il minimo sul totale. Il Liturgista con due legami ha 2 punti, con tre ne ha 3. Vale anche per il talento scelto.
- B2151 · A2. WoI pp. 15–17, Medium, «You can select two of your attuned apparitions to be your primary apparitions». Terza e Quarta Apparizione aumentano la riserva («increases by 1»). Dal 9° due vascelli distinti più l'aumento del 7°, tetto 3. `character.ts`, `classAbilityProgressions.ts`, `animistApparitions.ts`, `animistApparitionCasting.ts` e `AnimistModal.tsx` condividono la scelta. Senza seconda salvata uso il primo altro legame attivo. Cambiare la prima lascia ferma la seconda. La bozza con legami modificati si conferma con Salva. Scendere sotto soglia sospende il secondo vascello.
- B2152 · A3. WoI p. 21, Embodiment of Battle, «your proficiency with martial weapons is equal to your proficiency with simple weapons», «–2 status penalty to your spell attack modifiers and your spell DCs». In `animistEffects.ts`, `situationalEffects.ts`, `situationalDuration.ts`, `recalcModifiers.ts` e `recalcDefenses.ts` una sola spunta per il Testimone primario. Finché mantenuto, massimo un minuto, competenza almeno pari alle semplici e bonus di status a Colpi e danni +1/+2/+3 ai gradi 1/4/7. Spegnere al termine del mantenimento. Colpo Reattivo era già presente.
- B2153 · A4. WoI p. 15, «deal an additional 2 points of spirit damage», «resistance equal to half your level against all physical damage», «weakness equal to your level to spirit damage». Dal 17° `classFeatureStrikes.ts` e difese usano la spunta esistente di Cedere il Controllo, fino all'inizio del prossimo turno. Metà arrotondata per difetto. Il +4 ai TS resta distinto.
- B2154 · A5. WoI p. 22 e PC p. 409. «whenever you cast or Sustain», «status bonus to the spell's damage equal to the spell's rank», «initial amount of healing received». `buildSpellRollData.ts` offre una spunta ai danni da energia di apparizione o vascello, dedotto il bonus di status già incluso. Per le cure iniziali con vitalità o vuoto conta anche la lista ordinaria. Nessuna spunta globale.
- B2155 · W1. WoI p. 62, «Instead of your patron's lesson». In `featurePlanChoices.ts` archetipo distinto dal patrono. `characterSelections.ts` conserva il patrono, `witchPatron.ts` e `WitchModal.tsx` ne usano tradizione, abilità e capacità del famiglio con la lezione del Siniscalco. La specializzazione interna resta quella della Dedizione automatica. Sul vecchio Siniscalco senza patrono scelto conservo la tradizione occulta finché il giocatore risponde. Tornando a Nessuno si recupera la lezione ordinaria.
- B2156 · W2. WoI p. 62, «one common 1st-rank spell of your choice from your spell list». PC pp. 184–185 e Howl of the Wild p. 61, «Your familiar learns your choice of». `witchSpells.ts` e il piano offrono la scelta per Siniscalco, Wilding Steward, Ripple in the Deep e Lesson of Elements. Risposte salvate per fonte, convalida al ricalcolo, lezione al livello di acquisto anche fuori lista. **Rettifica del banco**. PC e [Archives of Nethys, Lesson of Elements](https://2e.aonprd.com/Lessons.aspx) danno Gust of Wind, mentre il JSON propone Air Bubble. Applicata Folata di Vento in `witchLessons.ts`, `errataSystem.ts` e `classFeatureDescriptionsIt/witch.ts`.
- B2157 · W3. PC pp. 275–276 per i tratti. `grantedUnarmedStrikes.ts` applica ai soli capelli Hexed Locks (AP 166, «Your hair unarmed attack gains the reach trait») e Demon's Hair (AP 168, «increases by one step», «it instead gains the sweep trait»). Portata, versatile tagliente e falciante se la portata c'era già. Deadly Hair continua a dare il d6 prima dell'aumento. Per i due AP mancano i volumi locali, usati i JSON integrali e per il secondo anche [il riscontro esterno](https://pathfindersheets.com/library/feats/demon-s-hair). Perimetro del rilievo limitato al Colpo.
- B2158 · A6. WoI pp. 15 e 22. «an imprecise sense», «becomes a precise sense». `recalcMovementSenses.ts` e traduzioni IT/EN mostrano la vista entro 9 m, precisa solo per Veggente dal 17°.
- B2159 · A7. WoI pp. 14–15, «Dual Invocation (9th)» e «Invocation of Synchronization (17th)» sono del Medium. Ogni carta della finestra legge le sue invocazioni.
- B2160 · A8. WoI p. 27, «Forest Lore or Ocean Lore». Il repertorio richiede almeno una di queste Sapienze da un legame attivo e aggiunge Forma di Mostruosità al grado 8 una sola volta.
- B2164 · A12. WoI pp. 14, 22 e 24, «Animistic Practice», «You are in Channeler's Stance». In finestra e `feats.it.json` uniformati Pratica animistica e Posizione dell'Incanalatore.
- B2165 · W4. Howl of the Wild p. 63, «on the second Strike». `ownStrikeTickFeats.ts` lascia la sola spunta sul tiro per il secondo Colpo consecutivo di unghie a segno sullo stesso nemico.
- B2167 · X1. PC p. 189, Stitching Strike e Shed Spirit, «At 9th level, and every 2 levels thereafter». `pf2eAnnotationParser.ts` riconosce la formula annidata già valutabile dal motore e restituisce 18d6 al 20° in entrambe le lingue.
- X2. In IT ed EN le quattro reazioni hanno già innesco ed effetto distinti con B2140. Aggiunto solo il controllo di regressione.

Altri lettori controllati: piano condiviso, finestre di classe, concessioni di talenti e Dedizioni, riserva e vascelli, SpellsPanel e ArchetypeSpellEntry fino ai dati del tiro, getStrikeLine, difese e sensi ricalcolati, modificatori situazionali, preparazione dei salvataggi, getCharacterActions e getPrintActions. Nessun CSS toccato. I pulsanti riusano le classi esistenti della finestra.

## Test visti rossi prima del fix

- `src/utils/animistWitch.banco.test.ts` › A1 Cerchio, A2 Medium salvato, A3 vascello e CD, A4 Sincronizzazione, A5 spunte, W1 Siniscalco e ritorno alla lezione, W2 libro dei tre patroni/archetipo, Lezione degli Elementi e livello dello slot, W3 capelli, A6 vista, A8 grado, A12 requisito, W4 spunta e X1 azioni. Prima della correzione di A5 ripetuto il rosso con lo slug effettivo con apostrofo.
- `src/components/desktop/AnimistModal.primaria.dom.test.tsx` › A2 seconda primaria e cambio della prima, A7 quattro carte, A12 Pratica animistica.
- X2, riapertura delle fixture e confronto tra classi sono controlli di conservazione. X2 era già verde. W5 riprodotto rosso in prova temporanea, nessuna modifica al test esistente.
- `src/utils/qaFixtures.test.ts` › QID-08-animista-L10 e variante -slug, quattro rossi sul confronto della scheda e sul ricalcolo dopo A6. Allineati soltanto `senses` e `senseDetails` nei due JSON già esistenti, con lo stesso talento e senza modificare la specifica.

## Comandi eseguiti

Vitest diretto con `run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`, un comando alla volta. Verdi i 307 test su 14 file di Animista, Strega, piano, Dedizioni, riserva e famiglio. Verdi `src/audit/featSlugOnly.audit.test.ts` (4), `src/data/i18n/` con `src/certificazione/dati/etichette.test.ts` e `src/certificazione/banco/piano.test.ts` (774), più `src/data/i18n/index.test.ts` con configurazione isolata (2). Diagnostica sintattica e semantica TypeScript con tsconfig del progetto su 34 file cambiati, JSON e fixture compresi, zero errori. `git diff --check` pulito.

Dopo il riesame del piano altri 470 test verdi sui quattro file `bugRegistryAreas.test.ts`, `printActions.test.ts`, `printCompanions.test.ts` e `piano.test.ts`. Le prove dell’audit mirato sono state eseguite separatamente con configurazione audit.

`npm run check:delegato -- --base HEAD --no-tsc --allow "<38 file del lotto>"` senza audit, con limite di due fork e cache disattivata anche nei sottoprocessi Vitest. Dopo l’allineamento dei due QID-08, fixture QA verdi, 33 file di test verdi, ESLint su 29 file senza errori o nuovi avvisi (uno preesistente). Nessuna prova del banco o dell’emulatore segnalata come esclusa dal comando. Riga finale `ESITO: VERDE`.

test:guardie: non eseguito. Il brief limita le prove locali ai controlli mirati. Nessuna suite completa, build, tsc -b, audit intero o giro del banco.

## Checklist

1. Sì, rosso prima delle correzioni. Controlli di conservazione distinti sopra.
2. Sì, chiavi IT/EN in `src/i18n/it.ts` e `en.ts`, verifiche del catalogo verdi.
3. Parziale, verificati testi del DOM e della stampa. Resta il controllo visivo.
4. Parziale, entrambe le forme per Cerchio, posizione e capelli. Altri lettori esistenti coperti senza matrice completa.
5. Sì, soglie, discesa, risalita e riapertura.
6. Sì, spunte dei vascelli e del Medium con effetti sui numeri. Unghie solo sul tiro.
7. Sì, dati derivati ricostruiti, inventario invariato.
8. No, browser da fare alle due larghezze.
9. Sì, una riga di pannello per effetto, una spunta unghie e nessun doppione nel repertorio.
10. Sì, conteggi e limiti esplicitati.
11. Parziale, fonti sopra. Mancano i due AP locali e la prova a tavolo di durata e cumuli.
12. Sì, il riesame ha trovato la seconda implicita che cambiava, l'archetipo ancora nel patrono e la domanda al livello minimo. Corretti dopo il rosso.
13. N.a., nessun ampliamento a oggetti estranei al banco.
14. Parziale, test mirati e adiacenti, esclusi i controlli pesanti.
15. Parziale, lettori sopra. Restano le prove grafiche e il tiro interattivo.
16. Sì, scelte per fonte, primarie distinte e cambio di lezione. Confronto prima e dopo su Guerriero, Mago e Bardo al 12° con entrambe le Dedizioni. Invariati rispettivamente focus 0/0/1, tradizioni divina/arcana/arcana, repertorio vuoto, limite del famiglio 2, Pugno e voce arcana di Dedizione.

## Da ricontrollare nel browser

Importare separatamente i due JSON da `scripts/qa/fixtures/animist-witch/`. Ripetere a 1440 e 375 px in IT ed EN, ricaricando la fixture prima di ogni percorso.

1. `medium.json` → Animista → Apparizioni. Al 20° Testimone di Antiche Battaglie e Custode di Pietra e Fuoco hanno il distintivo. Su Artefice nel Caveau premere «Imposta come seconda primaria». In Panoramica e Incantesimi di focalizzazione verificare Incarnazione della Battaglia e Officina Itinerante con 3 punti. Passare all'8° e poi al 20°, chiudere e riaprire. Si torna alla coppia Testimone e Artefice. Modificare i legami, scegliere una primaria, annullare e verificare la coppia precedente.
2. Stessa scheda → Pratica animistica. Solo il Medium mostra Duale e Sincronizzazione. In Creazione al livello 1 scegliere Liturgista, verificare 2 punti al 1° e 3 al 7°. Con Veggente controllare nei sensi 9 m imprecisi al 16° e precisi al 17°. Verificare anche la dicitura del requisito di Protezione Incanalata nel catalogo.
3. Al 20° → pannello situazionale → Incarnazione della Battaglia. CD 44 → 42, Pugno +29 1d4+7 → +32 1d4+10, Spada lunga +5 1d8+5 → +32 1d8+10. Spegnere e verificare il ritorno. Accendere solo Cedere il Controllo. Controllare +2 da spirito, resistenza fisica 10 e debolezza allo spirito 20. Al 16° spariscono.
4. Incantesimi delle apparizioni → Palla di Fuoco di grado 3 → dadi. Spuntare Posizione dell'Incanalatore, +3 ai danni. Chiudere e aprire Guarire preparato di grado 1, +1 solo alla cura. Tornare alle apparizioni e aggiungere Cacciatore tra i Rami Oscuri, salvare. Forma di Mostruosità compare una volta al grado 8 e scompare togliendo il legame.
5. `siniscalco.json` → Creazione → livello 1 → Patrono → Attendente Selvatico. Scegliere Guarire come Incantesimo del famiglio. Verificare tradizione primeva, Natura, Manifestare la Volontà e capacità del patrono nella finestra della classe. Al livello 4 scegliere Respirare Fuoco per la Lezione degli Elementi. Scendere al 1°, tornare al 20° e riaprire la scheda. Ritrovare entrambe le risposte, Paura preparata, Mimì e una sola Dedizione.
6. Nella stessa scheda mettere Archetipi di classe su Nessuno. Scegliere a turno Evoca Animale ed Evoca Piante e Funghi, poi cambiare patrono in Ondulazione nelle Profondità e provare Colori Frastornanti e Unto. Controllare nel libro il cambio della sola concessione e la permanenza di Paura.
7. Colpi → Capelli al 20°, +29, 1d6+7, 3 m, versatile tagliente e falciante. Al 7° torna la portata base. Al 20° aprire il tiro delle unghie e verificare una sola opzione +10, assente nel pannello situazionale.
8. Per la stampa fare due prove distinte al 20° con `siniscalco.json`. Scegliere Attendente Selvatico e inserire Famiglio Cucito nello spazio libero del 14°. In anteprima Stitching Strike deve indicare 18d6. Ricaricare la fixture, scegliere La Filatrice e inserire Famiglio Spirituale (Fattucchiere) al 14°. Controllare 18d6 per Shed Spirit. Sull'Animista leggere Cedere il Controllo, con il solo inizio del turno nell'innesco e il resto nel corpo.

## Non verificato

Browser, impaginazione, scadenze in una partita, combinazioni con tutte le altre fonti di bonus e personaggi a doppia classe. Nessuna modifica alle parti non segnalate dei talenti dei capelli (azioni aggiuntive e consegna di fatture). Nessun volume locale AP 166/168.

## Decisioni richieste

B2166 · W5. Autorizzazione a integrare l'aspettativa esatta di `printCompanions.test.ts` per Mimì con la capacità fissa del patrono. La prova attuale ammette solo Volante e Fiuto.
