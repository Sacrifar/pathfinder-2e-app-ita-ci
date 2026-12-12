# PF temporanei e Taumaturgo, seguiti

## Esito

Fatto, tutti e sei i compiti. Branch `claude/fix-pf-temporanei` (da `origin/lavoro/migliorie-6` 44f14a6d4), PR in bozza #733 verso `lavoro/migliorie-6`. Il base nel frattempo è avanzato: nessun conflitto (`git merge-tree`), non ho unito.

Commit: f4633ae42 (aura del Legno), 24f573157 (riposo lungo), 4052dca31 e f9ea09253 (Intensificare), a568eedbb (CSS), 402de57f9 (talenti e capacità), eaaf35fd7 (Trasformazione in Drago), f13b703ad (maledizioni permanenti), poi report e correzioni dopo la revisione (un solo strumento alla volta).

## File e comportamento

1. **Aura del Legno ritirata**: i PF temporanei restano fino all'inizio del tuo turno successivo, poi cadono (anche a fine combattimento e col riposo lungo). `tempHpFromEffect.ts`, `allyEffects.ts`, `turnEffects.ts`, `compositionDuration.ts`; aggiornata la frase `effects.allyTempHpRenew` (EN, IT).
2. **Riposo lungo**: finiscono anche gli effetti accesi a mano senza contatore che per durata non sopravvivono a una notte, con i loro PF temporanei; restano quelli permanenti, di 12 ore o più, e quelli ricevuti dagli alleati. `compositionDuration.ts` (`endsWithRest`, `ENDS_WITH_REST`), `RestModal.tsx` (la pulizia ora avviene **prima** del ricalcolo: dopo, i PF calcolati la sovrascrivevano).
3. **PF temporanei di talenti e capacità**: finiscono con la durata del testo (`grantTimedTempHp`). Tabella sotto.
4. **Trasformazione in Drago**: i PF della forma non si sommano più a quelli di un effetto o di un'altra fonte (resta il valore più alto, e il legame con l'effetto resta). Si sommano ancora a quelli della Furia. `battleFormState.ts`, `battleFormView.ts` (la linguetta Forma non dice più «si sommano» in quel caso).
5. **Intensificare la Vulnerabilità**: era scritta nel codice ma senza chiamanti. Ora ha le spunte nel pannello situazionale, una per strumento posseduto con effetto numerico (arma: +2 di status agli attacchi; amuleto: +2 a CA e tiri salvezza; lanterna: +2 a Percezione e a Ricordare Conoscenze; incensiere: 1d6 veleno persistente dal pulsante del Colpo), se ne accende una alla volta («from one of the implements you're holding»), si spengono a inizio turno, fine combattimento e riposo lungo. Codice morto tolto da `thaumaturgeExploitVulnerability.ts`.
6. **`thaumaturge-modal.css`**: tolte 127 righe della lista eliminata, comprese `.creature-name` e `.detail-item` senza ambito (nessun altro componente le usa).

### Compito 3: chi scrive PF temporanei fuori dalla libreria

| fonte | frase sulla durata | ora | test |
|---|---|---|---|
| Vivacious Bravado | «until the start of your next turn» | turno | `timedTempHp.test.ts` |
| Tecniche Immortali (Monaco 20) | «until the start of your next turn» | turno | idem |
| Pennant of Victory | «These benefits last until the start of your next turn» | turno | idem |
| Epiteto dell'Esemplare | «until the start of your next turn» | turno | `grantTimedTempHp` in `timedTempHp.test.ts` (il pulsante non ha test proprio) |
| Dedizione ai Cinque | «that last for 1 round» | turno | `hellknightOrderBenefits.test.ts` |
| Void Siphon | «These temporary Hit Points last for 1 round» | turno | `timedTempHp.test.ts` |
| Vampiric Spell | «These temporary Hit Points last for 1 minute» | riposo | idem |
| Harvest Blood | «for 1 minute» (l'effetto Foundry lo estende ai PF) | riposo | idem |
| Revitalizing Finisher | il talento non dice una durata; l'effetto Foundry dice «encounter» | riposo | nessun test proprio (pulsante del modale) |
| Renewed Vigor | «until the end of your rage» | già legato alla Furia | esistente |
| Ferro Inesorabile (Magus) | nessuna durata | **non legato** | |
| Modifica a mano (finestra PF) | nessuna fonte | **non legato** | |

Nessun oggetto scrive PF temporanei fuori dalla libreria.

### Compito 2: censimento ed estensione

Effetti di libreria senza contatore: la classificazione di ognuno è controllata da `restEndsEffects.test.ts` (ogni effetto deve finire col riposo, durare almeno 12 ore o stare nella lista di quelli che restano). Quelli con una durata breve nei dati finiscono per la durata. Questi 38 non ne hanno una utile nei dati e li ho messi in `ENDS_WITH_REST` dopo aver letto la fonte:

| effetti | perché finiscono |
|---|---|
| Guardian's Deflection, Defense of Liberty | «against the triggering attack» |
| Cutting Eye | «against the triggering attack … or … save» (Off-Guard: «until the beginning of your next turn») |
| Rapid Retreat, Warping Pull | resistenza contro il danno che ha innescato |
| Loremaster's Etude, Tap the Past, Guided by the Stars | il tiro che si sta per fare |
| Roll the Bones of Fate (Good) | «your next attack roll or skill check» |
| Helpful Reload | il prossimo Colpo con quell'arma |
| Flask of Fellowship | la prova di Diplomazia in corso |
| Extract Poison | «before the end of your next turn» |
| Take its Course (Help, Hinder) | «immediately attempts its next saving throw» |
| Reflexive Shield, Forge Warden | finché lo scudo è sollevato |
| Catch Pole | finché la creatura è afferrata |
| Static Snare, Charged Javelin (Attacker) | finché dura il danno persistente |
| Sea Glass Guardians, Shattershields, Ghosts in the Storm, Kindle Inner Flames, Orchard's Endurance, Thermal Nimbus | posizioni dell'aura cinetica: finiscono con l'incontro |
| Devrin's Cunning Stance, Push Back the Dead! | posizioni |
| Cover, Scout, Follow The Expert | situazione o attività d'esplorazione |
| Heroes' Call | PF temporanei dati lanciando Eroismo |
| Immortal Bastion | «that last until the start of your next turn» |
| Stalwart's Ring, Anointed Ground, Hidden Mind, Iron Wine Weakness, Rainbow Vinegar Weakness, Celestial Armaments | «until your next daily preparations» |

**Errore mio trovato scrivendo il report**: avevo messo in lista anche Outcast's Curse (Failure) e Sage's Curse (Failure), che sono **permanenti** («As success, but the effect is permanent»). Tolte, con un test visto rosso.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: exit 0.
- `tsc -p tsconfig.json --noEmit`: nessun errore (dopo aver corretto un parametro senza tipo introdotto da me).
- ESLint sui file cambiati: exit 0.
- Vitest, tutti i file che importano i moduli toccati più `i18n` e `glossar`: 227 file, 3420 verdi, 3 saltati. Dopo, per la correzione delle maledizioni: `restEndsEffects`, `RestModal*`, `compositionDuration`: 12 file, 119 verdi.
- Dopo la revisione: `thaumaturgeIntensify`, `timedTempHp`, `situational*`, `importCycles`, `chunkCycles`, `RestModal*`, `turnEffects`, `werecreature*`: 48 file, 445 verdi; `tsc --noEmit` pulito.
- `npm run test:guardie`: **non lanciato** (il brief lo esclude); solo `importCycles` e `chunkCycles` come file singoli. `check:delegato`: non lanciato (idem). Suite completa, isolati, audit e build: non eseguiti, li fa la CI.

## Checklist

1. Test rosso prima del fix: sì, elenco sotto (un'eccezione dichiarata).
2. Stringhe in entrambe le lingue: sì (`situational.situation.self:effect:intensify-*`, `effects.allyTempHpRenew`, `sourceIt` del persistente).
3. Nomi inglesi nell'interfaccia italiana: no, nessuno nuovo; il nome del pulsante del veleno resta inglese in `name` con `sourceIt` italiano.
4. Slug e `_id`: n.a. per i PF (nessun rilevatore nuovo); Intensify è un privilegio di classe letto dalla vista di classe.
5. Livello: sì per Intensify (8 niente, 9 sì, risalendo torna).
6. Righe inerti: no; le righe compaiono solo per gli strumenti posseduti con un numero. Bacchetta, campana, calice, specchio, stendardo, scudo e tomo non hanno spunta.
7. Dati calcolati non salvati nell'inventario: sì, nessuno scritto nell'inventario.
8. Desktop e mobile: stessa logica condivisa; non verificato nel browser.
9. Doppia applicazione: sì; il dado persistente dell'incensiere è saltato dal lettore comune e aggiunto solo dal pezzo dedicato.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: Intensificare la Vulnerabilità, Dark Archive (Remastered): «lasts until the beginning of your next turn», uguale al JSON. Le altre frasi sono nelle tabelle.
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, le due tabelle. Le righe dei 38 effetti sono raggruppate per motivo; il test di tabella copre ogni nome, ma non c'è un test di riposo per ciascuno.
14. Test di tutta l'area: sì (227 file). Test riscritti sulla regola: `tempHpFromEffect.test.ts` (l'aura ritirata azzerava subito), `RestModal.durate.dom.test.tsx` (un effetto senza contatore restava), `swashbucklerFixes.test.ts` (`gainTempHp` sostituito da `grantTimedTempHp`, stesse attese).
15. Tutte le strade dello stesso dato: lettori seguiti per `tempHpFromEffect`: ricalcolo (`reconcileEffectTempHp`), inizio turno, azzera iniziativa, riposo lungo, linguetta Forma, finestra PF (scrivere più alto toglie il legame).
16. Collisioni e doppioni: le fonti senza carta usano `source:<nome>` come identificativo, che non può coincidere con l'id di una carta.

Altri lettori controllati: `hitPoints.temporary` (tutti gli scrittori, tabella del compito 3), `tempHpFromEffect` (ricalcolo, inizio turno, azzera iniziativa, riposo lungo, Forma, salvataggio e ricarica con `migrateCharacter`), `activeToggles` di Intensificare (pannello, Colpo, inizio turno, riposo), classi CSS tolte (`src/components`, `src/styles`, `src/pages`: nessun altro uso). La Trasformazione in Drago non esenta Harvest Blood: la sua azione non ha il tratto rage.

## Test visti rossi prima del fix

- `tempHpFromEffect.test.ts` › aura del Legno ricevuta (5 falliti su 24).
- `RestModal.durate.dom.test.tsx` › effetti senza contatore (7 falliti).
- `thaumaturgeIntensify.test.ts` (4 falliti su 6 nella prima versione; il pulsante del veleno assente controllato a parte).
- `timedTempHp.test.ts` (7 falliti su 8).
- `battleFormFeatSources.test.ts` › «sopra i PF temporanei di un effetto non si sommano» (35 invece di 25).
- `restEndsEffects.test.ts` › le due maledizioni (3 falliti).
- `thaumaturgeIntensify.test.ts` › «un implemento alla volta» (rosso prima dell'esclusione).
- **Mai rosso**: `timedTempHp.test.ts` › «la scadenza resta dopo aver salvato e ricaricato la scheda» (il campo si conservava già).
- **Mai rosso**: in `RestModal.durate.dom.test.tsx` «si spengono anche le spunte … (Intensificare la Vulnerabilità)», nato insieme alla riga che lo fa passare.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Solo rimozioni in `thaumaturge-modal.css`.
- Elementi toccati: `.active-exploitations*`, `.exploitation*`, `.creature-name`, `.weakness-type`, `.weakness-value` (solo quella del Taumaturgo), `.rounds-remaining`, `.detail-item`, `.detail-label` e `.detail-value` (solo quelle del Taumaturgo): nessun componente le disegna nella finestra.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| finestra del Taumaturgo | non misurato: nessun browser | non misurato | non misurato | non misurato |

## Da ricontrollare nel browser

A 1440 e 375, in italiano.

1. Taumaturgo di livello 9 con strumento arma impugnato: pannello situazionale → la spunta «Vulnerabilità intensificata, arma…» → il bonus di attacco del Colpo sale di 2; Inizio turno → la spunta si spegne.
2. Stesso PG con incensiere: spunta accesa → sul Colpo compare il pulsante del veleno persistente 1d6 (2d6 sul critico).
3. Finestra del Taumaturgo, tutte le schede: aspetto invariato.
4. Spadaccino con Bravata Vivace: premi il pulsante → PF temporanei; Inizio turno → 0.
5. PG con l'effetto Cat Nap o Falsa Vitalità acceso: riposo lungo → effetto e PF temporanei spariti.
6. Barbaro 16 in Furia con un effetto che dà 25 PF temporanei: linguetta Forma, Trasformazione in Drago → la riga non dice che si sommano, i PF restano 25.

## Non verificato

- Nulla nel browser.
- I pulsanti dei modali (Esemplare, Revitalizing Finisher) non hanno un test che li prema.
- Le spunte delle posizioni del pannello degli impulsi (non sono carte effetto) non si spengono col riposo: fuori ambito.

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: nessuna.
- Candidato hook: `npx vitest run` con ~170 percorsi → «La riga di comando è troppo lunga», nessun test (lezione già in `docs/lezioni/shell-comandi.md` e `test-tipi-lint.md`, ripetuta) → rimedio: a blocchi, oppure `node node_modules/vitest/vitest.mjs`.
- Candidato strumento: uno script che stampa, per ogni effetto di libreria, la frase sulla durata della fonte (l'ho rifatto due volte a mano, e al primo censimento ha mancato le due maledizioni permanenti).

## Advisor

Due consultazioni. La prima ha cambiato l'ordine dei compiti e il modo di fare il censimento del compito 3. La seconda, alla fine, ha trovato le spunte di Intensificare accese insieme (corretto), la guardia sui cicli di import mai partita (lanciata, verde) e ha chiesto i controlli su Harvest Blood, salvataggio e CSS.

## Decisioni (opzione consigliata già applicata)

1. Togliere a mano la carta di un'aura lascia i PF fino al turno successivo, come il ritiro dell'alleato.
2. Il riposo lungo finisce ciò che dura al massimo 8 ore; 12 e 24 ore restano.
3. Le durate in minuti dei talenti finiscono solo col riposo lungo, non con «Azzera iniziativa».
4. Revitalizing Finisher finisce col riposo lungo: il talento non dice una durata, l'effetto Foundry dice «encounter», e nemmeno gli effetti di libreria «encounter» finiscono con «Azzera iniziativa».
5. Ferro Inesorabile e i PF scritti a mano non hanno scadenza.
6. Intensificare la Vulnerabilità: nessuna spunta per la bacchetta (il danno di Scagliare Magia non ha un tiro nell'app) né per gli strumenti senza numeri sulla scheda.
7. Trasformazione in Drago: chi usa l'effetto di libreria «Effect: Rage» o «Effect: Renewed Vigor» invece dei pulsanti dell'app non ottiene la somma (l'app riconosce la Furia dai suoi pulsanti).
