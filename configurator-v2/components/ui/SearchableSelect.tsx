import React, { useState, useRef, useEffect, useMemo } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  featuredOptions?: SelectOption[];
  featuredLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  featuredOptions,
  featuredLabel = 'Популярные',
  placeholder = 'Выберите...',
  searchPlaceholder = 'Поиск...',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const selectedOption =
    options.find(o => o.value === value) || featuredOptions?.find(o => o.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? options.filter(o => o.value !== 'SEPARATOR' && o.label.toLowerCase().includes(q))
      : options;
    const seen = new Set<string>();
    return list.filter(o => {
      if (o.value === 'SEPARATOR') return true;
      if (seen.has(o.value)) return false;
      seen.add(o.value);
      return true;
    });
  }, [options, query]);

  const showFeatured = !query.trim() && Boolean(featuredOptions && featuredOptions.length > 0);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white flex justify-between items-center text-left transition-all text-sm md:text-base ${
          disabled
            ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50'
            : isOpen
              ? 'border-ecto-gold ring-2 ring-ecto-gold/20'
              : 'border-gray-200 hover:border-ecto-gold/70 cursor-pointer'
        }`}
      >
        <span className={!selectedOption ? 'text-gray-400 font-normal truncate' : 'text-ecto-dark font-medium truncate'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && !disabled && (
        <div className="absolute top-full left-0 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden">
          {options.length > 6 && (
            <div className="p-2 border-b border-gray-100 bg-gray-50/70">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg text-ecto-dark focus:outline-none focus:border-ecto-gold"
              />
            </div>
          )}

          {showFeatured && (
            <div className="px-3 pt-2.5 pb-2.5 border-b border-gray-100 bg-amber-50/30">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                {featuredLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {featuredOptions!.map(option => {
                  const active = value === option.value;
                  return (
                    <button
                      key={`feat-${option.value}`}
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        setIsOpen(false);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[14px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-ecto-gold text-white border-ecto-gold shadow-xs'
                          : 'bg-white text-ecto-dark border-gray-200 hover:border-ecto-gold hover:bg-amber-50/60'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="max-h-[410px] overflow-y-auto custom-scrollbar py-1">
            {showFeatured && (
              <div className="px-3.5 pt-1.5 pb-1 text-xs font-bold uppercase tracking-wider text-gray-400">
                Все марки
              </div>
            )}
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-gray-400 text-center">Ничего не найдено</div>
            ) : (
              filteredOptions.map((option, idx) => {
                if (option.value === 'SEPARATOR') {
                  return <div key={`sep-${idx}`} className="h-px bg-gray-200 my-1.5 mx-3" />;
                }
                return (
                  <div
                    key={`${option.value}-${idx}`}
                    onClick={() => {
                      if (!option.disabled) {
                        onChange(option.value);
                        setIsOpen(false);
                      }
                    }}
                    className={`px-3.5 py-2 text-sm transition-colors ${
                      option.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:bg-amber-50/60'
                    } ${value === option.value ? 'bg-ecto-gold/15 text-ecto-dark font-bold' : 'text-ecto-dark'}`}
                  >
                    {option.label}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
