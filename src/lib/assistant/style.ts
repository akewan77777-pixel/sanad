'use client';

import { useEffect, useState } from 'react';

export type AssistantShape = 'blob' | 'circle' | 'square';
export type AssistantFace = 'normal' | 'smile' | 'angry';

export type AssistantStyle = {
  shape: AssistantShape;
  face: AssistantFace;
  blink: boolean;
};

export const DEFAULT_ASSISTANT_STYLE: AssistantStyle = { shape: 'blob', face: 'normal', blink: true };

const KEY = 'kewex:assistant';
const listeners = new Set<(style: AssistantStyle) => void>();
let current: AssistantStyle = DEFAULT_ASSISTANT_STYLE;
let hydrated = false;

function read(): AssistantStyle {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_ASSISTANT_STYLE;
    const parsed = JSON.parse(raw) as Partial<AssistantStyle>;
    return {
      shape: parsed.shape === 'circle' || parsed.shape === 'square' ? parsed.shape : 'blob',
      face: parsed.face === 'smile' || parsed.face === 'angry' ? parsed.face : 'normal',
      blink: parsed.blink !== false,
    };
  } catch {
    return DEFAULT_ASSISTANT_STYLE;
  }
}

export function getAssistantStyle(): AssistantStyle {
  if (!hydrated && typeof window !== 'undefined') {
    current = read();
    hydrated = true;
  }
  return current;
}

export function updateAssistantStyle(patch: Partial<AssistantStyle>) {
  current = { ...getAssistantStyle(), ...patch };
  hydrated = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  listeners.forEach((listener) => listener(current));
}

/** Reads the student's saved assistant look and re-renders every place the assistant shows. */
export function useAssistantStyle(): AssistantStyle {
  const [style, setStyle] = useState<AssistantStyle>(DEFAULT_ASSISTANT_STYLE);

  useEffect(() => {
    setStyle(getAssistantStyle());
    const listener = (next: AssistantStyle) => setStyle(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return style;
}
