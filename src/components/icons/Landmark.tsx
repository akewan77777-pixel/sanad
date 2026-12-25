'use client';

import { Bank as Ph } from '@phosphor-icons/react/dist/csr/Bank';
import { clean, type Props } from './base';

export function Landmark(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
