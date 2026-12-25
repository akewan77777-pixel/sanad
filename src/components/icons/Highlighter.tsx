'use client';

import { Highlighter as Ph } from '@phosphor-icons/react/dist/csr/Highlighter';
import { clean, type Props } from './base';

export function Highlighter(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
