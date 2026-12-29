# Danni in prosa dei 29 candidati

## Esito

Verificate tutte e 29 le voci su `claude/codex-prosa29`, base `ccec03ee8`. Aggiunti i tiri mancanti per 23 voci. Una ha già i dadi nel pannello Amp, quattro richiedono dati esterni e una ha fonti discordanti. Nessun commit o push.

## Revisione di `claude/unione-30` su `002c99a3c`

Rilette le 23 descrizioni complete e le regole di Psiche Scatenata e Potenza Stregonesca. Il campo `kind` in `spellProseDamage.ts` identifica il danno secondario e i Colpi. La riga, la formula principale, le alternative e il registro mantengono gli stessi dadi e gli aumenti di grado.

- **B1702**. I Colpi differiti di Spirit Object e Phantasmal Protagonist ricevono i buff ai danni e la spunta di Inno di Coraggio, consumata al tiro anche sul critico. Psiche Scatenata e Potenza Stregonesca valgono solo al lancio. Restano senza bonus i danni a chi lancia di Bound in Death, Iron Gut, One with Plants e One with Stone e il pugno ostile di Phantasmal Custodians.
- Flame Wisp, Unravel Knowledge, Ravening Maw e Cup of Dust infliggono danni differiti senza un proprio Colpo e restano senza bonus.
- **Pulsante condiviso**. Il bonus iniziale resta su Avenging Wildwood, Cinder Swarm, Puppet Strings e Storm of Vengeance, che possono fare danno al lancio e quando si Mantiene, e su Unseasonable Squall, che può colpire anche chi entra in seguito. Il pulsante non distingue i momenti. Per le ripetizioni occorre escludere al tavolo i bonus del solo lancio. Le altre sette voci infliggono il danno al lancio.
- **B1703**. Il Fulmine di Storm of Vengeance indica Riflessi base in italiano e inglese.
- **B1704**. Spirit Object, Avenging Wildwood, Phantasmal Protagonist e Puppet Strings usano i pulsanti ×2 e ×3 del singolo tiro senza aggiungere tiri per colpire. Dopo Spiritual Secret le tre varianti fisiche di Spirit Object danno un solo gruppo di tre pulsanti.

## File e comportamento

Letta la descrizione integrale di tutte le voci. Player Core p. 297, intensificazione cumulativa per intervalli completi a partire dal grado minimo. Il loader assegna 0 ai trucchetti che iniziano dal 1°.

| Voce | Esito e fonte |
|---|---|
| Telekinetic Rend | Già disponibile in `PsychicAmpPanel` come «Danno per tipo». Dark Archive Remastered p. 17, 1d6 e +1d6 ogni due gradi. Un tipo a scelta per la versione base, entrambi per il potenziamento. Nessuna nuova riga. |
| Rune Trap | Esclusa. Player Core p. 395, «4d6 force damage per rank of the rune's spell». Il rito non conosce il grado dell’incantesimo racchiuso. Gli anelli in `itemSpells/invested.ts` offrono gli incantesimi custoditi, non il contraccolpo del rito. |
| Umbral Extraction | Esclusa. Secrets of Magic p. 137, «1d4 mental damage ... per rank of the spell stolen». Dipende dagli slot del bersaglio, dal risultato del furto e dalla scelta casuale. |
| Reflective Scales | Esclusa. Divine Mysteries p. 259, «for every 10 damage the scales have prevented». Occorrono tipo scelto e danni prevenuti. Il grado aumenta il limite, non il danno effettivo. |
| Control Sand | Esclusa. #155 p. 73. Il [riscontro esterno](https://pathfinder2e.org/browse/spells/control-sand.html) dà un aumento ogni grado che manca in Foundry. Il TXT non è presente. |
| Ethereal Jaunt | Esclusa. Core Rulebook, TXT assente. [Riscontro](https://pathfinder2e.org/browse/spells/ethereal-jaunt.html) di «1d6 damage per 5 feet you were pushed». Dipende dalla distanza reale di espulsione, anche al 9°. |

### B1700 · Le 23 voci con tiri mancanti

Le righe sotto corrispondono ai casi IT ed EN del gruppo `B1700` in `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`. Le citazioni brevi sono dal JSON. Le pagine indicano i passi consultati nei TXT, salvo le fonti alternative collegate per i volumi assenti. Ogni alternativa si tira da sola. La risoluzione di TS, resistenze, distanze e tempi resta al tavolo.

| Voce | Fonte e frase della descrizione | Danno per tiro e limiti |
|---|---|---|
| Spirit Object | Divine Mysteries 299, «On a success, the creature takes 2d4 damage» | Solo Colpo dell’oggetto comandato, una volta per round. Contundente, perforante o tagliente secondo l’oggetto. +2d4 per grado dal 1°. |
| Unravel Knowledge | Rival Academies 45, «The first time they use the chosen ability each round, they take 3d8 mental damage» | TS fallito, anche critico, primo uso nel round. 3d4 mentali per azione base o di abilità utilizzabile senza addestramento. +1 dado per grado dal 3°. |
| Unsettling Perspective | Impossible Magic 186, «The target takes 2d10 mental damage» | Volontà, da successo critico a fallimento critico 0, metà, pieno, doppio. +1d10 ogni due gradi dal 4°. |
| Phantasmal Custodians | Player Core 2, 268–269, «making fist Strikes ... dealing 1d6 force damage» | Fallimento critico del rito, un pugno di un servitore ostile. 1d6 forza anche al 6°. Il pulsante in Incantesimi → Rituali tira senza bonus del PG. |
| Sacred Beasts | Howl of the Wild 86, «assaults all creatures in the area, dealing 2d6 damage» | Riflessi base, tipo fisico secondo l’animale scelto dal GM. +2d6 per grado dal 1°. |
| Threefold Limb | Rival Academies 83, «On a hit, the target takes 2d6 damage» | Ghiaccio, acqua liquida o vapore, rispettivamente freddo, contundente o fuoco. +2d6 per grado dal 1°, doppio sul critico. |
| Avenging Wildwood | Shining Kingdoms 52–53, «dealing 2d8 bludgeoning, piercing, or slashing damage» | Un Colpo dei rami al lancio o quando si Mantiene. Tipo scelto ogni volta. +1d8 ogni due gradi dal 2°. |
| Blazing Bolt | Player Core 318, «the damage increases to 4d6 fire damage on a hit» | 2d6 con un’azione, 4d6 con due o tre. Dal 2° +1d6 o +2d6 per grado. Fuoco per singolo raggio, doppio sul critico. Le righe di Midday Lantern e Sun Sight concedono il lancio. |
| Flame Wisp | Impossible Magic 139, «destroying the wisp and dealing 1d4 fire damage» | Una fiammella dopo un Colpo che fa danno. +1d4 ogni due gradi dal 2°. L’effetto Foundry con DamageDice sul Colpo non è nella libreria caricata. |
| Iron Gut | Gods & Magic 109, «it is violently expelled, dealing 1d6 damage to you» | Oggetto rimasto a fine durata. Al 3° cambia solo la durata. |
| One with Plants | Player Core 347, «you're expelled from the plant and take 10d6 damage» | Solo fusione con una pianta danneggiata, escluso Magic Passage. Dadi fissi anche da innato, Primeval Mistletoe e Wildwood Ink. |
| Cup of Dust | Divine Mysteries 257, «takes 1d4 damage each hour» | Ogni ora su fallimento, 2d4 sul fallimento critico. +1d4 o +2d4 ogni tre gradi dal 3°. Nessun danno su successo. |
| One with Stone | Player Core 347, «you're expelled from the stone and take 10d6 damage» | Il manuale rinvia a One with Plants. Solo fusione con pietra danneggiata, escluso Magic Passage. Dadi fissi anche da innato. |
| Soul Cutter | Impossible Magic 163, «An adjacent target takes 3d6 spirit damage» | 3d6 o 6d6 spirituali per una o due/tre azioni. Dal 3° +1d6 o +2d6 per grado. Critico doppio. Solo con tre azioni si dimezza il totale su fallimento semplice. |
| Unseasonable Squall | [#151, 79](https://pathfinder2e.org/browse/spells/unseasonable-squall.html), «takes 2d6 bludgeoning damage» | Fallimento critico o fallimento in volo. Nessun aumento. |
| Cinder Swarm | Rage of Elements 118, «3d6 piercing damage plus 2d6 persistent fire damage» e «3d6 fire damage» | Formiche su Riflessi o lucciole su Tempra, al lancio e al primo Mantenere di ogni round successivo. +2d6 per grado dal 4° solo sul diretto. Il persistente delle formiche resta l’unico già previsto da `spellPersistentFromText`. |
| Phantasmal Protagonist | [Kingmaker Companion Guide, 47](https://www.narrative.sh/compendium/pf2e/spell/phantasmal-protagonist), «inflicting 4d6+6 mental damage on a hit» | Solo Eroe, Colpo in mischia al primo Mantenere del round. +1d6 per grado dal 4°. Il +6 resta fisso. I PF temporanei dell’Alleato non sono danni. |
| Plasma Whirl | Impossible Magic 157, «2d6 electricity damage and 2d6 fire damage» | Un unico tiro su Riflessi base. Per tipo 2d6 o 5d6 con una o due/tre azioni. Dal 5° +1d6 o +2d6 per tipo ogni due gradi. |
| Ravening Maw | [#153, 67](https://pathfinder2e.org/browse/spells/ravening-maw.html), «the target takes 5d4 mental damage» | Round senza nutrirsi con morente o morto entro 9 m. +1d4 per grado dal 5°. Nessun tiro di cura aggiunto. |
| Bound in Death | [#186, pagina non verificata](https://pathdb.net/spell/bound-in-death), «you can choose to deal 6d8 damage to yourself» | Danno volontario quando si Mantiene. +3d8 ogni due gradi dal 6°, come nella descrizione e nel riscontro esterno. Il blocco strutturato vuoto non dà dadi. Nessun nuovo tiro per la quota trasferita. |
| Puppet Strings | Impossible Magic 158, «the Strike deals 7d6 bludgeoning, piercing, or slashing damage» | Un Colpo forzato a segno dopo TS fallito, al lancio o al primo Mantenere. 7d6 anche se il fallimento critico permette due azioni. |
| Storm of Vengeance | [Core Rulebook 374](https://pathfinder2e.org/browse/spells/storm-of-vengeance.html), «4d8 acid damage», «4d10 bludgeoning damage», «Each bolt deals 7d6 electricity damage» | Pioggia acida senza TS, grandine su Tempra base o un fulmine su Riflessi base. Un effetto per volta, mai lo stesso due volte di fila. Al 10° cambiano solo area e gittata. |
| Upheaval | [#156, 77](https://pathfinder2e.org/browse/spells/upheaval.html), «A collapse deals 11d6 bludgeoning damage» | Solo crollo, metà con successo anche critico, pieno con fallimento anche critico. Nessun aumento o tiro di caduta. |

### Percorso e B1701

- `src/data/spellProseDamage.ts` elenca formule, etichette bilingui e aumenti. `src/utils/spellTextRolls.ts` li usa solo in assenza di danno strutturato e di tiri da tag. `heightenDamageString` calcola i dadi, anche per parti con tipo diverso. Nessuna interpretazione automatica della prosa.
- `src/utils/spellDescriptionDamage.ts` e `src/types/dice.ts` condividono il tipo del tiro. `src/components/desktop/spells/buildSpellRollData.ts` conserva la condizione anche con un solo tiro. `src/certificazione/strati/tiriSituazioni.ts` confronta anche quel caso. `GlobalDiceDisplay.tsx` porta la condizione sul pulsante, nel titolo e nel registro bilingue.
- B1701. `src/components/desktop/spells/spellTextRollFormulas.ts` conserva le etichette e unisce formule identiche con la stessa condizione dopo il cambio di tipo. Senza questa verifica, Spiritual Secret su Spirit Object dava tre pulsanti identici. Con Threefold Limb gli effetti differiscono e restano tre.
- `SpellsPanel.tsx` e `spells/RitualsTab.tsx` espongono il tiro del rito. Aggiornati `docs/MAPPA-APP.md` §2.2 e `docs/BUG-REGISTRO.md`.

Altri lettori controllati: `SpellRow`, `InnateSpellsTab`, oggetti, `StaffSection`, `spellNeedsRoll`, dettaglio, `RitualsPanel`, `PsychicAmpPanel`, `spellVariants`, `spellPersistentFromText`, `getSpellPersistentRolls`, `GlobalDiceDisplay.rollPlans`, registro dei tiri e confronto del banco. Ricerca per nome, slug e ID, incluse concessioni di classe, stirpe e oggetto. Nessuna modifica a Colpo Magico, parser dei dadi, testi italiani, dati Foundry e altre 72 voci.

## Test visti rossi prima del fix

- Revisione B1702–B1704, gruppo B1700 di `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`. Prima delle correzioni 23 prove rosse e 58 verdi. Fallivano le 11 voci senza danno iniziale, il bonus armato, i quattro Colpi e il Fulmine in entrambe le lingue e il gruppo di Spirit Object dopo Spiritual Secret. Dopo le correzioni 81 verdi su 81.

- `src/components/common/GlobalDiceDisplay.tiriDalTesto.dom.test.tsx › B1700 · danni in prosa al grado di lancio › it/en · <voce>` per ciascuna delle 23 voci della tabella, più entrambe le lingue per il pugno nella riga del rito e la bacchetta di Dardo Ardente. Prima della correzione 49 rossi e 6 verdi di esclusione. La verifica aggiuntiva del pannello Amp è una conferma di comportamento preesistente.
- Stesso file e gruppo, «Spiritual Secret unisce i tre tipi fisici diventati identici, ma conserva le tre forme distinte». Rosso con tre pulsanti invece di uno, poi verde.

## Comandi eseguiti

- Revisione B1702–B1704 su `002c99a3c`. Vitest senza cache, massimo due fork, un comando per volta. Verdi 881 prove su 60 file in 125,06 s, inclusi `src/certificazione/dati`, `situazioni.test.ts`, `GlobalDiceDisplay*`, Psichico, Potenza Stregonesca, spunte e bonus ai danni degli incantesimi.
- `npm run check:delegato -- --base 002c99a3c --allow …` sui 13 file della revisione senza audit. Tipi, parità delle chiavi, fixture QA e 32 file di test verdi. ESLint su 11 file senza errori o nuovi avvisi, tre avvisi già presenti. Nessun test del banco o dell’emulatore segnalato come saltato. Rimossi dallo scratchpad il limite temporaneo per i fork, la configurazione e la cache TypeScript. Cache preesistenti invariate. `git diff --check` pulito. Riga finale integrale `ESITO: VERDE`.

- Unione di `4d8c5492b` con `4b226191b` — `targetKey` distingue bersagli e condizioni dei 23 incantesimi anche dopo il plasmaggio, come per Rusting Grasp. Persistente e spargimento si tirano a parte. Cinder Swarm conserva un solo persistente.
- Dopo l’unione sono verdi 665 prove su 48 file, comprese le tre prima rosse per Mighty Wings. Tipi mirati superati ed ESLint senza errori, con i tre avvisi preesistenti di Fast Refresh.
- `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i filtri indicati. Un processo alla volta. Prima verifica verde su 5 file, 136 prove. Dopo la prova del plasmaggio, 113 prove verdi nel file DOM.
- Giro di area su 65 file in 211,67 s, 1124 prove verdi e 3 rosse. Verdi i cinque file di `src/certificazione/dati` (73 prove) e tutti i 31 file `GlobalDiceDisplay*` (373 prove), oltre ai test di righe, rituali, formule e altre fonti.
- Rossi extra in `src/data/nomiIncantesimiNelleDescrizioni.test.ts` alle righe 175, 192, 205. Mighty Wings, etichette dei link e unicità di LABEL_AS_WRITTEN dipendono tutti dall’eccezione «Artigli di Drago». Già in `git show ccec03ee8:src/data/i18n/feats.it.json`, SlXLsuxBHeUyUPII contiene «Raffica di Artigli». Nessun diff né sul file né sulle prove. Fuori incarico.
- test:guardie: non eseguito (0 s). Accesso CIM negato al controllo preventivo dei processi da DELEGA, richiesta di autorizzazione fallita. Nessuna PR prevista.
- `npm run check:delegato -- --base ccec03ee8 --allow …` senza audit, elenco esplicito dei 14 file. TypeScript senza errori, ESLint senza errori o nuovi avvisi su 11 file (3 avvisi già sulla base), fixture QA e 59 file di test verdi. Nessuna prova del banco o dell’emulatore segnalata come saltata. Riga finale integrale del comando, `ESITO: VERDE`.
- `git diff --check` pulito. Per il controllo di chiusura, `NODE_OPTIONS` temporaneo ha imposto al massimo due fork, disabilitato la cache di Vitest e diretto la cache di TypeScript nello scratchpad. Rimossi configurazione, script, cache e log temporanei del lotto. Le cache preesistenti di TypeScript e Vitest nel worktree sono invariate.

## Checklist

1. Sì, 49 rossi prima del primo fix e uno prima della deduplica.
2. Sì, condizioni di gioco IT ed EN provate nel DOM.
3. Sì, nomi localizzati e 9 m per la distanza in italiano.
4. Non applicabile ai talenti. Gli incantesimi provengono dal loader, riconosciuti per nome come Rusting Grasp.
5. Sì, gradi base e soglie, livello 13 → 1 → 13 del trucchetto.
6. Non applicabile, nessun interruttore nuovo.
7. Sì, nessun dato salvato.
8. Sì per il percorso condiviso desktop e mobile. Misure visive non fatte.
9. Sì, Amp, persistente delle formiche e fonti di lancio verificati separatamente.
10. Sì, 23 voci con tiro aggiunto, sei invariate.
11. Parziale, TXT disponibili e riferimenti alternativi indicati. Gli esiti li applica il tavolo.
12. Sì, riapertura, scelta successiva, critico e triplo, incremento sulle due parti e collisione del plasmaggio.
13. Sì, una riga per voce nelle tabelle.
14. Sì, area richiesta e file pertinenti trovati per nome e ID. Tre rossi preesistenti indicati sopra.
15. Sì, lettori elencati sopra.
16. Sì, chiavi dei pulsanti per indice e formula. Deduplica verificata anche dopo il plasmaggio.

## Da ricontrollare nel browser

Per B1702–B1704 a 1440 e 375 px controllare nella finestra dei dadi la leggibilità del Fulmine con Riflessi base e dei quattro Colpi con critico e triplo. Verificare che su Protagonista Fantasmatico non appaiano spunte del lancio né un pulsante per colpire.

Nessuna prova browser autorizzata. I clic sono provati nel DOM. Per il controllo visivo a 1440 e 375 px usare `scripts/qa/fixtures/O3S2-mago-risorse-L10.json`.

- Incantesimi → Rituali → Aggiungi rito → Custodi Fantasmatici → Impara rito. Nella riga del rito si deve poter tirare una sola volta per clic «fallimento critico · pugno del servitore ostile · 1d6 forza».
- Incantesimi → Grado incantesimo 2 → Non preparato → Mostra tutta la lista → Dardo Ardente → Prepara → icona delle azioni sulla riga. Due gruppi, 2d6 fuoco per 1 azione e 4d6 fuoco per 2–3 azioni per raggio, ciascuno con critico e triplo.

## Non verificato

Suite completa, banco completo, audit, build, CI e misure nel browser. Nessun CSS modificato. Non aggiunti tiri per colpire, cure, contatori o automatismi sugli esiti dei TS.

## Decisioni richieste

Nessuna. Per Control Sand occorre chiarire l’intensificazione prima di introdurre i dadi.

## Candidato strumento

Un controllo del catalogo potrebbe segnalare quando una voce della tabella riceve un nuovo tag o un tiro dedicato e richiede un nuovo confronto.
