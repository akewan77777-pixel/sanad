'use client';

import { Clock as Ph } from '@phosphor-icons/react/dist/csr/Clock';
import { clean, type Props } from './base';

export function Clock(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
