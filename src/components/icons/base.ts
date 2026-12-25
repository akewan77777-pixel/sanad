'use client';

import type { IconProps } from '@phosphor-icons/react';

export type Props = IconProps & { strokeWidth?: number };

/** Drops the old lucide strokeWidth prop so it never reaches the DOM. */
export function clean({ strokeWidth: _strokeWidth, ...rest }: Props): IconProps {
  return rest;
}
