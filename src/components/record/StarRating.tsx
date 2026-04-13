interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md';
}

const StarRating = ({ value, onChange, readOnly = false, size = 'md' }: StarRatingProps) => {
  const starSize = size === 'sm' ? 'text-base' : 'text-2xl';
  const touchSize = size === 'sm' ? 'p-0.5' : 'p-2';

  const handleTap = (rating: number) => {
    if (readOnly || !onChange) return;
    onChange(rating === value ? 0 : rating);
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => handleTap(star)}
          disabled={readOnly}
          className={`${touchSize} ${starSize} ${readOnly ? 'cursor-default' : 'cursor-pointer active:scale-110'} transition-transform`}
        >
          {star <= value ? '★' : '☆'}
        </button>
      ))}
    </div>
  );
};

export default StarRating;
