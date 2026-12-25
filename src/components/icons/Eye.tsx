'use client';

import { Eye as Ph } from '@phosphor-icons/react/dist/csr/Eye';
import { clean, type Props } from './base';

export function Eye(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
