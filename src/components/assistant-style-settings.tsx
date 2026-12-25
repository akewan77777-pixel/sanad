'use client';

import { AssistantAvatar } from './assistant-avatar';
import { updateAssistantStyle, useAssistantStyle, type AssistantFace, type AssistantShape } from '../lib/assistant/style';
import { cn } from '../lib/utils';

const SHAPES: { id: AssistantShape; label: string }[] = [
  { id: 'blob', label: 'زي ما هو' },
  { id: 'circle', label: 'دائرة' },
  { id: 'square', label: 'مربع' },
];

const FACES: { id: AssistantFace; label: string }[] = [
  { id: 'normal', label: 'عادي' },
  { id: 'smile', label: 'مبتسم' },
  { id: 'angry', label: 'غاضب' },
];

function Option({ active, onClick, children, label }: { active: boolean; onClick: () => void; children: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex flex-col items-center gap-2 rounded-2xl px-2 py-3 transition-all duration-300',
        active
          ? 'bg-[linear-gradient(145deg,#244BFF,#7656DB)] text-ivory shadow-[0_14px_30px_-16px_rgba(36,75,255,0.8)]'
          : 'bg-tint/[0.05] text-ivory/65 hover:bg-tint/[0.08]',
      )}
    >
      {children}
      <span className="text-[11.5px] font-medium">{label}</span>
    </button>
  );
}

export function AssistantStyleSettings() {
  /* the assistant mascot artwork was removed, so there is no appearance to pick */
  return null;
}
