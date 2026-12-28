# QA archetipi v7 — QA-J (stringhe)

Data: 2026-11-09. Branch `integrazione/fix-classi`, modifiche non committate. Dev server proprio su 5271 (fermato a fine lavoro). Playwright, un solo Chromium, desktop 1366x768. Solo report: nessuna modifica a `src/`, nessun commit.

Seed: `make()` crea il personaggio da script (classe/livello 1 per le scelte di classe; Guerriero L10 con abilità addestrate per i prerequisiti; Ranger L5 con background Esploratore; Fighter L1 per l'import). Le scelte (talenti, opzioni, Lore) con clic reali sul planner; le stringhe sono lette dal DOM. Console: 0 errori in tutte le run.

Esito: **0 HIGH, 1 MEDIUM, 4 LOW**.

## Esiti per punto

| Punto | Esito |
|---|---|
| E12 descrizioni IT opzioni di classe | Dati: 200/200 opzioni con `descriptionIt`. UI (IT, clic su ogni opzione, controllo euristico di parole inglesi): pulite Bard, Barbarian, Alchemist, Animist, Champion (7 cause), Cleric (3 dottrine + 61 domini), Druid (9 ordini), Gunslinger, Inventor, Investigator, Magus (10 studi), Ranger, Rogue, Swashbuckler, Oracle, Psychic, Sorcerer, Summoner, Thaumaturge, Witch (patroni + malefici). **Residui EN: Wizard e Kineticist** (bug 1, 2). Necromancer usa un select senza descrizione (nota). |
| Plurale FeatBrowser | OK. Nello slot "Archetipo gratuito": banner "Regola dei due talenti: l'Acrobata richiede ancora 2 talenti…" dopo la Dedizione, "…ancora 1 talento…" dopo un secondo talento; stesso nel dettaglio ⚠. Vedi LOW 3. |
| Dettaglio Dedizione Palatino | OK: "Talenti concessi: Egida Mistica", senza "ITEM". |
| Cavaliere Infernale | Titolo "Dedizione del Cavaliere Infernale" e descrizione coerenti. Prerequisito ancora in inglese (LOW 4). |
| Prerequisiti IT (riga bloccata, tooltip, dettaglio) | Eagle Knight "addestrato in Diplomazia e Società"; Red Mantis "addestrato in sciabola a denti di sega; La tua divinità è Achaekek.; Membro degli assassini della Mantide Rossa"; Ulfen Guard "Membro della Guardia Ulfen, addestrato in Atletica e Intimidire"; Zephyr Guard "Membro della Guardia dello Zefiro"; Pathfinder Agent "Membro della Società dei Pathfinder"; Lastwall Sentry "Membro dei Cavalieri di Lastwall; Blocco con lo Scudo": tutti OK. Non verificato in EN (testo = dati originali, nessuna regola di traduzione attiva in EN). |
| Modale Dottrina "Credo della Battaglia" | OK in IT: "Presagio di Battaglia: segui il credo della battaglia al posto di una dottrina…"; Chierico Chiuso e Guerriero Sacro idem. |
| Nomi domini / cause Campione / ordini druidici / studi Magus nel planner | OK in IT: 61 domini tradotti; cause Giustizia, Liberazione, Redenzione, Dissacrazione, Obbedienza, Grandiosità, Iniquità; 9 ordini "Ordine della…"; 10 studi Magus (nomi misti, vedi note). |
| Terreni Ranger IT | OK: Terreno Favorito (talento L2) con scelta "Acquatico, Artico, Deserto, Foresta, Montagna, Pianura, Cielo, Palude, Sotterraneo". I nomi incantesimo nel planner Ranger non sono stati verificati (nessun incantesimo visto in quel flusso). |
| "Un Terreno" | Raggiungibile: nel planner del background Esploratore la carta Lore è testo libero ("Conoscenza a tua scelta (es. Guerra)"); digitando "Un Terreno" la riga diventa "Conoscenza (Un Terreno)" (carta e riga abilità). Il campo non suggerisce il terreno (vedi nota). |
| Nomi lingua da import Pathbuilder (Horatio, IT) | OK: "Comune, Aklo, Draconico, Nanico, Elfico, Fatato, Iruxi, Jotun" (Dwarven → Nanico). EN: lingue non lette (il Chromium è andato in crash sulla scheda L20 importata); dialog EN verificato sotto. |
| Dialog di import (Horatio) | OK IT: "Incantesimi preparati: Questa voce non ha un campo di preparazione…: Trucchetti: Prestidigitazione, Mano Telecinetica" (nomi incantesimo localizzati); EN: "Cantrips: Prestidigitation, Telekinetic Hand". |
| Dialog dadi arma | OK: "Tiro del danno: Spadone (+2 Crescita Terribile)" e intestazione "SPADONE" in IT (screenshot `out/p12c_damage_it.png` nello scratchpad). Non riverificato "Longsword" in EN. |
| Crescita Terribile OFF in EN (Weretiger + Dire Growth) | OK: ON → Size Large, tick "+2 Dire Growth" sulle armi da mischia; OFF → Size Medium, gruppo "off", nessun tick "+2" nelle armi. "Animal form" resta ON dopo lo spegnimento (come in IT, accettabile). |
| Chiavi grezze in EN | Nessuna: scansione regex di planner e di tutte le schede (Armi, Difesa, Equipaggiamento, Risorse, Incantesimi, Dettagli, Talenti, Azioni, Note, Abilità) e pannello situazionale su Guerriero L10 con Hellknight Dedication. Parità chiavi `en.ts`/`it.ts`: nessuna chiave solo-IT reale (la regex ne segnala 3 con virgolette doppie in en.ts). `defense.adj.*` presenti in EN. |

## Bug

| # | Sev. | Descrizione | Passi | Atteso / ottenuto | File sospetto |
|---|---|---|---|---|---|
| 1 | MEDIUM | Mago: descrizioni di tutte le 21 Scuole arcane e delle 5 Tesi in INGLESE sotto UI italiana; 7 scuole senza nome IT | IT, Mago L1, carta "Scuola arcana — Scelta" (e "Tesi Arcana — Scelta"), clic su un'opzione | Atteso IT (nei dati `descriptionIt` esiste per 14 scuole + 5 tesi). Ottenuto testo inglese (es. "If you choose an elemental school, your curriculum spells…"). Nomi in inglese: School of Breathtaking Influence, School of Corentyn Armada, School of Keen Inquiry, School of Nexian Spaces, School of Quantic Control, School of Shadow Veils, School of Thassilonian Rune Magic. Nomi IT non allineati a `classSpecializations.ts` (es. "Scuola di Magia di Battaglia" vs "Scuola della Magia da Battaglia"; "Scuola della Forma Protea" vs "…Proteiforme"). | la scelta usa `getAllArcaneSchools()` (`src/utils/wizardArcaneSchool.ts`, dal JSON Foundry, nessun `descriptionIt`) tramite `entityOption` in `src/utils/featurePlanChoices.ts:137`; stesso per le tesi (`wizardArcaneThesis`) |
| 2 | LOW | Cineticista: descrizioni di "Cancello singolo" e "Doppio cancello" in INGLESE sotto UI italiana | IT, Cineticista L1, carta "Cancello cinetico — Scelta", clic sulle due opzioni | Atteso IT. Ottenuto testo inglese (anche "fire metal" senza virgola nella fonte). | descrizione del tipo di specializzazione Single/Dual Gate in `src/data/classSpecializations.ts` |
| 3 | LOW | Avviso regola dei due talenti: nome archetipo con articolo minuscolo a inizio frase | IT, dettaglio di una Dedizione con regola aperta: "Puoi prenderla comunque. l'Acrobata richiede ancora 2 talenti." | Atteso maiuscola ("L'Acrobata…"). | `feats.dedicationIrregularItem*` e `localizeArchetypeName` (`FeatBrowser.tsx:723`) |
| 4 | LOW | Prerequisito di Hellknight Dedication e altre organizzazioni in inglese in IT ("trained by a Hellknight Order", anche nell'avviso "Non verificabile in automatico, controlla tu") | IT, Guerriero L10, slot Talento di classe, "Dedizione del Cavaliere Infernale" | Atteso "addestrato da un Ordine dei Cavalieri Infernali". Stessa lacuna per "member of the Lion Blades / Bellflower Network / Bright Lions / Magaambya / House of Perfection" (Dedizioni Lion Blade, Bellflower Tiller, Bright Lion, Magaambyan Attendant, Student of Perfection), fuori dalle quattro organizzazioni coperte da E13b. | `localizePrerequisite` in `src/utils/spellText.ts` |
| 5 | LOW | Descrizione del background Esploratore in INGLESE sotto UI italiana (modale della scelta Lore) | IT, Ranger con background Esploratore, clic su "Esploratore — Conoscenza a tua scelta" | Atteso testo IT. Ottenuto "You called the wilderness home…". Probabilmente preesistente (descrizioni background). | traduzioni descrizione background (`translations.ts`) |

## Note (non bug / fuori ambito)

- Necromancer ("Metodo fatale", "Fascinazione macabra"): select senza descrizione dell'opzione (nessun testo, non inglese).
- Nomi opzione in inglese in IT, fuori ambito E12 (che riguarda le descrizioni): Alchemist (Bomber, Chirurgeon, Mutagenist, Toxicologist), Psychic (The Distant Grasp, The Infinite Eye, …), Summoner (Aberrant Eidolon, Angel Eidolon, …); Magus con nomi misti ("Firmamento Aloof", "Ombra Ridens"); Ranger "Fitta / Suppianto" (vantaggi del cacciatore) da verificare vs manuale.
- Descrizione IT di Eagle Knight contiene "Make An Impression" non tradotto e "Conoscenza della Politica" (la riga abilità è "Conoscenza (Politica)").
- Il campo Lore libero dell'Esploratore mostra l'esempio "(es. Guerra)" e non il terreno: "Un Terreno" è raggiungibile solo digitandolo.
- Hellknight-Errant IT "Cavaliere Errante dell'Ordine Infernale" non allineato a "Cavaliere Infernale" (minore).
- Dopo lo spegnimento di Crescita Terribile "Forma animale" resta attiva.
- Necromancer L1 mostra tra i privilegi "Command a Thrall" in inglese nell'elenco di livello 1 (IT).

## NON verificato

Descrizioni EN delle opzioni di classe (solo IT campionate, 23 classi su 23); lingue importate in EN; "Longsword" nel dialog dadi in EN; nomi incantesimo del Ranger nel planner; Hellknight, Palatine detective e Red Mantis in EN; plurali in EN; mobile (fuori da QA-J); effetto di E12 su opzioni scelte a livelli superiori (es. Kineticist junction, Gate's Threshold L5) e sull'import di personaggi con le scelte già fatte; tutte le schede in IT per chiavi grezze (solo EN scansionato).

## Ripresa

Script nello scratchpad `qa` di questa sessione (`t4.mjs`/`t4b.mjs` campionamento opzioni, `t10.mjs` dettaglio talenti, `t13.mjs` banner plurali, `t18.mjs` import, `t19.mjs` chiavi grezze, `p12f.mjs` Crescita Terribile). Dev server: `npx vite --port 5271 --strictPort`.
