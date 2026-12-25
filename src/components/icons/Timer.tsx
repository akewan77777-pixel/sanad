'use client';

import { Timer as Ph } from '@phosphor-icons/react/dist/csr/Timer';
import { clean, type Props } from './base';

export function Timer(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
