'use client';

import { Sparkle as Ph } from '@phosphor-icons/react/dist/csr/Sparkle';
import { clean, type Props } from './base';

export function Sparkles(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
