import { useEffect, useState } from 'react';
import { Timer, Play, Pause, RotateCcw } from 'lucide-react';

export default function StudyTimer() {
  const [minutes, setMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const togglePreset = () => {
    const next = minutes === 25 ? 50 : 25;
    setMinutes(next);
    setSecondsLeft(next * 60);
    setRunning(false);
  };

  return (
    <div className="hidden items-center gap-1 rounded-full border border-[#DFDAD0] bg-[#FAF8F3] px-2.5 py-1 text-xs font-semibold text-[#3E3A34] md:flex">
      <button onClick={togglePreset} title="25분 / 50분 전환" className="flex items-center gap-1 hover:text-[#1F1D1A]">
        <Timer className="h-3.5 w-3.5 text-[#8C2D38]" />
        <span className="tabular-nums">{mm}:{ss}</span>
      </button>
      <button
        onClick={() => setRunning((r) => !r)}
        title={running ? '일시정지' : '집중 시작'}
        className="rounded-full p-0.5 hover:bg-[#ECE7DC]"
      >
        {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      </button>
      <button
        onClick={() => {
          setRunning(false);
          setSecondsLeft(minutes * 60);
        }}
        title="초기화"
        className="rounded-full p-0.5 hover:bg-[#ECE7DC]"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
    </div>
  );
}
