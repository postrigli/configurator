import React from 'react';
import { WizardAnswers } from '../../platformResolver';
import { Counter } from '../ui/Counter';
import { Helper } from '../ui/Helper';
import boilerRoomIcon from '../../assets/icons/boiler-room.png';

interface Step2BoilerRoomProps {
  answers: WizardAnswers;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
}

export const Step2BoilerRoom: React.FC<Step2BoilerRoomProps> = ({ answers, onUpdate }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3.5">
        <img src={boilerRoomIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Шаг 2 из 4</div>
          <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
            Горячая вода и оборудование котельной
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Отметьте узлы в котельной, которыми должна управлять автоматика.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* 1. Насос загрузки бойлера (0..10) */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 transition-all ${
            answers.boilerPump > 0 ? 'border-ecto-gold bg-amber-50/30' : 'border-gray-200/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                1. Насос загрузки бойлера
                <Helper text="Если у вас бойлер косвенного нагрева (ГВС) с отдельным загрузочным насосом, каждый добавленный бойлер выделит канал реле и добавит датчик температуры в гильзе (до 10 шт.)." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Бойлер косвенного нагрева для приготовления горячей воды (ГВС)
              </p>
            </div>
            <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
              <button
                type="button"
                onClick={() => onUpdate({ boilerPump: 0 })}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.boilerPump === 0 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Нет
              </button>
              <button
                type="button"
                onClick={() => {
                  if (answers.boilerPump === 0) onUpdate({ boilerPump: 1 });
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.boilerPump > 0 ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Да
              </button>
            </div>
          </div>

          {answers.boilerPump > 0 && (
            <div className="mt-4 pt-3.5 border-t border-amber-200/60 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-medium text-ecto-dark">
                Количество бойлеров ГВС:
              </span>
              <Counter
                value={answers.boilerPump}
                min={1}
                max={10}
                onChange={v => onUpdate({ boilerPump: v })}
                label="Насос загрузки бойлера"
              />
            </div>
          )}
        </div>

        {/* 2. Насос рециркуляции ГВС */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 transition-all ${
            answers.recirculationPump ? 'border-ecto-gold bg-amber-50/30' : 'border-gray-200/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                2. Насос рециркуляции горячей воды
                <Helper text="Насос прогоняет горячую воду по контуру ГВС по расписанию (например, утром и вечером), чтобы при открытии крана сразу шла тёплая вода." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Мгновенная подача горячей воды к кранам и полотенцесушителям
              </p>
            </div>
            <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
              <button
                type="button"
                onClick={() => onUpdate({ recirculationPump: false })}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  !answers.recirculationPump ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Нет
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ recirculationPump: true })}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.recirculationPump ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Да
              </button>
            </div>
          </div>
        </div>

        {/* 3. Циркуляционные насосы контуров отопления */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 transition-all ${
            answers.heatingPumps > 0 ? 'border-ecto-gold bg-amber-50/30' : 'border-gray-200/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                3. Циркуляционные насосы контуров отопления
                <Helper text="Насосы радиаторного контура, тёплого пола, бани или этажей (не считая насоса бойлера и насоса рециркуляции ГВС, отмеченных выше)." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Включение и отключение насосов отопительных веток по потребности в тепле
              </p>
            </div>
            <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
              <button
                type="button"
                onClick={() => onUpdate({ heatingPumps: 0 })}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.heatingPumps === 0 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Нет
              </button>
              <button
                type="button"
                onClick={() => {
                  if (answers.heatingPumps === 0) onUpdate({ heatingPumps: 1 });
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.heatingPumps > 0 ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Да
              </button>
            </div>
          </div>

          {answers.heatingPumps > 0 && (
            <div className="mt-4 pt-3.5 border-t border-amber-200/60 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-medium text-ecto-dark">
                Сколько насосов отопления подключить:
              </span>
              <Counter
                value={answers.heatingPumps}
                min={1}
                onChange={v => onUpdate({ heatingPumps: v })}
                label="Циркуляционные насосы"
              />
            </div>
          )}
        </div>

        {/* 4. Сервоприводы на 3-ходовых смесительных клапанах */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 transition-all ${
            answers.mixingValves > 0 ? 'border-ecto-gold bg-amber-50/30' : 'border-gray-200/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                4. Смесительные узлы с 3-ходовыми клапанами
                <Helper text="Плавное управление сервоприводами 3-ходовых смесительных клапанов (например, для поддержания точной температуры подачи в контур водяного тёплого пола). На каждый смеситель добавляется накладной датчик температуры подачи." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Автоматический подмес теплоносителя (например, для контура тёплого пола)
              </p>
            </div>
            <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
              <button
                type="button"
                onClick={() => onUpdate({ mixingValves: 0 })}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.mixingValves === 0 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Нет
              </button>
              <button
                type="button"
                onClick={() => {
                  if (answers.mixingValves === 0) onUpdate({ mixingValves: 1 });
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  answers.mixingValves > 0 ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
                }`}
              >
                Да
              </button>
            </div>
          </div>

          {answers.mixingValves > 0 && (
            <div className="mt-4 pt-3.5 border-t border-amber-200/60 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-medium text-ecto-dark">
                Количество 3-ходовых смесительных клапанов:
              </span>
              <Counter
                value={answers.mixingValves}
                min={1}
                onChange={v => onUpdate({ mixingValves: v })}
                label="Сервоприводы 3-ходовых клапанов"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
