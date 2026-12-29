# Revisione #721: supporto e danni ad area dei compagni (claude/fix-supporto-compagni, punta c1953765c)

## Ricontrollo c1953765c → fb94fdb95 (tre funzioni mancanti)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Il merge-tree con `origin/lavoro/migliorie-6` è pulito. Ho letto tutto il delta del codice e ho confrontato ogni punto col testo; non ho lanciato test.

1. **Nobiltà Rinvigorente:** il testo della manovra in `pets.ts` dice «restores 2d8 + your level Hit Points», creatura adiacente, Rialzarsi gratuito se è Prona, poi immune per 10 minuti. Il pulsante tira `2d8+livello del personaggio` («your level») come guarigione di vitalità. Compare solo quando la capacità c'è, cioè con l'unicorno agile o selvaggio (manovra avanzata), sia sulla carta sia nella finestra di classe. È giusto.
2. **Carica Feroce:** la description del talento dice «Your companions with a qualifying unarmed Strike learn the Ferocious Charge activity… antlers, head, or horn Strike. If it moved at least 20 feet… additional 1d8… 2d8 if your companion is specialized». Nel codice:
   - la capacità va solo ai compagni con un Colpo di corna, testa o corno (regex `^(antlers?|head|horn)$`);
   - la spunta parte spenta, col qualificatore «dopo almeno 6 m»;
   - il danno è 1d8, o 2d8 con `ac-specialized`, senza tipo come nel testo (`untyped`), e la spunta si spegne col tiro;
   - col rinoceronte, Carica del Rinoceronte e Carica Feroce si escludono: sono due attività distinte e una sola può essere usata per Colpo, quindi è giusto.

   Tutto corrisponde al testo.
3. **Supporto nelle forme di battaglia:** Player Core, Polymorph: le «special statistics can be adjusted only by circumstance bonuses, status bonuses, and penalties». Il beneficio di Supporto vale per i «your Strikes», e i Colpi della forma sono Colpi tuoi. Le tre parti reggono:
   - la carica del cavallo è un bonus di circostanza, quindi è ammessa. In più è solo in mischia, 2 per dado del Colpo della forma, e si conta solo il bonus più alto;
   - i danni persistenti (uccello, cinghiale, scorpione, triceratopo) sono danni in più dati dal beneficio, non modificano le statistiche della forma;
   - i danni del compagno (orso, squalo, draghetto) sono danni del compagno.

   Sul fatto di comandare il compagno mentre sei in forma: la forma impedisce di parlare, non le azioni uditive. Comandare un Animale è uditivo e di concentrazione, non serve parlare. Il beneficio può anche venire da un comando dato prima di trasformarsi. Lettura giusta: la spunta resta a scelta del giocatore. Un Colpo senza dadi (la ragnatela) non mostra né bonus né pulsanti, ed è giusto.
4. **Fixture DCP18:** druido livello 10 con l'Ordine Animale, con i talenti Mature (4°), Beastmaster Dedication (6°), Incredible (8°) e Ferocious Charge (10°). Ha due compagni: l'unicorno «Luce» e il rinoceronte «Corno», entrambi agili, entrambi con un Colpo «Horn». Il controllo della fixture verifica due cose:
   - l'unicorno ha `ac-unicorn-invigorating-nobility`;
   - il Corno del rinoceronte mostra le spunte `ac-rhinoceros-charge 2d8` e `ac-ferocious-charge 1d8` (non specializzato, quindi 1d8).

   La fixture è coerente con le ricette S10-S11. Le ricette S12-S13 usano SF4.

**Nota, non un rilievo:** con la carica del cavallo in forma si tiene solo il bonus di circostanza più alto tra quelli del supporto. Gli extra di circostanza della forma, se ce ne sono, li gestisce il giocatore con le spunte.

---

## Prima revisione (punta c1953765c)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: `companionSupport.ts`, `companionSupportState.ts` e `petAreaDamage.ts` letti per intero, più il diff dei lettori. Ho confrontato ogni voce col testo: Player Core, Player Core 2, Impossible Magic, Rage of Elements, Draconic Codex, War of Immortals e le description JSON. Non ho lanciato test né `tsc -b`.

**Unione:** la base 17b867e14 è già nel ramo; `git merge-tree --write-tree origin/lavoro/migliorie-6 c1953765c` è pulito.

## 1. Benefici di supporto

### Durata: si spegne all'inizio del turno
- **Regola:** l'azione Supporto dà il beneficio «until the start of your next turn» (Player Core, Support).
- **Codice:** `endCompanionSupport` è nell'elenco dei conteggi di `applyTurnStartEffects` e in `applyCombatResetEffects`, quindi la spunta si spegne all'inizio del tuo turno e a combattimento finito.
- **Senza sessione col GM:** i turni non si contano e la spunta si toglie a mano, come per gli altri effetti a round dell'app.
- **Dove sta lo stato:** sul personaggio (`companionSupport`, id della carta) e vale per tutti i Colpi. Così una spunta accesa sulla spada vale anche sul pugno, ed è giusto: il beneficio riguarda «your Strikes».

### Danno, Colpi e moltiplicazione, tipo per tipo
| Compagno | Testo | Codice |
|---|---|---|
| Uccello | «your Strikes that damage a creature that your bird threatens also deal 1d4 persistent bleed damage, and the target is dazzled until it removes the bleed damage» (2d4 agile o selvaggio) | 1d4/2d4 sanguinamento persistente del Colpo, ×2 e ×3 col critico; nota Abbagliato; condizione «minacciato» |
| Cinghiale | 1d6 sanguinamento persistente, 2d6 | uguale; condizione «nella portata» |
| Scorpione | 1d6 veleno persistente, 2d6 | uguale |
| Triceratopo | 1d8 sanguinamento persistente contro un prono nella portata, 2d8 | uguale; condizione «Prono» |
| Orso | «takes 1d8 slashing damage from the bear», 2d8 | danno del compagno: un pulsante, mai moltiplicato dal critico del tuo Colpo |
| Squalo | «hit … with a Strike and deal slashing or piercing damage, the creature takes 1d8 slashing damage from the shark», 2d8 | danno del compagno, solo su Colpi che possono fare danni taglienti o perforanti (tipo, versatile o modulare) |
| Draghetto | «each time you Strike while riding the drake and hit … takes 1d4 fire damage from the drake», 2d4 | danno del compagno, condizione «in sella» |
| Cavallo | bonus di circostanza ai danni del Colpo in mischia pari a 2 per dado dell'arma; con un'arma da giostra, «increase the trait's damage bonus by 2 per die instead» | 2 per dado (dadi dell'arma più Colpo Potente); da giostra 3 per dado (1 del tratto + 2), e la spunta Giostra non si somma; mai a distanza |
| Lupo | −1,5 m alle Velocità per 1 minuto, −3 m col critico, se il lupo lo minaccia | promemoria sull'esito: successo e successo critico distinti |
| Gatto | Impreparato fino alla fine del tuo prossimo turno | promemoria |
| Serpente | niente reazioni innescate dalle tue azioni per chi minaccia, se di livello non superiore | promemoria su ogni esito (non dipende dal colpo) |
| Dromeosauro | conta per fiancheggiare entro 3 m | promemoria su ogni esito |
| Unicorno | luce del corno: Colpi sacri, con il beneficio di una runa fantasma | promemoria su ogni esito |
| Scimmia, Tirannosauro | Spaventato 1 | promemoria |
| Rinoceronte | il primo colpito e danneggiato è Maldestro 1 fino alla fine del tuo prossimo turno | promemoria |
| Alberello, Tasso, Pipistrello, Coccodrillo, Elefante | terreno difficile, niente Passo, −1 ai tiri per colpire, aggrapparsi, −4 alla Percezione solo uditiva | promemoria |

- **Persistente e critico:** il danno persistente è del tuo Colpo, quindi il critico lo raddoppia, ed è giusto. Il bonus del personaggio ai danni persistenti (`getPersistentDamageBonus`) vale per uccello, cinghiale, scorpione e triceratopo, ma non per il danno del compagno (`!fromCompanion`). Anche questo è giusto: quello non è un danno tuo.
- **Stadio:** i dadi raddoppiano da agile, selvaggio o indomito, come dice il testo («If your … is nimble or savage»; l'indomito viene dopo il selvaggio).
- **Nomi:** i benefici senza un nome proprio (unicorno e i dinosauri) usano il nome del compagno. Il testo completo del beneficio compare comunque sotto la spunta accesa.

**Nota, non un rilievo:** il promemoria dell'elefante non dice la durata («until the end of your elephant's next turn»). La si legge nel testo del beneficio che compare sotto la spunta.

## 2. Soffi ed esplosioni
| Effetto | Testo | Codice |
|---|---|---|
| Soffio di Fuoco (draghetto) | «1d6 fire damage for every 2 levels the drake has … basic Reflex … trained DC using the drake's Constitution modifier or an expert DC if the drake is specialized», cono di 9 m, una volta all'ora | `floor(livello/2)`d6; CD 10 + Cos + livello + 2 (o +4 se specializzato). Al livello 8: 4d6 e CD 24, come la ricetta S6 |
| Soffio del Drago (eidolon) | 1d6, +1d6 al 3° e ogni 2 livelli; Riflessi base contro la CD degli incantesimi; 1d4 round prima di poterlo riusare | `ceil(livello/2)`d6: 1 al 1°, 2 al 3°, 9 al 17° (ricetta S7). Tipo e area si scelgono e si salvano |
| Soffio Potenziato | «both its damage dice and its area are doubled» | spunta: dadi e area ×2, non salvata |
| Scoppio Elementale | 6d6, +1d6 per ogni livello oltre il 7°; fuoco per l'elementale del fuoco, altrimenti il tipo fisico dell'attacco primario; l'eidolon perde PF pari al tuo livello | `max(6, livello−1)`d6; tipo giusto; i PF persi sono nel testo |
| Mente Insondabile | 4d6 mentali, +1d6 al 9° e ogni 2 livelli; Volontà base; Stupito 1 o 2 | `4 + ceil((livello−8)/2)`: 5 al 9° e al 10°, 6 all'11°. Non letale |
| Campo di Radici | danni dell'attacco più dannoso; successo critico illeso, successo nessun danno, fallimento metà (e metà a ogni suo turno), fallimento critico danno pieno e Immobilizzato | non base: «Fallimento» metà, «Fallimento critico» pieno, senza pulsante per il successo |
| Calpestio dell'Eidolon | «bludgeoning damage equal to the damage of their secondary attack», Riflessi base contro la CD degli incantesimi | il secondo attacco, contundente |
| Posizione del Cavaliere da Guerra | «takes the damage listed under the dragon's support benefit with a basic Reflex save against your mount's Athletics DC» | 1d4/2d4 fuoco del supporto del draghetto, CD di Atletica |
| Carica Calpestante | «deals the damage of one of its melee Strikes … basic Reflex save against your mount's Athletics DC»; requisito: un Colpo in mischia con le zampe | un riquadro per Colpo in mischia, solo se uno è di zampe, artigli o zoccoli; CD di Atletica |
| Alla Guerra! | danni pari a uno dei suoi attacchi senz'armi, CD di Atletica della cavalcatura apocalittica | un riquadro per Colpo in mischia della cavalcatura apocalittica |
| Creatura del Mito, Corpo Funesto | «14d6 damage of the chosen type in a 15-foot cone or 30-foot line (basic Reflex save against your class DC or spell DC, whichever is higher)» | 14d6 del tipo scelto, la CD più alta tra le due, solo col compagno specializzato |

- **Esiti con tiro salvezza base:** fallimento = danno, fallimento critico ×2, successo ½. Il critico di un attacco qui non entra mai, ed è giusto.
- **CD di Atletica:** 10 + modificatore di Atletica del compagno.
- **CD degli incantesimi:** quella dell'evocatore, con le sue condizioni. Ora anche la CD scritta accanto alle capacità dell'eidolon le conta, quindi i due numeri coincidono.

## 3. Esclusioni: i motivi reggono
- **Danni fissi, niente da tirare:** Stritolare, Constricting Hold e Drain Life.
- **Nessun danno:** Flowing Engulf e Visions of Sin.
- **Effetti del personaggio, già gestiti altrove:** Ostentatious Arrival ed Esplodere del costrutto.
- **Testo libero:** il compagno del Custom Pack non ha numeri, e per il supporto riceve il promemoria col suo testo.
- **Senza beneficio di Supporto:** famigli, eidolon e costrutto non hanno l'azione Supporto.

## Non verificato
- **Controlli:** test, `tsc -b` (T l'ha lanciato pulito), lint e guardie non li ho lanciati io.
- **Browser:** le ricette S1-S9 restano al QA.
- **Commit a parte:** le tre cose viste di passaggio che T aggiunge in commit separati arriveranno dopo.
