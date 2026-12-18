# SR16: B110 lotto M1, arma mentale del Mind Smith

Esito: **M1 fatto** (2 punti, test verdi). Mental Forge / Malleable (M2) e M3 non toccati.

## Description citata (`archetype/mind-smith/mind-smith-dedication.json`, `system.rules` vuote)
- "You gain a single melee weapon of your choosing, called a mind weapon. Your mind weapon is a martial melee weapon. ... it has one of the following four basic statistics: A one-handed weapon that deals 1d4 damage and has the agile and finesse traits / 1d6 and finesse / 1d8 / A two-handed weapon that deals 1d10 damage and has the reach trait."
- "Each day during your daily preparations, you can decide if you want your weapon to deal bludgeoning damage and be in the club weapon group, deal piercing damage and be in the spear weapon group, or deal slashing damage and be in the sword weapon group."
- "Any runes inscribed on the keepsake apply to your mind weapon when you create it." (la chiave non è modellata: vedi sotto)

## Precedente riusato
Le armi non da `equipment` già esistenti sono i Colpi a mani nude concessi (`src/utils/grantedUnarmedStrikes.ts`: `getGrantedUnarmedStrikes`, `STANCE_STRIKES`, `getRuleGrantedStrikes`), che `WeaponsPanel.tsx` (`equippedWeapons`) trasforma in voci `{ weaponData, isFist: true, isGranted: true }` senza pulsanti opzioni/riponi/rimuovi e con nome `ln(weapon)`. Ho riusato quel meccanismo (voce derivata nella stessa lista, stessa pipeline di colpire e danno `getWeaponAttackBonus` / `calculateDamageBreakdown`). La forma viene dalle scelte del talento come per `vishkanyaVenom.ts` (ChoiceSet in `featSupplementRules.ts` + lettura con `getFeatChoiceValue`).

## Punto 1: scelta forma e tipo di danno
- `src/data/featSupplementRules.ts`: due ChoiceSet su `mind-smith-dedication`, `mindWeaponShape` (d4, d6, d8, d10) e `mindWeaponDamage` (bludgeoning, piercing, slashing). Salvati nelle `choices` del talento, nel selettore normale dei talenti.
- `src/data/translations.ts` (`foundryOptionLabelTranslationsIt`): etichette italiane delle 7 opzioni.
- `src/utils/mindSmithWeapon.ts`: `getMindWeapon(character)` costruisce l'arma virtuale (nome «Mind Weapon» / «Arma mentale», categoria `martial`, danno, tratti, mani, gruppo club/spear/sword dal tipo di danno). Non c'è attacco finché le due scelte non sono entrambe fatte.
- Test: con «d8» + «slashing» l'attacco è «Arma mentale» 1d8 tagliente, gruppo spade; le 4 forme (dado, tratti, mani) e i 3 tipi/gruppi.

## Punto 2: competenza, caratteristica, livello
- Arma marziale: usa la competenza delle armi marziali (non quella a mani nude), Forza o Destrezza (se accurata), specializzazione e gruppi tramite la pipeline ordinaria. Test: Forza 16, addestrato L5 → +10, danno `1d8 + 3`; L10 addestrato +15, esperto +17; accurata con Des 18 → +11.
- Sotto il livello della Dedizione l'attacco sparisce e la scelta resta in `choices` (test); a livello pari torna.
- **Rune: nessuna.** Vengono dalla chiave (keepsake), oggetto non modellato; l'arma non ha `baseRunes` né rune proprie (test). Con ABP attivo vale come qualunque arma.
- `src/components/desktop/WeaponsPanel.tsx`: la voce si aggiunge dopo gli attacchi concessi (non durante una posizione, che sostituisce gli altri Colpi); il pulsante dei Bracciali non compare per l'arma mentale. Il d10 è a due mani (`isTwoHanded`).

## Limiti e decisioni
- Il tipo di danno «giornaliero» si cambia modificando la scelta (non c'è ancora un selettore al riposo): M2 può portarlo su `featDailyPicks.ts` insieme ai tratti di Mental Forge.
- Durezza assente / danno mentale all'arma / proiezione con Interact / chiave: solo testo, non modellati.
- Termine nuovo: «Arma mentale» (come da brief); etichette delle opzioni IT scelte da me: «Una mano, 1d4, agile e accurata», «Contundente (gruppo randelli)» ecc. (gruppi come in `situational.weaponGroup.*`; «accurata» = finesse come nel resto dell'app).

## File toccati
`src/utils/mindSmithWeapon.ts` (+ `.test.ts`), `src/data/featSupplementRules.ts`, `src/data/translations.ts`, `src/components/desktop/WeaponsPanel.tsx`, `docs/LEZIONI-AGENTI.md` (una riga), questo report. Nessuna modifica a `en.ts`/`it.ts`.

## Verifiche
`npx vitest run src/utils/mindSmithWeapon.test.ts vishkanyaVenom grantedUnarmedStrikes wizardBond` verdi; `npx tsc -b` 0 errori; eslint sui 5 file 0 problemi; `check:delegato --base lavoro/seguiti-registro` VERDE. Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
- Scheda di un PG con Mind Smith Dedication (livello ≥ 2): nel selettore del talento compaiono «Mind weapon shape» e «Mind weapon damage type (daily)» con le opzioni (EN spezzate in parole, IT con le etichette tradotte), a 1440 e 375 px.
- Tab Armi: dopo le due scelte compare la scheda «Arma mentale» con bonus d'attacco e danno, tratti (accurata/agile/portata), senza pulsanti opzioni/riponi/rimuovi né ingranaggio dei Bracciali; il tiro apre la finestra dadi con il danno giusto. Abbassando il livello sotto la Dedizione la scheda sparisce.
- Con una posizione da monaco attiva la scheda dell'arma mentale non compare (come le altre armi).
