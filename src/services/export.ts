import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { jsPDF } from 'jspdf';
import type { FullRecord } from './database';

const BOM = '\uFEFF';

const escapeCSV = (val: string): string => {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
};

export const exportCSV = (records: FullRecord[]): string => {
  const headers = [
    '날짜', '시간', '회사명', '부스번호', '담당자', '전화',
    '이메일', '위챗', '웹사이트', '주소', '제품', '카테고리',
    '메모', '별점', '사진수', '음성수',
  ];

  const rows = records.map((r) => [
    r.date,
    r.time,
    escapeCSV(r.company),
    escapeCSV(r.booth),
    escapeCSV(r.contact),
    escapeCSV(r.phone),
    escapeCSV(r.email),
    escapeCSV(r.wechat),
    escapeCSV(r.website),
    escapeCSV(r.address),
    escapeCSV(r.products),
    escapeCSV(r.category),
    escapeCSV(r.memo),
    String(r.rating),
    String(r.photos.length),
    String(r.voiceClips.length),
  ]);

  return BOM + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
};

export const exportJSON = (records: FullRecord[]): string => {
  return JSON.stringify(records, null, 2);
};

export const shareFile = async (
  content: string,
  filename: string,
  _mimeType: string,
): Promise<void> => {
  // Write to temp file
  const path = `export/${filename}`;
  await Filesystem.writeFile({
    path,
    data: btoa(unescape(encodeURIComponent(content))),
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
    dialogTitle: '내보내기',
  });
};

// PDF 내보내기
export const exportPDF = (records: FullRecord[]): void => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;

  // 날짜별 정렬 (오름차순)
  const sorted = [...records].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.time.localeCompare(b.time);
  });

  // 제목
  doc.setFontSize(16);
  doc.text('Canton Sourcer - Sourcing Records', pageWidth / 2, margin + 5, {
    align: 'center',
  });
  doc.setFontSize(8);
  doc.text(
    `Export: ${new Date().toLocaleDateString('ko-KR')} | Total: ${sorted.length}`,
    pageWidth / 2,
    margin + 10,
    { align: 'center' },
  );

  // 표 설정
  const headers = [
    'Date', 'Time', 'Company', 'Booth', 'Contact',
    'Phone', 'Email', 'WeChat', 'Products', 'Category', 'Rating',
  ];
  // 각 열의 너비 (mm) - 합계가 pageWidth - margin*2 에 맞도록 조정
  const colWidths = [18, 14, 30, 16, 22, 22, 32, 22, 40, 28, 14];
  const rowHeight = 6;
  const headerY = margin + 16;
  let currentY = headerY;

  // 헤더 배경색
  const drawHeader = () => {
    doc.setFillColor(52, 73, 94);
    doc.rect(margin, currentY - 4, pageWidth - margin * 2, rowHeight, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);

    let xPos = margin + 1;
    headers.forEach((h, i) => {
      doc.text(h, xPos, currentY, { baseline: 'middle' });
      xPos += colWidths[i];
    });

    doc.setTextColor(0, 0, 0);
    currentY += rowHeight;
  };

  // 텍스트 잘라내기 (열 너비에 맞게)
  const truncate = (text: string, maxWidth: number): string => {
    if (!text) return '-';
    // 대략 1문자 = 1.8mm (7pt 기준)로 추정, 한글은 더 넓으므로 보수적으로 계산
    const maxChars = Math.floor(maxWidth / 1.8);
    if (text.length <= maxChars) return text;
    return text.substring(0, maxChars - 1) + '..';
  };

  // 별점 표시
  const ratingStr = (rating: number): string => {
    if (rating <= 0) return '-';
    return '*'.repeat(rating);
  };

  drawHeader();

  // 데이터 행
  sorted.forEach((r, idx) => {
    // 페이지 넘김 확인
    if (currentY + rowHeight > pageHeight - margin) {
      doc.addPage();
      currentY = margin + 5;
      drawHeader();
    }

    // 줄무늬 배경
    if (idx % 2 === 0) {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, currentY - 4, pageWidth - margin * 2, rowHeight, 'F');
    }

    const rowData = [
      r.date,
      r.time,
      r.company,
      r.booth,
      r.contact,
      r.phone,
      r.email,
      r.wechat,
      r.products,
      r.category,
      ratingStr(r.rating),
    ];

    doc.setFontSize(6.5);
    let xPos = margin + 1;
    rowData.forEach((val, i) => {
      doc.text(truncate(val, colWidths[i] - 2), xPos, currentY, {
        baseline: 'middle',
      });
      xPos += colWidths[i];
    });

    currentY += rowHeight;
  });

  // 하단 구분선
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, currentY - 2, pageWidth - margin, currentY - 2);

  // 파일 자동 다운로드 (downloadFileWeb 패턴)
  const today = new Date().toISOString().slice(0, 10);
  const filename = `canton-sourcer-${today}.pdf`;
  const pdfBlob = doc.output('blob');
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

// Web fallback for development
export const downloadFileWeb = (
  content: string,
  filename: string,
  mimeType: string,
): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
