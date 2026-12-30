# Difetti dello Stregone
## Esito
Ramo `claude/codex-difetti-stregone`, nessun commit. Casi del [banco](banco-barbaro-stregone-codex.md) a 396000114.
## File e comportamento
- B1900 · n. 5. Player Core 2 pp. 147, 149, 157, #168 e JSON Fenice «4th: Cleanse Affliction», Greater Crossblooded Evolution «heightened to the highest rank of spells you can cast». `sorcererCrossblood` deriva i gradi senza scrivere nelle scelte. `spellHeightening` e `signatureSpellRules` tengono anche il grado appreso manualmente. `spellListData` conta il trucchetto secondario a parte. Il 10° può ospitare il dono, che non concede slot.
- B1901 · n. 6. [War of Immortals p. 61 con errata](https://2e.aonprd.com/Archetypes.aspx?ID=283), PC2 righe 10673–76. Exultant «by 1 for each spell rank», Rising «a spell slot of a new rank». `dedicationSpellcasting` aggiunge uno slot per grado al solo Bloodrager maestro, `spellListData` conserva un posto per grado. Gli altri 10 JSON con «spell slots you gain from» escludono i due gradi superiori (7 Breadth di classe, Frozen Breadth, Prolific Prophet Spellcasting e Vernai Training). Nessuna modifica a Ira, istinti o attacchi.
- B1902 · n. 7. PC2 pp. 149–153, Bloodline Spells «a bloodline spell using a Focus Point or a sorcerous gift spell using a spell slot». `buildSpellRollData` filtra entrambe le spunte per fonte e usa il grado di lancio, anche dopo la spesa dell’ultimo punto. Le 6 linee con danno su 18 sono Aesir, Diabolica, Elementale, Fenice, Psicopompo e Non Morta. Nessuna seconda spunta nel pannello.
- B1903 · n. 11. [PC2 pp. 153–154](https://2e.aonprd.com/Feats.aspx?ID=6096), Occult Evolution «add it to your spell repertoire». `spellListData` conta il prestito solo se concesso e distinto da un dono. La scelta salvata resta nel piano.
- B1904 · n. 10. PC2 pp. 153–154. Arcane, Divine, Occult e Primal Evolution richiedono «bloodline that grants … spells» ([refuso Occult](https://2e.aonprd.com/Feats.aspx?ID=6096)). `bloodlineSkills` risolve linea ed esemplare, anche da Dedizione. `prereqValidator` verifica la frase e `sorcererEvolutions` sospende slot, scelte del giorno e uso occulto. Blessed Blood (Gods & Magic, riga 5966) «bloodline that grants divine spells», Soulsight (Advanced Player’s Guide) «bloodline that grants divine or occult spells». Per quest’ultimo anche `recalcMovementSenses` legge `subfeatures.senses`. Le fixture prima senza linea idonea hanno ora la tradizione richiesta, a parità di asserzioni.
- B1905 · n. 12. `classSpellExtras` limita il massimo per gli slot aggiuntivi. Bloodline Paragon e Oracular Clarity (PC2 pp. 149 e 134) ed Epitaph (Impossible Magic, righe 2006–13) escludono «abilities that give you more spell slots». Divine Evolution e Primal Evolution «additional spell slot», Gifted Power «extra spell slot», Conjurer of Corpses e Unholy Resurrection «additional spell slot each day». Chierico escluso dalla modifica, perché l’asterisco nella [tabella specifica](https://2e.aonprd.com/Classes.aspx?ID=33) di PC p. 111, righe 8795–8800 e B1803 confermano il 10° della Fonte Divina.
- B1906 · n. 17. `classSpecializations.ts`, solo i 19 campi `source` discordanti dalla pubblicazione caricata, comprese le ristampe. Per Wyrmblessed solo la fonte, nessun intervento sugli esemplari.

### Estensioni del n. 12

Entrambi i talenti passano dallo stesso calcolo degli slot riservati. In `sorcererGrants.test.ts` la prova «il decimo resta ordinario» controlla i due slot al 18°, 19° e 20°, anche riaprendo una scheda con entrambi già spesi.

- Conjurer of Corpses (`conjurer-of-corpses`, Impossible Magic p. 36) concede «additional spell slot each day». Si ferma al 9° per Epitaph, p. 32.
- Unholy Resurrection (`unholy-resurrection`, Impossible Magic p. 39) concede «additional spell slot each day». Anche questo slot si ferma al 9° per Epitaph.

## Test visti rossi prima del fix
- `sorcererGrants.test.ts` › Fenice, Greater Crossblooded, un dono non sovrascrive una versione già imparata. Prima 2 invece di 4, 1 invece di 9 e solo 3 invece di 3 e 4. Poi 3 verdi.
- `dedicationSpellcasting.exultant.test.ts` › Exultant. Prima 7×1, poi 6 → 14 → 16 → 6 → 14 slot, Arcana con slug e Religione con ID, 2/3 firme.
- `buildSpellRollData.bloodMagic.test.ts` › Magia del sangue, una sola spunta. Prima +3 su Ignition ed Electric Arc e +1 su Elemental Toss, poi zero proposte sui trucchetti e una da +3 sia su Fireball da slot sia sul focalizzato. Esclusi oggetto, Lightning Bolt e Fire Ray.
- `sorcererGrants.test.ts` › Occult Evolution (2 prove). Fear lasciava 2 posti, ora 3 anche dopo ricalcolo e cambio di livello. Con Message il limite passa da 5 a 6.
- `sorcererGrants.test.ts` › sedici coppie, cambiare esemplare, Blessed Blood e Soulsight. Prima 12 combinazioni indebite su 16, slot persistente, lista e senso indebiti. Dopo, solo le 4 combinazioni valide e ripristino dell’esemplare. Sei requisiti nel catalogo.
- `sorcererGrants.test.ts` › il decimo resta ordinario. Prima cinque slot aggiuntivi al 10° sia al 19° sia al 20°, poi al 9°. Verificati anche 18°, slot ordinario, spesa salvata e Chierico.
- `classSpecializations.sources.test.ts` › fonti di linee, misteri e studi. Prima 8 + 3 + 8 discordanti, dopo nessuna. Controllo di catalogo già verde, una differenza dal rango minimo su 18 linee, zero su 44 doni di 11 misteri.
## Altri lettori controllati

Altri lettori controllati: `mainSpellRepertoire`, `offersRepertoireRank`, limiti dei noti, distintivi e posti liberi di pannello e stampa. Nel ricalcolo `classSpellExtras` ritira le concessioni precedenti e `applySorcererEvolutionSpells` riapplica la scelta attiva. Le Dedizioni passano per `getDedicationSpellcastingList` e `processDedicationSpellcasting`. Nella finestra dei dadi `getElementalFuryModifier` copre l’Elementale primario, `getBloodMagicDamageModifiers` gli altri e l’Elementale secondario. Il ricalcolo dei sensi legge sia i dati del talento sia la concessione dedicata. `ClassSpecializationBrowser` legge `source` nella lista e nel dettaglio.

## Fuori intervento

- N. 4. Elementalist e Wellspring Mage richiedono percorsi di archetipo di classe, con le sostituzioni alle magie e la Dedizione al 2°. Restano da costruire.
- N. 13. Draconica e scelta secondaria conservano le quattro tradizioni. Gli esemplari specifici richiedono consenso del GM. Per Wyrmblessed resta da rappresentare la scelta del drago per area e tipo del soffio.

## Checklist

1. Sì, prove di regressione rosse prima del codice. I controlli delle classi invariate erano già verdi.
2. N.a. Nessuna nuova frase dell’interfaccia. Le fonti sono titoli bibliografici del catalogo.
3. Sì, nessuno slug o atomo nuovo a schermo.
4. Sì, ID e slug nelle prove delle Evoluzioni e di Exultant.
5. Sì, sospensione e ritorno di scelte, gradi e slot.
6. Sì, il danno resta opzionale nel tiro.
7. N.a. Nessuna scrittura nell’inventario.
8. Non verificato a schermo. Pannello e finestra dei dadi comuni, controlli DOM sul repertorio.
9. Sì, una sola spunta Elementale e una sola voce per grado appreso.
10. Conteggi ripresi dal catalogo e dai risultati delle prove.
11. Fonti e casi limite nelle singole voci.
12. Verificati anche la riapertura di Fenice, il grado già noto, Fear già presente, il trucchetto in prestito, il cambio di esemplare e il contatore speso.
13. Sì, estensioni motivate singolarmente nella voce n. 12.
14. Ricerca degli import, dei nomi e degli identificatori, esclusi i gruppi vietati dal brief.
15. Percorsi indicati in «Altri lettori controllati».
16. Il grado appreso e quello concesso condividono un insieme di gradi, senza scrivere il dono fra le scelte del giocatore.

## Non verificato

Nessuna suite completa, build, `tsc -b`, corsa audit separata, certificazione o giro del banco. Nessun QA visivo, nessuna modifica CSS. Nessun commit.

## Da ricontrollare nel browser

A 1440 e 375 px restano da vedere le righe del repertorio di Fenice, la spunta nel tiro di Elemental Toss e le fonti nella lista e nel dettaglio delle specializzazioni. Nessun browser aperto.

## Decisioni richieste

Nessuna per gli interventi eseguiti.

## Comandi eseguiti
- Vitest mirati con 1–2 fork, senza cache.
- Ricerca per import dei moduli toccati e per nomi e identificatori. Primo gruppo di 142 file, 138 verdi e 5 prove rosse in 4 file. Dopo `npm run generate:pf2e-data` e correzioni dei test, rilancio su 6 file con 337 prove verdi. `fuseStance.test.ts` (Cielo e Paradiso e Tigre) è tornato verde senza toccare il Monaco né il test.
- In `classArchetypeDedication.test.ts` la precedente attesa di uno slot al 7° contraddiceva Exultant, ora 2 sia al 6° sia al 7°. In `classResources.test.ts` la seconda classe ha la linea Aberrante, anche nei due casi prima rossi. Il controllo DOM del prestito arcano cerca Fireball fra le righe del 4°, perché la prima riga del personaggio Imperiale contiene Translocate. Controlli supplementari sul pannello di Fenice, distintivi e 18 linee dopo la correzione.
- In questo worktree mancavano `fast-check@5.0.1` e `pure-rand@8.4.2`. Installate offline le versioni del lockfile dalle dipendenze locali già disponibili, senza cambiare i manifest. Per gli script npm un precaricamento nello scratchpad passa alle invocazioni Vitest interne `--no-cache` e i limiti di 1–2 fork.
- Secondo gruppo di 141 file, 2.432 prove verdi. Totale di 283 file selezionati nei due gruppi.
- Diagnostica TypeScript mirata ai 23 file TS e TSX cambiati, zero errori.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` sui 26 percorsi espliciti, senza `--audit`. ESLint senza errori o avvisi nuovi, chiavi EN/IT allineate, fixture QA e 18 file di test verdi. Nessun test del banco o dell’emulatore fra i file cambiati. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una sola volta. Gruppo principale con 106 file verdi, 6.368 prove passate e 33 saltate. Gruppo isolato con 3 file verdi e 15 prove passate. Avvisi su `localStorage` assente in Node durante i test del pacchetto personalizzato. Riga finale `test:guardie — tutto verde in 636 s`.
- `git diff --check` senza errori. Rimossi i due script temporanei dello scratchpad.
