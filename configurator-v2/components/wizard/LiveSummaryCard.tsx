import React, { useState } from 'react';
import { OPTIONAL_ITEMS } from '../../constants';
import { PlatformResolution } from '../../platformResolver';
import { useCartActions } from './useCartActions';

interface LiveSummaryCardProps {
  resolution: PlatformResolution;
  forceV40: boolean;
  currentStep: number;
  customOrderNumber: string;
  onUpdateOrderNumber: (val: string) => void;
  onOpenManualAdd: () => void;
  onRemoveManual: (productId: string) => void;
  onGoToResult: () => void;
}

export const LiveSummaryCard: React.FC<LiveSummaryCardProps> = ({
  resolution,
  forceV40,
  currentStep,
  customOrderNumber,
  onUpdateOrderNumber,
  onOpenManualAdd,
  onRemoveManual,
  onGoToResult,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { items, selectedUnitId, v40Reasons, canFitOnStart, appState } = {
    items: resolution.cartItems,
    ...resolution,
  };

  const {
    isGeneratingPDF,
    isGeneratingWiring,
    handleDownloadPDF,
    handleDownloadWiring,
    handleOrder,
    ReadyFileModal,
  } = useCartActions(items, appState, customOrderNumber);

  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalModules = items.reduce(
    (sum, item) => sum + (item.dinModules ? item.dinModules * item.quantity : 0),
    0,
  );
  const totalUnitsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const baseUnitItem = items.find(i => i.id === selectedUnitId);
  const isStart = selectedUnitId === 'ec01105';

  const unitLabel = isStart
    ? 'ectoControl Start v.1.0'
    : `ectoControl v.4.0${baseUnitItem && baseUnitItem.quantity > 1 ? ` × ${baseUnitItem.quantity}` : ''}`;

  const renderItemsList = (maxHeightClass: string) => (
    <div className={`overflow-y-auto pr-1.5 space-y-2.5 custom-scrollbar ${maxHeightClass}`}>
      {items.map((item, idx) => (
        <div
          key={item.id + idx}
          className="flex items-start justify-between gap-2.5 text-xs border-b border-gray-100/80 pb-2.5 last:border-0"
        >
          <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
            {item.image ? (
              <img src={item.image} alt="" className="w-full h-full object-contain" />
            ) : (
              <span className="text-[9px] text-gray-300">Фото</span>
            )}
          </div>
          <div className="flex-grow min-w-0">
            <div className="font-semibold text-ecto-dark leading-snug">
              {item.name}
              {OPTIONAL_ITEMS.includes(item.id) && !item.isManual && (
                <span className="text-gray-400 font-normal italic ml-1">(рек.)</span>
              )}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-2">
              <span className="uppercase">{item.id}</span>
              <span>·</span>
              <span className="font-bold text-ecto-gold">
                {item.price.toLocaleString('ru-RU')} ₽
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-ecto-dark font-bold text-[11px] whitespace-nowrap">
              {item.quantity} шт
            </span>
            {item.isManual && (
              <button
                type="button"
                onClick={() => onRemoveManual(item.id)}
                className="text-red-400 hover:text-red-600 text-[11px] cursor-pointer"
                title="Удалить позицию"
              >
                Удалить
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* Десктопная панель живой мини-сметы */}
      <aside className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <h3 className="text-base font-bold text-ecto-dark">Комплект оборудования</h3>
            <input
              type="text"
              maxLength={5}
              value={customOrderNumber}
              onChange={e => onUpdateOrderNumber(e.target.value.replace(/\D/g, ''))}
              className="ml-2 w-12 bg-transparent border-none outline-none text-transparent focus:text-ecto-dark hover:text-ecto-dark/40 transition-colors text-xs font-normal"
              placeholder="№"
              title="Номер комплекта (для PDF)"
            />
          </div>
          <span className="text-xs text-gray-400 font-medium">{totalUnitsCount} ед.</span>
        </div>

        {/* Плашка автоматически подобранного блока */}
        <div
          className={`rounded-xl p-3 mb-4 border transition-all ${
            isStart
              ? 'bg-emerald-50/60 border-emerald-200/80'
              : 'bg-amber-50/60 border-amber-200/80'
          }`}
        >
          <div className="flex items-center gap-3">
            <img
              src={isStart ? '/download/images_resized/ec01105.jpg' : '/download/images_resized/ec01v40.jpg'}
              alt={unitLabel}
              className="w-11 h-11 object-contain rounded-lg bg-white p-1 border border-white shadow-xs flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                {forceV40 && canFitOnStart ? 'Выбран с запасом' : 'Автоподбор системы'}
              </div>
              <div className="text-sm font-bold text-ecto-dark truncate">{unitLabel}</div>
            </div>
          </div>
        </div>

        {/* Список оборудования */}
        {renderItemsList('max-h-[38vh]')}

        {/* Итого */}
        <div className="mt-4 pt-3.5 border-t border-gray-100">
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm text-gray-500 font-medium">Итого комплект:</span>
            <span className="text-2xl font-extrabold text-ecto-dark">
              {totalPrice.toLocaleString('ru-RU')} ₽
            </span>
          </div>
          {totalModules > 0 && (
            <div className="text-[11px] text-gray-400 mb-3.5">
              Места на DIN-рейке: ~{Math.ceil(totalModules)} мод.
            </div>
          )}

          <div className="space-y-2 no-print">
            <button
              type="button"
              onClick={onOpenManualAdd}
              className="w-full py-2 px-3 rounded-xl border border-gray-200 text-xs font-semibold text-ecto-dark hover:border-ecto-gold hover:text-ecto-gold transition-colors cursor-pointer"
            >
              + Добавить оборудование вручную
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="py-2 px-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-ecto-dark hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                {isGeneratingPDF ? 'PDF...' : 'Спецификация PDF'}
              </button>
              <button
                type="button"
                onClick={handleDownloadWiring}
                disabled={isGeneratingWiring}
                className="py-2 px-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-ecto-dark hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                {isGeneratingWiring ? 'Схема...' : 'Схема PDF'}
              </button>
            </div>

            {currentStep < 7 ? (
              <button
                type="button"
                onClick={onGoToResult}
                className="w-full py-2.5 px-4 rounded-xl bg-ecto-dark text-white text-xs sm:text-sm font-bold hover:bg-black transition-colors cursor-pointer"
              >
                К итоговому комплекту →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOrder}
                className="w-full py-3 px-4 rounded-xl bg-ecto-gold text-white text-sm font-bold hover:bg-[#e6aa00] shadow-md shadow-amber-100 transition-all cursor-pointer"
              >
                Заказать на сайте
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Мобильная фиксированная нижняя плашка мини-сметы */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-200 px-4 py-2.5 shadow-2xl no-print">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="text-left min-w-0 cursor-pointer"
          >
            <div className="text-[11px] font-semibold text-gray-500 flex items-center gap-1.5 truncate">
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  isStart ? 'bg-emerald-500' : 'bg-ecto-gold'
                }`}
              />
              <span className="truncate">{unitLabel}</span>
              <span className="text-ecto-blue underline ml-1 flex-shrink-0">Состав ({items.length})</span>
            </div>
            <div className="text-lg font-extrabold text-ecto-dark leading-tight">
              {totalPrice.toLocaleString('ru-RU')} ₽
            </div>
          </button>

          {currentStep < 7 ? (
            <button
              type="button"
              onClick={onGoToResult}
              className="px-4 py-2.5 rounded-xl bg-ecto-gold text-white text-xs font-bold whitespace-nowrap shadow-sm cursor-pointer"
            >
              Итог и PDF →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOrder}
              className="px-4 py-2.5 rounded-xl bg-ecto-gold text-white text-xs font-bold whitespace-nowrap shadow-sm cursor-pointer"
            >
              Заказать
            </button>
          )}
        </div>
      </div>

      {/* Мобильный выдвижной список комплекта */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end no-print"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white w-full rounded-t-3xl p-5 max-h-[82vh] flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-xs text-gray-400 font-semibold">{unitLabel}</div>
                <div className="text-base font-bold text-ecto-dark">
                  Текущий состав — {totalPrice.toLocaleString('ru-RU')} ₽
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold"
              >
                ✕
              </button>
            </div>

            {renderItemsList('max-h-[48vh]')}

            <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenManualAdd();
                }}
                className="py-2.5 px-3 rounded-xl border border-gray-200 text-xs font-semibold text-ecto-dark"
              >
                + Добавить товар
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onGoToResult();
                }}
                className="py-2.5 px-3 rounded-xl bg-ecto-gold text-white text-xs font-bold"
              >
                К комплекту и PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {ReadyFileModal}
    </>
  );
};
