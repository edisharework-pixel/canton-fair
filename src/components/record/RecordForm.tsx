import { useState, useRef } from 'react';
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
  'w-full bg-bg-elevated border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/50 focus:ring-2 focus:ring-accent-gold/15 transition-all duration-200';

const labelClass = 'text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1.5 flex items-center gap-1.5 transition-colors duration-200';

const AutoBadge = ({ value }: { value: string }) =>
  value ? (
    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-accent-green/15 text-accent-green normal-case tracking-normal border border-accent-green/20 animate-slide-up">
      자동입력
    </span>
  ) : null;

/**
 * 한글 입력 깨짐 방지 인풋
 * 로컬 상태로 입력을 관리하고, blur 또는 composition 완료 시 부모에 전달
 * 천지인, 나랏글, 2벌식 등 모든 한글 IME 지원
 */
const KoreanInput = ({
  value,
  onChange,
  className,
  placeholder,
  type,
  autoFocus,
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
  type?: string;
  autoFocus?: boolean;
}) => {
  const [localValue, setLocalValue] = useState(value);
  const isComposing = useRef(false);
  const isFocused = useRef(false);

  // 외부 value 변경 시 (OCR 자동입력 등) — 포커스 안 된 상태에서만 동기화
  if (!isFocused.current && value !== localValue) {
    setLocalValue(value);
  }

  return (
    <input
      type={type || 'text'}
      className={className}
      placeholder={placeholder}
      value={localValue}
      autoFocus={autoFocus}
      onFocus={() => { isFocused.current = true; }}
      onBlur={() => {
        isFocused.current = false;
        if (localValue !== value) onChange(localValue);
      }}
      onCompositionStart={() => { isComposing.current = true; }}
      onCompositionEnd={() => {
        isComposing.current = false;
        // 조합 끝나면 현재값 부모에 전달
        onChange(localValue);
      }}
      onChange={(e) => {
        const val = e.target.value;
        setLocalValue(val);
        // 조합 중이 아니면 바로 전달 (영문/숫자 입력)
        if (!isComposing.current) {
          onChange(val);
        }
      }}
    />
  );
};

/** 한글 입력 깨짐 방지 textarea */
const KoreanTextarea = ({
  value,
  onChange,
  className,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
}) => {
  const [localValue, setLocalValue] = useState(value);
  const isComposing = useRef(false);
  const isFocused = useRef(false);

  if (!isFocused.current && value !== localValue) {
    setLocalValue(value);
  }

  return (
    <textarea
      className={className}
      placeholder={placeholder}
      value={localValue}
      onFocus={() => { isFocused.current = true; }}
      onBlur={() => {
        isFocused.current = false;
        if (localValue !== value) onChange(localValue);
      }}
      onCompositionStart={() => { isComposing.current = true; }}
      onCompositionEnd={() => {
        isComposing.current = false;
        onChange(localValue);
      }}
      onChange={(e) => {
        const val = e.target.value;
        setLocalValue(val);
        if (!isComposing.current) {
          onChange(val);
        }
      }}
    />
  );
};

const RecordForm = ({ data, onUpdate }: RecordFormProps) => {
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      {/* Company & Booth */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>회사명 <span className="text-accent-red">*</span> <AutoBadge value={data.company} /></label>
          <KoreanInput
            className={`${inputClass} ${!data.company.trim() ? 'border-accent-red/50' : ''}`}
            placeholder="업체/공장명 (필수)"
            value={data.company}
            onChange={(val) => onUpdate('company', val)}
          />
        </div>
        <div>
          <label className={labelClass}>부스번호</label>
          <KoreanInput
            className={inputClass}
            placeholder="1.1-A23"
            value={data.booth}
            onChange={(val) => onUpdate('booth', val)}
          />
        </div>
      </div>

      {/* Contact info */}
      <div>
        <label className={labelClass}>담당자</label>
        <KoreanInput
          className={inputClass}
          placeholder="담당자 이름"
          value={data.contact}
          onChange={(val) => onUpdate('contact', val)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>전화</label>
          <KoreanInput
            className={inputClass}
            type="tel"
            placeholder="+86-..."
            value={data.phone}
            onChange={(val) => onUpdate('phone', val)}
          />
        </div>
        <div>
          <label className={labelClass}>위챗 <AutoBadge value={data.wechat} /></label>
          <KoreanInput
            className={inputClass}
            placeholder="WeChat ID"
            value={data.wechat}
            onChange={(val) => onUpdate('wechat', val)}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>이메일</label>
        <KoreanInput
          className={inputClass}
          type="email"
          placeholder="email@example.com"
          value={data.email}
          onChange={(val) => onUpdate('email', val)}
        />
      </div>

      <div>
        <label className={labelClass}>웹사이트</label>
        <KoreanInput
          className={inputClass}
          type="url"
          placeholder="www.example.com"
          value={data.website}
          onChange={(val) => onUpdate('website', val)}
        />
      </div>

      {/* 카탈로그 링크 */}
      <div>
        <label className={labelClass}>카탈로그 링크 <AutoBadge value={data.catalogUrl} /></label>
        <div className="flex gap-2">
          <KoreanInput
            className={`${inputClass} flex-1`}
            type="url"
            placeholder="QR 스캔으로 자동 입력됩니다"
            value={data.catalogUrl}
            onChange={(val) => onUpdate('catalogUrl', val)}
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
        <KoreanTextarea
          className={`${inputClass} min-h-[80px] resize-none`}
          placeholder="MOQ, 단가, 거래조건 등 자유롭게 메모하세요"
          value={data.memo}
          onChange={(val) => onUpdate('memo', val)}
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

      {items.length > 0 && (
        <div className="flex flex-col gap-1.5 mb-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              {editingIdx === idx ? (
                <>
                  <KoreanInput
                    className="flex-1 bg-bg-elevated border border-accent-gold/40 rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none"
                    value={editingText}
                    onChange={(val) => setEditingText(val)}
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

      <div className="flex gap-2">
        <KoreanInput
          className="flex-1 bg-bg-elevated border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40"
          placeholder="제품명 입력 후 추가"
          value={newItem}
          onChange={(val) => setNewItem(val)}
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
