'use client';

import { ShareNetwork as Ph } from '@phosphor-icons/react/dist/csr/ShareNetwork';
import { clean, type Props } from './base';

export function ShareNetwork(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
