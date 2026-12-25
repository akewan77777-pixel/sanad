'use client';

import { ChartPie as Ph } from '@phosphor-icons/react/dist/csr/ChartPie';
import { clean, type Props } from './base';

export function PieChart(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
