'use client';

import { TrendUp as Ph } from '@phosphor-icons/react/dist/csr/TrendUp';
import { clean, type Props } from './base';

export function TrendingUp(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
