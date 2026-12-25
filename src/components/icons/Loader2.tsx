'use client';

import { CircleNotch as Ph } from '@phosphor-icons/react/dist/csr/CircleNotch';
import { clean, type Props } from './base';

export function Loader2(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
