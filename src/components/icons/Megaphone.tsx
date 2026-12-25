'use client';

import { Megaphone as Ph } from '@phosphor-icons/react/dist/csr/Megaphone';
import { clean, type Props } from './base';

export function Megaphone(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
