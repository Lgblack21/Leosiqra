'use client';

import { LeoMascot } from '@/components/mascot/LeoMascot';
import type { StoryMood } from '@/lib/stories';

export function MoodLeo({
  mood,
  size = 140,
  className,
}: {
  mood: StoryMood | null;
  size?: number;
  className?: string;
}) {
  const props =
    mood === 1
      ? { mood: 'sad' as const }
      : mood === 2
        ? { mood: 'idle' as const, activity: 'sleep' as const }
        : mood === 4 || mood === 5
          ? { mood: 'happy' as const }
          : { mood: 'idle' as const };
  return <LeoMascot {...props} size={size} stayAwake={mood !== 2} className={className} />;
}
