import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRecordStore } from '../stores/useRecordStore';
import CameraButton from '../components/capture/CameraButton';
import PhotoGrid from '../components/capture/PhotoGrid';
import VoiceRecorder from '../components/capture/VoiceRecorder';
import OcrIndicator from '../components/capture/OcrIndicator';
import RecordForm from '../components/record/RecordForm';
import { takePhoto, buildDisplayName, buildGalleryFilename, buildCardFilename } from '../services/camera';
import { saveFile, getPhotoPath, getVoiceClipPath, saveVoiceToPublic } from '../services/filesystem';
import { processOCR, mergeOCRResult, replaceWithOCRResult, getLastOCRError } from '../services/ocr';
import { deletePhoto as deletePhotoFromDB, renamePhoto } from '../services/database';
import { deleteFile, getPhotoPath as getPhotoFilePath } from '../services/filesystem';
import { decodeQR, extractWechatId } from '../services/qrcode';
import { identifyProduct } from '../services/imageNamer';
import { generateId } from '../utils/id';
import type { PhotoType } from '../utils/constants';
import type { PhotoRow } from '../services/database';

type Tab = 'camera' | 'voice' | 'info';

const CapturePage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<Tab>('camera');
  const [ocrStatus, setOcrStatus] = useState<'none' | 'processing' | 'done' | 'failed'>('none');
  const [saveError, setSaveError] = useState('');
  const [ocrMessage, setOcrMessage] = useState('');
  const [ocrError, setOcrError] = useState('');
  const [qrStatus, setQrStatus] = useState<'none' | 'processing' | 'done' | 'failed'>('none');
  const [qrMessage, setQrMessage] = useState('');
  const photoDataRef = useRef<Map<string, string>>(new Map());

  const buildOcrSummary = (result: Record<string, string>): string => {
    const found: string[] = [];
    if (result.company) found.push(`회사: ${result.company}`);
    if (result.name) found.push(`담당자: ${result.name}`);
    if (result.wechat) found.push(`위챗: ${result.wechat}`);
    if (result.phone || result.mobile) found.push(`전화: ${result.phone || result.mobile}`);
    if (result.email) found.push(`이메일: ${result.email}`);
    if (result.booth) found.push(`부스: ${result.booth}`);
    if (found.length === 0) return '추출된 정보 없음';
    return found.join('\n');
  };

  const {
    currentRecord,
    loadRecord,
    createNewRecord,
    updateCurrentRecord,
    addPhotoToRecord,
    updatePhotoOCR,
    addVoiceClipToRecord,
    removeVoiceClip,
    saveAndClose,
  } = useRecordStore();

  useEffect(() => {
    if (id) {
      loadRecord(id);
    } else {
      createNewRecord();
    }
  }, [id, loadRecord, createNewRecord]);

  if (!currentRecord) {
    return (
      <div className="min-h-screen bg-bg-primary safe-area-bottom">
        <div className="header-spacer" />
        <div className="px-5 pt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="skeleton h-4 w-12 rounded" />
            <div className="skeleton h-10 w-20 rounded-xl" />
          </div>
          <div className="skeleton h-12 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3">
            <div className="skeleton h-[130px] rounded-2xl" />
            <div className="skeleton h-[130px] rounded-2xl" />
            <div className="skeleton h-[130px] rounded-2xl" />
            <div className="skeleton h-[130px] rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  const handleCapture = async (type: PhotoType) => {
    try {
      const result = await takePhoto(type);

      await saveFile(getPhotoPath(result.photoId), result.base64);
      photoDataRef.current.set(result.photoId, result.base64);

      // 같은 타입의 기존 사진 수 + 1 = 순번
      const sameTypeCount = currentRecord.photos.filter((p) => p.type === type).length + 1;
      const displayName = buildDisplayName(type, sameTypeCount);

      const photo: PhotoRow = {
        id: result.photoId,
        recordId: currentRecord.id,
        filename: displayName,
        type,
        ocrStatus: 'none',
        ocrResult: '',
        createdAt: new Date().toISOString(),
      };

      await addPhotoToRecord(currentRecord.id, photo);

      // 제품 사진이면 AI로 제품명 추출 → 갤러리 파일명 + 앱 표시명 업데이트
      if (type === 'product') {
        identifyProduct(result.base64).then(async (productName) => {
          if (productName) {
            // 갤러리 저장 파일명: 회사명_대표태그_순번
            const galleryName = buildGalleryFilename(
              currentRecord.company,
              productName,
              sameTypeCount,
            );
            await renamePhoto(result.photoId, galleryName);
            useRecordStore.setState((state) => {
              if (!state.currentRecord) return state;
              return {
                currentRecord: {
                  ...state.currentRecord,
                  photos: state.currentRecord.photos.map((p) =>
                    p.id === result.photoId ? { ...p, filename: galleryName } : p
                  ),
                },
              };
            });
          }
        });
      }

      // 카탈로그 QR 코드 분석
      if (type === 'catalog_qr') {
        setQrStatus('processing');
        setQrMessage('카탈로그 QR 분석 중...');

        const qrData = await decodeQR(result.base64);
        if (qrData) {
          await updateCurrentRecord({ catalogUrl: qrData });
          await updatePhotoOCR(result.photoId, 'done', qrData);
          setQrStatus('done');
          setQrMessage(`카탈로그 링크 저장 완료`);
          setTimeout(() => setActiveTab('info'), 1500);
        } else {
          await updatePhotoOCR(result.photoId, 'failed');
          setQrStatus('failed');
          setQrMessage('QR 코드를 인식하지 못했습니다. 다시 촬영해주세요.');
        }
        setTimeout(() => setQrStatus('none'), 4000);
      }

      // 위챗 QR 코드 분석
      if (type === 'wechat_qr') {
        setQrStatus('processing');
        setQrMessage('QR 코드 분석 중...');

        const qrData = await decodeQR(result.base64);
        if (qrData) {
          const wechatId = extractWechatId(qrData);
          await updateCurrentRecord({ wechat: wechatId });
          await updatePhotoOCR(result.photoId, 'done', qrData);
          setQrStatus('done');
          setQrMessage(`위챗: ${wechatId}`);
          setTimeout(() => setActiveTab('info'), 1500);
        } else {
          await updatePhotoOCR(result.photoId, 'failed');
          setQrStatus('failed');
          setQrMessage('QR 코드를 인식하지 못했습니다. 다시 촬영해주세요.');
        }
        setTimeout(() => setQrStatus('none'), 4000);
      }

      // Trigger OCR for sign/card
      // 명함: 첫 번째는 merge, 두 번째부터는 replace (기존 정보를 메모에 백업)
      const existingCardCount = currentRecord.photos.filter((p) => p.type === 'card' && p.id !== result.photoId).length;
      const shouldOCR = type === 'sign' || type === 'card';
      const isFirstCard = type === 'card' && existingCardCount === 0;

      if (shouldOCR) {
        setOcrStatus('processing');
        setOcrError('');
        setOcrMessage('');
        await updatePhotoOCR(result.photoId, 'processing');

        const ocrResult = await processOCR(result.base64, type);
        if (ocrResult) {
          await updatePhotoOCR(result.photoId, 'done', JSON.stringify(ocrResult));

          const currentFields = {
            company: currentRecord.company,
            booth: currentRecord.booth,
            contact: currentRecord.contact,
            phone: currentRecord.phone,
            email: currentRecord.email,
            wechat: currentRecord.wechat,
            website: currentRecord.website,
            products: currentRecord.products,
            address: currentRecord.address,
            memo: currentRecord.memo,
          };

          // 명함이면 QR코드도 동시에 디코딩하여 위챗 ID 추출
          if (type === 'card' && !ocrResult.wechat) {
            try {
              const qrData = await decodeQR(result.base64);
              if (qrData) {
                const wechatId = extractWechatId(qrData);
                if (wechatId) {
                  ocrResult.wechat = wechatId;
                }
              }
            } catch {
              // QR 디코딩 실패해도 OCR 결과는 유지
            }
          }

          // 첫 번째 명함: 빈 필드만 채우기 / 추가 명함: 기존 정보 백업 후 덮어쓰기
          const merged = (type === 'card' && !isFirstCard)
            ? replaceWithOCRResult(currentFields, ocrResult)
            : mergeOCRResult(currentFields, ocrResult);
          await updateCurrentRecord(merged);
          setOcrStatus('done');
          setOcrMessage(buildOcrSummary(ocrResult));

          // 명함이면 회사정보로 파일명 업데이트
          if (type === 'card') {
            const cardName = buildCardFilename(
              ocrResult.company || currentRecord.company,
              ocrResult.name || '',
            );
            await renamePhoto(result.photoId, cardName);
            useRecordStore.setState((state) => {
              if (!state.currentRecord) return state;
              return {
                currentRecord: {
                  ...state.currentRecord,
                  photos: state.currentRecord.photos.map((p) =>
                    p.id === result.photoId ? { ...p, filename: cardName } : p
                  ),
                },
              };
            });
          }

          setTimeout(() => setActiveTab('info'), 1200);
        } else {
          await updatePhotoOCR(result.photoId, 'failed');
          setOcrStatus('failed');
          setOcrError(getLastOCRError());
          setOcrMessage('');
        }
      }
    } catch (err) {
      console.warn('촬영 실패:', err);
    }
  };

  const handleVoiceRecord = async (base64: string, duration: number) => {
    const clipId = generateId();
    await saveFile(getVoiceClipPath(clipId), base64);

    // 외부 오디오 폴더에도 저장
    await saveVoiceToPublic(clipId, base64, currentRecord.company);

    await addVoiceClipToRecord(currentRecord.id, {
      id: clipId,
      recordId: currentRecord.id,
      filename: `${clipId}.webm`,
      duration,
      transcript: '',
      createdAt: new Date().toISOString(),
    });
  };

  const handleSave = async () => {
    if (!currentRecord.company.trim()) {
      setSaveError('회사명을 입력해주세요');
      setActiveTab('info');
      return;
    }
    setSaveError('');
    await saveAndClose();
    navigate('/');
  };

  const handleCancel = () => {
    navigate('/');
  };

  const handleFieldUpdate = (field: string, value: string | number) => {
    updateCurrentRecord({ [field]: value });
  };

  const handleDeletePhoto = async (photoId: string) => {
    await deletePhotoFromDB(photoId);
    await deleteFile(getPhotoFilePath(photoId));
    useRecordStore.setState((state) => {
      if (!state.currentRecord) return state;
      return {
        currentRecord: {
          ...state.currentRecord,
          photos: state.currentRecord.photos.filter((p) => p.id !== photoId),
        },
      };
    });
  };

  const handleRenamePhoto = async (photoId: string, newName: string) => {
    await renamePhoto(photoId, newName);
    useRecordStore.setState((state) => {
      if (!state.currentRecord) return state;
      return {
        currentRecord: {
          ...state.currentRecord,
          photos: state.currentRecord.photos.map((p) =>
            p.id === photoId ? { ...p, filename: newName } : p
          ),
        },
      };
    });
  };

  const photoCountByType = (type: string) =>
    currentRecord.photos.filter((p) => p.type === type).length;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'camera', label: '촬영' },
    { key: 'voice', label: '녹음' },
    { key: 'info', label: '기업정보' },
  ];

  const tabIcons: Record<Tab, React.ReactNode> = {
    camera: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
    ),
    voice: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </svg>
    ),
    info: (
      <img src="/icons/bizinfo.png" alt="기업정보" className="w-5 h-5 object-contain" />
    ),
  };

  return (
    <div className="min-h-screen bg-bg-primary safe-area-bottom">
      {/* 상단 여백 */}
      <div className="header-spacer" />

      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-bg-primary/95 backdrop-blur-xl px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <button onClick={handleCancel} className="flex items-center gap-1 text-text-secondary text-sm active:opacity-70 transition-opacity">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            취소
          </button>
          <span className="text-xs text-text-muted font-mono">
            {currentRecord.date} {currentRecord.time}
          </span>
          <button
            onClick={handleSave}
            className="bg-accent-blue text-white text-sm font-bold px-6 py-3 rounded-xl active:opacity-80 shadow-lg shadow-accent-blue/25 transition-all flex items-center gap-2"
          >
            <img src="/icons/save.png" alt="저장" className="w-8 h-8 object-contain" />
            저장
          </button>
        </div>
      </header>

      {/* Save error */}
      {saveError && (
        <div className="mx-5 mt-3 px-4 py-3 rounded-xl bg-accent-red/10 border border-accent-red/20 flex items-center gap-2">
          <span>⚠️</span>
          <span className="text-accent-red text-sm font-semibold">{saveError}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex mx-5 mt-3 bg-bg-surface border border-border rounded-2xl p-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === tab.key
                ? 'text-bg-primary bg-accent-gold shadow-lg shadow-accent-gold/20'
                : 'text-text-muted active:text-text-secondary'
            }`}
          >
            {tabIcons[tab.key]}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'camera' && (
        <div className="pb-8">
          {/* Camera buttons */}
          <div className="grid grid-cols-2 gap-3 p-5">
            <CameraButton type="product" onCapture={handleCapture} count={photoCountByType('product')} />
            <CameraButton type="sign" onCapture={handleCapture} count={photoCountByType('sign')} />
            <CameraButton type="card" onCapture={handleCapture} count={photoCountByType('card')} />
            <CameraButton type="catalog" onCapture={handleCapture} count={photoCountByType('catalog')} />
          </div>

          {/* QR 스캔 버튼들 */}
          <div className="px-5 pb-4 flex flex-col gap-3">
            {/* 위챗 QR */}
            <button
              type="button"
              onClick={() => handleCapture('wechat_qr')}
              className="w-full flex items-center gap-4 bg-[#07c160]/8 border border-[#07c160]/20 rounded-2xl px-5 py-4 active:bg-[#07c160]/12 active:scale-[0.98] transition-all card-glow"
            >
              <div className="w-11 h-11 rounded-xl bg-[#07c160]/15 flex items-center justify-center shrink-0">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#07c160" strokeWidth="1.8">
                  <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="3" height="3" /><rect x="18" y="18" width="3" height="3" />
                </svg>
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-[#07c160]">위챗 QR 스캔</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#07c160" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
            </button>

            {/* 카탈로그 QR */}
            <button
              type="button"
              onClick={() => handleCapture('catalog_qr')}
              className="w-full flex items-center gap-4 bg-accent-blue/8 border border-accent-blue/15 rounded-2xl px-5 py-4 active:bg-accent-blue/12 active:scale-[0.98] transition-all card-glow"
            >
              <div className="w-11 h-11 rounded-xl bg-accent-blue/15 flex items-center justify-center shrink-0">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-accent-blue">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-accent-blue">카탈로그 QR 스캔</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-blue"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>

          {/* QR 스캔 상태 메시지 */}
          {qrStatus !== 'none' && (
            <div className={`mx-5 mb-3 px-4 py-3 rounded-xl flex items-center gap-2.5 ${
              qrStatus === 'processing' ? 'bg-accent-blue/10 border border-accent-blue/20' :
              qrStatus === 'done' ? 'bg-[#07c160]/10 border border-[#07c160]/20' :
              'bg-accent-red/10 border border-accent-red/20'
            }`}>
              {qrStatus === 'processing' && (
                <div className="w-4 h-4 border-2 border-accent-blue border-t-transparent rounded-full animate-spin shrink-0" />
              )}
              <p className={`text-xs font-semibold ${
                qrStatus === 'processing' ? 'text-accent-blue' :
                qrStatus === 'done' ? 'text-[#07c160]' :
                'text-accent-red'
              }`}>
                {qrMessage}
              </p>
            </div>
          )}

          {/* OCR indicator */}
          <OcrIndicator status={ocrStatus} />

          {/* OCR error detail */}
          {ocrError && ocrStatus === 'failed' && (
            <div className="mx-5 mb-2 px-4 py-3 rounded-xl bg-accent-red/10 border border-accent-red/20">
              <p className="text-xs text-accent-red font-semibold mb-1">OCR 실패 원인:</p>
              <p className="text-xs text-text-secondary break-all">{ocrError}</p>
            </div>
          )}

          {/* OCR success summary */}
          {ocrMessage && ocrStatus === 'done' && (
            <div className="mx-5 mb-2 px-4 py-3 rounded-xl bg-accent-green/10 border border-accent-green/20">
              <p className="text-xs text-accent-green font-semibold mb-1.5">자동 추출 완료:</p>
              <p className="text-xs text-text-primary whitespace-pre-line leading-relaxed">{ocrMessage}</p>
            </div>
          )}

          {/* Photo grid */}
          <PhotoGrid
            photos={currentRecord.photos}
            photoData={photoDataRef.current}
            onDelete={handleDeletePhoto}
            onRename={handleRenamePhoto}
          />
        </div>
      )}

      {activeTab === 'voice' && (
        <VoiceRecorder
          clips={currentRecord.voiceClips}
          onRecord={handleVoiceRecord}
          onDelete={(clipId) => removeVoiceClip(clipId)}
        />
      )}

      {activeTab === 'info' && (
        <RecordForm data={currentRecord} onUpdate={handleFieldUpdate} />
      )}
    </div>
  );
};

export default CapturePage;
