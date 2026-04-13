import { Filesystem, Directory } from '@capacitor/filesystem';

const BASE_DIR = Directory.Data;

export const saveFile = async (path: string, data: string): Promise<void> => {
  await Filesystem.writeFile({
    path,
    data,
    directory: BASE_DIR,
    recursive: true,
  });
};

export const readFile = async (path: string): Promise<string> => {
  const result = await Filesystem.readFile({
    path,
    directory: BASE_DIR,
  });
  return result.data as string;
};

export const deleteFile = async (path: string): Promise<void> => {
  try {
    await Filesystem.deleteFile({
      path,
      directory: BASE_DIR,
    });
  } catch {
    // File may not exist, ignore
  }
};

export const getPhotoPath = (photoId: string): string => {
  return `photos/${photoId}.jpg`;
};

export const getVoiceClipPath = (clipId: string): string => {
  return `voice/${clipId}.webm`;
};

/**
 * 녹음 파일을 기기 외부 저장소(오디오 폴더)에도 저장
 * Android: /storage/emulated/0/Music/CantonSourcer/
 */
export const saveVoiceToPublic = async (
  clipId: string,
  data: string,
  company: string,
): Promise<void> => {
  try {
    const clean = (s: string) => s.replace(/[^a-zA-Z0-9가-힣]/g, '').slice(0, 12);
    const companyPart = clean(company) || 'memo';
    const filename = `${companyPart}_${clipId}.webm`;

    await Filesystem.writeFile({
      path: `CantonSourcer/${filename}`,
      data,
      directory: Directory.Documents,
      recursive: true,
    });
  } catch {
    // 외부 저장 실패해도 앱 내부 저장은 유지
  }
};
