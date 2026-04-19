import { db, type RecordRow, type PhotoRow, type VoiceClipRow } from './database';
import { readFile, saveFile, getPhotoPath, getVoiceClipPath } from './filesystem';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

interface BackupData {
  version: number;
  createdAt: string;
  records: RecordRow[];
  photos: (PhotoRow & { data?: string })[];
  voiceClips: (VoiceClipRow & { data?: string })[];
}

/**
 * 전체 데이터를 JSON 백업 파일로 생성
 */
export const createBackup = async (): Promise<string> => {
  const records = await db.records.toArray();
  const photos = await db.photos.toArray();
  const voiceClips = await db.voiceClips.toArray();

  const photosWithData: (PhotoRow & { data?: string })[] = [];
  for (const photo of photos) {
    let data: string | undefined;
    try { data = await readFile(getPhotoPath(photo.id)); } catch {}
    photosWithData.push({ ...photo, data });
  }

  const clipsWithData: (VoiceClipRow & { data?: string })[] = [];
  for (const clip of voiceClips) {
    let data: string | undefined;
    try { data = await readFile(getVoiceClipPath(clip.id)); } catch {}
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
 * 백업 파일 다운로드 — 네이티브(Android)와 웹 모두 지원
 */
export const downloadBackup = async (jsonString: string): Promise<void> => {
  const date = new Date().toISOString().slice(0, 10);
  const filename = `canton-sourcer-backup-${date}.json`;

  if (Capacitor.isNativePlatform()) {
    // Android: 파일 저장 후 공유 다이얼로그
    try {
      const path = `export/${filename}`;
      // base64로 인코딩하여 저장
      const base64Content = btoa(unescape(encodeURIComponent(jsonString)));
      await Filesystem.writeFile({
        path,
        data: base64Content,
        directory: Directory.Cache,
        recursive: true,
      });

      const uriResult = await Filesystem.getUri({
        path,
        directory: Directory.Cache,
      });

      await Share.share({
        title: filename,
        url: uriResult.uri,
        dialogTitle: '백업 파일 저장/공유',
      });
    } catch (err) {
      console.warn('네이티브 백업 저장 실패, 웹 방식 시도:', err);
      downloadBackupWeb(jsonString, filename);
    }
  } else {
    downloadBackupWeb(jsonString, filename);
  }
};

/** 웹 브라우저용 다운로드 */
const downloadBackupWeb = (jsonString: string, filename: string): void => {
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/**
 * 백업 복원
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

  for (const record of backup.records) {
    const existing = await db.records.get(record.id);
    if (!existing) { await db.records.add(record); recordCount++; }
  }

  for (const photo of backup.photos) {
    const existing = await db.photos.get(photo.id);
    if (!existing) {
      const { data, ...photoRow } = photo;
      await db.photos.add(photoRow);
      photoCount++;
      if (data) { try { await saveFile(getPhotoPath(photo.id), data); } catch {} }
    }
  }

  for (const clip of backup.voiceClips) {
    const existing = await db.voiceClips.get(clip.id);
    if (!existing) {
      const { data, ...clipRow } = clip;
      await db.voiceClips.add(clipRow);
      clipCount++;
      if (data) { try { await saveFile(getVoiceClipPath(clip.id), data); } catch {} }
    }
  }

  return { records: recordCount, photos: photoCount, voiceClips: clipCount };
};

/**
 * 파일 선택 다이얼로그
 */
export const pickBackupFile = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) { reject(new Error('파일을 선택하지 않았습니다')); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('파일 읽기 실패'));
      reader.readAsText(file);
    };
    input.click();
  });
};
