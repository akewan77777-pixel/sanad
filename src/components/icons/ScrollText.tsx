'use client';

import { Scroll as Ph } from '@phosphor-icons/react/dist/csr/Scroll';
import { clean, type Props } from './base';

export function ScrollText(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
