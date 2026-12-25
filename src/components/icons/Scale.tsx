'use client';

import { Scales as Ph } from '@phosphor-icons/react/dist/csr/Scales';
import { clean, type Props } from './base';

export function Scale(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
