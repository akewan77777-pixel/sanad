'use client';

import { Star as Ph } from '@phosphor-icons/react/dist/csr/Star';
import { clean, type Props } from './base';

export function Star(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
