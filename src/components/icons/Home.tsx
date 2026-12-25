'use client';

import { House as Ph } from '@phosphor-icons/react/dist/csr/House';
import { clean, type Props } from './base';

export function Home(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
