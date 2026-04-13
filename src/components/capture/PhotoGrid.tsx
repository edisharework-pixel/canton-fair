import { useState } from 'react';
import { PHOTO_TYPE_LABELS } from '../../utils/constants';
import type { PhotoRow } from '../../services/database';

interface PhotoGridProps {
  photos: PhotoRow[];
  photoData?: Map<string, string>;
  onDelete?: (photoId: string) => void;
  onRename?: (photoId: string, newName: string) => void;
}

const statusBadge = (status: string) => {
  if (status === 'processing')
    return <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent-blue/20 text-accent-blue">분석중</span>;
  if (status === 'done')
    return <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent-green/20 text-accent-green">완료</span>;
  if (status === 'failed')
    return <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent-red/20 text-accent-red">실패</span>;
  return null;
};

const PhotoGrid = ({ photos, photoData, onDelete, onRename }: PhotoGridProps) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  if (photos.length === 0) return null;

  const handlePhotoClick = (photo: PhotoRow) => {
    if (selectedId === photo.id) {
      setSelectedId(null);
    } else {
      setSelectedId(photo.id);
      setEditingName(photo.filename.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSaveName = (photoId: string) => {
    const newName = editingName.trim();
    if (newName && onRename) {
      onRename(photoId, newName.endsWith('.jpg') ? newName : `${newName}.jpg`);
    }
    setSelectedId(null);
  };

  return (
    <div className="px-5 py-2">
      <p className="text-xs text-text-muted mb-2">촬영된 사진 ({photos.length})</p>
      <div className="grid grid-cols-3 gap-2">
        {photos.map((photo) => {
          const base64 = photoData?.get(photo.id);
          const isSelected = selectedId === photo.id;
          return (
            <div key={photo.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => handlePhotoClick(photo)}
                className={`relative aspect-square bg-bg-elevated rounded-xl overflow-hidden border-2 transition-all active:scale-95 ${
                  isSelected ? 'border-accent-gold' : 'border-border'
                }`}
              >
                {base64 ? (
                  <img
                    src={`data:image/jpeg;base64,${base64}`}
                    alt={photo.type}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-lg">📷</div>
                )}
                {/* 타입 라벨 */}
                <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-white font-semibold text-center py-1">
                  {PHOTO_TYPE_LABELS[photo.type as keyof typeof PHOTO_TYPE_LABELS] ?? photo.type}
                </span>
                {/* OCR 상태 */}
                <div className="absolute top-1 left-1">
                  {statusBadge(photo.ocrStatus)}
                </div>
              </button>

              {/* 선택 시 이름 수정 + 삭제 패널 */}
              {isSelected && (
                <div className="mt-1.5 bg-bg-surface border border-border rounded-xl p-2.5 card-glow">
                  {/* 파일명 수정 */}
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSaveName(photo.id); }}
                    className="w-full bg-bg-elevated border border-border-light rounded-lg px-2.5 py-2 text-xs text-text-primary focus:outline-none focus:border-accent-gold/40"
                    placeholder="파일명 입력"
                  />
                  <div className="flex gap-1.5 mt-2">
                    <button
                      onClick={() => handleSaveName(photo.id)}
                      className="flex-1 py-1.5 text-[11px] font-bold text-accent-gold bg-accent-gold/10 rounded-lg active:bg-accent-gold/20"
                    >
                      저장
                    </button>
                    {onDelete && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(photo.id);
                          setSelectedId(null);
                        }}
                        className="flex-1 py-1.5 text-[11px] font-bold text-accent-red bg-accent-red/10 rounded-lg active:bg-accent-red/20"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PhotoGrid;
