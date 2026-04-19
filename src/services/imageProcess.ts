/**
 * 이미지 전처리 유틸
 * - 중앙 크롭: 메인 피사체에 집중
 * - 리사이즈: API 전송 최적화
 * - 대비 향상: 명함/간판 인식률 향상
 */

interface ProcessOptions {
  cropRatio?: number;    // 중앙 크롭 비율 (0.5 = 50%, 1.0 = 원본)
  maxWidth?: number;     // 최대 가로 픽셀
  maxHeight?: number;    // 최대 세로 픽셀
  quality?: number;      // JPEG 품질 (0~1)
  enhanceContrast?: boolean; // 대비 향상
}

/**
 * 이미지 전처리: 크롭 + 리사이즈 + 대비 향상
 * base64 입력 → base64 출력 (data: 접두사 없이)
 */
export const processImage = (
  base64: string,
  options: ProcessOptions = {},
): Promise<string> => {
  const {
    cropRatio = 1.0,
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.85,
    enhanceContrast = false,
  } = options;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // 1. 크롭 영역 계산
      const cropW = Math.floor(img.width * cropRatio);
      const cropH = Math.floor(img.height * cropRatio);
      const offsetX = Math.floor((img.width - cropW) / 2);
      const offsetY = Math.floor((img.height - cropH) / 2);

      // 2. 출력 크기 계산 (비율 유지하며 최대 크기 제한)
      let outW = cropW;
      let outH = cropH;
      if (outW > maxWidth) {
        outH = Math.floor(outH * (maxWidth / outW));
        outW = maxWidth;
      }
      if (outH > maxHeight) {
        outW = Math.floor(outW * (maxHeight / outH));
        outH = maxHeight;
      }

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64);
        return;
      }

      // 3. 크롭 + 리사이즈 그리기
      ctx.drawImage(img, offsetX, offsetY, cropW, cropH, 0, 0, outW, outH);

      // 4. 대비 향상 (명함/간판용)
      if (enhanceContrast) {
        const imageData = ctx.getImageData(0, 0, outW, outH);
        const data = imageData.data;
        const factor = 1.3; // 대비 강도
        for (let i = 0; i < data.length; i += 4) {
          data[i] = clamp(factor * (data[i] - 128) + 128);     // R
          data[i + 1] = clamp(factor * (data[i + 1] - 128) + 128); // G
          data[i + 2] = clamp(factor * (data[i + 2] - 128) + 128); // B
        }
        ctx.putImageData(imageData, 0, 0);
      }

      const result = canvas.toDataURL('image/jpeg', quality);
      resolve(result.replace(/^data:image\/jpeg;base64,/, ''));
    };
    img.onerror = () => resolve(base64);
    img.src = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;
  });
};

const clamp = (val: number): number => Math.max(0, Math.min(255, Math.round(val)));

/** 제품 사진용: 중앙 70% 크롭, 리사이즈 */
export const processProductImage = (base64: string): Promise<string> =>
  processImage(base64, { cropRatio: 0.7, maxWidth: 800, maxHeight: 800 });

/** 명함용: 중앙 85% 크롭, 대비 향상, 고해상도 유지 */
export const processCardImage = (base64: string): Promise<string> =>
  processImage(base64, { cropRatio: 0.85, maxWidth: 1200, maxHeight: 1200, enhanceContrast: true });

/** 간판용: 넓게 크롭, 대비 향상 */
export const processSignImage = (base64: string): Promise<string> =>
  processImage(base64, { cropRatio: 0.9, maxWidth: 1200, maxHeight: 1200, enhanceContrast: true });
