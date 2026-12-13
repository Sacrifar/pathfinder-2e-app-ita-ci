# QA browser: evocazioni in italiano e immagine del personaggio

Branch `lavoro/evocazioni-immagine`, dev server proprio su 5291 (fermato a fine lavoro), Chromium 1248 via Playwright 1.64.1. PG: `G-chierico-L5` con tradizione portata a primal e Evoca Animale (id 4YnON9JHYqtLzccu) aggiunto ai preparati di rango 1. Solo report, nessun fix.

## Esito sintetico
| # | Percorso | Esito |
|---|---|---|
| 1 | Selettore «Evoca…» (1440x900) | OK, con difetti minori (nomi di creature rimasti inglesi) |
| 2 | SummonCard in IT | OK sui nomi richiesti; descrizioni e altri campi restano inglesi (minore) |
| 3 | Lingua EN | OK |
| 4 | Pannello GM, archivio creature | OK |
| 5 | Immagine a 375x812 | OK |
| 6 | Console | Nessun errore rosso né pageerror |

## P1 Selettore Evoca (1440x900)
Passi: seed PG, tab Incantesimi, «Evoca…» sulla riga di Evoca Animale, rango 1, 3, 4, 5.
Atteso/osservato:
- Titolo «Evoca una creatura», spell/rango/conteggio in italiano («Creature: 174 · livello massimo 2»). Nessuna stringa inglese di interfaccia. OK.
- Rango 3: Lupo, Lupo (BB), Lupo di Cenere, Wapiti. Rango 4: Alce, Cavalluccio Marino Gigante, Lupo Crudele, Lupo Crudele di Cenere. OK.
- Ordinamento: per livello crescente e, dentro lo stesso livello, alfabetico con regole italiane (verificato con `localeCompare('it')` sui blocchi di livello). Non è un unico elenco alfabetico, ma coerente con le intestazioni di livello. OK.
- Nomi rimasti in inglese (creature senza traduzione): Bloodseeker, Brimstone Rat, Fey Table Hound, Glass River Midge, Hiss Beetle, Mangy Wolf, Swamp Beetle, Whippoorwill Electric Eel, Sarkorian Wolf, Feral Hermit Rat, Ringhorn Ram, Troll Scintilla, Elegecide (Doom Demon), ecc. Gravità minore (contenuto non tradotto, non regressione dell'interfaccia). File sospetto: `src/data/translations.ts` / mappa nomi creature.
- Alce compare due volte al rango 5 (probabilmente due livelli diversi: non verificato). Gravità trascurabile.
Screenshot: `scratchpad/qa/shots/p1-picker.png`, `p2-picker-lupo.png`.

## P2 SummonCard in italiano
Lupo (rango 3), tab Compagni.
- Nome «Lupo», Colpi «Fauci +9 (Senz'armi)», capacità «Attacco di Branco · Passiva», «Sgambettare · 1 azione». Etichette dei tiri italiane: «Tira colpire», «Tira danno», «Critico»; titoli «Tira colpire: 1° attacco +9», dado «Lupo: Fauci - Tira colpire (1° attacco)». OK.
- Resta inglese nella stessa scheda: testo della capacità («The wolf's Strikes deal 1d4 extra damage...»), «1d6+2 piercing plus knockdown», «Sgambettare (Knockdown)», «Knockdown» come corpo della capacità, «(low light vision, scent 9 m (imprecise))», abilità «Acrobatics +7 / Athletics +6 / Stealth +7 / Survival +7», titolo del pulsante «Spiega Knockdown». Gravità minore/media: le descrizioni di contenuto sono inglesi per scelta nota, ma abilità, sensi, tipo di danno e il link «Spiega» sono etichette di interfaccia e dovrebbero seguire la lingua. File sospetto: `src/components/desktop/SummonCard.tsx` (sezione «Sensi e difese») e formattazione danni/sensi.
- Il pulsante danno extra «Tira 1d4» apre il dado con titolo «Manual Roll d4» (inglese, stringa fissa in `src/components/common/GlobalDiceDisplay.tsx` riga 455). Probabilmente preesistente. Gravità minore.
- Creature con Rigenerazione/Telepatia (rango 9, Evoca Servitore Inferiore): Troll Scintilla mostra «Rigenerazione 2 (Disattivata da acido o fuoco)», ma subito dopo compaiono «Regeneration» (corpo) e «PF: regeneration 2 (deactivated by acid or fire)»; Imp mostra «Telepatia (Contatto)» con corpo «(Aura, Magical, Mental) Telepathy». Quindi i nomi sono tradotti ma c'è inglese duplicato accanto. Anche: «Immunità: electricity», «Debolezze e valori: fire 2, holy 2», «fly 3 m». Gravità minore. Altre capacità di quelle creature (Barbed Tongue, Sonic Redirection, Lightning Blast, Fiendish Healing...) restano inglesi (non tradotte).
- Nel selettore, anteprima: «Tiro Segreto GM» è italiano ma non pertinente a un PG (compare anche nella scheda dell'archivio GM), da giudicare. Non è un errore.

## P3 Lingua EN
Stesso PG con `pf2e-language=en`: «Wolf», «Jaws +9 (Unarmed)», «Pack Attack · Passive», «Roll attack», «Roll damage», «Critical», «Skills and languages», «Speed 35 ft». Selettore: Wolf, Elk, Giant Seahorse, Dire Wolf. Tutto in inglese. OK.

## P4 Pannello GM (/gm/monsters, archivio creature)
Senza login la pagina si apre con «Accedi con Google»; la tab «Archivio creature» funziona. Ricerca «goblin warrior» → 3 risultati, statblock di Goblin Warrior con nome inglese e «Dogslicer +7», con la nota «Nomi e descrizioni sono in inglese: non esiste ancora una traduzione italiana dei mostri». Nessun errore. OK, come prima. Screenshot `p6-statblock.png`.

## P5 Immagine a 375x812
Tab PROFILO → «Biografia & Aspetto». PNG 600x400 da canvas assegnato all'input file.
- Anteprima: cerchio 120x120 con immagine (ritaglio centrale quadrato), nota «Immagine caricata (3 KB)», salvata come data:image/webp 512 px.
- Overflow orizzontale: scrollWidth 375 = innerWidth 375 prima, dopo e dopo ricarica.
- Pulsanti «Carica immagine» (13-184 px, h44) e «Rimuovi» (192-362 px, h44): entro la finestra, dimensione tattile adeguata.
- Dopo reload e riapertura del tab: immagine presente (naturalWidth 512), valore in localStorage. OK.
Non provati: pulsante Rimuovi, file non immagine, immagine grande (oltre 200 KB).
Screenshot `p7-after-upload.png`, `p7-after-reload.png`.

## P6 Console
`console.log` della sessione (tutti i percorsi): solo avvisi preesistenti di validazione proficiency (`[proficiency] Barbarian ...`) e due avvisi WebGL del dado 3D («GPU stall due to ReadPixels»). Nessun `[error]` né `pageerror`.

## Note
- Il tab Compagni compare solo dopo l'evocazione; l'evocazione dal selettore crea la scheda sotto «Creature evocate» (round rimasti 10, Sostieni, Congeda): funziona.
- Il tema del PG: la tradizione primal è stata forzata nel fixture; la tab Incantesimi non ha segnalato incoerenze.
