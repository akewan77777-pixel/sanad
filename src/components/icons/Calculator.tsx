'use client';

import { Calculator as Ph } from '@phosphor-icons/react/dist/csr/Calculator';
import { clean, type Props } from './base';

export function Calculator(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
