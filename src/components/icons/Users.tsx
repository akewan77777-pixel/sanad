'use client';

import { Users as Ph } from '@phosphor-icons/react/dist/csr/Users';
import { clean, type Props } from './base';

export function Users(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
