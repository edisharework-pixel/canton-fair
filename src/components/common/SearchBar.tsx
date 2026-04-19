interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchBar = ({ value, onChange, placeholder = '검색...' }: SearchBarProps) => {
  return (
    <div className="relative w-full max-w-md mx-auto">
      <img
        src="/icons/search.png"
        alt="검색"
        className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 object-contain opacity-50"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-bg-elevated border-0 rounded-lg pl-10 pr-10 py-3 text-sm text-text-primary placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent-gold transition-all"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-sm w-6 h-6 flex items-center justify-center rounded-full bg-bg-overlay"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default SearchBar;
