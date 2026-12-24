# Revisione PR #694 — `claude/fix-selettore-arma-2` (89fa66599)

Base 01d2d02e1, uguale a quella di `lavoro/migliorie-6`. `git merge-tree` con la base: pulito. Con la #696 (`claude/fix-avviso-375`): pulito anche `ruleFields.known.ts`. 41 file.

## Verdetto
**Approvabile: 0 alte, 0 medie, 0 basse.** Sotto le risposte ai due punti da decidere e un fuori lista preesistente.

## Punti da decidere

### 1. Scorta dei veleni: vale il livello del personaggio (tenere la scelta di W)
- **Player Core, stampa.** Poison Weapon dice «a number of simple injury poisons equal to your rogue level».
- **Regole delle dedizioni.** La metà del livello vale solo per i prerequisiti: «For the purpose of meeting its prerequisites, your rogue level is equal to half your character level» (Rogue Dedication, Player Core).
  - Nel capitolo degli archetipi non ho trovato nessuna regola che ridefinisca il «livello da Ladro» fuori dai prerequisiti.
  - Ho cercato «class level», «level in a class» e «for the purpose of» in Player Core, Player Core 2 e GM Core.
- **Dati Foundry 8.6.1.** La description di Poison Weapon dice «equal to your **level**». La regola usa `ItemAlteration frequency-max = @actor.level`.
- **Lo stesso numero nei talenti che danno i veleni ai non Ladri.**
  - Bastoni e Pietre Avvelenati, Guerriglia 6: «equal to your level», testo del talento.
  - Assassino e Avvelenatore (Player Core 2) concedono Poison Weapon come talento aggiuntivo, senza nessuna riduzione.
- Per un Ladro i due livelli coincidono.

**Consiglio: tenere il livello del personaggio.**
- È la lettura dei dati aggiornati e quella di Foundry.
- La metà del livello del multiclasse non ha base fuori dai prerequisiti.

### 2. Blasonare l'Antimagia, metà sullo scudo: sì, si può modellare
- **Testo del talento.** «When the wielder has the shield raised, they gain the shield's circumstance bonus to saving throws against magic, and they can use Shield Block against damage from their enemies' spells».
- **Regola Foundry.** `FlatModifier` su `saving-throw`, di circostanza, con valore `@actor.heldShield.acBonus`. Il predicato è `item:magical` + `self:shield:raised`.
- **C'è già tutto quello che serve:**
  - lo stato «scudo alzato» (`character.shieldState.raised`, `DefensePanel`);
  - il precedente di Sparkling Targe (`classFeatureChoices.ts:250`, «the raised shield's circumstance bonus to AC also applies to saves against magic»), modellato come opzione sul tiro.
- **Come modellarla.** Un modificatore opzionale sui tiri salvezza, «contro la magia», pari al bonus dello scudo alzato. Vale solo con lo scudo scelto, impugnato e alzato.
- **Parata contro i danni degli incantesimi.** È una reazione che il giocatore usa a mano: basta una riga nel testo dell'effetto, nessun numero.
- **Quando farla.** In un lotto a parte, come propone il delegato. In questa PR il selettore dell'Antimagia chiede solo l'arma, ed è dichiarato.

## Rilievi
Nessuno.

## Controllato

### Arma Avvelenata
- **Dadi.** 1d4, 2d4 con Migliorata (Player Core: «2d4 poison damage instead of 1d4»), 4d4 con Letale (description: «4d4 instead of 1d4»). La Letale vince sulla Migliorata.
- **Identificazione.** I talenti si riconoscono per slug e per `_id`.
- **Bastoni e Pietre Avvelenati** (description letta):
  - veleni pari al livello;
  - da soli valgono solo su fionda (gruppo `sling`) e cerbottana (`blowgun`);
  - con Arma Avvelenata valgono su ogni arma e non aggiungono veleni (`hasPoisonSupply` usa lo stesso contatore).
- **«Risorse giornaliere».** Compare solo se nessuna delle due classi è Ladro e c'è un talento dei veleni o Inspired Stratagem. La sezione è un solo componente, condiviso col modale del Ladro.

### Scossa contro Arma Conduttiva: nessun doppione
- **Testo.** «The target becomes a +1 shock weapon … the electricity damage die from the shock rune is 1d12».
- **Il +1.** È `ItemAlteration upgrade runes-potency 1`, letto da `getWeaponEffectRunes` col massimo: un'arma +2 resta +2.
- **L'1d6.** Ha predicato `not item:rune:property:shock` e `not shockGreater`. `shockGreater` è l'id reale delle rune dell'app (`weaponRunes.ts:482`), quindi con la runa già sull'arma l'1d6 non si somma.
- **Il d12 col metallo.** Sostituisce l'1d6 (`replacesDice`). `withoutReplacedDice` toglie un solo termine 1d6 elettricità dalla formula, dai dadi tipizzati e dai colori del 3D, e lo fa prima che il tiro consumi la spunta.
- **Con Consumare Energia scelta su elettricità.** Viene tolto uno solo dei due 1d6 uguali: il risultato è giusto, uno resta.
- **Nota del critico della runa.** È scritta una volta sola, dall'effetto.

### Gli altri effetti (description lette)
- Estrarre Veleno: 1d6 per livello, «next successful attack», spunta che si consuma.
- Arma Mutata: solo gli attacchi di Arma Vivente, un gradino di dado, portata di 3 m oppure +1 di stato al colpire.
- Trasformazione Stellare: +1 di stato al danno; dardo d4 di forza.
- Armamenti Celesti:
  - «CD di classe o degli incantesimi, la più alta» (`getHigherClassOrSpellDC`, estratta dal Soffio del Draghetto senza cambiare comportamento);
  - il numero compare solo sulla scheda che ha il talento.
- Blasonare l'Antimagia: rango = metà del livello per eccesso (`Math.ceil`).
- Temprare l'Armamento:
  - +1 di circostanza al danno di un'arma, +1 alla Durezza di uno scudo;
  - non si somma con il bonus di stato di Blasonare l'Armamento: un solo bonus di stato, quello più alto, e gli altri si sommano;
  - un colpo di scudo non prende il +1, come vuole il predicato di Foundry.
- Blasonare l'Armamento: i salvataggi vecchi restano sull'arma (stesso flag `weapon`).

### `ruleFields.known.ts` insieme alla #696
- Le due PR toccano righe diverse. L'unione `merge-tree` è pulita:
  - `GrantItem.allowDuplicate` della #696 sta fra i lettori parziali;
  - i conteggi della #694 restano.
- Questa PR fa salire `adjustName` di 20 e `hideIfDisabled` di 24, aggiunge `EphemeralEffect` e altri campi: è coerente con le 12 voci nuove della libreria.
- Formattazione: alcune virgole senza spazio (`127,img`), come in altre righe già presenti della stessa tabella. Lint verde, nessun rilievo.

### Testi IT/EN
- Le chiavi nuove sono presenti in entrambi i dizionari:
  - `effects.choiceLabel.*`;
  - `effects.choiceValue.reach|accuracy`;
  - `effects.onShield`;
  - `situational.situation.target:metal`;
  - `rogue.daily.sticks*`.
- I nomi coincidono col catalogo: Arma Conduttiva, Estrarre Veleno, Arma Mutata, Goccia di Acque Convergenti, Trasformazione Stellare, Temprare l'Armamento, Consumare Energia, Armeggiare Utile, Maniglia Fantasmagorica, Blasonare l'Antimagia, Armi Splendenti, Armamenti Celesti, Bastoni e Pietre Avvelenati, Arma Avvelenata (Migliorata, Letale).
- Le note sono coerenti col glossario: «su Tempra», 3 m e 18 m, «controbilanciare», «Congedare», condizioni con l'iniziale maiuscola.

## Fuori lista (preesistente)
- `it.ts` `rogue.daily.stratagem` scrive «Stratagemma ispirato» con la i minuscola. Il catalogo (`translations.ts`, `actions.it.json`) ha «Stratagemma Ispirato», e ora la scritta si vede anche nel modale nuovo. Una riga da allineare.

## Da ricontrollare nel browser
- La tabella «Da ricontrollare nel browser» del report del delegato, tutta, a 1440 e 375, in IT e in EN.
- In particolare:
  - il modale «Risorse giornaliere», che è nuovo;
  - Arma Conduttiva su un'arma con la runa Scossa: un solo 1d6, e col metallo il d12 al suo posto, anche nel titolo del pulsante e nei colori dei dadi 3D.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e lettura del diff del codice (1416 righe).
- `git merge-tree` con la base (pulito) e con la #696 (pulito); `git show` del `ruleFields.known.ts` unito.
- `git show` delle description e delle regole Foundry di:
  - Poison Weapon, Improved e Deadly Poison Weapon;
  - Poisoned Sticks and Stones, Emblazon Antimagic, Conductive Weapon, runa Shock;
  - Extract Poison, Mutate Weapon, Starlit Transformation, Celestial Armaments, Temper Armament.
- Grep nei manuali:
  - Player Core, Rogue Dedication e capitolo degli archetipi;
  - Player Core 2: Assassino, Avvelenatore, dedizioni.
- `git grep` di `shockGreater`, dei nomi italiani nel catalogo e dello stato dello scudo alzato.
- Nessun test lanciato.
