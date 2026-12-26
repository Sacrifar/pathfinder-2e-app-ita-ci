/** Interpolate once. User text may itself contain replacement tokens ($&, $$) or placeholders. */
export function formatMessage(template: string, values: Readonly<Record<string, string | number>>): string {
    return template.replace(/\{(\w+)\}/g, (token, key: string) =>
        Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : token);
}
