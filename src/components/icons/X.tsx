'use client';

import { X as Ph } from '@phosphor-icons/react/dist/csr/X';
import { clean, type Props } from './base';

export function X(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
