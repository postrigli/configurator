import React from 'react';
import { WizardAnswers } from '../../platformResolver';
import { Counter } from '../ui/Counter';
import { Helper } from '../ui/Helper';
import zoningIcon from '../../assets/icons/zoning.png';

interface Step3ZoningProps {
  answers: WizardAnswers;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
}

export const Step3Zoning: React.FC<Step3ZoningProps> = ({ answers, onUpdate }) => {
  const hasZones = answers.zones > 0;

  const setZoningEnabled = (enabled: boolean) => {
    if (!enabled) {
      onUpdate({ zones: 0, zonesWithTwoSources: 0, manifoldServos: 0 });
    } else if (answers.zones === 0) {
      onUpdate({ zones: 3 });
    }
  };

  const handleZonesChange = (v: number) => {
    const patch: Partial<WizardAnswers> = { zones: v };
    if (answers.zonesWithTwoSources > v) patch.zonesWithTwoSources = v;
    if (v === 0) patch.manifoldServos = 0;
    return onUpdate(patch);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3.5">
        <img src={zoningIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Шаг 3 из 6</div>
          <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
            Как регулировать температуру в доме?
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Выберите единое управление по всему дому или индивидуальный климат в каждой комнате.
          </p>
        </div>
      </div>

      {/* Главный выбор */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setZoningEnabled(false)}
          className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
            !hasZones
              ? 'border-ecto-gold bg-amber-50/40 shadow-sm'
              : 'border-gray-100 bg-white hover:border-gray-200'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-bold text-base text-ecto-dark">Только котел (насосы)</span>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  !hasZones ? 'border-ecto-gold bg-ecto-gold' : 'border-gray-300'
                }`}
              >
                {!hasZones && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Котёл/насосы поддерживают комфортную температуру по комнатным датчикам (например, гостиная/кухня/холл). Простая и доступная схема без сервоприводов на коллекторе.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setZoningEnabled(true)}
          className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
            hasZones
              ? 'border-ecto-gold bg-amber-50/40 shadow-sm'
              : 'border-gray-100 bg-white hover:border-gray-200'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-bold text-base text-ecto-dark">Отдельно в каждой комнате</span>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  hasZones ? 'border-ecto-gold bg-ecto-gold' : 'border-gray-300'
                }`}
              >
                {hasZones && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Своя температура в спальне, детской, гостиной. Система автоматически открывает и закрывает контуры коллектора по датчикам в комнатах.
            </p>
          </div>
        </button>
      </div>

      {/* Уточняющие 3 вопроса при выборе позонного управления */}
      {hasZones && (
        <div className="bg-amber-50/30 border border-amber-200/80 rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-amber-200/50">
            <div className="max-w-[70%]">
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                1. Количество комнат (зон) со своей температурой
                <Helper text="Число помещений с независимой регулировкой температуры. Если в одной большой комнате несколько петель тёплого пола, они открываются синхронно как одна зона." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                В следующем шаге не забудьте выбрать датчики или термостаты по числу зон
              </p>
            </div>
            <Counter value={answers.zones} min={1} onChange={handleZonesChange} label="Комнаты (зоны)" />
          </div>

          <div className="flex items-center justify-between gap-4 pb-4 border-b border-amber-200/50">
            <div className="max-w-[70%]">
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                2. В скольких комнатах сразу 2 источника тепла?
                <Helper text="Например, в помещении одновременно есть и тёплый пол, и радиаторы. Для такой комнаты выделяется 2 отдельных канала управления (комфортный тёплый пол + догрев радиаторами)." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Например: радиаторы + тёплый пол одновременно в одной комнате
              </p>
            </div>
            <Counter
              value={answers.zonesWithTwoSources}
              min={0}
              max={answers.zones}
              onChange={v => onUpdate({ zonesWithTwoSources: v })}
              label="Зоны с 2 источниками"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="max-w-[70%]">
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                3. Добавить сервоприводы на гребёнку коллектора?
                <Helper text="Термоэлектрические сервоприводы ectoControl (нормально-закрытые, 230 В, стандартная резьба M30×1.5). Устанавливаются по числу управляемых петель на коллекторе." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Опционально — укажите общее число петель на коллекторе (можно оставить 0, если приводы уже есть)
              </p>
            </div>
            <Counter
              value={answers.manifoldServos}
              min={0}
              max={64}
              onChange={v => onUpdate({ manifoldServos: v })}
              label="Сервоприводы коллектора"
            />
          </div>
        </div>
      )}
    </div>
  );
};
