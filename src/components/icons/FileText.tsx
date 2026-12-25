'use client';

import { FileText as Ph } from '@phosphor-icons/react/dist/csr/FileText';
import { clean, type Props } from './base';

export function FileText(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
