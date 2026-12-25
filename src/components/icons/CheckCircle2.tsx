'use client';

import { CheckCircle as Ph } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { clean, type Props } from './base';

export function CheckCircle2(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
