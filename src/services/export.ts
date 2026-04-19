import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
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

/** 상세 내역 포함 CSV (태그, 카탈로그URL, 주소, 음성클립수 등 전체 필드) */
export const exportDetailCSV = (records: FullRecord[]): string => {
  const headers = [
    '날짜', '시간', '회사명', '부스번호', '담당자', '전화',
    '이메일', '위챗', '웹사이트', '주소', '제품', '카테고리',
    '메모', '별점', '태그', '카탈로그URL', '사진수', '음성수',
    '사진파일명', '생성일', '수정일',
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
    escapeCSV(r.tags ?? ''),
    escapeCSV(r.catalogUrl ?? ''),
    String(r.photos.length),
    String(r.voiceClips.length),
    escapeCSV(r.photos.map((p) => p.filename).join('; ')),
    r.createdAt,
    r.updatedAt,
  ]);

  return BOM + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
};

/** 상세 내역 포함 PDF (각 기록마다 전체 필드를 카드 형태로 출력) */
export const exportDetailPDF = (records: FullRecord[]): void => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  // 제목
  doc.setFontSize(18);
  doc.text('Canton Sourcer - Detail Report', pageWidth / 2, margin + 6, { align: 'center' });
  doc.setFontSize(9);
  doc.text(`Export: ${new Date().toLocaleDateString('ko-KR')} | Total: ${sorted.length}`, pageWidth / 2, margin + 12, { align: 'center' });

  let y = margin + 20;

  const addField = (label: string, value: string) => {
    if (!value) return;
    if (y + 10 > pageHeight - margin) {
      doc.addPage();
      y = margin + 10;
    }
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(label, margin, y);
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    // 긴 텍스트 줄바꿈
    const lines = doc.splitTextToSize(value, contentWidth);
    doc.text(lines, margin, y + 4);
    y += 4 + lines.length * 4 + 2;
  };

  sorted.forEach((r, idx) => {
    if (idx > 0) {
      if (y + 60 > pageHeight - margin) {
        doc.addPage();
        y = margin + 10;
      } else {
        // 구분선
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, y, pageWidth - margin, y);
        y += 6;
      }
    }

    // 회사명 (굵게)
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(r.company || 'No Name', margin, y);
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`${r.date} ${r.time}  |  Rating: ${'*'.repeat(r.rating)}`, margin, y + 5);
    y += 12;

    addField('Booth', r.booth);
    addField('Contact', r.contact);
    addField('Phone', r.phone);
    addField('Email', r.email);
    addField('WeChat', r.wechat);
    addField('Website', r.website);
    addField('Address', r.address);
    addField('Products', r.products);
    addField('Category', r.category);
    addField('Tags', r.tags ?? '');
    addField('Catalog URL', r.catalogUrl ?? '');
    addField('Memo', r.memo);
    addField('Photos', r.photos.map((p) => p.filename).join(', '));
    addField('Voice Clips', r.voiceClips.length > 0 ? `${r.voiceClips.length} clips` : '');

    y += 4;
  });

  const today = new Date().toISOString().slice(0, 10);
  savePdfFile(doc, `canton-sourcer-detail-${today}.pdf`);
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

  const today = new Date().toISOString().slice(0, 10);
  const filename = `canton-sourcer-${today}.pdf`;
  savePdfFile(doc, filename);
};

// 파일 다운로드 — 네이티브(Android)와 웹 모두 지원
export const downloadFileWeb = async (
  content: string,
  filename: string,
  mimeType: string,
): Promise<void> => {
  const { Capacitor } = await import('@capacitor/core');

  if (Capacitor.isNativePlatform()) {
    try {
      const base64Content = btoa(unescape(encodeURIComponent(content)));
      const path = `export/${filename}`;
      await Filesystem.writeFile({
        path,
        data: base64Content,
        directory: Directory.Cache,
        recursive: true,
      });
      const uriResult = await Filesystem.getUri({ path, directory: Directory.Cache });
      await Share.share({
        title: filename,
        url: uriResult.uri,
        dialogTitle: '파일 저장/공유',
      });
    } catch {
      // 폴백: 웹 방식
      webDownload(content, filename, mimeType);
    }
  } else {
    webDownload(content, filename, mimeType);
  }
};

/** PDF 파일 저장 — 네이티브 + 웹 */
const savePdfFile = async (doc: jsPDF, filename: string): Promise<void> => {
  if (Capacitor.isNativePlatform()) {
    try {
      const base64 = doc.output('datauristring').split(',')[1];
      const path = `export/${filename}`;
      await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache, recursive: true });
      const uriResult = await Filesystem.getUri({ path, directory: Directory.Cache });
      await Share.share({ title: filename, url: uriResult.uri, dialogTitle: 'PDF 저장/공유' });
    } catch {
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  } else {
    const pdfBlob = doc.output('blob');
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};

const webDownload = (content: string, filename: string, mimeType: string): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
