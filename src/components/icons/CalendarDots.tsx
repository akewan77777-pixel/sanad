'use client';

import { CalendarDots as Ph } from '@phosphor-icons/react/dist/csr/CalendarDots';
import { clean, type Props } from './base';

export function CalendarDots(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
