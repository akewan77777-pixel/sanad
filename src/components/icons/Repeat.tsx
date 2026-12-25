'use client';

import { Repeat as Ph } from '@phosphor-icons/react/dist/csr/Repeat';
import { clean, type Props } from './base';

export function Repeat(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
