import React, { useState, useMemo } from 'react';
import { PRODUCTS } from '../../constants';

interface ManualAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: { productId: string; quantity: number }) => void;
}

export const ManualAddModal: React.FC<ManualAddModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const sortedProducts = useMemo(
    () => [...PRODUCTS].sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );
  const [selectedId, setSelectedId] = useState(sortedProducts[0]?.id || '');
  const [qty, setQty] = useState(1);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sortedProducts;
    return sortedProducts.filter(
      p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
    );
  }, [sortedProducts, searchTerm]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!selectedId) return;
    onAdd({ productId: selectedId, quantity: Math.max(1, qty) });
    setSearchTerm('');
    setQty(1);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/35 backdrop-blur-sm flex items-center justify-center z-50 p-4 no-print"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white p-6 rounded-2xl max-w-2xl w-full shadow-2xl border border-gray-100"
      >
        <h3 className="text-lg font-bold mb-4 text-ecto-dark">Добавить оборудование вручную</h3>

        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
          Поиск по названию или артикулу
        </label>
        <div className="mb-4">
          <input
            type="text"
            placeholder="Например: контактор, счетчик, антенна, ec01023..."
            className="w-full border border-gray-200 rounded-t-xl p-3 bg-gray-50 text-sm text-ecto-dark focus:outline-none focus:border-ecto-gold"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <div className="border-x border-b border-gray-200 rounded-b-xl max-h-60 overflow-y-auto bg-white custom-scrollbar">
            {filtered.length > 0 ? (
              filtered.map(p => (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedId(p.id);
                    setSearchTerm(`${p.name} (${p.id})`);
                  }}
                  className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-amber-50/50 transition-colors flex items-center justify-between gap-3 ${
                    selectedId === p.id ? 'bg-ecto-gold/15 font-bold text-ecto-dark' : 'text-ecto-dark'
                  }`}
                >
                  <span className="truncate">
                    {p.name} <span className="text-gray-400 font-normal">({p.id})</span>
                  </span>
                  <span className="text-xs font-bold text-ecto-gold whitespace-nowrap">
                    {p.price.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              ))
            ) : (
              <div className="px-4 py-4 text-sm text-gray-400 text-center">Товары не найдены</div>
            )}
          </div>
        </div>

        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
          Количество
        </label>
        <input
          type="number"
          min="1"
          className="w-full border border-gray-200 rounded-xl p-3 mb-6 bg-gray-50 text-ecto-dark focus:outline-none focus:border-ecto-gold"
          value={qty}
          onChange={e => setQty(parseInt(e.target.value, 10) || 1)}
        />

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              onClose();
            }}
            className="px-5 py-2.5 text-gray-500 hover:text-ecto-dark font-semibold transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2.5 bg-ecto-gold text-white font-bold rounded-xl hover:bg-[#e6aa00] transition-colors cursor-pointer"
          >
            Добавить в комплект
          </button>
        </div>
      </div>
    </div>
  );
};
