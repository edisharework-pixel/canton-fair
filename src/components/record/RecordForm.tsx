import { useState } from 'react';
import CategoryPicker from './CategoryPicker';
import StarRating from './StarRating';

interface RecordFormProps {
  data: {
    company: string;
    booth: string;
    contact: string;
    phone: string;
    email: string;
    wechat: string;
    website: string;
    catalogUrl: string;
    products: string;
    category: string;
    memo: string;
    rating: number;
  };
  onUpdate: (field: string, value: string | number) => void;
}

const inputClass =
  'w-full bg-bg-elevated border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/50';

const labelClass = 'text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1 flex items-center gap-1';

const AutoBadge = ({ value }: { value: string }) =>
  value ? (
    <span className="text-[9px] px-1 py-0.5 rounded bg-accent-green/20 text-accent-green normal-case tracking-normal">
      자동입력
    </span>
  ) : null;

const RecordForm = ({ data, onUpdate }: RecordFormProps) => {
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      {/* Company & Booth */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>회사명 <span className="text-accent-red">*</span> <AutoBadge value={data.company} /></label>
          <input
            className={`${inputClass} ${!data.company.trim() ? 'border-accent-red/50' : ''}`}
            placeholder="업체/공장명 (필수)"
            value={data.company}
            onChange={(e) => onUpdate('company', e.target.value)}
          />
        </div>
        <div>
          <label className={labelClass}>부스번호</label>
          <input
            className={inputClass}
            placeholder="1.1-A23"
            value={data.booth}
            onChange={(e) => onUpdate('booth', e.target.value)}
          />
        </div>
      </div>

      {/* Contact info */}
      <div>
        <label className={labelClass}>담당자</label>
        <input
          className={inputClass}
          placeholder="담당자 이름"
          value={data.contact}
          onChange={(e) => onUpdate('contact', e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>전화</label>
          <input
            className={inputClass}
            type="tel"
            placeholder="+86-..."
            value={data.phone}
            onChange={(e) => onUpdate('phone', e.target.value)}
          />
        </div>
        <div>
          <label className={labelClass}>위챗 <AutoBadge value={data.wechat} /></label>
          <input
            className={inputClass}
            placeholder="WeChat ID"
            value={data.wechat}
            onChange={(e) => onUpdate('wechat', e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>이메일</label>
        <input
          className={inputClass}
          type="email"
          placeholder="email@example.com"
          value={data.email}
          onChange={(e) => onUpdate('email', e.target.value)}
        />
      </div>

      <div>
        <label className={labelClass}>웹사이트</label>
        <input
          className={inputClass}
          type="url"
          placeholder="www.example.com"
          value={data.website}
          onChange={(e) => onUpdate('website', e.target.value)}
        />
      </div>

      {/* 카탈로그 링크 */}
      <div>
        <label className={labelClass}>카탈로그 링크 <AutoBadge value={data.catalogUrl} /></label>
        <div className="flex gap-2">
          <input
            className={`${inputClass} flex-1`}
            type="url"
            placeholder="QR 스캔으로 자동 입력됩니다"
            value={data.catalogUrl}
            onChange={(e) => onUpdate('catalogUrl', e.target.value)}
          />
          {data.catalogUrl && (
            <a
              href={data.catalogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 flex items-center justify-center w-10 h-10 rounded-lg bg-accent-blue/15 text-accent-blue active:bg-accent-blue/25 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          )}
        </div>
      </div>

      {/* Products - 리스트 형태 */}
      <ProductListEditor
        value={data.products}
        onChange={(val) => onUpdate('products', val)}
      />

      {/* Category */}
      <div>
        <label className={labelClass}>카테고리</label>
        <CategoryPicker value={data.category} onChange={(v) => onUpdate('category', v)} />
      </div>

      {/* Rating */}
      <div>
        <label className={labelClass}>관심도</label>
        <StarRating value={data.rating} onChange={(v) => onUpdate('rating', v)} />
      </div>

      {/* Memo */}
      <div>
        <label className={labelClass}>메모</label>
        <textarea
          className={`${inputClass} min-h-[80px] resize-none`}
          placeholder="MOQ, 단가, 거래조건 등 자유롭게 메모하세요"
          value={data.memo}
          onChange={(e) => onUpdate('memo', e.target.value)}
        />
      </div>
    </div>
  );
};

/** 제품명 리스트 편집기 */
const ProductListEditor = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) => {
  const [newItem, setNewItem] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  // 쉼표로 구분된 제품 목록
  const items = value ? value.split(',').map((s) => s.trim()).filter(Boolean) : [];

  const save = (newItems: string[]) => {
    onChange(newItems.join(', '));
  };

  const addItem = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    save([...items, trimmed]);
    setNewItem('');
  };

  const removeItem = (idx: number) => {
    save(items.filter((_, i) => i !== idx));
  };

  const startEdit = (idx: number) => {
    setEditingIdx(idx);
    setEditingText(items[idx]);
  };

  const saveEdit = () => {
    if (editingIdx === null) return;
    const trimmed = editingText.trim();
    if (trimmed) {
      const newItems = [...items];
      newItems[editingIdx] = trimmed;
      save(newItems);
    }
    setEditingIdx(null);
    setEditingText('');
  };

  return (
    <div>
      <label className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1 block">
        취급 제품
      </label>

      {/* 제품 목록 */}
      {items.length > 0 && (
        <div className="flex flex-col gap-1.5 mb-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              {editingIdx === idx ? (
                <>
                  <input
                    className="flex-1 bg-bg-elevated border border-accent-gold/40 rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none"
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); }}
                    autoFocus
                  />
                  <button
                    onClick={saveEdit}
                    className="text-[11px] font-bold text-accent-gold px-2 py-1.5 bg-accent-gold/10 rounded-lg"
                  >
                    확인
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary">
                    {item}
                  </span>
                  <button
                    onClick={() => startEdit(idx)}
                    className="text-[11px] font-bold text-text-secondary px-2 py-1.5 bg-bg-overlay rounded-lg active:bg-bg-elevated"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => removeItem(idx)}
                    className="text-[11px] font-bold text-accent-red px-2 py-1.5 bg-accent-red/10 rounded-lg active:bg-accent-red/20"
                  >
                    삭제
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 새 제품 추가 */}
      <div className="flex gap-2">
        <input
          className="flex-1 bg-bg-elevated border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40"
          placeholder="제품명 입력 후 추가"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') addItem(); }}
        />
        <button
          onClick={addItem}
          className="px-4 py-2.5 bg-accent-gold/10 border border-accent-gold/20 rounded-lg text-sm text-accent-gold font-bold active:bg-accent-gold/20"
        >
          추가
        </button>
      </div>
    </div>
  );
};

export default RecordForm;
