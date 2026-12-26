# QA browser: ricontrollo nuove funzioni E2-E7 (r3)

Data: 2026-11-08. Branch `integrazione/fix-classi`, lavoro E2-E7 non committato. Dev server Vite su porta 5243 (la 5233 era occupata da un processo non mio, non toccato), un solo Chromium (Playwright, cache 1228), desktop 1366x768 IT, EN a campione, mobile 375x812 sui punti 1-2. Solo report: nessuna modifica al repo oltre a questo file.

## Esito
Tutti e quattro i punti funzionano. **0 HIGH, 0 MEDIUM, 6 LOW.** Nessun `pageerror`/`console.error` in nessuna delle esecuzioni (IT, EN, mobile).

## Metodo
Il personaggio base (Umano Versatile, Guerriero o Investigatore, caratteristiche impostate) e' costruito con le funzioni dell'app (`createEmptyCharacter`, `recalculateCharacter`, `saveCharacters`) e poi aperto su `/sheet/:id`. Tutto il resto con click reali nella UI: scelta dei talenti nel browser dei talenti, scelte del piano, selettore lingue, incrementi di livello, modale Int, tab Talenti/Azioni/Difesa, tiro Volonta'. I valori salvati sono stati letti da `localStorage` solo per confermare l'esito.

## 1. Natural Skill (Abilita' Naturale), Umano Versatile, L1: OK
| Controllo | Esito |
|---|---|
| Entrambe le scelte "Conoscenza"/"Lore" | OK. Compaiono due righe figlie "Conoscenza a tua scelta (es. Guerra) 1/2" |
| Campo nome con suggerimenti | OK. Datalist con **228** Lore esistenti ("Absalom Lore", "Abyssal Lore", ...), identico in IT ed EN; il campo accetta anche un nome nuovo |
| Due Lore diverse insieme | OK ("Warfare Lore" + "Lore del Gelato QA"; "Sailing Lore" + "Brand New Lore QA") |
| Lore addestrata | OK. `skills[]` ha le due Lore `trained`; nella scheda "Conoscenza (Guerra)" rango A, +3 (Int 10, L1, addestrato) |
| Nome da elenco = testo libero | OK. Digitare `warfare` produce `Warfare Lore`, identico a "Warfare Lore" scelto dall'elenco; `Sailing Lore` resta `Sailing Lore` |
| Mobile 375x812 | OK. Modale a tutta larghezza, nessuno scroll orizzontale, stesse Lore salvate (Sailing Lore, Warfare Lore) |

Nota sul formato: in `character.feats[].choices` i valori sono `["Lore","Lore","Warfare Lore","Lore del Gelato QA"]` (testo digitato cosi' com'e'); la normalizzazione a "<Nome> Lore" avviene solo in `skills[]`. Il "Lore: <Nome>" citato nel brief non e' osservabile da UI: non l'ho trovato nei dati salvati, solo l'uguaglianza del risultato in `skills[]`.

LOW-1. Il nome digitato non e' normalizzato nella riga del piano: la riga mostra `warfare` (testo grezzo) mentre la scheda mostra "Conoscenza (Guerra)". Atteso: "Warfare Lore" o "Conoscenza (Guerra)" anche nel piano.
LOW-2. Un nome italiano che non finisce in "Lore" riceve il suffisso: scrivendo "Lore del Gelato QA" la scheda mostra "Conoscenza (Lore Del Gelato QA)" (skill salvata "Lore Del Gelato QA Lore"). Title Case forzato e doppio "Lore"; atteso al piu' un avviso, o nessun suffisso se il nome contiene gia' "Lore".
LOW-3. I suggerimenti del datalist sono solo i nomi inglesi (es. "Warfare Lore"); `nameIt` ("Conoscenza Nanica") non e' offerto in IT. Non provato se digitare il nome IT lo riconosca.

## 2. Lingue: OK
- Selettore (plan "LINGUE n", un select per riga): **118** opzioni selezionabili, 57 con suffisso "(rara)" e 1 "(segreta)" (Canto Selvaggio); i 119 del brief tornano contando Comune, conosciuto in automatico e non in elenco. Uguale in EN ("(rare)"/"(secret)" non verificato a vista, stesso conteggio).
- Iruxi presente (IT ed EN). Nomi IT: Draconico, Nanico, Elfico, Fatato, Gnomesco, Orchesco, Ctonio, Pirico, Lingua d'Ombra, Sussurrante, Talassico, Ciclopico, Demoniaco, Thassiloniano, Yithiano, Canto Selvaggio... Restano uguali all'inglese solo i nomi propri (Goblin, Halfling, Iruxi, Kelish, Requian, Shoanti, ...).
- Nessuna chiave grezza (slug con trattino) tra le opzioni.
- Quattro slot (Int 16 + Umano) riempiti con Iruxi, Canto Selvaggio, Draconico, Thassiloniano: il piano mostra i nomi IT.
- Barra in alto: il tooltip del blocco Sensi dice "Linguaggi: Comune, Elfico, Iruxi, Canto Selvaggio" (IT) e "Languages: Common, Elven, Iruxi, Wildsong" (EN). Scheda ascendenza (Elfo): "Lingue: Comune, Elfico" / "Languages: Common, Elven".
- Mobile: select con 118 opzioni, Iruxi selezionabile, riga "Iruxi" nel piano, nessun overflow.

LOW-4. Le lingue nella barra in alto stanno solo nel tooltip del blocco Sensi, che esiste solo se il personaggio ha sensi: un Umano senza sensi non le mostra da nessuna parte nella barra (comportamento preesistente, ora localizzato).
LOW-5. Etichetta incoerente: la barra dice "Linguaggi", il selettore e la scheda ascendenza dicono "Lingue".

## 3. Mezzo punto di Intelligenza: OK
Personaggio Int 18 a L1, a L5 aumenti `int, str, dex, con` fatti dal modale "Incrementi di livello" (Int 18 -> 19, modificatore +4 invariato): il piano NON mostra "Abilita' bonus di Int" ne' una riga Lingue nuova; `intBonusSkills` vuoto; nessun avviso "piu' scelte che slot".
Personaggio Int 16 (+3) che a L5 passa a 18 (+4): compaiono "Abilita' bonus di Int" (badge 1) e "Lingue 5". Il modale `IntBonusSkillModal` dice "Guadagni 1 abilita' addestrate", conta "0 / 1", cliccando due abilita' resta "1 / 1" (limite rispettato, Applica abilitato); dopo Applica `intBonusSkills = {5: ["Arcana"]}`, Arcano `trained`, la card non e' piu' incompleta. Sidebar del planner e modale coerenti. Nessun messaggio di errore su un personaggio nuovo.
Non provato: Int 17 e livelli 10/15/20; rimozione dell'aumento Int dopo aver scelto l'abilita'.

## 4. Investigatore Esoterico / Palatine Detective: OK
- Metodologia Esoterica (L1): nel piano compare subito la riga "Talento libero: Identificazione Rapida" (EN "Free feat: Quick Identification"); salvata come `quick-identification/1/class/skill/specialization:method_esoterica`. Nel tab Talenti compare, nel tab Azioni c'e' l'azione "Identificazione Rapida".
- Personaggio vecchio senza il talento: rimosso il talento da `localStorage`, riaperta la scheda: il talento e' tornato (stessa voce salvata).
- Palatine Detective Dedication al L2 (preso da un Guerriero con click reali): tab Azioni mostra "Egida Mistica" (EN "Mystic Aegis"); il pannello Effetti situazionali offre il toggle "+1 Stato - Tutti i tiri salvezza (Dedizione del Detective Palatino: Oggetto con tratto: Mentale)"; con il toggle attivo il tiro Volonta' totale e' +6 invece di +5 (Volonta' L2 +5 prima). Verificato in IT ed EN.
- Egida Mistica non compare come riga nel piano (solo tab Azioni): coerente con "tab Azioni e/o planner".

LOW-6. Etichette: il toggle dice "Oggetto con tratto: Mentale" (EN "Item trait: Mental") invece di "Effetto con tratto Mentale"; l'etichetta del tiro in IT resta in inglese: "Tiro salvezza: Volonta' (+1 Palatine Detective Dedication)".

## Altre osservazioni (non bloccanti)
- Il background "Carrettiere Abile" (e altri) mostra la descrizione in inglese nel modale IT: gia' noto, non legato a E2-E7.
- Il campo del nome Lore del background non ha datalist (nessun suggerimento): fuori ambito.
- Su mobile la ricerca del browser talenti sta dietro il toggle "Filtri"; scelta di design preesistente.

## Non provato
Multilingual e altri talenti che danno lingue; Int 17 e altri livelli; stessa Lore scelta due volte; digitare il nome IT di una Lore; PNG/EN completo del giro mobile (solo IT mobile); Investigatore Esoterico con Palatine Detective a livelli alti; tiro con tick armati oltre al Volonta'; rimozione Dedizione e cambio livello con le nuove funzioni; EN per i punti 1-3 solo per Natural Skill e Palatine/Esoterica.
