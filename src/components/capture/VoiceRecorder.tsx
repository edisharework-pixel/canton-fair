import { useState, useRef, useEffect } from 'react';
import { formatDuration } from '../../utils/date';
import { readFile, getVoiceClipPath } from '../../services/filesystem';
import type { VoiceClipRow } from '../../services/database';

interface VoiceRecorderProps {
  clips: VoiceClipRow[];
  onRecord: (base64: string, duration: number) => void;
  onDelete: (clipId: string) => void;
}

const VoiceRecorder = ({ clips, onRecord, onDelete }: VoiceRecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [timerRef, setTimerRef] = useState<ReturnType<typeof setInterval> | null>(null);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // 언마운트 시 타이머/오디오 정리
  useEffect(() => {
    return () => {
      if (timerRef) clearInterval(timerRef);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [timerRef]);

  const handleStartStop = async () => {
    if (isRecording) {
      if (timerRef) clearInterval(timerRef);
      setTimerRef(null);
      setIsRecording(false);

      try {
        const { stopRecording } = await import('../../services/audio');
        const result = await stopRecording();
        onRecord(result.base64, result.duration);
      } catch (err) {
        console.warn('녹음 중지 실패:', err);
      }
      setRecordingTime(0);
    } else {
      try {
        const { requestAudioPermission, startRecording } = await import('../../services/audio');
        const hasPermission = await requestAudioPermission();
        if (!hasPermission) return;

        await startRecording();
        setIsRecording(true);
        setRecordingTime(0);

        const timer = setInterval(() => {
          setRecordingTime((prev) => prev + 1);
        }, 1000);
        setTimerRef(timer);
      } catch (err) {
        console.warn('녹음 시작 실패:', err);
      }
    }
  };

  const playClip = async (clipId: string) => {
    if (playingClipId === clipId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingClipId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    try {
      const base64 = await readFile(getVoiceClipPath(clipId));
      const audio = new Audio(`data:audio/webm;base64,${base64}`);
      audioRef.current = audio;
      setPlayingClipId(clipId);
      audio.onended = () => { setPlayingClipId(null); audioRef.current = null; };
      await audio.play();
    } catch {
      setPlayingClipId(null);
    }
  };

  return (
    <div className="flex flex-col items-center py-8 px-5">
      {/* Record button */}
      <button
        type="button"
        onClick={handleStartStop}
        className={`w-[120px] h-[120px] rounded-full flex items-center justify-center text-4xl transition-all ${
          isRecording
            ? 'bg-accent-red animate-pulse shadow-lg shadow-accent-red/30'
            : 'bg-bg-elevated border-2 border-accent-red'
        }`}
      >
        {isRecording ? '⏹' : '🎙'}
      </button>

      {isRecording ? (
        <p className="mt-4 text-accent-red font-semibold text-lg">
          {formatDuration(recordingTime)}
        </p>
      ) : (
        <p className="mt-4 text-text-muted text-sm">탭하여 녹음 시작</p>
      )}

      {/* Clip list */}
      {clips.length > 0 && (
        <div className="w-full mt-8 flex flex-col gap-2.5">
          {clips.map((clip, i) => {
            const isPlaying = playingClipId === clip.id;
            return (
              <div
                key={clip.id}
                className={`flex items-center bg-bg-surface border rounded-xl px-4 py-3 card-glow transition-all ${
                  isPlaying ? 'border-accent-blue' : 'border-border'
                }`}
              >
                {/* 재생 버튼 */}
                <button
                  onClick={() => playClip(clip.id)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mr-3 active:scale-90 transition-all ${
                    isPlaying ? 'bg-accent-blue text-white' : 'bg-accent-blue/15 text-accent-blue'
                  }`}
                >
                  <span className="text-sm">{isPlaying ? '⏹' : '▶'}</span>
                </button>

                {/* 클립 정보 */}
                <div className="flex-1">
                  <span className="text-sm text-text-primary font-medium">
                    클립{i + 1} · {formatDuration(clip.duration)}
                  </span>
                  {isPlaying && (
                    <p className="text-[10px] text-accent-blue mt-0.5">재생 중...</p>
                  )}
                </div>

                {/* 삭제 버튼 */}
                <button
                  onClick={() => onDelete(clip.id)}
                  className="text-text-muted text-sm p-2 rounded-lg active:bg-bg-elevated"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;
