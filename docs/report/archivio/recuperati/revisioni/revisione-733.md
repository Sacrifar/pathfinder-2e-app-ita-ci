# Revisione #733: PF temporanei e Taumaturgo, seguiti (claude/fix-pf-temporanei, punta 5f62e69c9)

## Ricontrollo di M1 e B1 (b08cf7b83, 54234d0ee, 3b6923f53, 23b7b7410; punta 0d853f42a)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** M1 e B1 sono chiuse. `merge-tree` è pulito (256c2460f). Non ho lanciato test.

### M1 chiusa

- **Durate di 1 minuto (Vampiric Spell, Harvest Blood).** Ora hanno `until: 'encounter'` e `rounds: 10`.
  - All'inizio di ogni tuo turno perdono un round; preso nel tuo turno, il valore cade all'inizio del tuo turno 10 round dopo, cioè esattamente un minuto.
  - Cadono anche alla fine dello scontro e col riposo lungo.
  - Il conto sopravvive al salvataggio (test).
- **Revitalizing Finisher.** Ha `until: 'encounter'` senza round: resta per tutto lo scontro (anche oltre 12 turni) e finisce con esso. È quello che dice l'effetto Foundry.
- **Harvest Blood riusato a riserva piena.** Il minuto riparte solo se la riserva è ancora tutta di quella fonte (`instanceId` uguale e valore pieno); un valore più alto di un'altra fonte non viene toccato. ✓
- **Schede salvate col vecchio `until: 'rest'`.** Non si rompono: restano fino a fine scontro o riposo. ✓
- **Preesistente segnalato, carte «encounter» della libreria.**
  - Ora le carte accese a mano e le offerte agli alleati finiscono con lo scontro; quelle ricevute seguono l'alleato.
  - Sono le 4 carte con durata «encounter» (Inspiring Marshal Stance, Steam Knight, Masquerade of Seasons Stance, Curse Maelstrom State) più gli effetti delle posizioni del Maresciallo e simili sugli alleati.

### «Azzera iniziativa» non chiude ciò che dura di più: verificato

- **Quando scatta.** `applyCombatResetEffects` parte solo da `isEncounterEndTransition`, cioè dal tasto «Azzera iniziativa». Un round tornato indietro o il turno vuoto non lo attivano.
- **Quali carte chiude.** `endEncounterEffects` chiude solo le carte la cui durata finisce con « encounter» (il formato `-1 encounter` di `durationText`) e gli 8 effetti delle posizioni.
  - Ho ricontrollato tutte le 486 voci di `effect-library.json`: le sole con unità `encounter` sono le 4 sopra.
  - Nessuna errata produce una durata `encounter`.
  - Le 8 voci delle posizioni hanno tutte il tratto stance (verificato su Push Back the Dead! e Devrin's Cunning Stance), e una posizione finisce con lo scontro.
- **Cosa resta.**
  - Le carte da 10 minuti o 1 ora e quelle a round con più di un round rimasto (`endOneRoundActiveEffects` invariato).
  - Le carte senza durata (Throne Card, Scout nel test).
  - I PF temporanei di una carta ancora accesa: `expireTimedTempHp` tocca solo le quote con `until`.
  - Le offerte agli alleati non «encounter» (il test tiene `spell:protection`).

### B1 chiusa

- **Come funziona.** Il +2 della lanterna nasce solo se la spunta dell'aura è accesa. La spunta si controlla quando le regole vengono generate, così il pannello non mostra un secondo +2 sotto la riga dell'aura.
- **Ricalcolo.** Le regole vengono rigenerate a ogni ricalcolo (`getClassFeatureRules` → `getClassFeatureSupplementRules`, senza cache), quindi accendere o spegnere l'aura le aggiorna.
- **Etichetta.** Dice «(con la sua aura accesa)».
- **Test.** Aura spenta: niente; aura accesa: +2; la riga dell'aura resta +1.

### Nota preesistente, fuori ambito (da decidere, non un rilievo)

Le carte della libreria da 1 minuto contano in round (Benedizione, per esempio) e restano dopo «Azzera iniziativa» se hanno più di un round. Il loro conto riparte allo scontro dopo. È la stessa logica dei PF da 1 minuto ora corretti, ma per le carte la scelta è precedente a questa PR, e al tavolo la carta si toglie con la X. Se vogliamo coerenza, le carte con durata in minuti ≤ 1 potrebbero chiudersi anch'esse con lo scontro.

---

**Esito: 0 alte, 1 media, 1 bassa. Da correggere.**

Ho rivisto in sola lettura il diff `44f14a6d4..5f62e69c9` (10 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (12285be1e). Non ho lanciato test.

## M1 (media): i PF temporanei da 1 minuto e quelli «encounter» sopravvivono allo scontro (Decisioni 3 e 4)

**Codice.** `grantTimedTempHp(..., until)` ha solo due scadenze:
- `'turn-start'`: all'inizio del turno;
- l'altra, che finisce solo con il riposo lungo (`expireTimedTempHp(..., { rest: true })`).

`applyCombatResetEffects` toglie solo quelli `turn-start`. Quindi Vampiric Spell («These temporary Hit Points last for 1 minute»), Harvest Blood («for 1 minute») e Revitalizing Finisher restano per tutti gli scontri della giornata, fino al riposo lungo, se non vengono spesi.

**Perché è sbagliato.** Per la domanda del coordinatore: non è la scelta comoda, lascia PF che dovrebbero essere spariti.
- **Un minuto sono 10 round** (Player Core). Uno scontro raramente arriva a 10 round, e fra uno scontro e il successivo passano quasi sempre più di 10 minuti di esplorazione. Al tavolo quei PF non ci sarebbero più al combattimento dopo; con la scheda invece il personaggio inizia lo scontro dopo con PF temporanei in più.
- **Precedente nell'app:** la Furia, che dura anch'essa «1 minute», conta 10 round e finisce con la fine dello scontro (`applyEncounterEndEffects` → `stopRaging`).
- **Revitalizing Finisher:** il talento non dà una durata; l'effetto di Foundry ha `duration.unit: "encounter"`, cioè i PF valgono per lo scontro. Lo scontro finisce quando si preme «Azzera iniziativa» / fine scontro. Tenerli fino al riposo lungo va contro proprio quell'«encounter» che W cita.

**Correzione proposta.**
- **Una scadenza nuova «fine scontro»:** per Revitalizing Finisher e per le durate in minuti (Vampiric Spell, Harvest Blood), tolta da `applyCombatResetEffects` / `applyEncounterEndEffects`, come la Furia.
- **Durate in minuti:** anche un contatore di 10 round all'inizio del turno, come `tickRage`, così uno scontro lunghissimo le fa scadere a 1 minuto.
- **Riposo lungo:** resta come rete di sicurezza.
- **Test:** Vampiric Spell, Harvest Blood e Revitalizing Finisher dopo «Azzera iniziativa» → 0; Vampiric Spell all'11° inizio turno → 0.

**Preesistente, fuori da questa PR, da assegnare.** W giustifica la Decisione 4 con gli effetti di libreria «encounter», che nemmeno loro finiscono con «Azzera iniziativa». È vero: `endOneRoundActiveEffects` tiene le carte senza contatore, e `compositionDuration.ts:112` le chiude solo al riposo, benché il commento di riga 88 dica «a stance (it ends with the encounter)». Per regola una durata «encounter» finisce con lo scontro. Va corretto anche quello: le carte di libreria con unità `encounter` vanno chiuse alla fine dello scontro, PF compresi.

## B1 (bassa): Intensificare la Vulnerabilità con la lanterna dà +2 anche senza l'aura accesa

**Regola.** Il testo dell'Intensificare della lanterna dice «Against the target of your Exploit Vulnerability, the status bonuses from the lantern's initiate benefit increase to +2». Il beneficio dell'iniziato è il +1 di stato alla Percezione visiva e a Ricordare Conoscenza dentro l'aura della lanterna accesa. Nel codice è la spunta `self:effect:lantern-aura` (`classFeatureChoices.ts:428-434`).

**Problema.** Le regole nuove (`intensify-lantern-perception`, `intensify-lantern-recall-knowledge`) hanno come predicato solo `implement:lantern:equipped` + `self:effect:intensify-lantern`. Con la spunta dell'aura spenta, accendere Intensificare dà comunque +2, mentre senza aura non c'è un bonus da far salire.

**Correzione proposta.** Aggiungere `self:effect:lantern-aura` al predicato delle due regole della lanterna, più un test: aura spenta e Intensificare acceso → nessun bonus; entrambe accese → +2 (non +3: sono due bonus di stato).

## Il resto: verificato

- **Intensificare la Vulnerabilità** (Dark Archive: «from one of the implements you're holding, which lasts until the beginning of your next turn»): una spunta alla volta, che si spegne a inizio turno, alla fine dello scontro e con il riposo.
  - Amuleto: +2 di stato a CA e tiri salvezza.
  - Arma: +2 di stato agli attacchi.
  - Incensiere: 1d6 di veleno persistente col pulsante del Colpo. Il dado del lettore comune viene saltato, quindi non è applicato due volte.
- **Codice morto tolto.** Le classi CSS tolte non hanno altri usi.
- **Trasformazione in Drago.** Testo: «Add the temporary Hit Points from dragon form to any you already have from entering a rage (or any other action with the rage trait)». Si sommano solo a quelli della Furia, per il resto vale il più alto. ✓
- **Riposo lungo.** Finiscono gli effetti di 8 ore o meno; i 38 effetti di `ENDS_WITH_REST` sono motivati nel report; le due maledizioni permanenti restano (i loro Failure dicono «the effect is permanent»). ✓
- **Aura del Legno ritirata.** I PF restano fino al proprio turno successivo e poi cadono, anche alla fine dello scontro. ✓
- **PF «fino all'inizio del prossimo turno»** (Vivacious Bravado, Tecniche Immortali, Pennant, Epiteto, Dedizione ai Cinque, Void Siphon): scadenza al turno successivo. ✓

## Non verificato

- **Controlli:** test, guardie, audit e build non li ho lanciati.
- **Browser:** le ricette restano al QA.
