# Revisione #730: seguiti della stampa (claude/fix-stampa-seguiti, punta f00d2f4f8)

## Ricontrollo: B1 e nomi delle azioni nelle rune (141ed5ea3, d88298162, ee8d8b216; punta e771de42f)

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere.** B1 è chiusa. `merge-tree` è pulito (837c5bc4b). Non ho lanciato test.

### B1 chiusa (d88298162)

- **Come funziona.** `rollAtomLabel` legge `item:magical` come «Contro effetti magici» / «Against magical effects» quando tutti i selettori della riga sono difese: CA, tiri salvezza, CD dei tiri salvezza. Sui Colpi resta «Oggetto magico».
- **Dove arriva.** I selettori sono passati sia dalle spunte del tiro (`OptionalModifierTicks`) sia dal pannello situazionale.
- **Antimagia.** Ha selettore `saving-throw`, quindi si legge giusta. Vale anche per Traditional Resistances.
- **Test.** C'è un test con CA, tutti i tiri salvezza e i singoli tiri salvezza, in IT ed EN, più i Colpi.
- **Nota senza seguito.** La riga «CA opzionale» della forma di battaglia (`BattleFormTab`) non passa i selettori. Oggi nessuna forma ha `item:magical` sulla CA, quindi non cambia nulla.

### Nomi delle azioni (141ed5ea3, ee8d8b216)

- **Fuggire, Infilarsi, Congedare, Muoversi, Rilasciare, Intuire le Intenzioni, Condurre l'Energia:** ora sono nei testi delle rune al posto di Liberarti/Stringerti/Sfuggire, Interrompere, Avanzare, lasciare andare, «Intuire» da solo, «Conduci Energia». ✓
  - Anche la descrizione di Scivolosità, il preesistente che avevo segnalato, ora dice Fuggire e Infilarsi. ✓
- **Il controllo generale (`runeActionNamesIt.test.ts`).** Cerca ogni azione nominata nell'inglese e pretende il nome italiano del glossario, anche coniugato. Esclude i nomi di attivazione che somigliano ad azioni («Channeled Release», «Set Free»). È fatto bene. ✓
- **Brillante (Superiore):** completo rispetto all'inglese (fuoco 1d4, spirituale agli immondi, vitale ai non morti, TS su Tempra CD 41 o Accecato 1 round). Come per la runa base manca solo la frase d'atmosfera iniziale. ✓

### B1 nuova (bassa): due dei tre testi riscritti sono ancora incompleti

- **Uccidi Giganti (Superiore).** Il commit ha aggiunto solo «Con un Colpo andato a segno». I gradi del tiro salvezza restano riassunti come «effetti crescenti di indebolimento e danno». Il JSON li elenca, e al tavolo servono quando arriva il critico:
  - successo critico: Infiacchito 1 fino alla fine del tuo turno successivo;
  - successo: Infiacchito 2 fino alla fine del tuo turno successivo e 1d10 mentali;
  - fallimento: Infiacchito 2 per 1 minuto e 2d10 mentali;
  - fallimento critico: Infiacchito 4 per 1 minuto e 4d10 mentali.

  Anche il campo `description` inglese dell'app si ferma a «with the following effects.» senza elencarli.
- **Rivestimento (Coating).** Manca l'ultima frase dell'inglese: «An oil or poison applied this way pours directly from the extradimensional space onto the weapon, and when it's fully applied, its empty vial is ejected». Pesa poco, ma il testo era stato riscritto proprio perché incompleto.
- **Correzione proposta.** Scrivere i quattro gradi in IT ed EN per Uccidi Giganti (Superiore) e aggiungere la frase finale a Rivestimento.
- **Nota sul nome.** La condizione Enfeebled è «Infiacchito» (glossario), come già nella runa base.

---

## Ricontrollo: rune d'armatura sul personaggio (221786140 + 478880248)

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere (la bassa).**

`merge-tree` con `origin/lavoro/migliorie-6` è pulito (2321aa2aa). Non ho lanciato test.

Fonti:
- `armorRunes.ts`, con le description dei dati;
- GM Core in txt (~12844);
- AoN, letto con l'agente web-fetch dall'indice di ricerca del sito: Fortification `Equipment.aspx?ID=2789`, Antimagic `ID=2787`, GM Core pg. 226;
- per l'etichetta, il JSON di Foundry: le regole di Traditional Resistances.

### B1 (bassa): la spunta di Antimagia si legge «Oggetto magico»

**Regola.** La runa dà «a +1 status bonus to saving throws against magical effects»: AoN, uguale in Legacy e Remaster.

**Codice.** La condizione `item:magical` è giusta: Foundry la usa proprio per i tiri salvezza contro effetti magici (Traditional Resistances: `"predicate": ["item:magical", …]`). Sul tiro salvezza `item` è la fonte dell'effetto subito, non un oggetto del personaggio.

**Problema.** L'etichetta `situational.situation.item:magical` = «Oggetto magico» / «Magical item» va bene solo per i Colpi (Ghost Hunter, Spirit Coffin: l'arma è magica). Sul tiro salvezza il giocatore legge «Antimagia: Oggetto magico» e non capisce che vale contro gli effetti magici. Lo stesso equivoco c'è, già da prima, per Traditional Resistances.

**Correzione proposta.**
- Sui tiri salvezza (selettori `saving-throw`, `fortitude`, `reflex`, `will`) `item:magical` deve avere l'etichetta «Contro effetti magici» / «Against magical effects»; sui Colpi resta quella di adesso.
- Un test che controlla l'etichetta della spunta di Antimagia, e quella di Traditional Resistances, su un tiro salvezza.

### Punti chiesti

1. **Antimagia.** La condizione e il bonus sono giusti: tipo stato, +1, sui tiri salvezza, a spunta. L'etichetta è B1.
2. **Fortificazione.** Le fonti non coincidono:
   - il txt di GM Core dice «Strength required… by 2»;
   - la description di Foundry dice +1;
   - AoN Remaster (GM Core pg. 226, `equipment-2789`) dice «Strength modifier require[d]… by 1»; il 2 è la versione Legacy (Core Rulebook pg. 582), quando la Forza era un punteggio.

   Per la regola di AGENTS.md decide AoN: +1, come nel codice. ✓
   - **Ingombro +1:** sull'armatura sia indossata sia trasportata, tranne se il giocatore l'ha scritto a mano.
   - **Forza richiesta +1:** solo se l'armatura ha penalità o un requisito.
3. **Stampa.**
   - **Bonus condizionati:** Scivolosità, Persuasivo e Antimagia restano fuori dal foglio, come ogni spunta sul tiro di qualunque fonte: la stampa del personaggio non ha un posto per quelle spunte. È coerente.
   - **Resistenze situazionali:** ora riportano « (situazionale)» (`defense.situational`, IT ed EN) per ogni voce `conditional`: Furia, posizioni, forme, Autosigillante. Prima sembravano sempre attive. ✓
4. **Doppioni.** Nessuno.
   - **Rune e regole dell'armatura:** il ricalcolo prende le regole dall'oggetto armatura, e i dati dell'armatura non contengono le rune. In Foundry le rune vivono nel codice del sistema (`runes.ts`), non come regole: non c'è un secondo percorso.
   - **Resistenze:** il ciclo di `recalcDefenses` sostituisce quello vecchio, non si aggiunge.
   - **Fortificazione:** la CD di Protezione Perfetta del Guardiano resta a parte.
   - **Costrutto:** prende la tabella da `armorRuneEffects.ts`, non da una sua copia.
   - **Forme:** `getWornArmorRunes` restituisce nulla quando una forma sopprime l'armatura, come prima.
5. **Campione di 10 rune:** tutte coerenti con la description.

| Runa | Testo | App |
|---|---|---|
| Ombra Maggiore | +2 di oggetto a Furtività | fisso ✓ |
| Tessuto Solare | +1 di oggetto a Percezione | fisso ✓ |
| Scivolosità | +1 di oggetto ad Acrobazia per Fuggire e Infilarsi | spunta con `action:escape` o `action:squeeze` ✓ |
| Assistenza | «Bulk equal to 6 + your Strength modifier before becoming encumbered… up to 11 +» | +1 e +1 ai limiti ✓ |
| Estinzione Vera | CD della prova piatta contro acido e fuoco persistenti da 15 a 5 | 5, solo per acido e fuoco ✓ |
| Emostatica Maggiore | CD contro sanguinamento persistente da 15 a 8 | 8 ✓ |
| Volo Elevato | +10 piedi di oggetto al volo, se lo si ha | `fly-speed` +10 ✓ |
| Resistente all'Energia | resistenza 5 a un tipo scelto alla creazione | menu nella finestra dell'armatura, salvato in `energyTypes`, conservato nell'esportazione ✓ |
| Mobile | +5 piedi quando si fa un Passo | testo: la scheda non ha un numero per il Passo ✓ |
| Tessuto Lunare | +2 PF quando si è curati da magia, una volta per effetto | testo: è una guarigione ricevuta, non un tiro né un numero della scheda; accettabile |

**Fuori dal campione, controllate per intero:** Pronta, Alata, Implacabile, Cambio di Taglia, Malleabile, Senza Morte, Salvaguardia, Vigilanza Magica, Ingannevole, Inamovibile, Adattiva all'Energia, Ausilio alla Mira, Avanzamento, Eterea, Schivata Laterale. Sono attivazioni o effetti sugli altri: restare testo va bene.

**Note, non rilievi.**
- **Investitura:** le rune valgono con l'armatura indossata senza chiedere l'investitura, come già le resistenze. È una decisione dichiarata e coerente con quello che c'era.
- **Nomi da rivedere** (già annotati da S): `glamered` = «Inganno», come l'abilità; `swallowSpike` = «Punta Ingoiata».

---

## Ricontrollo della correzione di M1 (bfea054e3 + 225eb8121)

**Esito: M1 chiusa. 0 alte, 0 medie, 0 basse sui due commit.**

`merge-tree` con `origin/lavoro/migliorie-6` è pulito (cae5feaa0). Non ho lanciato test.

**Premessa di M1.** S ha ragione: sul personaggio delle rune d'armatura si applicano solo le resistenze. M1 era comunque un rilievo per la regola degli effetti situazionali, e la parte del personaggio è assegnata nella stessa PR: guarderò quei commit quando arrivano.

Ho controllato ogni voce di `ARMOR_RUNE_EFFECTS` sulla description della runa (`armorRunes.ts`):

| Runa | Testo | Codice |
|---|---|---|
| Ombra 1/2/3 | +1/+2/+3 di oggetto a Furtività | sempre ✓ |
| Cavaliere Sinistro | +1 di oggetto a Inganno | sempre; senza la prova di Inganno non cambia nulla ✓ |
| Tessuto Solare 1/2/3 | +1/+2/+3 di oggetto alle prove di Percezione | sempre, alla Percezione ✓ |
| Scivolosità 1/2/3 | +1/+2/+3 di oggetto ad Acrobazia per Fuggire e Infilarsi | spunta ✓ |
| Persuasivo 1/2/3 | +1/+2/+3 di oggetto a Diplomazia per Fare Buona Impressione e Richiedere | spunta, solo se il costrutto ha Diplomazia (Ingranaggi Miracolosi) ✓ |
| Antimagia | +1 di stato ai tiri salvezza contro effetti magici | spunta sui tre tiri salvezza; si somma al +2 di circostanza della Costruzione Antimagica ✓ |
| Ancorato alla Roccia | +4 di oggetto alla CD su Tempra contro chi lo sposta | riga con la CD = 10 + Cos + competenza + 4; una spunta non cambierebbe nulla a schermo ✓ |
| Autosigillante | resistenza 10 ai danni ambientali, da sigillata | spunta, resistenza «danni ambientali» ✓ |
| Resistente / Assorbente di Energia | resistenza 5/10 a un tipo scelto alla creazione | menu del tipo (acido, freddo, elettricità, fuoco) ✓ |
| Sigillo del Padre delle Forge | occupa due posti di runa | fuori dal menu (`slots > 1`): la Chiave ne ospita una ✓ |

- **Comportamento comune.**
  - Le spunte si azzerano quando cambia la runa.
  - Il menu delle rune d'armatura elenca solo quelle che `getConstructRune` accetta.
- **Stampa.**
  - Prende i numeri normali e scrive la situazione in una riga a parte, con i valori in quella situazione.
  - Contro gli incantesimi conta anche la runa Antimagia, e va bene: gli incantesimi sono effetti magici.
  - Le righe senza etichetta sono già gestite da `PrintPage5`.
- **Termini:** «Fuggire» e «Infilarsi», «Fare Buona Impressione» e «Richiedere» come in `translations.ts` e nel glossario. Chiavi IT ed EN presenti.
- **Restano testo:** attivazioni (Invisibilità, Bagliore dell'Ambizione) e prove piatte (Fortificazione), come sul personaggio.

**Fuori ambito, preesistente (da segnalare, non è di questa PR).** In `armorRunes.ts` la `descriptionIt` di Scivolosità dice «Liberarti e Stringerti», mentre il glossario vuole Fuggire e Infilarsi. Si vede nella nota della runa, sia sul costrutto sia sul personaggio.

---

## Ricontrollo: modifiche Breakthrough e Revolutionary del costrutto (punta 5f3df65c3)

**Esito: 0 alte, 1 media, 0 basse. Da correggere.**

- **Commit visti:** 83e7b1eae, a2c8681e1, bd0a025c2, 5f3df65c3. L'unione della base 7a04f9108 contiene solo lavoro già rivisto (durate 2).
- **Unione:** `merge-tree` con `origin/lavoro/migliorie-6` è pulito (d4b8b2043).
- **Fonte:** Guns & Gears (Remastered) txt, ~1255-1300 e ~1414-1440; coincide con il JSON di Foundry, quindi non è servito AoN.

### M1 (media): gli effetti condizionati delle rune d'armatura nella Chiave di Volta Runica restano solo testo

**Regola.** Guns & Gears: «An armor property rune affects your innovation itself if it would affect the wearer of the armor». In `calculateConstructStats` l'app applica solo resistenze, Ombra (Furtività) e Volo Elevato. Per tutte le altre rune `InventorConstructOptions` mostra la description e basta (`inventor-mod-slot-note`). Il report lo dichiara: «bonus condizionati (Scivoloso) restano nel testo della runa».

**Perché è un rilievo.** Contraddice la regola degli effetti situazionali (AGENTS.md: attivabili o modificatori opzionali sul tiro, mai solo testo). Sul personaggio le stesse rune funzionano, perché passano dalle regole dell'oggetto. Esempi:
- **Scivoloso** (`slick`, `greaterSlick`, `majorSlick`): bonus di oggetto +1/+2/+3 ad Acrobazia per Liberarsi e Stringersi. Il costrutto ha Acrobazia, quindi il bonus lo riguarda.
- **Antimagia** (`antimagic`): bonus di stato +1 ai tiri salvezza contro effetti magici. Va distinto dalla spunta della Costruzione Antimagica, che vale contro gli incantesimi ed è di circostanza: i due bonus si sommano.
- **Convincente** (`convincing*`): +1/+2/+3 a Diplomazia per Fare Buona Impressione e Richiedere. Conta solo se gli Ingranaggi Miracolosi danno Diplomazia al costrutto.

**Correzione proposta.**
- Per ogni runa d'armatura con un bonus condizionato su un numero del costrutto: una spunta nel blocco del costrutto, come quella dell'Antimagica, oppure un modificatore opzionale sul tiro di quella prova o di quel tiro salvezza.
- I bonus devono avere il loro tipo (oggetto, stato) e cumularsi secondo le regole con quelli già presenti.
- Un test per runa.

**Cosa può restare testo, se coerente con il personaggio.**
- Le attivazioni che lanciano incantesimi (Invisibilità, Cuore delle Caverne): sono azioni, non modificatori.
- Le prove piatte (Fortificazione, Spegnimento, Emostasi): restano testo come sulla scheda del personaggio. Se il personaggio le ha come spunta o come regola, va fatto lo stesso sul costrutto.

### Scelte di S verificate

- **Arti da Scalata, 10 e non 12.** Testo: «climb Speed equal to half its land Speed». Con 25 piedi viene 12,5. Arrotondare per difetto a multipli di 5 piedi (10; 20 con Mobilità Accelerata) è la stessa regola che ho proposto per Adapt Self nella #732: sulla griglia 12 piedi sono comunque 2 quadretti, e il Salto arrotonda per difetto a 5. Le due regole coincidono. ✓
- **Armamento Avanzato senza Pesatura Dinamica.** Testo: «The unarmed attack must meet any requirements for the chosen traits… since it's an unarmed attack, it can never meet certain requirements, such as being a simple weapon for complex simplicity».
  - Pesatura Dinamica chiede un'arma a una mano, e un attacco senz'armi non si impugna: esclusa a ragione.
  - Il filtro `one-handed` esclude per lo stesso motivo anche il Guanto Integrato («one-handed weapon only»), ed è coerente.
  - Il filtro mischia/distanza rispetta «being a melee attack for entangling form».
  - Il tratto non letale come scelta (Testa Modulare, Strumenti di Pacificazione) segue le regole della modifica. ✓
- **Rune d'arma.** I dadi della runa entrano nei Colpi con una spunta e si stampano solo se accesa, come per le armi del personaggio.
  - Il filtro sui requisiti dell'attacco è lasciato al giocatore; è dichiarato nel report e accettabile, perché le rune con dadi valgono per ogni tipo di attacco.
  - Le rune che cambiano forma o aspetto non hanno effetto per regola: restano nel menu, ma la scelta non fa niente. Accettabile.
- **Altri numeri:**
  - Costruzione Resistente: PF + livello.
  - Rivestimento Resistente: resistenza 5 a tutto tranne l'adamantio.
  - Ingranaggi Prodigiosi: un grado in più, due con l'Innovazione Rivoluzionaria.
  - Ingranaggi Miracolosi: Int −2, due abilità leggendarie, una lingua fra quelle conosciute.
  - Configurazione a Muro: CA −4 (Impreparato −2 più −2 di stato), esclusa insieme alla torretta.
  - Telaio da Volo: volo 25 piedi, +10 con Volo Elevato.
  - Coincidono con il riassunto del manuale. ✓

Non ho lanciato test.

---

## Prima revisione (punta f00d2f4f8)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `7458831fc..f00d2f4f8` e ho controllato le regole su Guns & Gears (Remastered) in txt. Txt e JSON coincidono sui punti verificati, quindi non è servito AoN. Non ho lanciato test né `tsc`. `merge-tree` con `origin/lavoro/migliorie-6` è pulito (8e1a9ec53).

I commit con le altre modifiche Breakthrough e Revolutionary non sono ancora sul ramo: li guarderò quando arrivano.

## Visione crepuscolare
- **Termine:** il glossario (`GLOSSARIO-IT.md`, riga 136) dice già low-light vision = «visione crepuscolare».
- **Correzioni:** le occorrenze di «visione in penombra» passano a «visione crepuscolare»:
  - le chiavi `senses.low-light-vision` e `gmCheat.monster.low-light-vision.name`;
  - Shadow Shift del cloaker e Adjusted Eyes del tuffatore;
  - due background e due talenti.
- **Guardia:** la nuova regola `visione-in-penombra` (anche «nella penombra», controlla anche il testo dei collegamenti) impedisce che il termine torni. Nella punta non resta nessuna occorrenza in `src`.

## Gittata del Lanciatore
- Guns & Gears: il Projectile Launcher ha un incremento di gittata di 30 piedi.
- La finestra dell'Inventore e la stampa ora lo mostrano col nome del tratto «incremento di gittata» (`range-increment-30`), invece di una distanza senza nome. È coerente con i Colpi degli altri compagni.

## Turret Configuration
**Testo** (Guns & Gears, txt ~1233-1243): «Your construct companion can transform as a single action, which has the manipulate trait, turning into a turret in its space (or transforming back…). While it's a turret, your innovation is immobilized, but the damage die from its projectile launcher increases to 1d6 and the range increment increases to 60 feet. You must have the projectile launcher modification to select this modification».

| testo | codice |
|---|---|
| richiede il Projectile Launcher | `requires: ['projectile-launcher']`; senza Launcher niente `turret` |
| modifica di svolta | livello 7 (posto Breakthrough) |
| 1 azione, manipolare, si torna indietro | spunta «Forma a torretta (1 azione, tratto Manipolare)» che si accende e si spegne |
| dado 1d6 | `fmt(dice, 6, …)`: stesso numero di dadi, dado d6, propulsivo e danni extra invariati |
| incremento 60 piedi | `range: 60` |
| immobilizzato | `immobilized: true` in forma di torretta, mostrato nella finestra |

- **Stampa:** il Colpo è quello normale, perché la scheda non stampa uno stato temporaneo. La forma di torretta compare come nota accanto, con danno e gittata della torretta. È giusto.

## Menu delle modifiche del costrutto
- **Problema:** le modifiche del costrutto non hanno un file di privilegio, per questo il menu era vuoto.
- **Iniziali:** ora `CONSTRUCT_MODIFICATIONS` elenca le sette iniziali di Guns & Gears (txt ~975-1040): Accelerated Mobility, Amphibious Construction, Increased Size, Manual Dexterity, Projectile Launcher, Sensory Array, Wonder Gears. Coincidono con il manuale; le altre voci di quella pagina sono modifiche di armi.
- **Di svolta:** per ora c'è solo la Torretta. Il commento dice che si aggiungono solo quelle che l'app applica. È coerente con i commit annunciati.
- **Nome italiano:** «Configurazione a Torretta» in `classFeatureNamesIt`.

## Non verificato
- **Controlli:** test, lint e guardie non li ho lanciati. Il report dice che `tsc -b` è pulito.
- **Browser:** spunta della torretta, menu delle modifiche e nota in stampa restano al QA.
