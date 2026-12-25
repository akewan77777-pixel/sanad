'use client';

import { Plus as Ph } from '@phosphor-icons/react/dist/csr/Plus';
import { clean, type Props } from './base';

export function Plus(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
