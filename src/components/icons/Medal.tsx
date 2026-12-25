'use client';

import { Medal as Ph } from '@phosphor-icons/react/dist/csr/Medal';
import { clean, type Props } from './base';

export function Medal(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
