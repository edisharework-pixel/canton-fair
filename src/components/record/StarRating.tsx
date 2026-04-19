import { useState } from 'react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md';
}

const StarRating = ({ value, onChange, readOnly = false, size = 'md' }: StarRatingProps) => {
  const starSize = size === 'sm' ? 'text-base' : 'text-2xl';
  const touchSize = size === 'sm' ? 'p-0.5' : 'p-2';
  const [bouncingStar, setBouncingStar] = useState<number | null>(null);

  const handleTap = (rating: number) => {
    if (readOnly || !onChange) return;
    const newValue = rating === value ? 0 : rating;
    onChange(newValue);
    setBouncingStar(rating);
    setTimeout(() => setBouncingStar(null), 400);
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => handleTap(star)}
          disabled={readOnly}
          className={`${touchSize} ${starSize} ${readOnly ? 'cursor-default' : 'cursor-pointer'} transition-transform ${
            bouncingStar === star ? 'star-bounce' : ''
          }`}
        >
          <span className={star <= value ? 'text-accent-gold-light' : 'text-text-muted/30'}>
            {star <= value ? '★' : '☆'}
          </span>
        </button>
      ))}
    </div>
  );
};

export default StarRating;
