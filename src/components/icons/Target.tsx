'use client';

import { Target as Ph } from '@phosphor-icons/react/dist/csr/Target';
import { clean, type Props } from './base';

export function Target(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
