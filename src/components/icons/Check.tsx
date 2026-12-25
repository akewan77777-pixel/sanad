'use client';

import { Check as Ph } from '@phosphor-icons/react/dist/csr/Check';
import { clean, type Props } from './base';

export function Check(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
