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
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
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

  const selectedOption = options.find(o => o.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(o => o.value !== 'SEPARATOR' && o.label.toLowerCase().includes(q));
  }, [options, query]);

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
          <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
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
