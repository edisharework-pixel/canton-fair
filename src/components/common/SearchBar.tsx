interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchBar = ({ value, onChange, placeholder = '검색...' }: SearchBarProps) => {
  return (
    <div className="relative px-4 py-2">
      <span className="absolute left-7 top-1/2 -translate-y-1/2 text-text-muted text-sm">
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-bg-surface border border-border rounded-full pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/50"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-7 top-1/2 -translate-y-1/2 text-text-muted text-sm"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default SearchBar;
