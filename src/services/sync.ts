import { db } from './database';
import { readFile, getPhotoPath, getVoiceClipPath } from './filesystem';
import { CapacitorHttp } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';

const STORAGE_KEY_SERVER = 'cfs_sync_server_url';

export const getSyncServerUrl = (): string => {
  return localStorage.getItem(STORAGE_KEY_SERVER) ?? '';
};

export const setSyncServerUrl = (url: string): void => {
  localStorage.setItem(STORAGE_KEY_SERVER, url.replace(/\/+$/, ''));
};

/** 네이티브/웹 모두 지원하는 HTTP GET */
const httpGet = async (url: string): Promise<unknown> => {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({ url, connectTimeout: 5000, readTimeout: 5000 });
    if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
    return res.data;
  } else {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
};

/** 네이티브/웹 모두 지원하는 HTTP POST */
const httpPost = async (url: string, body: unknown): Promise<unknown> => {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.post({
      url,
      headers: { 'Content-Type': 'application/json' },
      data: body,
      connectTimeout: 60000,
      readTimeout: 120000,
    });
    if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
    return res.data;
  } else {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
};

/**
 * 핸드폰 데이터를 서버에 동기화
 */
export const syncToServer = async (
  onProgress?: (msg: string) => void,
): Promise<string> => {
  const serverUrl = getSyncServerUrl();
  if (!serverUrl) throw new Error('서버 주소가 설정되지 않았습니다');

  onProgress?.('기록 로딩 중...');
  const records = await db.records.toArray();
  const photos = await db.photos.toArray();
  const voiceClips = await db.voiceClips.toArray();

  onProgress?.(`사진 ${photos.length}장 준비 중...`);
  const photosWithData = [];
  for (const photo of photos) {
    let data: string | undefined;
    try { data = await readFile(getPhotoPath(photo.id)); } catch {}
    photosWithData.push({ ...photo, data });
  }

  onProgress?.(`음성 ${voiceClips.length}개 준비 중...`);
  const clipsWithData = [];
  for (const clip of voiceClips) {
    let data: string | undefined;
    try { data = await readFile(getVoiceClipPath(clip.id)); } catch {}
    clipsWithData.push({ ...clip, data });
  }

  onProgress?.('서버에 전송 중...');
  const result = await httpPost(`${serverUrl}/api/sync`, {
    records,
    photos: photosWithData,
    voiceClips: clipsWithData,
  }) as { message?: string };

  return result.message || '동기화 완료';
};

/**
 * 서버 연결 테스트
 */
export const testServerConnection = async (): Promise<{
  connected: boolean;
  records: number;
  lastSync: string | null;
}> => {
  const serverUrl = getSyncServerUrl();
  if (!serverUrl) return { connected: false, records: 0, lastSync: null };

  try {
    const data = await httpGet(`${serverUrl}/api/status`) as {
      records: number;
      lastSync: string | null;
    };
    return { connected: true, records: data.records, lastSync: data.lastSync };
  } catch {
    return { connected: false, records: 0, lastSync: null };
  }
};
