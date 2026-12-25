'use client';

import { MagnifyingGlass as Ph } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { clean, type Props } from './base';

export function Search(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
