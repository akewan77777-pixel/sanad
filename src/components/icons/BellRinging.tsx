'use client';

import { BellRinging as Ph } from '@phosphor-icons/react/dist/csr/BellRinging';
import { clean, type Props } from './base';

export function BellRinging(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
