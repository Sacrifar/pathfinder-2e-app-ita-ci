/**
 * Who signs the attack roll of a companion's Strike («Zanna - Fauci: …»): the name the player gave it; without one, the name of its kind
 * (wolf, angel eidolon…), bilingual so the dice window follows the language of the interface; without that either, nobody (the title starts
 * from the attack, never from « - »). The Companions tab and the class windows (Ranger, Druid) use this same rule, so the same Strike has the
 * same title wherever it is rolled from (FL-D1).
 */
export interface BilingualName { name: string; nameIt?: string }

export function petAttackerName(given: string | undefined, kind?: BilingualName): BilingualName | undefined {
    const trimmed = given?.trim();
    if (trimmed) return { name: trimmed };
    if (kind?.name.trim()) return kind.nameIt ? { name: kind.name, nameIt: kind.nameIt } : { name: kind.name };
    return undefined;
}
