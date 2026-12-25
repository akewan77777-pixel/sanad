'use client';

import { Trash as Ph } from '@phosphor-icons/react/dist/csr/Trash';
import { clean, type Props } from './base';

export function Trash(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
