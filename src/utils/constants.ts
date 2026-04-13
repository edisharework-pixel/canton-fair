export const CATEGORIES = [
  '전자기기',
  '생활용품',
  '주방용품',
  '건강/뷰티',
  '패션/잡화',
  '산업자재',
  '자동차용품',
  '펫용품',
  '식품',
  '기타',
] as const;

export type Category = (typeof CATEGORIES)[number] | '';

export const PHOTO_TYPES = ['product', 'sign', 'card', 'catalog', 'wechat_qr', 'catalog_qr'] as const;
export type PhotoType = (typeof PHOTO_TYPES)[number];

export const PHOTO_TYPE_LABELS: Record<PhotoType, string> = {
  product: '제품',
  sign: '간판',
  card: '명함',
  catalog: '카탈로그',
  wechat_qr: '위챗 QR',
  catalog_qr: '카탈로그 QR',
};

export const PHOTO_TYPE_ICONS: Record<PhotoType, string> = {
  product: '📦',
  sign: '🏢',
  card: '💳',
  catalog: '📋',
  wechat_qr: '💬',
  catalog_qr: '📎',
};

export const OCR_TIMEOUT = 25000;
export const IMAGE_QUALITY = 70;
export const IMAGE_MAX_WIDTH = 1200;
