# Tiro dei danni dei compagni

## Esito

Fatto. Branch `claude/fix-danni-compagni` (da `origin/lavoro/migliorie-6` 2f4321006), PR in bozza [#716](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/716) verso `lavoro/migliorie-6`.

Gli attacchi di compagno animale (anche cavalcatura e compagno di classe), eidolon e costrutto dell'Inventore hanno ora, sotto il tiro per colpire, una riga «Tiro danni» con tre pulsanti:
- «Danno», che mostra la formula (per esempio «2d8+3»);
- «Critico», ×2;
- «Triplo (×3)».

Il meccanismo è quello dei Colpi del personaggio: `rollDice` con il piano di `planMultipliedRoll`, dadi 3D, totale moltiplicato dopo il minimo di 1. Il tiro va anche alla sessione e mostra il tipo come icona (`damage: true`).

Col vantaggio Precisione del Ranger c'è anche una riga «Contro la preda (+Nd8)», che aggiunge i dadi di precisione. Con Masterful Companion le righe sono una per colpo a segno.

## Censimento (punto 1)

| Dove | Componente | Prima | Ora |
|---|---|---|---|
| Linguetta Compagni (desktop e telefono: `MobileCharacterSheet` usa lo stesso `PetsPanel`). Compagno animale aggiunto a mano, eidolon, carta del compagno di classe, cavalcature | `PetsPanel` → `PetAttackRolls` | solo tiro per colpire; danno scritto con `DamageFormula` | tiro dei danni + riga di precisione contro la preda |
| Finestre di classe (Ranger, Druido, Campione/destriero, Comandante) | `ClassCompanionPanel` → `PetAttackRolls` | solo tiro per colpire | tiro dei danni (senza riga contro la preda, come per la Fitta: la vista della preda c'è solo in `PetsPanel`) |
| Finestra dell'Inventore, costrutto | `InventorModal` → `PetAttackRolls` | solo tiro per colpire | tiro dei danni |
| Creature evocate | `SummonCard` → `GMMonsterStatBlock ownerRoll` | **c'era già**: danno, critico ×2, triplo ×3, persistente e schizzo a parte, letale/fatale (ora provato da `SummonCard.danni.dom.test.tsx`: Ratto Gigante, tre pulsanti attivi, tiro del giocatore senza `monsterId`) | invariato |
| Famiglio | — | non fa Colpi («A pet can't make Strikes»; test esistente) | invariato |
| Stampa (`printSheet.ts`) | — | non stampa gli attacchi dei compagni | invariato (fuori ambito, vedi «Visto di passaggio») |
| Forme di battaglia (`BattleFormTab`) | — | non sono compagni | invariato |

## File e comportamento

- `src/utils/petDamageRoll.ts` (nuovo). `parsePetDamage` separa la base («2d6+3») dai dadi di un altro tipo («+ 1d4 poison»). `planPetDamageRoll(damage, traits, mode, precision?)` restituisce:
  - la formula da tirare;
  - il piano moltiplicato (×2 / ×3);
  - il titolo del pulsante («(2d8+3) ×2»).

  Letale e fatale passano da `criticalDamage`, la stessa regola dello statblock delle evocazioni: il dado del tratto si aggiunge dopo la moltiplicazione e, col fatale, i dadi del Colpo cambiano taglia. I dadi di un altro tipo e la precisione si sommano e raddoppiano.
- `src/components/common/PetAttackRolls.tsx`:
  - nuova riga `.pet-damage-rolls`, sorella della riga del tiro per colpire, che resta coi suoi tre pulsanti;
  - nuova prop `preyPrecision`;
  - l'etichetta è bilingue (`labelParts`): «Lupo - Fauci: Danno (perforante)», «… Danno critico (×2) (perforante)», «… Danno triplo (×3) (perforante)», «… (perforante) (+1d4 veleno)», «…, contro la preda (+2d8 precisione)», e con Masterful Companion «…, contro la preda, 2° colpo a segno (+2d8 precisione)».
- `src/hooks/useDiceRoller.tsx`: opzione `damage` di `rollDice`, che diventa `DiceRoll.damage`. Lo stesso marchio dei tiri di danno dei mostri: la finestra e il registro della sessione mostrano il tipo come icona (`isDamageRoll`, `SESSION_ROLL_FIELDS` lo portano già).
- `src/components/desktop/PetsPanel.tsx`: passa `preyPrecision={prey?.precision}` (una riga).
- `src/styles/pet-damage-rolls.css` (nuovo): stesso aspetto di `pet-attack-rolls.css`, 44 px di altezza sul telefono.
- `src/i18n/it.ts` / `en.ts`: `pets.preyHit1-3` («1° / 2° / 3° colpo a segno», «1st / 2nd / 3rd hit»). Le altre parole riusano chiavi esistenti: `weapons.damage`, `weapons.critical`, `weapons.triple`, `gm.rollCriticalDamage`, `gm.rollTripleDamage`, `gm.rollTripleHint`, `dice.damageRoll`, `pets.attackVsPrey(InLabel)`.
- `src/audit/testoItComponenti.ts`: variante «danni e precisione» di `PetAttackRolls`, così il giro del testo italiano a schermo controlla anche la riga nuova.
- Fixture QA `DCP1-inventore-costrutto-L3`, `DCP2-druido-scorpione-L5` (`qaFixturesO3S2.ts`, `no` 490-491, README delle fixture).
- Documentazione: `docs/MAPPA-APP.md` (2.7: chi usa `planMultipliedRoll`; 2.14: trappola «Tiri dei Colpi dei compagni, una fonte sola») e `docs/CSS-MAPPA.md` (riga di `pet-damage-rolls.css`).

**Dadi delle regole (punto 2).** Il tiro legge `attack.damage`, la formula che la carta già scrive, prodotta da `buildPetAttack` in `src/data/pets.ts`:
- numero di dadi per stadio, 3 con la specializzazione;
- danno extra di agile e selvaggio, raddoppiato dalla specializzazione;
- dadi di un altro tipo (veleno del pungiglione: 2d4 se specializzato);
- bonus per dado dell'eidolon.

Il «Special» di Apocalypse Rider della #715, ancora aperta, sta nello stesso punto: `computeAnimalCompanionCombat` passa a `buildPetAttack` l'attacco scelto con `die: nextDamageDie(attack.die)`, e la formula esce già col dado più grande. Quindi, a #715 unita, il tiro lo porta **senza altro codice**. Non ho toccato `pets.ts` né `companionStats.ts`, per non andare in conflitto con la #715.

Nota per l'unione: la #715 scrive nella sua riga di MAPPA-APP 2.14 «(i compagni non tirano i danni)». Dopo questa PR quella frase va tolta.

**Regola.**
- Player Core p. 407, «Doubling and Halving Damage». Parafrasi: si tira il danno normalmente, con tutti i modificatori, poi si raddoppia il totale; i benefici che vengono solo dal critico (il dado del fatale) non si raddoppiano.
- Player Core p. 282: il dado di letale e fatale si tira dopo il raddoppio.
- Precisione, Player Core, Ranger, Hunter's Edge: «The first time you hit your hunted prey in a round, you also deal 1d8 additional precision damage» (2d8 all'11°, 3d8 al 19°).
- Masterful Companion (feat 18): il compagno prende il beneficio del masterful hunter; secondo e terzo colpo, valori già in `getPetPreyView`.
- La precisione è danno che si raddoppia sul critico come il resto: p. 407 non la esclude.

**Casi limite coperti da test:**
- normale / ×2 / ×3;
- dadi di un altro tipo che raddoppiano;
- precisione che raddoppia;
- letale (dado fuori dalla moltiplicazione);
- fatale (taglia del dado e dado in più);
- formula senza dadi, che non dà nessun pulsante;
- tutte le formule di tutti i compagni (ogni tipo, stadio, con e senza specializzazione) e di tutti gli eidolon, anche con Ranged Combatant e bonus per dado, tirabili;
- specializzazione: 2d8 contro 3d8.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- Prima del fix: `npx vitest run src/utils/petDamageRoll.test.ts src/components/desktop/PetAttackRolls.danni.dom.test.tsx` rosso. Modulo mancante; 9 su 10 rossi nella scheda; «senza Precisione» verde, com'era atteso.
- Dopo il fix, `--poolOptions.forks.maxForks=2`:
  - `petDamageRoll.test.ts` (14), `PetAttackRolls.danni.dom.test.tsx` (11), `PetAttackRolls.mazzoTavolo.dom.test.tsx`, `GlobalDiceDisplay.mazzoTiri.dom.test.tsx`, `SummonCard.test.tsx`: verdi;
  - `PetsPanel*`, `InventorModal*`, `InventorInvestigatorModals`, `ArchetypeModals.it`, `ClassModalsCr13Texts`, `lotto2i/2jDettaglio`, `Reanimator`, `slugComponenti.featId`, `italianMetersSr4a`, `useDiceRoller*`: 23 file, 244 test verdi;
  - `QA_FIXTURES_WRITE=1 … qaFixtures.test.ts -t DCP` (genera le due fixture), poi `qaFixtures.test.ts` intero: 3050 verdi, 32 saltati.
- `SummonCard.danni.dom.test.tsx` (nuovo, prova del censimento sulle evocazioni): verde.
- `npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts` (10 verdi, 3 saltati) e `testoItEn.audit.test.ts` (7 verdi, 1 saltato): verdi, con la variante nuova di `PetAttackRolls`.
- `npx eslint` sui file toccati: 0 errori. Resta 1 avviso preesistente in `useDiceRoller.tsx:93` (`react-refresh`).
- `npx tsc -b`: **non lanciato**. Sul PC giravano già altri 6 processi pesanti di altre sessioni; i tipi li controlla `check:delegato` al via del coordinatore.
- `check:delegato` e `test:guardie`: **non lanciati**, come chiede il brief («solo al mio via, dopo la revisione»).
- test:guardie: esito non ancora disponibile, da lanciare al via del coordinatore.

## Checklist

1. Test rosso prima del fix: sì. Visti rossi prima dell'implementazione; il test dello scorpione era rosso anche per un errore del test (`indexOf` su un secondo array), corretto.
2. Stringhe in entrambe le lingue: sì. Tre chiavi nuove in `it.ts` / `en.ts`; etichette provate in italiano e in inglese.
3. Nomi inglesi nell'interfaccia italiana: sì. Il tipo passa da `localizeSpellDamage` (perforante, veleno, precisione); niente slug; variante aggiunta al giro `testoIt`.
4. Slug e `_id`: n.a. Nessun rilevatore nuovo di talento; la precisione viene da `getPetPreyView`, già provato.
5. Livello: sì, per la parte nuova. Specializzazione 2d8 → 3d8 (stadio e specializzazione); la precisione per livello viene da `getProgressionValue('hunt-prey-precision')`, già esistente, provata al 5° (1d8) e in fixture al 16° (2d8).
6. Righe inerti nel pannello situazionale: n.a. Nessuna riga situazionale; la precisione contro la preda è un tiro a parte, perché dipende dal bersaglio.
7. Dati calcolati salvati nell'inventario: n.a. Nulla si salva: il tiro legge la formula calcolata.
8. Desktop e mobile: sì. Un solo componente per entrambe le schede (`MobileCharacterSheet` usa `PetsPanel`); 44 px sul telefono; schermate in «Da ricontrollare» a 1440 e 375.
9. Doppia applicazione: sì. Dadi, specializzazione e Apocalypse solo in `buildPetAttack`; il componente non aggiunge nulla oltre alla precisione contro la preda, che non sta nella formula della carta (è una nota a parte, `petPreyAttackNote`). Le evocazioni restano sul loro statblock, nessun doppio pulsante.
10. Il report dice quello che fa il codice: sì. Conteggi dai comandi qui sopra.
11. Regola dal manuale: sì. Player Core p. 407 e p. 282, Precisione e Masterful Companion; casi limite con test.
12. Advisor: sì. Vedi «Advisor».
13. Estensione ad altri oggetti: n.a. Un solo meccanismo per tutti i compagni, provato su lupo, scorpione, cavallo (classe), eidolon angelo, costrutto e il giro su tutti i tipi.
14. Test di tutta l'area: sì. Lanciati i test che montano `PetsPanel`, `ClassCompanionPanel`, `InventorModal`, `PetAttackRolls`, `SummonCard` e quelli di `useDiceRoller`.
15. Tutte le strade dello stesso dato: sì. Lettori di `attack.damage`: testo della carta (`DamageFormula`, invariato), tiro nuovo; etichetta → finestra (`DamageLabel` / `isDamageRoll`), registro della sessione (`SESSION_ROLL_FIELDS` porta `damage`, `doubled`, `damageFactor`), dadi 3D (stessa strada di `rollDice`).
16. Collisioni e doppioni: sì. Chiavi React per modo e per colpo; la riga del tiro per colpire non cambia (i test esistenti contano i suoi pulsanti); nessuna chiave di testi creatura.

## Test visti rossi prima del fix

- `src/utils/petDamageRoll.test.ts` › tutti (modulo `petDamageRoll` assente).
- `src/components/desktop/PetAttackRolls.danni.dom.test.tsx`:
  - › compagno animale: una riga di danno per Colpo…
  - › critico ×2 e triplo ×3…
  - › i pulsanti dicono la formula…
  - › scorpione…
  - › eidolon…
  - › in inglese…
  - › Ranger con la Precisione…
  - › compagno nella finestra di classe…
  - › costrutto dell'Inventore…
- «senza il vantaggio Precisione: nessuna riga» era già verde: è un test di non regressione.
- «Masterful Companion» è nato dopo il componente e non è mai stato rosso: copre la resa di più righe; il calcolo della formula è già coperto dai test rossi di `petDamageRoll`.

## Misure CSS

- Letto `docs/CSS-MAPPA.md` (lista «Prima di toccare un CSS»): sì. Regola messa in un file nuovo, `src/styles/pet-damage-rolls.css`, importato da `PetAttackRolls.tsx`. Motivo: è la riga del componente che ha già il suo CSS, e la #715 aperta modifica `pet-attack-rolls.css` nelle stesse righe (media query in fondo): un file a parte evita il conflitto. Riga aggiunta nella tabella di CSS-MAPPA.
- Elementi toccati: `.pet-damage-rolls`, `.pet-damage-rolls-label`, `.pet-damage-rolls-prey`, `.pet-damage-roll` (carte dei compagni nella linguetta Compagni, finestre di classe, finestra dell'Inventore).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .pet-damage-rolls | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| .pet-damage-roll | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| .pet-damage-rolls-prey | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Da ricontrollare nel browser

Ogni riga a 1440 e a 375, in italiano e in inglese (lingua dal menu). Nessun tiro va fatto in una sessione GM, salvo la riga 7.

1. **Fixture `O3S2-ranger-compagno-L16`, linguetta Compagni, carta «Lupo».**
   - Passi: guarda la carta sotto l'attacco «Fauci» (+22 • 2d8+3).
   - Atteso:
     - sotto la riga «Tiro per colpire +22 +17 +12» c'è la riga «Tiro danni» con «2d8+3», «Critico», «Triplo (×3)»;
     - più sotto, la riga «Contro la preda (+2d8)» con gli stessi tre pulsanti;
     - a 375 tutti i pulsanti sono alti 44 px e vanno a capo senza uscire dalla carta.
2. **Stessa carta: «2d8+3».**
   - Atteso nella finestra dei dadi: titolo «Lupo - Fauci: Danno» con l'icona del perforante; formula 2d8+3; totale da 5 a 19.
   - In inglese: «Wolf - Jaws: Damage».
3. **Stessa carta: «Critico».**
   - Atteso: titolo «Lupo - Fauci: Danno critico (×2)» + icona; riga del conto «(2d8+3) ×2 = N»; N pari, da 10 a 38.
   - «Triplo (×3)»: «Danno triplo (×3)», conto «(2d8+3) ×3», da 15 a 57.
   - Il passaggio del mouse su «Triplo (×3)» mostra «Danno triplo (×3): (2d8+3) ×3.» seguito dalla nota delle carte opzionali.
4. **Stessa carta, riga «Contro la preda (+2d8)»: «Danno».**
   - Atteso: titolo «Lupo - Fauci: Danno (perforante), contro la preda (+2d8 precisione)»; formula 2d8+3+2d8; totale da 7 a 35.
   - Il suo «Critico»: conto «(2d8+3+2d8) ×2».
5. **Fixture `DCP2-druido-scorpione-L5`, linguetta Compagni, carta dello scorpione.**
   - Passi: guarda «Pungiglione» (+10) e premi il primo pulsante della riga «Tiro danni».
   - Atteso:
     - il pulsante dice «1d6+3+1d4»;
     - titolo del tiro «Scorpione - Pungiglione: Danno (perforante) (+1d4 veleno)», con le icone del perforante e del veleno;
     - totale da 5 a 13;
     - «Critico»: «(1d6+3+1d4) ×2», da 10 a 26;
     - «Chela» ha «1d6+3», «Critico», «Triplo (×3)».
6. **Stessa fixture, finestra del Druido (dalla scheda, il pulsante della classe), linguetta «Compagno».**
   - Atteso: le stesse righe e gli stessi titoli della riga 5, senza la riga «Contro la preda».
7. **Stessa fixture con una sessione GM aperta sull'altra porta (5181 GM / 5182 giocatore), «1d6+3+1d4» dalla carta.**
   - Atteso: nel registro del GM il tiro arriva una volta, con l'icona del tipo e il totale della finestra del giocatore.
   - Col «Critico» il registro mostra «(1d6+3+1d4) ×2 = N».
8. **Fixture `DCP1-inventore-costrutto-L3`, finestra dell'Inventore, linguetta «Innovazione», blocco del costrutto.**
   - Atteso:
     - «Schianto»: riga «Tiro danni» con «1d8+3», «Critico», «Triplo (×3)»; titolo del tiro con «(contundente)»; totale da 4 a 11;
     - «Lama»: «1d6+3», titolo con «(tagliente)», da 4 a 9.
9. **Fixture `D-evocatore-eidolon-L5`, linguetta Compagni, carta «Zephyr».**
   - Atteso:
     - «Artiglio» (+13): «1d8+4», titolo «Zephyr - Artiglio: Danno (tagliente)», da 5 a 12;
     - «Fauci» (+13): «1d6+4», da 5 a 10.
10. **Solo dopo l'unione della #715: fixture `AR1-guerriero-cavalcatura-apocalisse-L16`, linguetta Compagni, carta «Pallido».**
    - Passi: nel menu «attacco con un dado in più» scegli lo Zoccolo.
    - Atteso: il primo pulsante della riga «Tiro danni» dello Zoccolo mostra la stessa formula scritta accanto all'attacco, col dado aumentato (d8 al posto di d6), e il tiro usa quel dado.
    - Numeri esatti non ricavati qui: il codice della #715 non è in questo branch.

## Non verificato

- `tsc -b`, `check:delegato`, `test:guardie`: da lanciare al via del coordinatore. `testoIt` e `testoItEn` sono già stati lanciati da soli, e sono verdi.
- Browser: nessuno, per regola del brief (righe sopra).
- Apocalypse Rider: provato solo per costruzione. Il tiro legge `attack.damage` e la #715 mette lì il dado più grande; nessun test in questo branch, perché il codice della #715 non c'è. Dopo l'unione un test potrebbe controllare che il tiro dello Zoccolo di AR1 contenga il d8.
- Danno normale sotto 1: il minimo 1 vale solo per i tiri moltiplicati, come per i Colpi del personaggio. Nessun compagno ha una formula che può scendere a 0: tutte hanno Forza ≥ 0.

## Visto di passaggio

- Effetti dei compagni scritti solo nel testo delle capacità e non nella formula. Sono situazionali o dipendono dal bersaglio, quindi fuori da questo lotto:
  - gatto: 1d4 di precisione contro un bersaglio impreparato;
  - tasso: Furia del Tasso, +4 / +2 al danno;
  - rinoceronte: carica con +1d8;
  - squalo: strappo;
  - benefici di supporto, che danneggiano col Colpo del PG.

  Da valutare come spunte sul tiro del compagno: lotto a parte, da assegnare se il coordinatore lo ritiene una funzione mancante.
- La finestra di classe non mostra né la Fitta né la precisione contro la preda: lo fa solo la linguetta Compagni (`getPetPreyView` passato solo da `PetsPanel`). Era già così per la Fitta.
- La stampa (`printSheet.ts`) non scrive gli attacchi dei compagni (solo la taglia): una scheda stampata non li ha.

## Altri lettori controllati

`DamageFormula` della carta (invariato), `isDamageRoll` / `DamageLabel` (finestra), `SESSION_ROLL_FIELDS` / `isDamage` (sessione), `multipliedBreakdown` (riga del conto), `GMMonsterStatBlock` con `ownerRoll` (evocazioni: invariato, nessun doppione), `testoItComponenti.ts` (audit del testo a schermo).

## Decisioni

- **Pulsante ×3 sempre presente.** Come per i Colpi del personaggio, dove `GlobalDiceDisplay` non mette condizioni, e per le evocazioni.
- **Etichette** come quelle delle evocazioni («Danno critico (×2)», «Danno triplo (×3)»): compagni ed evocazioni si leggono allo stesso modo nel registro del GM.
- **Precisione contro la preda come riga a parte, non come spunta.** Dipende dal bersaglio, ed è lo stesso schema della riga «Contro la preda» della Fitta. Una riga per colpo a segno solo con Masterful Companion; con un solo dado la riga non nomina il colpo («primo colpo del round» è già nella nota sopra).
- **Nuove stringhe «1° / 2° / 3° colpo a segno»**: frase d'interfaccia, non un termine di gioco; coerente con il testo esistente «secondo colpo +{dice}».
- **CSS in un file nuovo** (vedi «Misure CSS»).
- **Fixture in `qaFixturesO3S2.ts`** (fixture dei compagni) e non in un file nuovo da registrare in `qaFixtures.ts`, che la #715 modifica nella stessa riga.

## Advisor

2 consultazioni.

La seconda, a lavoro finito, ha portato:
- il test che prova le evocazioni (`SummonCard.danni.dom.test.tsx`);
- il giro degli audit `testoIt` / `testoItEn` sulla variante nuova;
- il lint dei file cambiati per ultimi;
- la verifica di «Lama» (`CONSTRUCT_ATTACK_IT`).

La prima, prima di scrivere il codice, ha cambiato:
- nel censimento, ho verificato che le evocazioni avevano già il tiro (correzione del brief);
- i pulsanti del danno stanno in un gruppo sorello, per non toccare i test esistenti che contano i pulsanti del tiro per colpire;
- il marchio `damage` passa a `rollDice`, invece di riusare `element`, che colora i dadi;
- la riga di precisione contro la preda è inclusa;
- ho ridotto i conflitti con la #715 (CSS e chiavi).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: i tiri di danno «nuovi» fuori da `openDiceBoxWith*` sono ormai molti (barbaro, compagni, mostri, attivazioni). Un test che, per ogni chiamata a `rollDice` con `multiply`, controlli che passi anche `damage` o dati d'arma, così da avere l'icona del tipo, avrebbe evitato di doverlo cercare a mano in `isDamageRoll`.

---

# Seconda parte: spunte delle capacità dei compagni sul tiro

Richiesta del coordinatore dopo ff2f7a892, in commit separati nella stessa PR #716.

## Esito

Fatto. Le capacità dei compagni che cambiano il tiro di un loro Colpo e che erano solo testo sulla carta ora sono **spunte sopra il tiro del Colpo** («Capacità sul tiro»), **spente di partenza**.

Ogni spunta:
- dice cosa aggiunge, per esempio «Carica del Cinghiale (+2 al tiro per colpire)» o «Furia del Tasso (+4)»;
- entra nei numeri dei pulsanti (tiro per colpire), nella formula del danno, nel conto del critico e nell'etichetta del tiro;
- è del compagno, non della riga: la Furia del Tasso accesa sulle fauci è accesa anche sull'artiglio, e lo stesso compagno di classe ha le stesse spunte nella linguetta Compagni e nella sua finestra di classe;
- se vale per un Colpo solo (cariche, Avvitamento Mortale, Colpo Furioso) si spegne dopo il tiro che la usa: il tiro per colpire per i bonus al tiro, il tiro dei danni per i dadi. Le altre (Furia del Tasso, precisione del gatto, colpi spirituali) restano accese finché il giocatore le spegne. Il `title` della casella lo dice.

Due casi non sono spunte, perché non dipendono da una scelta del giocatore:
- **Dilaniare dello squalo** è un pulsante a parte nella riga del danno delle fauci (2d8 taglienti, 3d8 se specializzato). È un danno a sé dopo il Colpo, non viene raddoppiato dal critico del Colpo e ha le sue resistenze.
- **Due regole sempre attive** che prima mancavano dai numeri:
  - il +1 fuoco dell'eidolon elementale del fuoco, fuori dal totale come i danni di un altro tipo, ×2 / ×3 sul critico;
  - la penalità −3/−6 di Nimble Form sugli attacchi agili dell'eidolon.

## Censimento (capacità con un effetto sul tiro che era solo testo)

Fonte: le capacità di tutti i tipi di compagno animale a tutti gli stadi, le specializzazioni, le capacità degli eidolon (15 tipi) e le note dei talenti dell'eidolon. Ogni regola è verificata sul manuale o sulla description Foundry.

| Capacità | Effetto sul tiro (fonte) | Come è ora |
|---|---|---|
| Gatto, Predatore da Imboscata | +1d4 precisione contro un bersaglio impreparato (Player Core) | spunta, finché la spegni; tutti i Colpi del gatto |
| Tasso, Furia del Tasso | +4 danni con le fauci, +2 con l'artiglio, per 1 minuto (Player Core) | spunta, finché la spegni; da agile/selvaggio |
| Cinghiale, Carica del Cinghiale | +2 di circostanza al tiro per colpire della zanna dopo 6 m (Player Core) | spunta, un Colpo (tiro per colpire) |
| Coccodrillo, Avvitamento Mortale | +2 di circostanza al tiro per colpire delle fauci contro la creatura afferrata (Player Core) | spunta, un Colpo (tiro per colpire) |
| Rinoceronte, Carica del Rinoceronte | +2d8 perforanti col corno dopo 6 m (testo della carta, Pathfinder #177) | spunta, un Colpo (tiro dei danni) |
| Squalo, Dilaniare | 2d8 taglienti (3d8 specializzato) dopo un colpo con le fauci (Player Core) | pulsante a parte nella riga delle fauci |
| Eidolon angelo, Colpi Consacrati | +1 spirituale contro creature empie o deboli al sacro (Impossible Magic) | spunta, finché la spegni; fuori dal totale |
| Eidolon demone, Colpi Demoniaci | +1 spirituale contro creature sacre o deboli all'empio | spunta, finché la spegni; fuori dal totale |
| Eidolon psicopompo, Tocco Spirituale | +1 vuoto contro un vivente o +1 vitale contro un non morto | due spunte alternative (accenderne una spegne l'altra) |
| Eidolon fantasma della rabbia, Colpo Furioso | Colpo in mischia: +1 dado dell'arma e +1 di circostanza ai danni; 2 e +2 dal 10°, 3 e +3 dal 18° (Impossible Magic) | spunta, un Colpo (tiro dei danni); niente spunta sull'attacco a distanza |
| Eidolon bestia, Carica della Bestia | +1 di circostanza al tiro per colpire dopo 6 m in linea retta | spunta, un Colpo (tiro per colpire) |
| Eidolon elementale del fuoco | +1 fuoco con gli attacchi senz'armi (description Foundry) | sempre, fuori dal totale (prima mancava) |
| Nimble Form (talento dell'eidolon) | penalità −3/−6 con gli attacchi agili (description Foundry) | sempre, nei pulsanti del tiro per colpire (prima era solo una nota) |

### Lasciate fuori, con il motivo

- **Benefici di supporto** di tutti i compagni (orso 1d8, uccello 1d4 sanguinamento, cinghiale 1d6 sanguinamento, drake 1d4 fuoco, scorpione 1d6 veleno, squalo 1d8, triceratopo 1d8, carica del cavallo +2 per dado, e quelli che danno condizioni): cambiano i Colpi **del personaggio**, non quelli del compagno. Il loro posto è fra le spunte del Colpo del personaggio (pannello situazionale o finestra dei dadi dell'arma), cioè un altro sistema. Funzione mancante segnalata al coordinatore.
- **Soffi ed esplosioni** (nomi inglesi): Fire Breath del drake, Dragon Breath, Empower Breath, Elemental Burst, Field of Roots, Unfathomable Mind. Sono tiri d'area con un tiro salvezza, non un Colpo. Funzione mancante (un pulsante di danno d'area per il compagno), segnalata al coordinatore.
- **Constrict del serpente**: danno fisso (12, o 20 da specializzato) con un tiro salvezza base. Non c'è niente da tirare.
- **Throw Rock dell'alberello**: è un Colpo a distanza nuovo, non un modificatore. Va nella lista degli attacchi di `computeAnimalCompanionCombat`, che la #715 sta cambiando nello stesso punto. Funzione mancante, da fare dopo l'unione della #715.
- **Manovre con più Colpi o con una condizione e nessun numero**: Takedown, Bear Hug, Flyby Attack, Cat Pounce, Darting Attack, Lumbering Knockdown, Overwhelm, Grab and Sting, Wing Thrash, Whirlwind Maul, Draconic Frenzy, Elemental Maelstrom, Tendril Strike. Sono Colpi normali (o una prova di Atletica) che aggiungono una condizione o un movimento.
- **Reazioni**: Surprising Anatomy, Dutiful Retaliation. Sono un Colpo normale.
- **Drain Life dell'eidolon non morto**: danno fisso (metà del livello, vuoto), deciso dal tiro salvezza del bersaglio dopo il colpo, e non raddoppiato dal critico (il critico peggiora il tiro salvezza). Non è un tiro.
- **Seething Frenzy del fantasma della rabbia**: è Boost Eidolon (già fra gli incantesimi di collegamento dell'eidolon). Solo insieme al Colpo Furioso il bonus diventa 3 per dado, e l'app non distingue un Boost Eidolon venuto dalla frenesia da quello lanciato. Da fare se il coordinatore lo vuole: una spunta «in frenesia» sul Colpo Furioso.
- **Bloodletting Claws**: danno persistente, che è una condizione del bersaglio tirata a fine turno, non parte del tiro del Colpo. Resta la nota sulla carta.
- **Hobbling Criticals**: tiro salvezza del bersaglio, nessun numero sul tiro.
- **Spirit-blessed, unicorno**: tocco spettrale e tratto sacro, nessun numero.
- **CA −1 della Furia del Tasso e di Seething Frenzy**: è la CA, non un tiro. La carta non cambia: la spunta vive sul tiro del Colpo.

## File e comportamento (seconda parte)

- `src/utils/petStrikeOptions.ts` (nuovo): dalle capacità che le statistiche del compagno già restituiscono (`abilities`; `notes` per Nimble Form), per un attacco, restituisce le spunte, i tiri a parte, le regole sempre attive e la penalità agile. Stadio e livello arrivano dalle capacità stesse: le manovre avanzate ci sono solo da agile o selvaggio, le capacità dell'eidolon dal loro livello. `sumPetTicks`: tra i bonus al tiro per colpire (tutti di circostanza) vale il più alto; dadi, fissi e danni di altro tipo si sommano.
- `src/utils/petStrikeTicks.ts` (nuovo): spunte accese per compagno, solo di sessione come quelle del personaggio, e l'hook `usePetTicks`. La chiave è `petStrikeKey(id della scheda, id del pet)`. `beginPetStrike` / `endPetStrike` chiudono il Colpo al tiro dei danni o al tiro per colpire seguente.
- `src/utils/petDamageRoll.ts`: `planPetDamageRoll` riceve un parametro in più, opzionale (`ticks`: dadi e fisso delle spunte), messo prima della moltiplicazione. Il resto è invariato.
- `src/components/common/PetAttackRolls.tsx`: nuova prop `companion` (`key`, `abilities`, `notes`). Gruppo `.pet-strike-ticks` sopra il tiro per colpire. Le spunte entrano in:
  - i bonus dei pulsanti (anche quelli contro la preda);
  - la formula e l'etichetta del danno;
  - `typedExtras` per spirituale, vuoto, vitale e fuoco, moltiplicati per 2 o 3 come in `GlobalDiceDisplay`.

  Si spengono dopo il tiro che le usa. Dilaniare è nel gruppo `.pet-damage-rolls-separate`, fuori dai tre pulsanti del danno. L'etichetta del tiro per colpire ora nasce da `renderRollLabel(labelParts)`: il testo è lo stesso di prima, e i test del mazzo lo provano.
- `PetsPanel.tsx`: `renderCombatDetails` riceve l'id del pet e passa `companion` (anche per l'eidolon, con le note). `ClassCompanionPanel.tsx`: passa `companion` con `card.id`, la stessa chiave della linguetta Compagni. Il costrutto dell'Inventore non ha capacità del genere, quindi non passa niente.
- `pet-damage-rolls.css`: `.pet-strike-ticks`, `.pet-strike-tick` (altezza 28px, 44px sul telefono), `.pet-damage-rolls-separate` (come la riga contro la preda).
- `it.ts` / `en.ts`: `pets.tick.group`, `toAttack`, `oneStrike`, `untilOff`, `vsLiving`, `vsUndead`. Sono frasi d'interfaccia; i nomi delle capacità vengono dalle carte (`nameIt`), quindi nessun termine nuovo.
- `testoItComponenti.ts`: variante «spunte delle capacità».
- Fixture `DCP3`-`DCP9` (`qaFixturesO3S2.ts`, `no` 492-498) e il loro README; `MAPPA-APP.md` §2.14, `CSS-MAPPA.md`.

## Comandi eseguiti (seconda parte)

- `npx vitest run src/utils/petStrikeOptions.test.ts src/components/desktop/PetAttackRolls.spunte.dom.test.tsx --poolOptions.forks.maxForks=2`: rossi prima dell'implementazione (moduli mancanti), poi 10 + 13 verdi.
- Gli stessi, più `petDamageRoll.test.ts` e i tre `PetAttackRolls.*.dom.test.tsx`: 63 verdi.
- `PetsPanel*` (7 file), `classiCondiviseModali`, `GlobalDiceDisplay.mazzoTiri`, `rangerFeatEffects`, `i18nParity`, `dictionaries`, `itDictionaryEnglishScan`, `glossarioVietati`, `scansioneIt`, `caratteriSospetti`: 17 file, 322 verdi.
- `--config vitest.audit.config.ts src/audit/testoIt.audit.test.ts src/audit/testoItEn.audit.test.ts`: 17 verdi, 4 saltati (come prima).
- `QA_FIXTURES_WRITE=1 … qaFixtures.test.ts -t DCP`: primo giro rosso, perché nel controllo avevo scritto 2d8+4 al posto del vero 2d8+8 (selvaggio); poi verde. `qaFixtures.test.ts` intero: 3083 verdi. Gli otto test che leggono le fixture (`classCompanionUnified` e altri): 204 verdi.
- `eslint` sui file toccati: pulito.
- Controllo dei tipi **limitato** ai file toccati, con un tsconfig ridotto nello scratchpad: nessun errore nei file nuovi o cambiati. Restano errori del solo config ridotto (librerie ES2022, dichiarazioni di `@3d-dice`), che compaiono anche nei file non toccati. **`tsc -b` completo non eseguito**: sul PC girano altri processi node.
- `check:delegato` e `test:guardie`: non eseguiti, aspettano il via del coordinatore.
- Dopo le correzioni chieste dall'advisor (chiave per scheda, Colpo mancato, fixture DCP6-DCP9):
  - `QA_FIXTURES_WRITE=1 … -t DCP`: 99 verdi;
  - controllo dei tipi limitato, ora anche su `qaFixturesO3S2.ts`: nessun errore nei file toccati;
  - `eslint`: pulito;
  - test delle spunte, dei tiri e dei pannelli dei compagni, `qaFixtures.test.ts` intero, `classCompanionUnified`, `i18nParity`: 17 file, 3433 verdi.

## Test visti rossi prima del fix (seconda parte)

`petStrikeOptions.test.ts` e `PetAttackRolls.spunte.dom.test.tsx`: rossi alla prima esecuzione perché `petStrikeOptions.ts` e `petStrikeTicks.ts` non esistevano (errore di import, 0 test eseguiti). Non li ho visti rossi per un'asserzione sbagliata: l'ordine è stato «test scritti, rossi, implementazione».

Dopo la revisione dell'advisor, due test nuovi: «Colpo mancato» e «due schede con lo stesso compagno di classe». Li ho visti rossi rimettendo per un attimo il comportamento vecchio (chiave senza id della scheda, nessuno spegnimento al tiro per colpire seguente): 2 falliti, «expected true to be false». Poi il codice corretto: 16 verdi.

## Misure CSS (seconda parte)

Non misurato: nessun browser, secondo il brief. Le regole sono nuove e con selettori propri (`.pet-strike-ticks`, `.pet-strike-tick`, `.pet-damage-rolls-separate`), nello stesso file della prima parte. Da ricontrollare nel QA, ricette S2 e S7.

## Da ricontrollare nel browser (seconda parte)

Fixture in `scripts/qa/fixtures/`. Ogni riga va fatta a 1440 e a 375, in italiano e in inglese dove ci sono testi.

- **S1. DCP3 Ranger L10, linguetta Compagni, carta del tasso.** Sopra il tiro per colpire di Fauci e di Artiglio c'è «Capacità sul tiro» con «Furia del Tasso (+4)» e «Furia del Tasso (+2)», entrambe spente. Accendi quella delle Fauci: si accende anche quella dell'Artiglio. «Danno» delle Fauci tira `2d8+8+4`, etichetta «… - Fauci: Danno (perforante) (+4 Furia del Tasso)». Quello dell'Artiglio tira `2d6+8+2`. Dopo i tiri la spunta resta accesa; spegnila e il danno torna `2d8+8`. In inglese: «Badger Rage (+4)», etichetta «(+4 Badger Rage)».
- **S2. DCP3, finestra del Ranger, linguetta del compagno.** La stessa spunta è già accesa se l'hai accesa nella linguetta Compagni (stato del compagno, non della finestra). A 375 le caselle sono alte almeno 44px e vanno a capo senza uscire dalla carta.
- **S3. DCP4 Evocatore L10, linguetta Compagni, eidolon «Ira».** Spunta «Colpo Furioso (+2d8 +2)» sul Pugno; sul Tentacolo «(+2d6 +2)». Accesa sul Pugno, «Danno» tira `1d8+6+2d8+2`, etichetta «Ira - Pugno: Danno (contundente) (+2d8 +2 Colpo Furioso)», e la spunta si spegne. Accesa di nuovo, «Critico» tira la stessa formula con il totale ×2. Il `title` della casella dice «Solo per questo Colpo: si spegne dopo il tiro che la usa».
- **S4. DCP5 Druido L8, carta di classe del cinghiale (linguetta Compagni e finestra del Druido).** Spunta «Carica del Cinghiale (+2 al tiro per colpire)»: accesa, i tre pulsanti del tiro per colpire passano da +15/+10/+5 a +17/+12/+7. Il primo tira `1d20+17`, etichetta «… - Zanna: Tiro per colpire (1° attacco) (+2 Carica del Cinghiale)», e la spunta si spegne: i pulsanti tornano a +15.
- **S5. DCP5, carta del gatto «Micio».** Spunta «Predatore da Imboscata (+1d4 precisione)» su Fauci e Artiglio. Accesa: «Danno» delle Fauci tira `2d6+6+1d4`, etichetta «Micio - Fauci: Danno (perforante) (+1d4 precisione Predatore da Imboscata)». Resta accesa. «Critico»: stessa formula, totale ×2.
- **S6. Sessione GM (5181/5182 o finta).** Il giocatore DCP4 tira «Danno» del Pugno con Colpo Furioso acceso: nel registro del GM si legge l'etichetta in italiano e in inglese (vista del GM in inglese), con la parte «(+2d8 +2 Colpo Furioso)» / «(+2d8 +2 Furious Strike)».
- **S7. Senza capacità.** DCP1 (costrutto) e DCP2 (scorpione L5, giovane-maturo): nessun gruppo «Capacità sul tiro». I tiri sono come nella prima parte (righe 1-10 sopra).
- **S8. DCP6 Druido L8, carta di classe dello squalo.** Nessuna spunta. Nella riga del danno delle Fauci (2d8+7), dopo i tre pulsanti, c'è «Dilaniare» con il pulsante «2d8»: tira `2d8`, etichetta «… - Dilaniare: Danno (tagliente)», senza ×2. I tre pulsanti del danno restano tre.
- **S9. DCP6, rinoceronte «Corno» (linguetta Compagni).** Spunta «Carica del Rinoceronte (+2d8)» sul Corno, spenta. Accesa: «Danno» tira `2d8+7+2d8`, etichetta «Corno - Corno: Danno (perforante) (+2d8 Carica del Rinoceronte)», e la spunta si spegne. Colpo mancato: accendi la spunta, premi il primo tiro per colpire (+15), poi il secondo (+10): la spunta si spegne, e «Danno» tira `2d8+7`.
- **S10. DCP6, coccodrillo «Rollo».** Spunta «Avvitamento Mortale (+2 al tiro per colpire)» solo sulle Fauci, non sulla Coda. Accesa: tiro per colpire +17/+12/+7, il primo tira `1d20+17` e la spunta si spegne.
- **S11. DCP7 Evocatore L10, eidolon bestia «Zanna».** Le Fauci (agile) hanno i pulsanti +18/+15/+12 (Nimble Form), l'Artiglio +18/+13/+8. Spunta «Carica della Bestia (+1 al tiro per colpire)» su tutti e due: accesa, l'Artiglio passa a +19/+14/+9 e il tiro la nomina «(+1 Carica della Bestia)».
- **S12. DCP8 Evocatore L5, eidolon psicopompo «Vesper».** Due spunte su Pugno e Artiglio: «Tocco Spirituale, contro un vivente (+1 vuoto)» e «Tocco Spirituale, contro un non morto (+1 vitale)». Accendere la seconda spegne la prima. Con «contro un non morto» accesa, «Danno» del Pugno tira `1d8+4` e mostra a parte «+ 1» con l'icona vitale; «Critico» mostra «+ 2», «Triplo (×3)» «+ 3». In inglese: «Spirit Touch, vs an undead (+1 vitality)».
- **S13. DCP9 Evocatore L5, eidolon elementale del fuoco «Brace».** Nessuna spunta. Ogni danno di Pugno e Tentacolo mostra a parte «+ 1» fuoco (×2 / ×3 sul critico e sul triplo), etichetta «Brace - Pugno: Danno (contundente) (+1 fuoco Nucleo Elementale)».
- **S14. Eidolon angelo e demone** (stessa meccanica di S12, coperti dai test): Colpi Consacrati / Colpi Demoniaci «(+1 spirituale)».

## Non verificato (seconda parte)

- **Rinoceronte**: Pathfinder #177 non è tra i manuali. Il 2d8 viene dal testo della carta («2d8 se agile o selvaggio»). Il compagno indomito della megafauna, se esiste per il rinoceronte, avrebbe 1d8 alla lettera; ho scelto 2d8 (vedi Decisioni).
- **Colpo Furioso con un'arma letale o fatale**: i dadi in più restano del taglio del dado dell'arma. Il fatale cambia solo il primo termine (`criticalDamage`), quindi i dadi del Colpo Furioso non diventano d12. Nessun eidolon di base ha fatale.
- **+1 fuoco dell'elementale sull'attacco a distanza di Ranged Combatant**: la regola si riconosce dal tratto `fire` degli attacchi, che `eidolonFeats` dà solo agli attacchi 0 e 1. L'attacco a distanza (terzo) non riceve il +1 fuoco, anche se la regola dice «unarmed attacks». Va corretto in `eidolonFeats.ts` (tratto dell'elemento anche al terzo attacco), fuori dai file di questo lotto.
- **Penalità per attacchi multipli del Colpo Furioso** («conta come due attacchi»): non è un numero di questo tiro. Il giocatore prende il pulsante dell'attacco giusto per il Colpo successivo.
- Nessun controllo nel browser (brief). `tsc -b` completo non eseguito (vedi Comandi).

## Decisioni (seconda parte)

- **Dilaniare come pulsante, non come spunta** (il brief diceva «strappo dello squalo» fra le spunte). È un danno a sé dopo il Colpo. Messo nel tiro delle fauci come spunta, il critico lo raddoppierebbe e resistenze e debolezze si applicherebbero una volta sola.
- **Stato delle spunte per compagno, solo di sessione** (`petStrikeTicks.ts`), non nello store delle spunte del personaggio (`optionalRollStore.ts`). Quello store lavora per arma, selettore e sezione della finestra dei dadi: i tiri dei compagni non passano di lì. Uno store piccolo e separato non tocca la logica dei Colpi del personaggio.
- **Durata**: «un Colpo» si spegne col tiro che usa la spunta (le cariche col tiro per colpire, i dadi col tiro dei danni). Se il Colpo manca e il danno non si tira, la spunta di un dado accesa a quel tiro per colpire si spegne al tiro per colpire seguente dello stesso compagno, come `beginStrike` per il personaggio. Una spunta accesa dopo quel tiro è per il Colpo che segue e resta. Le spunte che dipendono dal bersaglio o durano un minuto restano finché il giocatore le spegne.
- **Chiave delle spunte = id della scheda + id del pet** (`petStrikeKey`). L'id del compagno di classe (`class-companion-<fonte>`) è uguale su ogni scheda: senza l'id della scheda, la Furia del Tasso accesa su un Ranger sarebbe accesa anche sul prossimo Ranger col tasso.
- **Bonus di circostanza al tiro per colpire**: tra più spunte vale il più alto (Player Core, «bonus dello stesso tipo»).
- **Il +1 fuoco dell'elementale e Nimble Form sempre attivi**: sono numeri della regola, non scelte del giocatore. Prima mancavano. Il +1 fuoco è sul tiro ma non nel testo «danno» della carta (`computeEidolonCombat` è nel pezzo che cambia la #715); va aggiunto al testo della carta all'unione.
- **Rinoceronte 2d8**: la manovra arriva solo da agile o selvaggio (o indomito), e il testo dà 2d8 per agile o selvaggio.
- **Nomi**: quelli delle carte (`nameIt`, senza il prefisso «Manovra Avanzata:» / «Speciale:»), quindi nessun termine nuovo da approvare. Il gruppo si chiama «Capacità sul tiro».

## Funzioni mancanti trovate (al coordinatore)

1. **Benefici di supporto** dei compagni sui Colpi del personaggio (dadi e danni persistenti): spunte sul Colpo del personaggio.
2. **Soffi ed esplosioni** dei compagni (drake, eidolon drago ed elementale, Campo di Radici, Mente Insondabile): un pulsante di danno d'area.
3. **Throw Rock** dell'alberello: fatto nella terza parte.
4. **+1 fuoco dell'elementale nel testo della carta**: fatto nella terza parte.
5. **+1 fuoco dell'elementale anche sull'attacco a distanza di Ranged Combatant**: fatto nella terza parte.

Le voci 1 e 2 sono il lotto successivo, dopo l'unione della #716 (decisione del coordinatore).

## Advisor (seconda parte)

2 consultazioni.

La seconda, a lavoro finito e prima del push, ha trovato tre problemi. Li ho corretti tutti:
- le spunte passavano da una scheda all'altra (chiave senza id della scheda);
- una spunta di danno sopravviveva a un Colpo mancato;
- mancavano le ricette di rinoceronte, squalo, Avvitamento Mortale, Carica della Bestia, psicopompo, elementale e Nimble Form (fixture DCP6-DCP9).

Ha chiesto anche il test della finestra di classe, il controllo dei tipi sulle fixture e la nota sul +1 fuoco dell'attacco a distanza.

La prima, prima del codice, ha portato:
- la regola di smistamento (spunta, pulsante a parte, regola sempre attiva, fuori con motivo);
- lo stato per compagno e non per riga;
- la durata di ogni spunta;
- la moltiplicazione dei `typedExtras` sul critico;
- i bonus di circostanza che non si sommano;
- le fixture con lo stadio che ha davvero la manovra;
- la verifica sui manuali di rinoceronte, Furia del Tasso, Colpo Furioso ed elementale.

# Terza parte: seguiti della revisione, #715 unita, Throw Rock e fuoco dell'elementale

## Esito

Fatto, in commit separati dopo `712cf3ef1`:

| Commit | Cosa |
|---|---|
| `b13faf38d` | unione della base `2e6f0c988` (#715 unita), senza conflitti |
| `6bae04880` | test del dado di Apocalypse Rider nel tiro dei danni; MAPPA 2.14 senza «(i compagni non tirano i danni)» |
| `e04535326` | finestra del Ranger con gli attacchi e i danni contro la preda (Fitta, Precisione) |
| `f6ee387f8` | Lanciatore propulsivo del costrutto: metà della Forza al danno |
| `76528ed72` | Throw Rock dell'alberello arboreo: Colpo a distanza col sasso |
| `bd77c3c3c` | +1 fuoco dell'eidolon elementale nella riga della carta e sull'attacco di Ranged Combatant |
| `22d048052` | fixture DCP10-DCP12, ricette e report |
| (dopo) | Sasso magico; tratto della gittata in metri e in italiano; fixture DCP13-DCP14, ricette T5-T9 |

## File e comportamento (terza parte)

- **Finestra del Ranger** (`ClassCompanionPanel.tsx`): passa a `PetAttackRolls` `flurry` e `preyPrecision` da `getPetPreyView(character, combat)`, come `PetsPanel`. Solo per la fonte `ranger`: la Caccia alla Preda è del Ranger, gli altri compagni di classe non la hanno.
- **Lanciatore propulsivo** (`inventorConstruct.ts`): verificato sul testo. Guns & Gears: «The attack has the propulsive trait». Player Core, propulsivo: metà del modificatore di Forza se positivo, intero se negativo. Il danno ora è `Nd4 + metà Forza + bonus dello stadio` (prototipo con Forza +3: `1d4+1`; incredibile, Forza +6: `2d4+5`; paragone, Forza +7: `3d4+7`).
- **Throw Rock** (`pets.ts`): nuovo campo `maneuverAttack` del modello del compagno. L'alberello ha «Roccia» (chiamata «Sasso» fino alla revisione), che compare negli attacchi solo quando il compagno conosce la manovra: agile, selvaggio o indomito, mai l'animale di Animal Trainer. È la stessa condizione della carta della capacità (`knowsTypeManeuver`, ora una funzione sola). Numeri:
  - danno `2d6` (`3d6` specializzato) + Forza;
  - tiro per colpire con Destrezza + competenza del compagno;
  - tratti `thrown` (da lancio: per questo aggiunge la Forza), `range-increment-30` e `magical` («Its attacks become magical», tutti gli attacchi dell'agile o selvaggio);
  - senza il +2/+3 dello stadio, che il Player Core dà agli «unarmed attacks»: il sasso non lo è.
- **Tratto della gittata** (`traitLabel.ts`, `localizeTrait`): `range-increment-N` diventa «Incremento di gittata 9 m» in italiano e «Range Increment 30 ft» in inglese. Prima era «Range-Increment 30» in tutte e due le lingue.
- **Audit dei compagni** (`compagniAnimaliLib.ts`): la Roccia non è nel blocco del manuale, quindi l'audit lo segnalava come «colpo in più». Ora lo controlla a parte: c'è solo da agile o selvaggio, con i dadi della manovra.
- **Elementale** (`eidolonFeats.ts`, `pets.ts`): Foundry, Elemental Core: «Your eidolon and all their unarmed attacks gain the trait of the chosen element». Il tratto passa da `attackChanges` (solo attacchi 0 e 1) a `unarmedTraits`, che va su ogni attacco, quello a distanza di Ranged Combatant compreso. Così il +1 fuoco arriva anche al terzo attacco.
- **Riga dell'attacco nella carta** (`PetsPanel.tsx`): dopo l'icona del tipo di danno mostra le regole sempre attive di `petStrikeExtras` con `TypedExtras` («+ 1 [fuoco]», classe `pet-attack-always-damage`), come il tiro. `ClassCompanionPanel` non le mostra: lì ci sono solo compagni animali, che non hanno regole sempre attive.

## Comandi eseguiti (terza parte)

- Dopo l'unione: test dei compagni, delle fixture, `apocalypseMount`, `i18nParity`: 18 file, 3365 verdi.
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts -t DCP`: 132 verdi (DCP10-DCP12 generate).
- Test pertinenti di tutte le modifiche (spunte, tiri e pannelli dei compagni, `petStats`, `eidolon*`, `animalCompanion`, `apocalypseMount`, `classCompanionUnified`, `inventorConstruct`, `qaFixtures`, `i18nParity`, `classiCondiviseModali`): 25 file, 3603 verdi.
- `vitest --config vitest.audit.config.ts` su `compagni.audit.test.ts` e `compagniCarte.audit.test.ts`: verdi, dopo aver insegnato all'audit il Sasso (prima: 1 rosso, «colpo-in-piu:arboreal-sapling:Rock»).
- Controllo dei tipi limitato ai file toccati: un solo errore, `compagniAnimaliLib.ts:134` (`row.traits` forse `undefined`). Era già a `712cf3ef1` e nella base, e `src/audit` è escluso da `tsconfig.json`.
- Dopo la revisione dell'advisor (Sasso magico, tratto della gittata, DCP13-DCP14):
  - `qaFixtures.test.ts` intero, i test che usano `localizeTrait` e quelli che leggono gli attacchi di compagni ed eidolon: 36 file, 3748 verdi;
  - audit `compagni`, `compagniCarte`, `rangeRules*` e del testo italiano: 8 file, 148 verdi;
  - `foundryCreatureToGMMonster.test.ts` (config isolato): non partito qui («no tests»). Confronta il tratto grezzo, non l'etichetta.
- `eslint` sui file toccati: pulito.
- Non eseguiti: `tsc -b` completo, `check:delegato`, `test:guardie` (aspettano il via del coordinatore).

## Test visti rossi prima del fix (terza parte)

- Finestra del Ranger (`PetAttackRolls.danni.dom.test.tsx`, due casi Precisione e Fitta): rossi, «expected to have a length of 1 but got +0».
- Lanciatore (`inventorConstruct.test.ts`): rosso, `1d4` invece di `1d4+1`.
- Throw Rock (`petStats.test.ts`): 3 rossi (agile, selvaggio, specializzato: nessun Sasso). Il caso «giovane e maturo senza sasso» era già verde, ed è giusto così.
- Elementale con Ranged Combatant (`eidolonTypes.test.ts`): rosso, `[['fire'], ['fire'], []]`.
- Sasso magico (`petStats.test.ts`): 2 rossi (agile e selvaggio, senza `magical`).
- Tratto della gittata (`traitLabel.test.ts`): rosso, «expected 'Range-Increment 30' to be 'Incremento di gittata 9 m'».
- Riga della carta (`PetAttackRolls.spunte.dom.test.tsx`): rosso, «expected [] to have a length of 3».
- Dado di Apocalypse Rider (`PetAttackRolls.danni.dom.test.tsx`): verde al primo colpo. Prova che il tiro dei danni legge `attack.damage` dopo la #715; non c'era niente da correggere.

## Misure CSS (terza parte)

Nessun file CSS cambiato. La riga «+ 1 [fuoco]» usa lo stile in linea di `TypedExtras` (come i tiri).

## Da ricontrollare nel browser (terza parte)

- **T1. DCP10 Ranger L5 (Precisione, lupo), finestra del Ranger, linguetta «Compagno».** Sotto le Fauci (+10, `1d8+2`) c'è la riga «contro la preda (+1d8 precisione)» con i tre pulsanti del danno, come nella linguetta Compagni. «Danno» tira `1d8+2+1d8`.
- **T2. Una scheda non Ranger con un compagno di classe** (DCP2 Druido, finestra del Druido): nessuna riga contro la preda.
- **T3. DCP12 Inventore L3, finestra dell'Inventore, blocco del costrutto.** Tre attacchi (nomi di `InventorModal`): Schianto +8 `1d8+3`, Lama +8 `1d6+3`, Lanciatore +8 `1d4+1`. «Danno» del Lanciatore tira `1d4+1`.
- **T4. DCP11 Druido L8 (ordine della Foglia), carta dell'alberello agile (linguetta Compagni e finestra del Druido).** Due attacchi: Ramo +15 `2d8+7` (Magico) e «Roccia» +14 `2d6+5`, tratti «Da lancio, Incremento di gittata 9 m, Magico» (in inglese «Rock», «Thrown, Range Increment 30 ft, Magical»). La riga della Roccia non ha «[1]»: la manovra è una reazione. «Danno» della Roccia tira `2d6+5`, «Critico» lo raddoppia. La carta della capacità «Manovra Avanzata: Lancio di Roccia» resta.
- **T5. DCP11 portata al livello 7** (livello della scheda giù di uno): l'alberello torna maturo, solo il Ramo, niente Roccia. Di nuovo all'8: la Roccia torna.
- **T6. DCP9 Evocatore L5, eidolon elementale del fuoco «Brace».** Nella riga di Pugno e Tentacolo, dopo l'icona del tipo, c'è «+ 1 [fuoco]».
- **T7. DCP13 Evocatore L4, eidolon elementale del fuoco «Tizzone» con Ranged Combatant (contundente).** Tre attacchi: Pugno +10 `1d8+4`, Tentacolo +10 `1d6+4`, «Attacco a distanza» +8 `1d4+2`, tratti «Magico, Propulsiva, Incremento di gittata 9 m, Fuoco». Tutte e tre le righe hanno «+ 1 [fuoco]». «Danno» dell'Attacco a distanza tira `1d4+2`, mostra a parte «+ 1» fuoco, etichetta «Tizzone - Attacco a distanza: Danno (contundente) (+1 fuoco Nucleo Elementale)».
- **T8. AR1 Guerriero L16 (fixture della #715), carta del cavallo «Pallido».** Zoccolo +23 `2d6+7`. Nel menu dell'attacco con un dado in più scegli lo Zoccolo: la riga diventa `2d8+7`, e «Danno» tira `2d8+7` (non `2d6+7`).
- **T9. DCP14 Ranger L5 (Fitta, lupo), finestra del Ranger, linguetta «Compagno».** Sotto le Fauci (+10 / +5 / +0) c'è la riga dei tiri per colpire contro la preda: +10 / +7 / +4. Come nella linguetta Compagni.

## Non verificato (terza parte)

- Nel browser: tutto (T1-T9).
- La riga della preda della DCP14 (+10 / +7 / +4) viene dai numeri di `getPetPreyView` (seconda -3, terza -6 senza agile) e dal test DOM, non da una sonda sulla finestra.
- **Throw Rock come reazione**: il Player Core stampa l'icona della reazione ma non dà un attivatore. Ho lasciato la carta come era (reazione) e l'attacco senza costo in azioni (`actionCost: null`, la carta non mostra «[1]»).
- **Forza al danno del sasso**: il testo dice solo «throws it with a ranged rock Strike». Ho seguito la regola dei Colpi lanciati (Forza intera), come i mostri che lanciano rocce. Da ricontrollare se il coordinatore preferisce senza Forza.
- `tsc -b` completo, `check:delegato`, `test:guardie`.

## Decisioni (terza parte)

- **Throw Rock**: dadi della manovra (2d6/3d6) + Forza, Destrezza al tiro, competenza del compagno. Niente +2/+3 dello stadio: il Player Core lo dà agli «unarmed attacks». Il tratto magico sì: il testo di agile e selvaggio dice «Its attacks become magical», cioè tutti gli attacchi.
- **Nome «Roccia»** (inglese «Rock», l'attacco di Throw Rock), dopo la revisione (B1). Prima era «Sasso». È il nome del Colpo «Rock» delle creature (`creatures-summon.json`) e della manovra «Lancio di Roccia» sulla stessa carta: nessun termine nuovo.
- **Tratto «da lancio» sulla Roccia** (consiglio del revisore): dice perché il danno aggiunge la Forza intera.
- **Tratto della gittata** (`range-increment-30`): si leggeva «Range-Increment 30» anche in italiano, e in piedi (già prima, sull'attacco di Ranged Combatant). Ora `localizeTrait` scrive «Incremento di gittata 9 m» e in inglese «Range Increment 30 ft». È la forma che usano già le forme da battaglia.
- **Throw Rock senza costo in azioni** (`actionCost: null`): la manovra è stampata come reazione.
- **Elemento su tutti gli attacchi senz'armi** con un campo nuovo (`unarmedTraits`) invece di un terzo indice in `attackChanges`: l'attacco a distanza si aggiunge dopo, e così vale anche per attacchi futuri.
- **Riga «+ 1 [fuoco]» solo nella linguetta Compagni**: gli eidolon non stanno nella finestra di classe.
- **Preda nella finestra di classe solo per il Ranger**, come la linguetta Compagni (che la calcola solo per il primo compagno animale).

## Funzioni mancanti trovate (terza parte)

1. **Tipo di danno del Lanciatore propulsivo**: «1d4 bludgeoning or piercing damage (you choose when you pick this modification)». Era sempre contundente. Fatto nella quarta parte.

# Quarta parte: tipo di danno del Lanciatore a scelta

Commit `769820ff2`, chiesto dal coordinatore.

- **Stato**: `inventorConstruct.launcherDamageType` (`'bludgeoning' | 'piercing'`), salvato sul costrutto come `secondAttackType`. `calculateConstructStats` dà al Lanciatore il tipo perforante solo se scelto. Altrimenti resta contundente, come prima, anche per un valore salvato diverso.
- **Menu**: nel blocco del costrutto della finestra dell'Inventore (linguetta «Innovazione»), accanto a «Secondo attacco», c'è «Lanciatore» con «Contundente» / «Perforante» (chiavi `invConstruct.launcherType`, `invConstruct.typeBludgeoning`, `invConstruct.typePiercing` in `it.ts` ed `en.ts`). Compare solo quando il costrutto ha il Lanciatore.
- **Tiro e carte del critico**: seguono il tipo dell'attacco (`attack.damageType`): l'etichetta del danno dice «(perforante)», e il tiro per colpire pesca le carte del critico della colonna perforante (`weaponColumns`).
- **Test visti rossi**: `inventorConstruct.test.ts` (tipo sempre contundente) e due test DOM in `PetAttackRolls.danni.dom.test.tsx` (menu assente; tiro e carta contundenti). Poi verdi.
- **Comandi**: test che toccano l'Inventore e il costrutto, `i18nParity`, `PetAttackRolls.mazzoTavolo`, `qaFixtures`: 20 file, 3578 verdi. Lint e controllo dei tipi limitato puliti. Non eseguiti: `tsc -b` completo, `check:delegato`, `test:guardie`.
- **Misure CSS**: nessun CSS cambiato; il menu usa le classi del menu «Secondo attacco».

## Da ricontrollare nel browser (quarta parte)

- **T10. DCP12 Inventore L3, finestra dell'Inventore, linguetta «Innovazione», blocco del costrutto.** Accanto a «Taglia» e «Secondo attacco» c'è il menu «Lanciatore», su «Contundente». La riga del Lanciatore (+8 `1d4+1`) ha l'icona contundente.
- **T11. Stesso menu su «Perforante».** La riga del Lanciatore prende l'icona perforante. «Danno» tira `1d4+1` con etichetta «… Lanciatore: Danno (perforante)». Il primo tiro per colpire, su un critico, pesca la carta perforante. Chiudi e riapri la scheda: la scelta resta.
- **T12. DCP1 Inventore L3 (senza la modifica).** Nessun menu «Lanciatore».
- **T13. In inglese.** Il menu si chiama «Launcher», con «Bludgeoning» / «Piercing».

## Advisor (terza parte)

1 consultazione, a lavoro finito e prima di mandare la punta. Ha portato:
- il Sasso col tratto magico («Its attacks become magical», tutti gli attacchi), con il test visto rosso (2 falliti) e poi corretto;
- le fixture DCP13 (Ranged Combatant) e DCP14 (Fitta) e le ricette esatte T5, T7, T8, T9 al posto di quelle da costruire a mano;
- i nomi italiani delle ricette letti dal codice (`InventorModal`, `localizeTrait`). Così è venuto fuori il tratto «Range-Increment 30», ora corretto;
- `qaFixtures.test.ts` intero e i test che leggono gli attacchi di compagni ed eidolon;
- il controllo dell'errore di tipo a `compagniAnimaliLib.ts:134`. C'era già a `712cf3ef1` e nella base `2e6f0c988`, e `tsconfig.json` esclude `src/audit`, quindi `tsc -b` non lo vede.

# Quinta parte: rilievo B1 della revisione (712cf3ef1..012f560c2)

- **B1**: il Colpo dell'alberello si chiama «Roccia» (`nameIt` in `pets.ts`), come il Colpo «Rock» delle creature e la manovra «Lancio di Roccia». Test (`petStats.test.ts`), fixture DCP11 (controllo del nome), ricette T4-T5 e Decisioni aggiornati.
- **Tratto «da lancio»** sulla Roccia (facoltativo, consigliato dal revisore): `thrown` prima di `range-increment-30`. I numeri non cambiano.
- **Test visti rossi**: `petStats.test.ts`, 2 falliti (agile e selvaggio: «Sasso», senza `thrown`). Poi verdi.
- **Comandi**: `qaFixtures -t DCP11` con `QA_FIXTURES_WRITE=1` (il JSON della fixture non cambia: salva il personaggio, non gli attacchi), test di compagni, tiri, pannelli, tratti e fixture: 18 file, 3444 verdi. Audit `compagni` e `compagniCarte`: 24 verdi.

# Controlli finali (via del coordinatore)

Sullo stato unito con `origin/lavoro/migliorie-6` a `d07ccb50a` (#719 unita), merge `402593ffc`.

- **Unione**: un solo conflitto, in `docs/MAPPA-APP.md` (righe della cavalcatura apocalittica). Ho tenuto il nome della base («Cavalcatura apocalittica») e la mia terza colonna, senza «(i compagni non tirano i danni)». Nessun conflitto nel codice.
- **`npm run generate:pf2e-data`**: uscita 0.
- **`tsc -b` completo**: al primo giro 1 errore, `SummonCard.danni.dom.test.tsx:58`. Era un mio test della prima parte: `normal.monsterId` non esiste su `DiceRoll`. Ora l'asserzione è `'monsterId' in normal` → `false`, con lo stesso significato (commit `88655710d`). Al secondo giro: 0 errori.
- **`check:delegato --base origin/lavoro/migliorie-6`**: VERDE. tsc -b 0 errori, eslint 0 problemi, fixture verdi, test dei file cambiati verdi, chiavi i18n allineate, `src/data/pf2e/` intatto. Note:
  - area saltata (manca `--allow`);
  - aspetto toccato in 4 file, da guardare a 1440 e 375 nel QA.
- **`test:guardie`** (con l'audit):
  - primo giro: 1 rosso, `spellDamageLocalizeScan.test.ts`. La guardia, arrivata con la base, non conosceva le 4 chiamate a `localizeSpellDamage` di `PetAttackRolls`. Sono tipi di danno dei Colpi dei compagni: le ho aggiunte all'elenco come eccezione 'non-incantesimo', con il motivo (commit `7300d32cd`);
  - rilancio completo di `check:delegato` (VERDE, 20 file di test) e `test:guardie`: 94 file, 5649 verdi; 14 file, 195 verdi; 3 file, 14 verdi. Uscita 0.
