import { useEffect, useRef, useState } from 'react';

interface TimerProps {
  initialSeconds?: number;
  onExpire?: () => void;
}

export function Timer({ initialSeconds = 2700, onExpire }: TimerProps) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSeconds(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [onExpire]);

  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  const isLow = seconds < 300; // last 5 minutes

  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
        isLow
          ? 'bg-[var(--color-error-container)] border-[var(--color-error)]/40 text-[var(--color-error)]'
          : 'bg-[var(--color-surface-container)] border-[var(--color-outline-variant)] text-[var(--color-primary)]'
      }`}
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
    >
      <span className="material-symbols-outlined text-sm">timer</span>
      <span>{mins}:{secs}</span>
    </div>
  );
}
