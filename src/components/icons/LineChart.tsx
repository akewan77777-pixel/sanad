'use client';

import { ChartLine as Ph } from '@phosphor-icons/react/dist/csr/ChartLine';
import { clean, type Props } from './base';

export function LineChart(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
