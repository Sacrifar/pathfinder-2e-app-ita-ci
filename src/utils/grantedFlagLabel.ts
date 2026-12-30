/**
 * Label of a granted item that is a dynamic reference to a pick of the feat itself ("{item|flags.system.rulesSelections.blessing}"):
 * the flag's name in the UI language, so the detail «Talenti concessi» never shows the English flag («Blessing»).
 * Also handles fixed class feature and condition references. A flag named after its feat (basicDevotion, naturalAmbition...) is not listed: FeatBrowser
 * shows the feat's own name. Class features picked by tag (bloodline, patron...) are not listed either: parseGrantedItems skips them.
 */
import type { LoadedFeat } from '../data/pf2e-loader';
import { getClassFeatureById, getClassFeatureByName } from '../data/classFeatures';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { resolveGrantedEquipment } from './grantedItems';
import { getConditionNameIt, getContentNameIt } from '../data/translations';
import { defaultChoiceFlag, type GrantedItem } from './featChoiceParsing';
import { conditionSlugOfUuid } from './reminderConditions';

const FLAG_LABEL_KEYS: Record<string, string> = {
    mkFeatMaster: 'featChoice.skillFeatMaster',
    mkFeatExpert: 'featChoice.skillFeatExpert',
    blessing: 'featChoice.blessing',
    // Devout Blessing: the flag keeps the pre-Remaster name, the pick is a blessing
    divineAlly: 'featChoice.blessing',
    deity: 'grantedFlag.deity',
    feat: 'grantedFlag.feat',
    // Adept Storyteller / Spell Trickster: two feat picks
    adeptStorytellerFeatA: 'grantedFlag.feat',
    adeptStorytellerFeatB: 'grantedFlag.feat',
    spellTricksterFeatA: 'grantedFlag.feat',
    spellTricksterFeatB: 'grantedFlag.feat',
    firstTactic: 'grantedFlag.firstTactic',
    secondTactic: 'grantedFlag.secondTactic',
    // Instinct Ability: the pick is the instinct's ability, not the instinct
    furyInstinct: 'grantedFlag.instinctAbility',
    initialDeed: 'grantedFlag.initialDeed',
    initiateBenefit: 'grantedFlag.initiateBenefit',
    grantedVerdantWeapon: 'grantedFlag.verdantWeapon',
    heritage: 'grantedFlag.heritage',
    lineage: 'grantedFlag.lineage',
    modification: 'grantedFlag.modification',
    generalFeat: 'builder.generalFeat',
    skillFeat: 'grantedFlag.skillFeat',
    slingersReload: 'grantedFlag.slingersReload',
    thirdAdept: 'grantedFlag.thirdAdept',
};

const flagOf = (uuid: string): string => uuid.replace(/[{}]/g, '').split('.').pop() ?? '';

export function grantedFlagLabel(uuid: string, t: (key: string) => string, language?: string): string | undefined {
    const gear = resolveGrantedEquipment(uuid);
    if (gear) return language === 'it' ? getContentNameIt('equipment', gear.name) ?? gear.name : gear.name;
    if (language === 'it' && uuid.startsWith('Compendium.pf2e.conditionitems.Item.')) {
        return getConditionNameIt(conditionSlugOfUuid(uuid));
    }
    const prefix = 'Compendium.pf2e.classfeatures.Item.';
    if (uuid.startsWith(prefix)) {
        const ref = uuid.slice(prefix.length);
        const feature = getClassFeatureById(ref) ?? getClassFeatureByName(ref);
        if (feature) return language === 'it' ? getClassFeatureNameIt(feature.name) ?? feature.name : feature.name;
    }
    if (!uuid.startsWith('{')) return undefined;
    const key = FLAG_LABEL_KEYS[flagOf(uuid)];
    return key ? t(key) : undefined;
}

/**
 * i18n key of the type chip beside a granted item, or undefined for no chip. A dynamic reference takes its type from the
 * ChoiceSet's `choices.itemType` (unknown: no chip, parseGrantedItems calls them all 'feat'); a chip that would repeat the
 * name («Talento · Talento») is dropped.
 */
export function grantedTypeKey(feat: LoadedFeat, item: GrantedItem, shownName: string, t: (key: string) => string): string | undefined {
    let type: string | undefined = item.type;
    if (item.uuid.startsWith('{')) {
        const rules = ((feat as { rules?: unknown }).rules ?? []) as Array<{ key?: string; flag?: string; choices?: { itemType?: string } }>;
        type = rules.find(r => r.key === 'ChoiceSet' && (r.flag ?? defaultChoiceFlag(feat.name)) === flagOf(item.uuid))?.choices?.itemType;
    }
    if (type !== 'feat' && type !== 'spell') return undefined;
    const key = `feats.grantedType.${type}`;
    return t(key).toLowerCase() === shownName.toLowerCase() ? undefined : key;
}
