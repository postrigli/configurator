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
      <div className="space-y-8">
        <div className={`flex justify-between items-center py-2 border-b border-gray-50 ${state.baseUnitId === 'ec01105' ? 'opacity-50' : ''}`}>
          <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
            Сколько всего зон/помещений нужно управлять по <span className="whitespace-nowrap">отдельности<Helper text="Общее количество помещений с раздельной регулировкой температуры. Несколько контуров в пределах одного помещения открываются вместе. Если в помещении одновременно используются радиаторы и теплый пол, отметьте это в следующем пункте." /></span>
            {state.baseUnitId === 'ec01105' && (
              <span className="block text-red-500 text-xs font-semibold mt-1">Не поддерживается со Start v.1.0</span>
            )}
          </label>
          <div className="flex-shrink-0">
            <Counter 
              value={state.baseUnitId === 'ec01105' ? 0 : state.zones} 
              onChange={(v) => state.baseUnitId !== 'ec01105' ? onUpdate({ zones: v }) : false} 
            />
          </div>
        </div>
        <div className={`flex justify-between items-center py-2 border-b border-gray-50 ${state.baseUnitId === 'ec01105' ? 'opacity-50' : ''}`}>
          <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
            Сколько из этих зон имеют одновременно:<br/>и теплый пол и <span className="whitespace-nowrap">радиаторы<Helper text="В этом пункте укажите количество помещений в которых есть два разных источника тепла: радиаторы и теплый пол." /></span>
            {state.baseUnitId === 'ec01105' && (
              <span className="block text-red-500 text-xs font-semibold mt-1">Не поддерживается со Start v.1.0</span>
            )}
          </label>
          <div className="flex-shrink-0">
            <Counter 
              value={state.baseUnitId === 'ec01105' ? 0 : state.zonesWithTwoSources} 
              onChange={(v) => state.baseUnitId !== 'ec01105' ? onUpdate({ zonesWithTwoSources: v }) : false} 
              max={state.zones} 
            />
          </div>
        </div>
        <div className={`flex justify-between items-center py-2 border-b border-gray-50 ${state.baseUnitId === 'ec01105' ? 'opacity-50' : ''}`}>
          <label className="text-sm md:text-base font-medium text-ecto-dark max-w-[70%]">
            Добавить сервоприводы<br/>для коллектора/<span className="whitespace-nowrap">гребёнки<Helper text="Этот пункт добавляет в список товаров стандартные сервоприводы для коллектора: нормально-закрытые, 230В, резьба M30x1.5." /></span>
            {state.baseUnitId === 'ec01105' && (
              <span className="block text-red-500 text-xs font-semibold mt-1">Не поддерживается со Start v.1.0</span>
            )}
          </label>
          <div className="flex-shrink-0">
            <Counter 
              value={state.baseUnitId === 'ec01105' ? 0 : state.manifoldServos} 
              onChange={(v) => state.baseUnitId !== 'ec01105' && onUpdate({ manifoldServos: v })} 
              max={64} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};
