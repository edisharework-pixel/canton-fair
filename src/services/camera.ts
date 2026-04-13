import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { IMAGE_QUALITY, IMAGE_MAX_WIDTH, type PhotoType } from '../utils/constants';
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

/**
 * 사진 파일명 생성: 제품명_회사명(8자).jpg
 * 한글/영문/숫자만 유지, 특수문자 제거
 */
export const buildPhotoFilename = (
  products: string,
  company: string,
  photoId: string,
): string => {
  const clean = (s: string) => s.replace(/[^a-zA-Z0-9가-힣]/g, '').slice(0, 8);
  const prodPart = clean(products);
  const compPart = clean(company);

  if (prodPart && compPart) return `${prodPart}_${compPart}.jpg`;
  if (compPart) return `${compPart}.jpg`;
  return `${photoId}.jpg`;
};
