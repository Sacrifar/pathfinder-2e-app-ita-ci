import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { resolveGrantedEquipment } from './grantedItems';
import { getFeats } from '../data/pf2e-loader';
import { parseGrantedItems } from './featChoiceParsing';
import { grantedFlagLabel, grantedTypeKey } from './grantedFlagLabel';

const tr = (dictionary: Record<string, string>) => (key: string) => dictionary[key] || key;
const it_ = tr(italian as Record<string, string>);

/** Flag che aspettano un termine approvato (docs/report/proposte-flag-talenti.md): una voce nuova senza etichetta rende rosso il test */
const PENDING: string[] = [];

describe('grantedFlagLabel («Talenti concessi» del dettaglio talento)', () => {
    const uuid = '{item|flags.system.rulesSelections.blessing}';
    it('ogni oggetto fisso concesso usa il nome del catalogo per nome e _id', async () => {
        await loadContentTranslations();
        const refs = getFeats().flatMap(f => parseGrantedItems(f)).map(g => g.uuid)
            .filter(u => u.startsWith('Compendium.pf2e.equipment-srd.') && !u.includes('{'));
        expect(refs.length).toBeGreaterThan(5);
        for (const ref of refs) {
            const item = resolveGrantedEquipment(ref)!;
            const nameIt = getContentNameIt('equipment', item.name);
            expect(nameIt, ref).toBeTruthy();
            for (const u of [ref, 'Compendium.pf2e.equipment-srd.Item.' + item.id]) {
                expect(grantedFlagLabel(u, it_, 'it'), ref).toBe(nameIt);
                expect(grantedFlagLabel(u, tr(en as Record<string, string>), 'en')).toBe(item.name);
            }
        }
    }, 120_000);

    it('Second Blessing: la benedizione scelta è «Benedizione» in italiano, «Blessing» in inglese', () => {
        expect(grantedFlagLabel(uuid, it_)).toBe('Benedizione');
        expect(grantedFlagLabel(uuid, tr(en as Record<string, string>))).toBe('Blessing');
    });

    it('le etichette dei talenti di abilità restano quelle di prima; un uuid normale o un flag sconosciuto non ha etichetta', () => {
        expect(grantedFlagLabel('{item|flags.system.rulesSelections.mkFeatMaster}', it_)).toBe("Talento di abilità dell'abilità portata a maestro");
        expect(grantedFlagLabel('Compendium.pf2e.feats-srd.Item.Cat Fall', it_)).toBe(undefined);
        expect(grantedFlagLabel('{item|flags.system.rulesSelections.altroFlag}', it_)).toBeUndefined();
    });

    it('targhetta del tipo: mai doppia dell’etichetta, dal choices.itemType per i flag dinamici, assente se il tipo non è noto', () => {
        const featNamed = (name: string) => getFeats().find(f => f.name === name)!;
        const chips = (name: string, language: (key: string) => string = it_) => parseGrantedItems(featNamed(name)).map(item => {
            const shown = grantedFlagLabel(item.uuid, language) ?? 'Nome concesso';
            const key = grantedTypeKey(featNamed(name), item, shown, language);
            return [shown, key ? language(key) : null];
        });
        // flag «feat» di un ChoiceSet itemType feat: «Talento» senza la targhetta uguale
        expect(chips('General Training')).toEqual([['Talento', null]]);
        // tipo non noto (nessun itemType): niente «Divinità · Talento»
        expect(chips('Mortal Herald Dedication').find(([name]) => name === 'Divinità')).toEqual(['Divinità', null]);
        // itemType feat con un'etichetta diversa: la targhetta resta
        const item = { uuid: '{item|flags.system.rulesSelections.skillFeat}', type: 'feat' as const };
        const feat = { name: 'Prova', rules: [{ key: 'ChoiceSet', flag: 'skillFeat', choices: { itemType: 'feat' } }] } as never;
        expect(grantedTypeKey(feat, item, 'Talento di abilità', it_)).toBe('feats.grantedType.feat');
        // riferimento fisso: il tipo resta quello di prima
        expect(grantedTypeKey(feat, { uuid: 'Compendium.pf2e.spells-srd.Item.Light', type: 'spell' }, 'Luce', it_)).toBe('feats.grantedType.spell');
    });

    it('ogni riferimento dinamico dei talenti ha un nome italiano (etichetta del flag o nome del talento), salvo quelli in attesa', () => {
        const missing = new Set<string>();
        let seen = 0;
        for (const feat of getFeats()) {
            for (const { uuid: ref } of parseGrantedItems(feat)) {
                if (!ref.startsWith('{')) continue;
                seen++;
                const flag = ref.replace(/[{}]/g, '').split('.').pop()!;
                // come FeatBrowser: il flag col nome del talento mostra il nome del talento
                if (flag.toLowerCase() === feat.name.replace(/[^a-z0-9]/gi, '').toLowerCase()) continue;
                const label = grantedFlagLabel(ref, it_);
                if (!label || label.startsWith('grantedFlag.') || label.startsWith('featChoice.')) missing.add(flag);
            }
        }
        expect(seen).toBeGreaterThan(40);
        expect([...missing].sort()).toEqual(PENDING);
    });
});
