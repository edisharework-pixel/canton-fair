interface OcrIndicatorProps {
  status: 'none' | 'processing' | 'done' | 'failed';
}

const OcrIndicator = ({ status }: OcrIndicatorProps) => {
  if (status === 'none') return null;

  const config = {
    processing: {
      icon: '⏳',
      text: 'OCR 분석 중...',
      color: 'text-accent-blue',
      bg: 'bg-accent-blue/10',
    },
    done: {
      icon: '✅',
      text: 'OCR 자동입력 완료',
      color: 'text-accent-green',
      bg: 'bg-accent-green/10',
    },
    failed: {
      icon: '⚠️',
      text: 'OCR 실패 — 수동 입력',
      color: 'text-accent-red',
      bg: 'bg-accent-red/10',
    },
  };

  const c = config[status];

  return (
    <div className={`mx-4 my-2 px-3 py-2 rounded-lg ${c.bg} flex items-center gap-2`}>
      <span className={`text-sm ${status === 'processing' ? 'animate-spin' : ''}`}>
        {c.icon}
      </span>
      <span className={`text-xs font-semibold ${c.color}`}>{c.text}</span>
    </div>
  );
};

export default OcrIndicator;
