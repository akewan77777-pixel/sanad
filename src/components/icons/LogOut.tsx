'use client';

import { SignOut as Ph } from '@phosphor-icons/react/dist/csr/SignOut';
import { clean, type Props } from './base';

export function LogOut(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
