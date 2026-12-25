'use client';

import { Minus as Ph } from '@phosphor-icons/react/dist/csr/Minus';
import { clean, type Props } from './base';

export function Minus(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
