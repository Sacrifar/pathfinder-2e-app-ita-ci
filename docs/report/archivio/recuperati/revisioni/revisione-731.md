# Revisione #731: durate, terzo giro (claude/fix-durate-3, punta 81118ef37)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `10d37c822..81118ef37` (6 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (a731f1bf0). Non ho lanciato test né `tsc`.

## 1. PF temporanei che finiscono con l'effetto

**Regola** (Player Core, «Temporary Hit Points», txt ~31532-31544): «Most temporary Hit Points last for a limited duration… You can have temporary Hit Points from only one source at a time. If you gain temporary Hit Points when you already have some, choose whether to keep the amount you already have and their corresponding duration or to gain the new amount of temporary Hit Points and their duration». I PF temporanei hanno quindi la durata della loro fonte: quando finisce l'effetto, finiscono anche loro. Il codice fa questo.

**Come funziona** (`tempHpFromEffect.ts`):
- `Character.tempHpFromEffect` ricorda la carta che ha alzato i PF temporanei e quanti ne restano.
- `claimTempHp` lo scrive quando un effetto alza il valore. Lo fanno `activateEffect` e `renewAllyTempHp` (aura del Legno).
- `reconcileEffectTempHp`, che non fa nulla se non cambia niente, gestisce quattro casi:
  - valore sceso: sono PF spesi, si aggiorna `left`;
  - valore salito: è un'altra fonte o una modifica a mano, e la scheda smette di attribuirli all'effetto senza toccarli;
  - valore a 0: niente più fonte;
  - carta sparita: si toglie quello che resta.

**Chi lo chiama:**
- il ricalcolo, prima di `reconcileRageTempHp`. Copre ogni uscita dell'effetto: a mano, riposo, fine combattimento, offerta ritirata;
- `applyTurnStartEffects`, prima dei rinnovi;
- `tickTurnEffects`, prima del danno della Furia Putrescente: i PF di un effetto appena finito non lo assorbono;
- `activateEffect` all'inizio: una carta sostituita cede il suo valore prima del confronto con la nuova, quindi la nuova dà il suo valore anche se è più basso.

**Altre fonti:**
- I PF temporanei della Furia e delle forme hanno la loro gestione.
- Con un valore più alto il proprietario cade, quindi un effetto non toglie mai PF che non ha dato.
- La nota a schermo `effects.tempHpNote` è aggiornata in IT ed EN.

**Nota, non un rilievo.** Due effetti diversi con lo stesso valore: resta proprietario il primo, come prima di questa PR (a parità vale quello che si ha già). Se il primo finisce mentre il secondo è ancora acceso, i PF se ne vanno e il giocatore riaccende il secondo. È coerente con «scegli quale tenere»; nella stessa situazione con due carte dello stesso effetto vale la più nuova, ed è giusto.

## 2. Sfruttamenti tolti da ThaumaturgeModal

Era codice morto, non una funzione mancante.
- **Chi scriveva il campo:** alla base nessun modulo di `src` scriveva `thaumaturgeExploitVulnerability`. C'erano solo il tipo, un test di `turnEffects` che costruiva il campo a mano e `getExploitVulnerabilityState` in un test di riferimento. La lista «Sfruttamenti Attivi» e il distintivo sulla linguetta erano sempre vuoti.
- **Funzioni tolte:** le sette (`hasExploitedCreature`, `getWeaknessValue`, `clearExploitations`, `canExploitCreature`, `getExploitType`, `getExploitVulnerabilityBonus`, `getActiveExploitations`) non avevano chiamanti fuori dal loro file, tranne `getActiveExploitations` nella finestra.
- **Dove vive oggi Sfruttare la Vulnerabilità:**
  - l'**Antitesi Personale** è la spunta situazionale di `classFeatureChoices.ts` (`exploit-vulnerability`). Dà `FlatModifier` `strike-damage` `2 + floor(level/2)` con predicato `self:effect:personal-antithesis`, cioè il danno contro il bersaglio. La finestra mostra ancora il valore con `getPersonalAntithesisValue`;
  - la **Debolezza Mortale** resta descritta nella finestra: è una debolezza già della creatura, quindi la applica il GM.
- **Ancora presenti:** Intensificare la Vulnerabilità e le azioni degli strumenti (`getIntensifyVulnerabilityBonus`, `canUse*`).
- **Salvataggi vecchi:** il campo tolto viene solo ignorato.
- **Test:** il test di `turnEffects` che verificava che i turni non toccassero il campo ora non ha più oggetto.

## 3. Composizione Persistente

Le tre funzioni tolte non avevano chiamanti.
- `getLingeringCompositionSpellId` restituiva un segnaposto («Lingering Composition» al posto di un id).
- L'incantesimo di focalizzazione arriva da `devotionSpellSources.ts` (`lingering-composition` → `irTdhxTixU9u9YUm`).
- Restano `hasLingeringComposition` e `hasMaestroMuse`; l'effetto «lingers» è in `allyBuffCatalog`.

## 4. Fixture DUR1 e ricette

- **Personaggio:** chierico di 9°, Gozreh, dominio Acqua con Dominio Avanzato.
- **Acquazzone:** rango 4 nel JSON, «fire resistance 10», «Heightened (+1) … increases by 2». Al 9° si lancia al rango 5, quindi resistenza al fuoco 12. Il `check` della fixture verifica il rango iniziale 5.
- **Instantanea:** `strikeDamage.json` ha solo la voce nuova.

## Non verificato

- **Controlli:** test, lint, `tsc -b` e guardie non li ho lanciati; il report dice che li fa la CI.
- **Browser:** le quattro ricette DUR1 e la finestra del Taumaturgo senza la lista restano al QA.
