# Nomi italiani con «Spell» e altre parole inglesi (QA n270)

## Esito

Fatto. Branch `claude/fix-nomi-spell-innati`, base `origin/lavoro/migliorie-6` (d7d7fdba6). Nessun termine italiano nuovo: ogni nome usato esisteva già nel progetto.

## Nomi cambiati (inglese → italiano)

Registro degli incantesimi innati:

- Kitsune Spell Mysteries → Misteri degli Incantesimi Kitsune
- Nagaji Spell Mysteries → Misteri degli Incantesimi Nagaji
- Nagaji Spell Expertise → Maestria con gli Incantesimi Nagaji
- Wellspring Gnome → Gnomo della Sorgente
- Liminal Catfolk → Felinide Liminale
- Homing Drake → Drake Messaggero
- Respite of Loam and Leaf → Rifugio di Terra e Foglia
- Mage Automaton → Automa Mago
- Oracular Samsaran → Samsarano Oracolare
- Spellhorn Kobold → Coboldo Corno Magico
- Efreeti Magic → Magia dell'Efreeti
- First World Magic → Magia del Primo Mondo
- Awakened Magic → Magia Risvegliata
- Wildborn Magic → Magia Selvatica
- Apprentice Sea Witch → Apprendista Strega del Mare

Altrove:

- Strike → Colpo
- Signature Spell Expansion → Espansione di Incantesimo Distintivo
- Warfare Expertise → Esperienza di Guerra
- Dueling Acumen → Acume del Duello
- Swift Tracker → Segugio Rapido
- Elemental Evolution → Evoluzione Elementale
- Assured Knowledge → Conoscenza Assicurata
- Sneak Attack → Attacco Furtivo
- agile / finesse (tratti) → agili / accurate
- deadly → letale
- melee → da mischia
- magical → magiche
- Ki Pool → Riserva Ki
- Complex Simplicity → Semplicità Complessa
- Deadly Strike → Colpo Letale
- concealable → occultabile
- Wild Witch's Armaments → Armamenti della Strega Selvaggia
- Eldritch Nails → Unghie Occulte
- Dispel Magic → Dissolvi Magia
- Quandary → Dilemma
- Phantasmagoria → Fantasmagoria
- Conceal Spell → Celare Incantesimo
- School of Spells → Scuola degli Incantesimi

## File e comportamento

**I tre del QA** (`src/data/innateSpellSources.ts`, nomi presi da `translations.ts`):

| Talento | Prima | Dopo |
|---|---|---|
| Kitsune Spell Mysteries | Misteri delle Spell Kitsune | Misteri degli Incantesimi Kitsune |
| Nagaji Spell Mysteries | Misteri delle Spell Nagaji | Misteri degli Incantesimi Nagaji |
| Nagaji Spell Expertise | Perizia nelle Spell Nagaji | Maestria con gli Incantesimi Nagaji |

**Stesso registro, nome diverso da quello di talenti ed eredità** (12 voci): Gnomo della Sorgente (era «Gnome Sorgente»), Felinide Liminale, Drake Messaggero (era «Drake Homing»), Rifugio di Terra e Foglia (era «Refugio»), Automa Mago, Samsarano Oracolare, Coboldo Corno Magico, Magia dell'Efreeti, Magia del Primo Mondo, Magia Risvegliata, Magia Selvatica, Apprendista Strega del Mare. Il nome si vede accanto all'incantesimo innato; la scheda si ricalcola da zero e gli usi restano (chiave `spellId`).

**Interfaccia (`src/i18n/it.ts`)**: «primo Strike» → «primo Colpo» (Forma Perfetta, 2 chiavi); Signature Spell Expansion → Espansione di Incantesimo Distintivo; Warfare Expertise → Esperienza di Guerra; Dueling Acumen → Acume del Duello; Swift Tracker → Segugio Rapido; Elemental Evolution → Evoluzione Elementale; «Conoscenza Sicura (Assured Knowledge)» → «Conoscenza Assicurata»; «Sneak attack» → «Attacco Furtivo»; «armi agile o finesse», «attacchi con finesse» → «agili / accurate»; «deadly d10» → «letale d10»; «armi melee» → «armi da mischia»; «proprietà magical» → «magiche»; «Pool Ki» → «Riserva Ki».

**Altro**:
- `InventorModal.tsx`: «Complex Simplicity» e «Deadly Strike» passano da `modName` (nome italiano del privilegio); «(concealable)» → «(occultabile)».
- `situationalEffects.ts`: «Armamenti Selvaggi della Strega (Unghie Eldritch)» → «Armamenti della Strega Selvaggia (Unghie Occulte)».
- `animistApparitions.ts`: «Dispel Magic» → «Dissolvi Magia», «Quandary» → «Dilemma», «Fantas magoria» → «Fantasmagoria» (campi oggi non letti da nessuno).
- `feats.it.json`: «un Colpo (Strike)» → «un Colpo»; «Conceal Spell» → «Celare Incantesimo».
- `classFeatureDescriptionsIt/wizard.ts`: «School of Spells» → «Scuola degli Incantesimi».

**Guardie**: regola `spell-strike-feat-inglese` in `glossario-vietati.json` (con caso prima/dopo nel test e riga in `GLOSSARIO-IT.md`); in `nomiModaliParita.test.ts` il confronto tra i nomi del registro innato e quelli di talenti ed eredità.

**Fixture QA** (`scripts/qa/fixtures/Q22g-dragonet-soffio-L5.json`, `Q23b-guerriero-innati-focus-L14.json`): tre stringhe `source` coi nomi nuovi. Sono file rigenerati dalla specifica e dal registro rinominato, aggiunti ai file del lavoro dopo il primo giro di guardie.

Lasciati in inglese di proposito: Slot, Background, Stat Block, Ki, Game Master.

## Comandi eseguiti

- `npx vitest run src/i18n/glossarioVietati.test.ts`: rosso con la sola regola nuova (2 test), poi 48/48.
- `npx vitest run src/data/nomiModaliParita.test.ts`: rosso (12 voci), poi vedi il giro dell'area.
- `npx eslint` sui file toccati: pulito.
- Giro dei test dell'area (tutti i file che nominano le voci toccate, fuori da `src/audit`): 59 file, 1847 test verdi, 1 saltato.
- test:guardie: esito sulla base 4d74a5749 — audit 160/160 e isolati 7/7 verdi; principale 4711 verdi e 4 rossi, tutti in `qaFixtures.test.ts`: le fixture `Q22g` e `Q23b` salvavano i vecchi nomi («Drake Homing», «Magia degli Efreeti»). Aggiornate le tre righe, poi `qaFixtures.test.ts` e `innateSpellUsesPersist.test.ts`: 2506 verdi, 30 saltati. Poi guardie intere rilanciate: tutto verde (principale 4715, audit 160, isolati 7), 465 s.
- check:delegato (con `tsc -b`, senza `--audit`): VERDE (tsc 0 errori, eslint 0 problemi, fixture QA e 9 file di test cambiati verdi).

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | Sì per la regola del glossario e per il confronto dei nomi; non per le correzioni di solo testo (vedi sotto) |
| 2 | Stringhe in entrambe le lingue | Cambiano solo testi italiani |
| 3 | Nomi inglesi nell'interfaccia italiana | È il compito; restano quelli elencati in «Non verificato» |
| 4 | Slug e `_id` | Nessuna chiave toccata |
| 5 | Livello | Non cambia |
| 6 | Righe inerti nel pannello situazionale | Nessuna aggiunta |
| 7 | Dati calcolati salvati | La stringa `source` degli innati si ricalcola; gli usi restano (chiave `spellId`) |
| 8 | Desktop e mobile | Solo testo; non provato nel browser |
| 9 | Doppia applicazione | Non applicabile |
| 10 | Il report dice quello che fa il codice | Sì |
| 11 | Regola dal manuale | Non è una regola: nomi presi da quelli già nel progetto |
| 12 | Advisor | Consultato prima di scrivere |
| 13 | Estensione ad altri oggetti | Gli altri registri con `nameIt` a mano: vedi «Candidato strumento» |
| 14 | Test di tutta l'area | 59 file verdi prima, più le guardie |
| 15 | Tutte le strade dello stesso dato | Fixture QA aggiornate; `TG1` e `TG2` tengono la vecchia stringa (non le legge nessun test, si ricalcola all'apertura) |
| 16 | Collisioni e doppioni | Controllati dal confronto di `nomiModaliParita.test.ts` |

## Test visti rossi prima del fix

- `src/i18n/glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist»: righe 776, 815, 834 di `innateSpellSources.ts`, tre chiavi di `it.ts`, `feats.it.json`, «School of Spells».
- `src/i18n/glossarioVietati.test.ts` › «nessuna scritta con un termine vietato»: «Deadly Strike» in `InventorModal.tsx`.
- `src/data/nomiModaliParita.test.ts` › «un nome che esiste già altrove si scrive uguale»: 12 voci. Scritto dopo aver già corretto i tre del QA, che quindi non ha visto rossi (li ha visti la regola del glossario).

Le altre correzioni (Warfare, Dueling, Swift Tracker, finesse, melee…) non hanno un test rosso proprio: sono solo testo, senza una parola che la regola cerca.

## Da ricontrollare nel browser

- Inventore con innovazione arma e modifiche Complex Simplicity / Deadly Strike, modale Inventore, italiano: le due etichette sono in italiano (1440 e 375).
- Kitsune con Misteri degli Incantesimi Kitsune, linguetta Incantesimi, italiano: accanto all'incantesimo innato si legge «Misteri degli Incantesimi Kitsune».

## Non verificato

- Nessun browser (il brief non lo chiede).
- Restano in inglese di proposito, senza resa esistente: avatar dell'Animista «Cosmic Notary» e «Medusa of Merciless Mysteries» con i loro attacchi (Burning pen, Exacting language, Biting hair, Jarring prophecy): nomi nuovi da approvare. Restano anche i nomi di istituzioni nelle scuole del Mago e «Specialista di Cold Reading» (bestiario).
- `animistApparitions.ts`: i `nameIt` degli incantesimi non sono letti e alcuni differiscono da `spells.it.json` (es. Figment «Frammento» contro «Parvenza»): non toccati.

## Advisor

Una consultazione prima di scrivere: regola del glossario prima delle correzioni (così è il test rosso), nomi solo se già esistenti, avatar dell'Animista da non toccare.

## Candidato strumento

I `nameIt` scritti a mano negli altri registri (Animista, devozione, cataloghi) possono divergere da `translations.ts` / `spells.it.json` come quelli del registro innato → estendere il confronto di `nomiModaliParita.test.ts` agli altri registri.
