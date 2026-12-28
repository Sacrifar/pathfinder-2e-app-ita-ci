# CR5: B308 (modale Necromante) e B418 (materiali armature)

Delegato: sessione CR5. Base: `lavoro/correzioni-rapide`. Test mirati verdi (5 file, 44 test), `npx tsc -b` pulito, eslint pulito sui file toccati.

## B308: «Scelta: Non scelto» duplicato (corretto)

- Causa: `NecromancerModal` mostrava in testa `PlanChoiceSummary` con gli slot `necromancer-fatalMethod` e `necromancer-grimFascination`. Il riepilogo usa il `prompt` dello slot, che per questi due è il generico `builder.choice`: due righe identiche «Scelta: Non scelto». Le stesse due scelte (e le Fascinazioni diffuse) sono già mostrate, con il loro titolo, nelle sezioni della tab Panoramica.
- Fix: tolto `PlanChoiceSummary` (e il suo import) da `src/components/desktop/NecromancerModal.tsx`. Coerente con la regola «niente righe duplicate di una spunta che vive altrove». La Panoramica resta l'unico punto: «Scegli un metodo fatale.» compare già lì.
- Test: `NecromancerModal.test.tsx`, «Necromancer modal without choices (B308)» (en e it): PG Necromante lv 5 senza scelte, «Not chosen»/«Non scelto» compare al massimo una volta (ora 0) e nessuna riga «Choice: »/«Scelta: ». Prima del fix falliva (2 occorrenze).
- Nota: `PlanChoiceSummary` resta invariato; altri modali che lo usano con prompt generico (non verificati qui) potrebbero avere la stessa riga ripetuta se hanno più slot non scelti.

## B418: Darkwood duplicato e voce salvata (corretto)

- `src/utils/armorMaterialOptions.ts`: `darkwood` (legacy, liv. 3, 40 mo) non viene più offerto tra le opzioni dell'armatura, nemmeno di legno; resta in elenco solo se è il materiale salvato. L'alias (`canonicalMaterialId('darkwood') === 'duskwood'` in `armorPenalties.ts`) e la voce in `ALL_MATERIALS` sono intatti: i PG salvati con darkwood funzionano come prima (test `armorPenalties.test.ts` già verde).
- Seconda parte: `ArmorOptionsModal.tsx` passava lo stato locale `material` a `getArmorMaterialOptions`, quindi con duskwood salvato su armatura non di legno la voce spariva appena si sceglieva un altro materiale. Ora passa `savedCustomization?.material`: la voce salvata resta selezionabile (marcata «solo armature di legno») finché non si conferma.
- Test: `armorMaterialOptions.test.ts`: armatura di legno (Rattan) contiene duskwood e non darkwood; con darkwood salvato resta in elenco (anche su Chain Mail); `canonicalMaterialId('darkwood')` = duskwood; `getAllMaterials()` contiene ancora darkwood; con duskwood salvato su Chain Mail l'opzione resta (test B375 già presente).
- Non provato con test (stato del componente, serve un clic): vedi sotto.
- Fuori scope, da segnalare: `mithral` (legacy, liv. 3, 45 mo) ha lo stesso problema di `darkwood` rispetto a `dawnsilver` e compare ancora nel select delle armature. Non toccato; basta aggiungere `'mithral'` a `HIDDEN_LEGACY_ARMOR_MATERIALS` in `armorMaterialOptions.ts` se il coordinatore lo vuole (il suo test andrebbe affiancato).

## Da ricontrollare nel browser

1. Scheda → Equipaggiamento → armatura di legno (es. Rattan Armor) → opzioni → select Materiale: compare Duskwood, non compare Darkwood. Larghezze 1440 e 375.
2. PG con duskwood salvato su Chain Mail → opzioni armatura → select Materiale: scegliere Dawnsilver; l'elenco deve ancora contenere «Duskwood — solo armature di legno» (si può tornare indietro) finché non si conferma.
3. Modale Necromante (PG Necromante lv ≥ 1 senza scelte) → tab Panoramica: in testa nessuna riga «Scelta: Non scelto»; sotto restano Metodo fatale e Fascinazione macabra. Larghezze 1440 e 375.
