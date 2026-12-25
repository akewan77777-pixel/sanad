'use client';

import { Receipt as Ph } from '@phosphor-icons/react/dist/csr/Receipt';
import { clean, type Props } from './base';

export function Receipt(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
