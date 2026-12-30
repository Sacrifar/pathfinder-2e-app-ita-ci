import { getIconMarkup, isCompactIconSize } from '../../icons/registry';
import type { IconName } from '../../icons/names';

export interface IconProps {
  name: IconName;
  size?: string | number;
  label?: string;
  className?: string;
}

export function Icon({ name, size = '1em', label, className = '' }: IconProps) {
  const accessibleLabel = label?.trim() || undefined;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      focusable="false"
      aria-hidden={accessibleLabel ? undefined : true}
      role={accessibleLabel ? 'img' : undefined}
      aria-label={accessibleLabel}
      className={`pf2e-icon ${className}`.trim()}
      data-icon={name}
      style={{ display: 'inline-block', verticalAlign: '-0.125em', flexShrink: 0 }}
      dangerouslySetInnerHTML={{ __html: getIconMarkup(name, isCompactIconSize(size)) }}
    />
  );
}
