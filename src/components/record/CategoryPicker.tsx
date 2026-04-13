import { CATEGORIES } from '../../utils/constants';

interface CategoryPickerProps {
  value: string;
  onChange: (category: string) => void;
}

const CategoryPicker = ({ value, onChange }: CategoryPickerProps) => {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {CATEGORIES.map((cat) => (
        <button
          key={cat}
          type="button"
          onClick={() => onChange(value === cat ? '' : cat)}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
            value === cat
              ? 'bg-accent-gold text-bg-primary'
              : 'bg-bg-elevated text-text-secondary'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
};

export default CategoryPicker;
