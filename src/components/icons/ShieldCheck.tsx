'use client';

import { ShieldCheck as Ph } from '@phosphor-icons/react/dist/csr/ShieldCheck';
import { clean, type Props } from './base';

export function ShieldCheck(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
