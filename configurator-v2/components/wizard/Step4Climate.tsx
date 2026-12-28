import React, { useState } from 'react';
import { WizardAnswers } from '../../platformResolver';
import { Counter } from '../ui/Counter';
import { Helper } from '../ui/Helper';
import sensorsIcon from '../../assets/icons/sensors.png';

interface Step4ClimateProps {
  answers: WizardAnswers;
  selectedUnitId: 'ec01105' | 'ec01v40';
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
}

export const Step4Climate: React.FC<Step4ClimateProps> = ({
  answers,
  selectedUnitId,
  onUpdate,
}) => {
  const hasThermostats =
    answers.wiredThermostats > 0 ||
    answers.wirelessThermostats > 0 ||
    answers.ownThermostats > 0;
  const [thermostatOpen, setThermostatOpen] = useState(hasThermostats);
  const [floorOpen, setFloorOpen] = useState(answers.floorSensors > 0);
  const [showOwnThermostats, setShowOwnThermostats] = useState(answers.ownThermostats > 0);

  const totalRoomPoints =
    answers.wiredSensors +
    answers.wirelessRadioSensors +
    answers.wirelessSensors +
    answers.wiredThermostats +
    answers.wirelessThermostats +
    answers.ownThermostats;

  const toggleThermostats = (enable: boolean) => {
    setThermostatOpen(enable);
    if (!enable) {
      onUpdate({
        wiredThermostats: 0,
        wirelessThermostats: 0,
        ntcFloorSensors: 0,
        ownThermostats: 0,
      });
    }
  };

  const toggleFloorSensors = (enable: boolean) => {
    setFloorOpen(enable);
    if (!enable) {
      onUpdate({ floorSensors: 0 });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3.5">
        <img src={sensorsIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Шаг 4 из 6</div>
          <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
            Датчики температуры и термостаты
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Выберите, как система будет измерять температуру в комнатах и контурах.
          </p>
        </div>
      </div>

      {/* Подсказка при включённом или отключённом зонировании */}
      {answers.zones > 0 ? (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border flex items-center justify-between gap-3 ${
            totalRoomPoints >= answers.zones
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span>
            Для управления <strong>{answers.zones}</strong> зонами нужен датчик воздуха или термостат в каждую зону.
          </span>
          <span className="font-bold whitespace-nowrap">
            Выбрано: {totalRoomPoints} из {answers.zones}
          </span>
        </div>
      ) : (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border ${
            totalRoomPoints > 0
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          Не забудьте добавить комнатные датчики температуры или термостаты для управления котлом и насосами.
        </div>
      )}

      {/* 1. Комнатные датчики температуры воздуха */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 space-y-4">
        <div>
          <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
            1. Комнатные датчики температуры воздуха
            <Helper text="Компактные датчики без экрана: передают температуру в приложение ectoControl, где вы задаёте нужный режим для комнаты." />
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Устанавливаются в жилых комнатах, котельной или гараже (для базового контроля достаточно 1 датчика)
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between bg-gray-50/80 border border-gray-100 rounded-xl px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-ecto-dark">Проводные</div>
            </div>
            <Counter
              value={answers.wiredSensors}
              onChange={v => onUpdate({ wiredSensors: v })}
              label="Проводные датчики воздуха"
            />
          </div>

          <div className="flex items-center justify-between bg-gray-50/80 border border-gray-100 rounded-xl px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-ecto-dark">Беспроводные</div>
              <div className="text-[11px] text-gray-500">Радиоканал 868 МГц (для ectoControl v.4.0)</div>
            </div>
            <Counter
              value={answers.wirelessRadioSensors}
              onChange={v => onUpdate({ wirelessRadioSensors: v })}
              label="Беспроводные датчики воздуха"
            />
          </div>

          <div className="flex items-center justify-between bg-gray-50/80 border border-gray-100 rounded-xl px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-ecto-dark flex items-center">
                Беспроводные LoRa
                <Helper text="Беспроводные датчики с увеличенным радиусом действия (до 300 м на открытой местности и до 100 м через ЖБ-перекрытия). Подходят для больших домов и соседних строений. В блок Start v.1.0 модуль LoRa уже встроен." />
              </div>
              <div className="text-[11px] text-gray-500">
                {selectedUnitId === 'ec01105'
                  ? 'Увеличенная дальность (встроено в Start v.1.0 без адаптера)'
                  : 'Увеличенная дальность до 300 м / ЖБ-перекрытия'}
              </div>
            </div>
            <Counter
              value={answers.wirelessSensors}
              onChange={v => onUpdate({ wirelessSensors: v })}
              label="Беспроводные датчики воздуха LoRa"
            />
          </div>
        </div>
      </div>

      {/* 2. Комнатные термостаты с дисплеем */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 transition-all ${
          thermostatOpen || hasThermostats ? 'border-ecto-gold bg-amber-50/25' : 'border-gray-200/80 bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
              2. Настенные термостаты с экраном и регулятором
              <Helper text="Позволяют менять температуру прямо на стене в комнате поворотной ручкой/кнопками, не доставая телефон. Встроенный датчик температуры воздуха уже есть внутри термостата." />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Наглядное отображение и ручная подстройка температуры прямо в помещении
            </p>
          </div>
          <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
            <button
              type="button"
              onClick={() => toggleThermostats(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !thermostatOpen && !hasThermostats
                  ? 'bg-gray-800 text-white'
                  : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Нет
            </button>
            <button
              type="button"
              onClick={() => toggleThermostats(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                thermostatOpen || hasThermostats
                  ? 'bg-ecto-gold text-white shadow-sm'
                  : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Да
            </button>
          </div>
        </div>

        {(thermostatOpen || hasThermostats) && (
          <div className="mt-4 pt-4 border-t border-amber-200/60 space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-ecto-dark">Беспроводные термостаты (LoRa)</div>
                <div className="text-xs text-gray-500">Работают на батарейках, без прокладки кабеля</div>
              </div>
              <Counter
                value={answers.wirelessThermostats}
                onChange={v => onUpdate({ wirelessThermostats: v })}
                label="Беспроводные термостаты"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-ecto-dark">Проводные термостаты (RS485)</div>
                <div className="text-xs text-gray-500">Питание и связь по 4-жильному кабелю</div>
              </div>
              <Counter
                value={answers.wiredThermostats}
                onChange={v => {
                  const patch: Partial<WizardAnswers> = { wiredThermostats: v };
                  if (answers.ntcFloorSensors > v) patch.ntcFloorSensors = v;
                  return onUpdate(patch);
                }}
                label="Проводные термостаты"
              />
            </div>

            {answers.wiredThermostats > 0 && (
              <div className="pl-3.5 border-l-2 border-ecto-gold/60 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs sm:text-sm font-medium text-ecto-dark">
                    Выносной датчик пола (NTC) для проводных термостатов
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Закладывается в стяжку тёплого пола и подключается прямо к термостату
                  </div>
                </div>
                <Counter
                  value={answers.ntcFloorSensors}
                  max={answers.wiredThermostats}
                  onChange={v => onUpdate({ ntcFloorSensors: v })}
                  label="Датчик пола NTC"
                />
              </div>
            )}

            <div className="pt-1">
              {!showOwnThermostats && answers.ownThermostats === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowOwnThermostats(true)}
                  className="text-xs text-ecto-blue hover:underline font-medium cursor-pointer"
                >
                  + У меня уже есть сторонние термостаты («сухой контакт»)
                </button>
              ) : (
                <div className="flex items-center justify-between gap-4 bg-white/80 rounded-xl p-3 border border-gray-200">
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-ecto-dark">
                      Свои термостаты («сухой контакт», без покупки)
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Резервирует контактные входы системы под ваши термостаты
                    </div>
                  </div>
                  <Counter
                    value={answers.ownThermostats}
                    onChange={v => onUpdate({ ownThermostats: v })}
                    label="Свои термостаты"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Дополнительные датчики в гильзе */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 transition-all ${
          floorOpen || answers.floorSensors > 0 ? 'border-ecto-gold bg-amber-50/25' : 'border-gray-200/80 bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
              3. Дополнительные датчики в металлической гильзе
              <Helper text="Используются для контроля температуры стяжки тёплого пола (без настенного термостата), подачи/обратки контуров, теплоаккумулятора или бассейна. Датчики для бойлера ГВС, гидрострелки и смесителей уже учтены автоматически!" />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Для труб отопления, стяжки пола или буферной ёмкости (датчик бойлера уже добавлен отдельно)
            </p>
          </div>
          <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
            <button
              type="button"
              onClick={() => toggleFloorSensors(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !floorOpen && answers.floorSensors === 0 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Нет
            </button>
            <button
              type="button"
              onClick={() => toggleFloorSensors(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                floorOpen || answers.floorSensors > 0 ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Да
            </button>
          </div>
        </div>

        {(floorOpen || answers.floorSensors > 0) && (
          <div className="mt-4 pt-3.5 border-t border-amber-200/60 flex items-center justify-between gap-4">
            <span className="text-xs sm:text-sm font-medium text-ecto-dark">
              Количество датчиков температуры в гильзе:
            </span>
            <Counter
              value={answers.floorSensors}
              min={0}
              onChange={v => onUpdate({ floorSensors: v })}
              label="Датчики в гильзе"
            />
          </div>
        )}
      </div>
    </div>
  );
};
