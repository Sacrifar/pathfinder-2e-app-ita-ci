# Competenza senza livello, correttivo 4b

## Esito

Completato sul ramo `claude/codex-senza-livello-2`, base `380f92410`. Nessun commit, push o PR.

## File e comportamento

GM Core p. 85, righe 4463–4466 e decisione del 23/12. Si elimina la componente di livello della competenza. Il minimo resta 0. Player Core p. 264 per le soglie di Improvvisazione. Descrizioni Foundry lette per intero. Numeri al 10°, attributo +0, variante attiva, nella forma **non addestrato / addestrato**. Prove in `sheetStats.proficiency.test.ts`.

| Voce e frase pertinente | Applicazione e prima → dopo |
|---|---|
| Untrained Improvisation, «equal to your level –2 … your level –1 at 5th level and your full level at 7th level» | Sì. 10/2 → 0/2. Al 3° e 5° da 1 e 4 a 0. |
| Eclectic Skill, «Your proficiency bonus to untrained skill checks is equal to your level» | Sì. 10/2 → 0/2. Resta «You can attempt any skill check that normally requires you to be trained». |
| Pathfinder Agent Dedication, «When using a skill untrained, your proficiency bonus is equal to your level instead of 0» | Sì. 10/12 → 0/2. A variante spenta il ladro con Des +5 torna da +27/+33 a +17/+23 in Furtività addestrata/leggendaria. |
| Theatrical Mutagen, Lesser / Moderate / Greater / Major, «If you're untrained in any of these skills, your proficiency bonus is equal to your level instead of +0» | Sì. 11/11 → 1/3, 12/12 → 2/4, 13/13 → 3/5, 14/14 → 4/6. Con +4 d'oggetto i quattro gradi addestrati danno 6/8/10/12. |
| Follow the Expert, «add your level as a proficiency bonus … even if you're untrained» | Sì. Con alleato esperto 12/12 → 2/4. Resta il +2 di circostanza, come il +3/+4 degli altri gradi. |
| Learn by Watching, «you add 2 + your level as your proficiency bonus if you're untrained» | L'app applicava l'addestramento iniziale e il Segui l'Esperto ordinario. Nello stesso effetto con variante e alleato esperto 12/12 → 4/4. Il +2 fisso non dà un grado. A variante spenta manca già il +2 speciale, lasciato invariato come richiesto. |
| Tales of the Road, «a +2 circumstance bonus … with your level as your proficiency bonus even if you're untrained» | Sì. Sul tiro di Sapienza la spunta di competenza +10 → assente. Resta la spunta +2 per entrambi. |
| Warrior's Training Ring, «add your level to your attack rolls with all weapons with which you are untrained» | Sì. +10 → +10 condizionato all'arma non addestrata. Il testo parla del tiro, benché Foundry usi il tipo proficiency. |
| Keen Recollection, «proficiency bonus to untrained skill checks to Recall Knowledge» | Sì. Spunta già assente con variante. |
| Shadows in the Moonlight, «count as Following the Expert» | Sì. Competenza già 0 con variante. Con la dedica sparisce il doppione anche con regole normali (`tacticOffers.test.ts`). |
| Trick Magic Item, «use your level as your proficiency bonus» | Già corretto in 4a. Con variante 0 → 0, da maestro +2 e da leggendario +4. |

**Senza applicazione del livello come competenza** (nessun contributo prima o dopo). Assume a Role, Fake It Till You Make It, Look-Me-Not, Bloodhound Mask (tre gradi), Chronicler Wayfinder, Halfling Ingenuity, Remember Your Training, Watch and Learn, Pulse of Civilization, Foolproof Instructions, Beginner's Luck, The Everfull Moon e Martial Experience. Thicket of Knives, Mimic Undead e Tteokguk hanno JSON di effetto fuori dalla libreria attiva. Anche Threefold Aspect resta testo. Friendform, Honeyed Words, Humanoid Form, Illusory Disguise, Summoner's Visage e Bloc Tactics parlano di aggiungere il livello alla prova senza chiamarlo competenza. Nessuna estensione. Tricksterbane Oath usa la competenza dell'arma, il mezzo livello riguarda il rango.

**Causa e correzione.** `recalcModifiers` trattava la dedica come circostanza universale. `skillProficiency` confronta le alternative una volta per scheda e spunte. `initiativeSkill` parte dal totale. `recalcEffects` ed `effectDescribe` condividono il valore degli effetti, `situationalEffects` scarta la regola a zero prima di creare righe. `SpellsPanel` sottraeva il livello reale anche quando escluso. Ora usa `proficiencyLevel`, come famiglio e impulsi. Al 20° il Mago leggendario mostra Comp +8 e Liv. +0 anziché −12 e +20. Totale invariato.

Altri lettori controllati: `CombatColumn`, `MobileCharacterSheet`, `SkillActionsModal`, `optionalRollStore`, `printSheet`, `defenseDCs`, `gmSessionCharacter`, `spellStats`, `buildSpellRollData`, `GlobalDiceDisplay` e `printSpells`. Pannello Incantesimi comune a desktop e telefono.

## Test visti rossi prima del fix

- `sheetStats.proficiency.test.ts`, 21 rossi su 22, inclusi i valori della tabella, le soglie e il cumulo. Anello già verde. Poi due rossi aggiuntivi con la dedica, Tales of the Road e Ombre in `tacticOffers.test.ts`.
- `SpellsPanel.secondaryClass.dom.test.tsx` sul dettaglio del Mago al 20°.
- Nel riesame, due rossi di `qaFixtures` per il tipo salvato in Q19b e un rosso per due righe +2 nell'anteprima di Learn by Watching su abilità già addestrata. Aggiornato solo il tipo nella fixture e filtrata la competenza superflua anche in anteprima.
- `tsc -b` TS2554 in `proficiencyTicks` dopo aver reso obbligatorio il parametro. La guardia ha rifiutato tre chiamate di prova con undefined e false anche con alias e parentesi. Rimossa la sonda. Lista delle eccezioni vuota.

## Comandi eseguiti

- Confronto prima/dopo con sonda Vitest rimossa. Identici tutti i 1.018 valori numerici di stampa, sessione GM, statistiche magiche, buff e spunte al 10° senza variante per Bardo, Mago, Ranger, Stregone, Guerriero, Ladro e Alchimista.
- test:guardie: non eseguito per brief.
- Audit mirati (`vitest.audit.config.ts`) K9 Stats, Spells, Impulses e Minions, formule e general, 41 prove verdi. `importCycles.test.ts` verde.
- Banco (`vitest.cert.config.ts`, un fork, parte 56 su 57, `bard-20` livelli 1–20), 6.357 confronti sui numeri e 41.069 sulle situazioni, zero scarti. Come in 4a mancano 3 attesi sui numeri e 45 sulle situazioni. Nessuna eccezione aggiunta.
- Contratto K7 sullo stesso PG, 80 armature e 120 confronti d'attacco senza errori.
- Vitest mirato, al massimo due fork, 37 file e 4.749 prove superate al netto delle ripetizioni, 32 salti condizionali delle fixture. In `CombatColumn.conoscenzaMutageno.dom.test.tsx` la riga Esibizione mostra +6, tira `1d20+6` e stampa +6 con e senza `phoneSkills`. Provata anche la spunta già armata di Tales of the Road al cambio di variante.
- `npx.cmd tsc -b`, ESLint sui TS/TSX modificati e nuovi, `git diff --check` verdi.

## Checklist

1. Rosso prima della correzione, sì per i difetti della tabella. Verifiche aggiuntive di sequenza e DOM durante il riesame.
2. Stringhe bilingui, n.a. Nessun testo nuovo.
3. Nomi italiani, sì. Conservate le traduzioni esistenti.
4. Slug e ID, sì per i talenti interessati.
5. Livello, sì. Soglie 3–7 e dedica al 10° con discesa al 1° e ritorno.
6. Spunte, sì. Tales of the Road mantiene la circostanza.
7. Inventario, n.a.
8. Desktop e telefono, sì nell'audit K9.
9. Cumulo, sì. Dedica, Improvvisazione, Eclectic Skill, mutageno, Segui l’Esperto, Ombre, aiuto e Sapienza.
10. Riscontro sul diff, sì. La fixture Q19b conserva la dedica col tipo interno cumulabile `penalty` usato anche da Improvvisazione, escluso dalle circostanze. Il segno resta positivo.
11. Manuale e testi, sì. Nessuna durata o grado di successo modificati.
12. Giro di critica, sì. Verificati cambio della variante, riapertura e spunte già accese.
13. Estensioni, sì. Voci e descrizioni nella tabella.
14. Test di area mirati, senza suite completa.
15. Lettori, sì. Elenco sopra.
16. Collisioni, sì. Competenza e circostanza della stessa fonte restano distinte.

## Da ricontrollare nel browser

Nessuna modifica di layout. Test in DOM simulato.

## Non verificato

Niente browser reale, build, suite completa, CI o giro intero del banco. `check:delegato` imposta tre fork. Per rispettare il tetto di due, controlli mirati eseguiti direttamente.

## Decisioni richieste

Nessuna.

## Candidato strumento

Confrontare per ogni spunta di competenza il tiro prima e dopo l'aggiunta di una fonte permanente dello stesso bonus.
