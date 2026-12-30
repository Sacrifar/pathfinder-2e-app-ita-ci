# SR9: talenti B110 (Malleable Mental Forge) e B122 (Claim Cardinal Domains)

Delegato: sessione SR9, branch di base `lavoro/seguiti-registro` (95b28aeb). Coordinatore: Coord-A.

## Esito

| Punto | Esito |
|---|---|
| B110 Malleable Mental Forge | **Fermato dopo l'analisi**: l'arma mentale non esiste nel codice, la scelta dei due tratti non avrebbe nulla da modificare (sarebbe solo testo). Lotti proposti sotto. |
| B122 Claim Cardinal Domains | **Chiuso nella parte circoscritta** (sovraccarico con Punto Mitico). Il resto era già implementato; il contatore dei Punti Mitici resta fuori (sistema mitico). |

## B122: cosa c'era già, cosa si è aggiunto

Già presente (commit 0613d9b5, `archetypeDomainFeats.ts`, `archetypeSpellFeats.ts`, `featDailyPicks.ts`): tre scelte di dominio sul talento (una scelta lasciata vuota = slot aperto da riempire dopo, "you can choose not to lay claim to one or more domains immediately"), tetto di quattro domini totali col dominio della Dedizione, dominio attivo del giorno nel pannello situazionale, incantesimo avanzato di ogni dominio rivendicato.

Frase della description implementata:
> "You can also spend a Mythic Point to overcharge your divine power, gaining access to all the domains you have claimed for the next minute ... After the minute ends, you can choose which of the four domains you retain access to until your next daily preparations."

Implementazione:
- `CLAIM_OVERCHARGE_FLAG` (`godlingOvercharge`) in `choiceMap` di Claim Cardinal Domains, valore `yes`; `isGodlingOvercharged(character)` in [archetypeDomainFeats.ts](../../src/utils/archetypeDomainFeats.ts) (vera solo con almeno un dominio rivendicato).
- [featDailyPicks.ts](../../src/utils/featDailyPicks.ts): seconda voce nel pannello situazionale ("Sovraccarica (1 Punto Mitico): tutti i domini rivendicati per 1 minuto"), scelta del momento, spenta di default; visibile solo con domini rivendicati. È una voce attivabile che vive solo lì.
- [archetypeSpellFeats.ts](../../src/utils/archetypeSpellFeats.ts): con il sovraccarico attivo, l'incantesimo iniziale di ogni dominio del portafoglio è disponibile (non solo quello del dominio attivo); spento, si torna al dominio attivo del giorno (la scelta giornaliera resta salvata: "after the minute ends you can choose").
- Test: [archetypeDomainFeats.test.ts](../../src/utils/archetypeDomainFeats.test.ts), 2 test nuovi (sovraccarico acceso → iniziali di tutti e 4 i domini; spento → solo l'attivo; senza domini rivendicati → non offerto e senza effetto). 14/14 verdi.

Non modellato (dichiarato nel commento del modulo):
- Nessun contatore di Punti Mitici nel personaggio (la spesa di 1 PM per rivendicare uno slot aperto o per il sovraccarico non viene sottratta né verificata). Servirebbe un sistema mitico (risorsa Punti Mitici, ricarica, Vocazione/Destino): non c'è nel codice (solo tracciamento delle Dedizioni di destino).
- La permanenza ("remains a part of your portfolio forever and cannot be changed") della rivendicazione a un Punto Mitico non è imposta: la scelta di dominio resta modificabile come ogni ChoiceSet.
- "passing this access on to your hierophant": il pannello del Gerofante non esiste.

## B110: analisi (nessun codice scritto)

Description di Malleable Mental Forge (`archetype/mind-smith/malleable-mental-forge.json`, livello 8, prerequisito Mental Forge): "During your daily preparations, you can choose any two weapon traits from the Mental Forge feat to place on your weapon for 24 hours ... replacing the traits you chose from the Mental Forge feat. Each day you can swap the choices with any other options on the list."

Stato nel codice (grep `mind smith|mental forge` in `src` fuori dai JSON): zero. Non esiste:
1. L'**arma mentale** di Mind Smith Dedication (arma da mischia marziale con una di quattro statistiche base a scelta; ogni giorno danno/gruppo B, P o S; non ha Durezza; chiave/amuleto con le rune che si applicano all'arma quando la si crea). Nessun meccanismo "arma creata da un talento" nel codice: le armi stanno tutte in `character.equipment`.
2. La scelta dei **due tratti di Mental Forge** (grapple, modular B/P/S, nonlethal, shove, trip), che Malleable sostituirebbe ogni giorno.

Senza (1) una scelta giornaliera di due tratti non cambierebbe alcun tiro né alcuna arma: sarebbe un'etichetta sola, contro la regola degli effetti attivabili. Per questo mi fermo. Lotti proposti (nell'ordine):
- **M1** arma mentale: entità `mindWeapon` sul personaggio (base 1d4 agile finesse / 1d6 finesse / 1d8 / 1d10 reach due mani, tipo di danno e gruppo giornalieri), derivata come arma virtuale nell'elenco armi, con colpi/danni/runa dalla chiave, selezione nel modale. Cuore del lavoro: decidere se l'arma virtuale vive in `equipment` (con un flag) o in una lista derivata.
- **M2** Mental Forge + Malleable Mental Forge: scelta di due tratti (modular B/P/S come sotto-scelta), poi la scelta giornaliera sostitutiva (riuso del meccanismo di `featDailyPicks.ts`); i tratti entrano nei tratti dell'arma mentale.
- **M3** (facoltativo) chiave e rune, Ghost Blade, Mind Projectiles, Mind Shards, Just the Tool, Metallic Envisionment, Malleable Movement.

## Termini nuovi
- «Punto Mitico» (Mythic Point), «Sovraccarica» (Overcharge): nessun riscontro in `translations.ts` o nel glossario; «Mitico» c'è già (`label.mythic`).

## Da ricontrollare nel browser
- Pannello situazionale di un PG con Godling Dedication (livello 12) + Claim Cardinal Domains (livello 14) con almeno un dominio rivendicato, a 1440 e 375 px: compare il gruppo «scelte del momento» con la voce «Sovraccarica (1 Punto Mitico)…»; selezionandola, la lista incantesimi focus mostra l'incantesimo iniziale di ogni dominio; deselezionandola torna solo quello del dominio attivo. Senza domini rivendicati la voce non compare.
