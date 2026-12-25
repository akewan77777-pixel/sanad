'use client';

import { useEffect, useState } from 'react';

/** The greeting follows the visitor's own clock; the server renders a Cairo-time guess first. */
export function LocalGreeting({ initial, comma = true }: { initial: string; comma?: boolean }) {
  const [text, setText] = useState(initial);

  useEffect(() => {
    const hour = new Date().getHours();
    const next = hour >= 5 && hour < 12 ? 'صباح الخير' : hour >= 12 && hour < 17 ? 'مساء الخير' : 'مساء النور';
    setText(next);
  }, []);

  return <>{comma ? `${text}،` : text}</>;
}
