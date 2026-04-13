import jsQR from 'jsqr';

/**
 * base64 이미지에서 QR 코드를 디코딩한다
 */
export const decodeQR = (base64: string): Promise<string | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code) {
        resolve(code.data);
      } else {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = `data:image/jpeg;base64,${base64}`;
  });
};

/**
 * 위챗 QR 코드 URL에서 위챗 ID를 추출한다
 *
 * 위챗 QR 코드에는 보통 이런 형태의 URL이 들어있다:
 * - https://u.wechat.com/XXXXXX
 * - weixin://dl/business/?t=XXXXXX
 * - http://weixin.qq.com/r/XXXXXX
 *
 * 직접적인 위챗 ID 추출이 어려운 경우 URL 자체를 반환한다
 */
export const extractWechatId = (qrData: string): string => {
  if (!qrData) return '';

  // weixin://dl/business/?t=XXX 형태
  const bizMatch = qrData.match(/weixin:\/\/dl\/business\/\?t=([A-Za-z0-9_-]+)/);
  if (bizMatch) return qrData;

  // https://u.wechat.com/XXX 형태
  if (qrData.includes('u.wechat.com/')) return qrData;

  // http://weixin.qq.com/r/XXX 형태
  if (qrData.includes('weixin.qq.com/r/')) return qrData;

  // 일반 위챗 관련 URL
  if (qrData.includes('wechat') || qrData.includes('weixin')) return qrData;

  // QR에 위챗 ID가 직접 들어있는 경우 (짧은 문자열)
  if (qrData.length < 50 && /^[a-zA-Z0-9_-]+$/.test(qrData)) return qrData;

  // 그 외에도 QR 데이터 자체를 반환
  return qrData;
};
