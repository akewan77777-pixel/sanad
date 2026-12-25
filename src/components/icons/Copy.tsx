'use client';

import { Copy as Ph } from '@phosphor-icons/react/dist/csr/Copy';
import { clean, type Props } from './base';

export function Copy(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
