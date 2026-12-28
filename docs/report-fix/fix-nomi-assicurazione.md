# Fix nomi Assicurazione/Sicurezza, test duplicati, intestazione archetipo

Esito: i 3 punti sono fatti. Branch `claude/focused-lovelace-d0cb5f`, partito da `test/controlli-audit` (68ae2a9e, fast-forward).

## 1. Rinomina (decisione utente 2026-11-14)
- `feats.it.json`: Assurance «Sicurezza» → **«Assicurazione»**; Security «Protezione Duratura» → **«Sicurezza»**. Lasting Protection resta «Protezione Duratura», Greater Security «Sicurezza Superiore».
- Etichette dei link ad Assurance: `backgrounds.it.json` (`{Sicurezza (Furto)}` → `{Assicurazione (Furto)}`) e `feats.it.json` (`{Sicurezza (Intrattenere)}` → `{Assicurazione (Intrattenere)}`). Gli altri link `@UUID[…Item.Assurance]` senza etichetta mostrano il nome tradotto, quindi seguono da soli.
- Testo italiano a mano: `translations.ts` (Conoscenza Assicurata: «il talento Sicurezza» → «Assicurazione»), `feats.it.json` (descrizione Fatti a memoria: «il talento Assurance» → «Assicurazione»), `it.ts` (`skillAct.rk.enigmasKnowledge`: «usando Assurance» → «usando Assicurazione»).
- Non toccati: `src/data/pf2e/`, `en.ts`, `mobileSheet.assurance` (già «Assicurazione»). Glossario/termini vietati: nessun riferimento a Assurance/Security da aggiornare (grep su `glossarioLib.ts`, `glossario-vietati.json`, `glossario-whitelist.json`, `docs/GLOSSARIO-IT.md`: 0). Aggiornata la whitelist dei duplicati (vedi 2).

## 2. Test dei duplicati esteso (`src/data/i18n/nomiDuplicati.test.ts`)
- Nuova `loadEffectiveNamesByCategory()`: bulk `*.it.json` + mappe curate di `translations.ts` (feat: `featTranslations` e le mappe di classe; spells; backgrounds), con precedenza ai curati come in `getContentNameIt`.
- Prova rosso/verde: prima di rinominare il test era rosso con «Protezione Duratura <- Lasting Protection / Security» (più 27 altri gruppi); ora verde. Nuovo test che simula il vecchio valore di Security e verifica che il gruppo ricompaia; nuovo test che nessun `Item.Assurance]{Sicurezza` resta nei `*.it.json`; il test delle 24 rinomine aggiornato ai nuovi valori; il test «restano 5 coppie + Bane/Flail» sostituito da «l'unico "voluto" è Bane/Flail» (la lunghezza fissa 6 non vale più).
- **Doppioni emersi, in whitelist come `bug-candidato`, NON rinominati (27 gruppi, da decidere con l'utente)**. Dettagli e livelli nei `motivo` di `nomi-duplicati-whitelist.json`:
  - backgrounds: Marinaio ← Deckhand / Sailor.
  - feats con stesso nome ma livelli diversi (talenti diversi, il caso più grave): Cavalcare (Ride / Ride On), Colpo Abbattente, Compagno Legato, Danza Felina, Diventare Ombra, Forma del Drago (3 voci), Incantesimo Purificante, Lancio Amichevole, Magia Infernale, Nuotatore Veloce, Passo Sicuro, Pelle Cicatrizzata, Rapidità Animale, Recupero Rapido, Rianimazione Disperata, Sguardo Ipnotico, Svanire, Uno con la Terra, Voce degli Elementi.
  - feats probabili coppie legacy/remaster o varianti di grafia (stesso livello): Anima di Fumo (Fumesoul/Smokesoul), Forma Ibrida, Rapido (Fleet/Swift), Scalatore Abile, Ricarica in Corsa (Running Recharge/Running Reload, due talenti diversi di livello 4).
  - chiavi morte in `translations.ts` (nessun talento nei dati 8.6.1): «Debilitating Strike» (Colpo Debilitante), «Wild Magic» (Magia Selvaggia), «Blood And Spirit» (maiuscola sbagliata di «Blood and Spirit»).

## 3. Intestazione archetipo (`SpellsPanel.tsx`)
- Nuova funzione pura `archetypeSpellcastingHeading` in `src/utils/archetypeSpellFlags.ts`; il pannello la usa con `localizeArchetypeEntryName` (nome di classe via `classes`/`getName`, altrimenti `localizeArchetypeName` come per le tab). Italiano: «Incantesimi di archetipo: Chierico»; inglese invariato: «Cleric Archetype Spellcasting». Le altre intestazioni (es. tab «Archetipo Oracolo») non sono cambiate.
- Test in `archetypeSpellFlags.test.ts`: it → «Incantesimi di archetipo: Chierico» (non contiene «Cleric»), en invariato, nome sconosciuto resta com'è.

## 4. «Liv» → «Liv.» (`it.ts` `ui.levelShort`)
- `'ui.levelShort': 'Liv'` → `'Liv.'`. Usi (grep): `ContentBrowser.tsx:331`, `EquipmentBrowser.tsx:287`, `FeatBrowser.tsx:829`, `ImpulsePanel.tsx:702`, `SpellsPanel.tsx:1789`: tutti `{t('ui.levelShort')} {valore}`, nessuno aggiunge un punto (niente «Liv..»). La regola vietata `lv-livello` cerca `\bLv\b\.?` e non scatta su «Liv.»; nessun test esistente cita la chiave.

## Giro 2 (revisione opus)
- `feats.it.json` Conoscenza Automatica (`H3I2X0f7v4EzwxuN`): «devi usare Assurance» → «Assicurazione» e «Automatic Knowledge» → «Conoscenza Automatica» (nome già esistente, `feats.it.json:248`). Stesso inglese rimasto nella descrizione di un altro talento (riga ~4385, «clausola speciale del talento Automatic Knowledge … usare Automatic Knowledge») corretto allo stesso modo.
- Nuovo test in `nomiDuplicati.test.ts`: nessuna descrizione dei `*.it.json` (escluso `names`) contiene «Assurance» in testo semplice, ignorando i riferimenti `@UUID[…]{etichetta}`.
- Commento della whitelist: 28 gruppi (27 talenti + Marinaio), non 27. In questo report «27 gruppi» del punto 2 va letto come 28 (27 talenti + il background Marinaio).
- Restano in inglese nelle descrizioni gli altri «Automatic Knowledge» dentro `@UUID[…Item.Automatic Knowledge]` (bersaglio del link, ammessi).

## Comandi
- `npx vitest run src/data/i18n src/i18n src/utils/archetypeSpellFlags.test.ts src/utils/e11Labels.test.ts` → 8 file, 70 test verdi.
- `npx tsc -b` → pulito. `npx eslint` sui file toccati → pulito.
- `npm run check:delegato -- --base test/controlli-audit` → vedi esito nel messaggio al coordinatore.

## NON verificato
- `npm run qa:lingua` non lanciato (serve dev server + Playwright, non rapido).
- Suite completa non lanciata (compito del coordinatore).
- Il resto delle chiavi morte di `translations.ts` (oltre alle 3 citate) non è stato cercato.

## Da ricontrollare nel browser
- Scheda con Dedica del Chierico (o altra dedica da incantatore) su una classe che già lancia: tab Incantesimi → intestazione della sezione archetipo = «Incantesimi di archetipo: Chierico»; in inglese «Cleric Archetype Spellcasting».
- /browse (talenti, incantesimi, equipaggiamento) in italiano: i tag livello mostrano «LIV. N» (maiuscolo da CSS) e la riga Impulso/Incantesimi «Liv. +N», senza doppio punto.
- Selettore talenti/Sfoglia talenti in italiano: «Assicurazione» (livello 1, talento di abilità) e «Sicurezza» (Security, livello 4) come voci distinte; descrizioni dei background con Assurance (es. quello con «Furto») mostrano «Assicurazione (Furto)».
