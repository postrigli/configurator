import React from 'react';
import { AppState } from '../types';
import { Counter } from './ui/Counter';
import { Helper } from './ui/Helper';
import zoningIcon from '../assets/icons/zoning.png';

interface ZoningProps {
  state: AppState;
  onUpdate: (updates: Partial<AppState>) => boolean | void;
}

export const Zoning: React.FC<ZoningProps> = ({ state, onUpdate }) => {
  const isStart = state.baseUnitId === 'ec01105';
  const zonesCount = isStart ? 0 : state.zones;

  const handleZonesChange = (v: number) => {
    if (isStart) return false;
    const updates: Partial<AppState> = { zones: v };
    if (state.zonesWithTwoSources > v) updates.zonesWithTwoSources = v;
    if (v === 0 && state.manifoldServos > 0) updates.manifoldServos = 0;
    return onUpdate(updates);
  };

  return (
    <div className="bg-white rounded-2xl p-4 md:p-8 shadow-sm border border-gray-100 mb-8">
      <div className="flex items-center gap-2.5 sm:gap-3.5 mb-6">
        <img
          src={zoningIcon}
          alt=""
          className="w-9 h-9 sm:w-11 sm:h-11 object-contain flex-shrink-0"
        />
        <h3 className="text-lg sm:text-xl font-bold uppercase text-ecto-dark leading-tight">Управление зонами</h3>
      </div>

      <div className="space-y-6">
        <div className={`flex justify-between items-center py-2 ${isStart ? 'opacity-50' : ''}`}>
          <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
            Комнаты (зоны) с отдельной <span className="whitespace-nowrap">температурой<Helper text="Общее количество помещений с раздельной регулировкой температуры. Несколько контуров в пределах одного помещения открываются вместе." /></span>
            <span className="block text-xs md:text-sm font-normal text-ecto-lightgray mt-0.5">
              (Оставьте 0, если регулировка температуры по отдельным комнатам не нужна)
            </span>
            {isStart && (
              <span className="block text-red-500 text-xs font-semibold mt-1">Не поддерживается со Start v.1.0</span>
            )}
          </label>
          <div className="flex-shrink-0">
            <Counter
              value={zonesCount}
              onChange={handleZonesChange}
            />
          </div>
        </div>

        {!isStart && zonesCount > 0 && (
          <div className="pl-4 border-l-2 border-gray-100 space-y-5">
            <div className="flex justify-between items-center py-1">
              <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
                Сколько из них имеют 2 источника <span className="whitespace-nowrap">тепла<Helper text="Для помещений с двумя независимыми контурами (например, радиаторы и тёплый пол) система выделит 2 отдельных канала управления." /></span>
                <span className="block text-xs md:text-sm font-normal text-ecto-lightgray mt-0.5">
                  (например: радиаторы + тёплый пол одновременно)
                </span>
              </label>
              <div className="flex-shrink-0">
                <Counter
                  value={state.zonesWithTwoSources}
                  onChange={(v) => onUpdate({ zonesWithTwoSources: v })}
                  max={state.zones}
                />
              </div>
            </div>

            <div className="flex justify-between items-center py-1">
              <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
                Добавить сервоприводы на <span className="whitespace-nowrap">гребёнку<Helper text="Добавляет в комплект стандартные сервоприводы для коллектора: нормально-закрытые, 230 В, резьба M30×1.5." /></span>
                <span className="block text-xs md:text-sm font-normal text-ecto-lightgray mt-0.5">
                  (опционально, по числу петель на коллекторе)
                </span>
              </label>
              <div className="flex-shrink-0">
                <Counter
                  value={state.manifoldServos}
                  onChange={(v) => onUpdate({ manifoldServos: v })}
                  max={64}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
