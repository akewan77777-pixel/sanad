'use client';

import { Coins as Ph } from '@phosphor-icons/react/dist/csr/Coins';
import { clean, type Props } from './base';

export function Coins(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
