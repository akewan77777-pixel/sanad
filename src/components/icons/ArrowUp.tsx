'use client';

import { ArrowUp as Ph } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { clean, type Props } from './base';

export function ArrowUp(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
