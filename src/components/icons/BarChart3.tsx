'use client';

import { ChartBar as Ph } from '@phosphor-icons/react/dist/csr/ChartBar';
import { clean, type Props } from './base';

export function BarChart3(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
