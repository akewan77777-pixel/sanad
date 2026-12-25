'use client';

import { Sigma as Ph } from '@phosphor-icons/react/dist/csr/Sigma';
import { clean, type Props } from './base';

export function Sigma(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
