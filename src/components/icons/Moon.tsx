'use client';

import { Moon as Ph } from '@phosphor-icons/react/dist/csr/Moon';
import { clean, type Props } from './base';

export function Moon(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
