import { db, type RecordRow, type PhotoRow, type VoiceClipRow } from './database';
import { readFile, saveFile, getPhotoPath, getVoiceClipPath } from './filesystem';

interface BackupData {
  version: number;
  createdAt: string;
  records: RecordRow[];
  photos: (PhotoRow & { data?: string })[];
  voiceClips: (VoiceClipRow & { data?: string })[];
}

/**
 * 전체 데이터를 JSON 백업 파일로 생성
 * 사진/녹음 파일도 base64로 포함
 */
export const createBackup = async (): Promise<string> => {
  const records = await db.records.toArray();
  const photos = await db.photos.toArray();
  const voiceClips = await db.voiceClips.toArray();

  // 사진 파일 데이터 읽기
  const photosWithData: (PhotoRow & { data?: string })[] = [];
  for (const photo of photos) {
    let data: string | undefined;
    try {
      data = await readFile(getPhotoPath(photo.id));
    } catch {
      // 파일 없으면 데이터 없이 진행
    }
    photosWithData.push({ ...photo, data });
  }

  // 녹음 파일 데이터 읽기
  const clipsWithData: (VoiceClipRow & { data?: string })[] = [];
  for (const clip of voiceClips) {
    let data: string | undefined;
    try {
      data = await readFile(getVoiceClipPath(clip.id));
    } catch {
      // 파일 없으면 데이터 없이 진행
    }
    clipsWithData.push({ ...clip, data });
  }

  const backup: BackupData = {
    version: 1,
    createdAt: new Date().toISOString(),
    records,
    photos: photosWithData,
    voiceClips: clipsWithData,
  };

  return JSON.stringify(backup);
};

/**
 * 백업 파일에서 데이터 복원
 * 기존 데이터에 덮어쓰기 (중복 ID는 건너뜀)
 */
export const restoreBackup = async (jsonString: string): Promise<{
  records: number;
  photos: number;
  voiceClips: number;
}> => {
  const backup: BackupData = JSON.parse(jsonString);

  if (!backup.version || !backup.records) {
    throw new Error('올바른 백업 파일이 아닙니다');
  }

  let recordCount = 0;
  let photoCount = 0;
  let clipCount = 0;

  // 기록 복원
  for (const record of backup.records) {
    const existing = await db.records.get(record.id);
    if (!existing) {
      await db.records.add(record);
      recordCount++;
    }
  }

  // 사진 복원
  for (const photo of backup.photos) {
    const existing = await db.photos.get(photo.id);
    if (!existing) {
      const { data, ...photoRow } = photo;
      await db.photos.add(photoRow);
      photoCount++;

      // 파일 데이터 복원
      if (data) {
        try {
          await saveFile(getPhotoPath(photo.id), data);
        } catch {
          // 파일 저장 실패해도 DB 데이터는 유지
        }
      }
    }
  }

  // 녹음 복원
  for (const clip of backup.voiceClips) {
    const existing = await db.voiceClips.get(clip.id);
    if (!existing) {
      const { data, ...clipRow } = clip;
      await db.voiceClips.add(clipRow);
      clipCount++;

      if (data) {
        try {
          await saveFile(getVoiceClipPath(clip.id), data);
        } catch {
          // 파일 저장 실패해도 DB 데이터는 유지
        }
      }
    }
  }

  return { records: recordCount, photos: photoCount, voiceClips: clipCount };
};

/**
 * 백업 파일 다운로드 (웹 브라우저용)
 */
export const downloadBackup = (jsonString: string): void => {
  const date = new Date().toISOString().slice(0, 10);
  const filename = `canton-sourcer-backup-${date}.json`;
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

/**
 * 파일 선택 다이얼로그 열기 → JSON 파일 읽기
 */
export const pickBackupFile = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        reject(new Error('파일을 선택하지 않았습니다'));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('파일 읽기 실패'));
      reader.readAsText(file);
    };

    input.click();
  });
};
