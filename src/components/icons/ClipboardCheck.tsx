'use client';

import { ClipboardText as Ph } from '@phosphor-icons/react/dist/csr/ClipboardText';
import { clean, type Props } from './base';

export function ClipboardCheck(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
