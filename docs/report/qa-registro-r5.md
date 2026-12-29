# QA registro dei tiri R5 (verifica di #272)

Base: `origin/lavoro/migliorie-6` a 984e4f249. Branch `claude/qa-registro-r5`. Server 5181 e 5182 riavviati (erano fermi), dati rigenerati (invariati). 1440 = emulazione 1024 di larghezza; 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

Nel registro il tipo di danno non è scritto a parole ma è un'icona (`damage-type-icon`, con `title` = nome del tipo): `innerText` la salta, quindi dà l'effetto «doppio spazio». Il testo accessibile è nel `title`.

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1a | Mago con Bespell Strikes, spunta accesa, danno della Spada Lunga, IT | OK | 1440 e 375 | Etichetta del tiro: «Tiro del danno: Spada Lunga (⟨icona tagliente⟩) (+1d6 ⟨icona freddo⟩ Colpi Incantati)» (con il tipo scelto nel menu: freddo; con forza, vedi 2): una sola parentesi per il tipo del Colpo, nessuna parentesi vuota o annidata |
| 1b | Stessa prova in inglese | OK | 1440 | «Damage Roll: Longsword (⟨icona slashing⟩) (+1d6 ⟨icona cold⟩ Bespell Strikes)» |
| 2 | PG in sessione GM: il GM vede lo stesso testo | OK | 1440 | Giocatore (5182, `qa0u-bespell`, tipo forza) tira il danno; nel registro del GM (5181) il `title` dice «Tiro del danno: Spada Lunga (tagliente) (+1d6 forza Colpi Incantati)», «PUBBLICO · = 8 · 1d8+1d6 [3, 5]», con le due icone (tagliente, forza) |
| 3 | Non regressione: altra spunta con dadi tipizzati | non completamente verificato | 1440 | Discordant Voice non provato (serve un incantesimo sonoro con danno sul Bardo, che non ho nella scheda di prova). Provata la spunta Stonebane (+1d6, senza tipo proprio): «Tiro del danno: Colpo di Pietra (⟨icona contundente⟩) (+1d6 Flagello di Pietra)», invariata |

Nessun overflow orizzontale.

## Anomalie fuori lista (una riga l'una, non indagate)
1. Nel registro il testo del `title` di una voce «(tagliente)» è in chiaro, ma il testo visibile è tutto icone: chi non riconosce le icone non legge il tipo (voluto, non cambiato da #272).
2. Il Bardo di prova (Q12, L20 con Discordant Voice) non ha incantesimi con danno preparati nella scheda: riga 3 a metà.

## Dati di prova (da cancellare)
Nuovi: `qa0t-bardo` (localStorage GM, 5181), `qa0u-bespell` (localStorage giocatore, 5182) e un tiro «PUBBLICO» di «QA-K Mago» e due «SOLO GM» nella sessione E86D9732. Restano quelli dei giri precedenti (`qa0k-*`…`qa0s-*`, il mostro «QA Goblin»; account giocatore `qa0k-mago`).

## Non verificato
- Discordant Voice (riga 3), Bespell Strikes con il critico. Nessun `check:delegato`, nessun test: solo QA nel browser.
