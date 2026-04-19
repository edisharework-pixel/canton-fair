import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { IMAGE_QUALITY, IMAGE_MAX_WIDTH, PHOTO_TYPE_LABELS, type PhotoType } from '../utils/constants';
import { generateId } from '../utils/id';

interface CaptureResult {
  base64: string;
  filename: string;
  photoId: string;
}

export const takePhoto = async (_type: PhotoType): Promise<CaptureResult> => {
  const photo = await Camera.getPhoto({
    resultType: CameraResultType.Base64,
    source: CameraSource.Camera,
    quality: IMAGE_QUALITY,
    width: IMAGE_MAX_WIDTH,
    allowEditing: false,
    saveToGallery: true,
  });

  const photoId = generateId();
  const filename = `${photoId}.jpg`;

  if (!photo.base64String) {
    throw new Error('카메라에서 이미지를 가져오지 못했습니다');
  }

  return {
    base64: photo.base64String,
    filename,
    photoId,
  };
};

const clean = (s: string) => s.replace(/[^a-zA-Z0-9가-힣\s]/g, '').trim().replace(/\s+/g, '').slice(0, 12);

/**
 * 앱 내 표시용 이름: 사진1, 사진2, 사진3...
 */
export const buildDisplayName = (type: PhotoType, index: number): string => {
  const typeLabel = PHOTO_TYPE_LABELS[type] || '사진';
  return `${typeLabel}${index}`;
};

/**
 * 갤러리 저장용 파일명: 회사명_대표태그.jpg
 */
export const buildGalleryFilename = (
  company: string,
  tag: string,
  index: number,
): string => {
  const compPart = clean(company);
  const tagPart = clean(tag);

  if (compPart && tagPart) return `${compPart}_${tagPart}_${index}.jpg`;
  if (compPart) return `${compPart}_사진${index}.jpg`;
  return `사진${index}.jpg`;
};

/**
 * 명함 OCR 후 회사정보 기반 파일명
 */
export const buildCardFilename = (
  company: string,
  contact: string,
): string => {
  const compPart = clean(company);
  const contactPart = clean(contact);

  if (compPart && contactPart) return `${compPart}_${contactPart}_명함.jpg`;
  if (compPart) return `${compPart}_명함.jpg`;
  return '명함.jpg';
};
