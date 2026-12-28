# QA v8 R5 - F1 (accettazione finale, build cddc953d)

Ambiente: build `dist-final3` (md5 index.html 7955e318...), preview porta 5701 (fermata a fine lavoro, PID 29700), Playwright Chromium singolo, serviceWorkers:'block', 1366x768, IT (EN per le Dedizioni). Solo report, nessuna modifica al repo.

Conteggio: HIGH 0, MEDIUM 1, LOW 6. Console: 0 errori reali (solo "Service worker registration failed ... 'waiting'", artefatto del blocco SW di Playwright).

## Esito per punto

1. Dedizioni con scelte di sottoclasse (IT + EN): OK, tranne i finding sotto. Scelta salvata dopo reload e mostrata tradotta nel piano per: Mago (21 scuole, identiche alla lista della classe Mago aperta sullo schermo), Barbaro (9 istinti), Inventore (3 innovazioni), Strega (16 patroni), Druido (9 ordini), Cineticista (6 elementi), Ranger/Guerriero/Monaco/Esemplare (Forza/Destrezza, non 'Ability Str'), Guerriero/Monaco (Acrobazia/Atletica), Ladro, Taumaturgo (implemento + Arcano/Natura/Occultismo/Religione). EN: nomi corretti per Wizard, Inventor, Witch, Druid, Kineticist, Barbarian, Fighter, Monk, Ranger, Rogue.
2. Taumaturgo (IT): OK. "Competenza Taumaturgica (9)" con Non scelto/Arcano/Natura/Occultismo/Religione, salvata dopo reload; tab Implementi pulito; riga "Campana + Rimuovi" ordinata, Rimuovi funziona e persiste.
3. Prerequisito "Hai un privilegio di classe da incantatore.": OK sulla Dedizione del Mago da Guerra. NON sulla Dedizione del Mago Catartico (vedi M1).
4. Regressioni: Guerriero e Mago da zero a L5 creati (resta solo la scelta abilita' di Abilita' Naturale nelle fixture). Guerriero: reload identico, export/import (feats identici), riposo, condizioni (Spaventato), dadi attacco/danno, livello 5->1->5 con feat/boost/skill/HP ripristinati. Mago: incantesimo imparato e persistente. Import Pathbuilder Horatio L20 OK (2 elementi segnalati come non importati, comportamento noto). Picker: apertura 82-90 ms, ricerca, A-Z (select), Esc ok; "Arcana di Base" bloccata (Prerequisiti mancanti: Dedizione del Mago) se la Dedizione e' presa a livello piu' alto, sbloccata se presa prima.
   Scatto (frame dopo click, headless): livello+/- con tab Talenti: fighter L5 44-47 ms; Horatio L20 90-179 ms (il primo livello- 179 ms con 4 longtask, poi 90-141); toggle situazionale 43-59 ms anche con tab Talenti.

## Finding

- M1 MEDIUM - Prerequisiti Dedizione in inglese nella UI IT. Passi: Archetipo gratuito > cerca la Dedizione > selezionala. Atteso: testo IT. Osservato: Mago Catartico "Charisma +2 or ability to cast spells from spell slots" (anche in "Prerequisiti mancanti"), Giubba Nera "trained in medium armor and martial weapons", Duellante Aldori "trained in martial weapons", Maestro di Sapere "trained in at least one skill to Decipher Writing". Probabile famiglia di stringhe non coperte da localizePrerequisite.
- L1 LOW - Dedizione dell'Esemplare: tag classe in fondo al dettaglio "Exemplar" (le altre mostrano Guerriero, Monaco...).
- L2 LOW - Dedizione del Duellante Aldori: la scelta Acrobazia/Atletica elenca 4 opzioni (Acrobazia, Atletica, Acrobazia, Atletica) duplicate.
- L3 LOW - Dedizioni con due scelte (Guerriero, Monaco, Taumaturgo): due card con lo stesso titolo "DEDIZIONE DEL ... - SCELTA", distinguibili solo dal valore (Forza / Acrobazia).
- L4 LOW - Taumaturgo: "Implementi posseduti (n/2)" conta il primo implemento ma elenca solo gli extra (nessuna riga "Tomo + Rimuovi" per l'implemento iniziale; solo per quelli aggiunti).
- L5 LOW - Nei modali di scelta delle Dedizioni cliccando un'opzione (scuola, patrono, ordine...) il pannello mostra la descrizione della Dedizione, non quella dell'opzione, pur con il hint "Seleziona un'opzione per leggerne la descrizione".
- L6 LOW (da confermare) - Dedizione della Giubba Nera: Conoscenza Aggiuntiva concessa salvata con "Warfare" ma la card del piano non mostra la conoscenza scelta.
- Nota di codice (non visibile a schermo): `FOUNDRY_SPEC_NAMES_IT` in classSpecializations.ts ha nomi diversi per 5 scuole (Battaglia, Forma Proteiforme, Mantidi Rosse, Confine, Rivendicazione) rispetto a wizardArcaneSchool.ts; a schermo le liste coincidono.

## NON verificato

Dedizioni con prerequisiti non soddisfatti nella fixture (Campione, Lama del Leone, Guardia Ulfen, Cavaliere Infernale) e quelle con armature "Light Short" (lacuna nota); Bardo/Oracolo/Psichico/Stregone/Spadaccino/Pistolero; Taumaturgo in EN; mobile; export/import specifico delle scelte di Dedizione; Mago: livello giu'/su, riposo, condizioni, dadi (solo Guerriero); misure di scatto in headless con swiftshader (rAF doppio, approssimate).
