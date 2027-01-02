/** Old clients used the account email or uid as a name. Never apply this
 * filter to a character name chosen by the player. */
export function safeAccountName(value: unknown, uid?: string): string {
    const name = typeof value === 'string' ? value.trim() : '';
    return name === uid || /[^\s@<>]+@[^\s@.<>]+(?:\.[^\s@.<>]+)+/.test(name) ? '' : name;
}

export function memberNames(uid: string, character: unknown, account: unknown) {
    const characterName = typeof character === 'string' ? character.trim() : '';
    return { characterName, rollerName: safeAccountName(account, uid) || characterName };
}

type Player = { uid: string; characterName: string; rollerName: string; previousNames?: string[] };

/** Number names against the whole roster in join order, before filtering
 * disconnected recipients. The number never participates in delivery. */
export function playerNames(roster: readonly Player[], fallback: string) {
    const counts = new Map<string, number>();
    const primary = (m: Player) => m.characterName?.trim() || fallback;
    for (const member of roster) {
        const key = primary(member).toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const numbers = new Map<string, number>();
    const numbered = new Map<string, string>();
    for (const member of roster) {
        const base = primary(member);
        const key = base.toLowerCase();
        if (counts.get(key) === 1) continue;
        // A character may already be named "Kyra #1".
        let n = (numbers.get(key) ?? 0) + 1;
        while (counts.has(`${key} #${n}`)) n++;
        numbers.set(key, n);
        numbered.set(member.uid, `${base} #${n}`);
    }
    return (member: Player) => {
        const base = primary(member);
        const name = numbered.get(member.uid) ?? base;
        const account = safeAccountName(member.rollerName, member.uid);
        const detail = account.toLowerCase() === base.toLowerCase() || member.previousNames?.includes(account) ? '' : account;
        return { name, detail, label: detail ? `${name} (${detail})` : name };
    };
}
