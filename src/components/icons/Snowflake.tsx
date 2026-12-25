'use client';

import { Snowflake as Ph } from '@phosphor-icons/react/dist/csr/Snowflake';
import { clean, type Props } from './base';

export function Snowflake(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
