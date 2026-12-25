'use client';

import { WhatsappLogo as Ph } from '@phosphor-icons/react/dist/csr/WhatsappLogo';
import { clean, type Props } from './base';

export function WhatsappLogo(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
