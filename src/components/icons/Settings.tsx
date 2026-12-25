'use client';

import { Gear as Ph } from '@phosphor-icons/react/dist/csr/Gear';
import { clean, type Props } from './base';

export function Settings(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
