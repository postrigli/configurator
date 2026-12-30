import React, { useState } from 'react';
import { WizardAnswers } from '../../platformResolver';
import { Counter } from '../ui/Counter';
import { Helper } from '../ui/Helper';
import safetyIcon from '../../assets/icons/safety.png';
import leakIcon from '../../assets/icons/leak.png';

interface Step5SafetyProps {
  answers: WizardAnswers;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
  embedded?: boolean;
}

export const Step5Safety: React.FC<Step5SafetyProps> = ({ answers, onUpdate, embedded = false }) => {
  const hasLeak =
    answers.wiredLeakSensors > 0 ||
    answers.wirelessLeakSensors > 0 ||
    answers.wirelessLeakSensorsLora > 0 ||
    answers.neptun12 + answers.neptun34 + answers.neptun1 > 0;
  const [leakOpen, setLeakOpen] = useState(hasLeak);

  const toggleLeak = (enable: boolean) => {
    setLeakOpen(enable);
    if (!enable) {
      onUpdate({
        wiredLeakSensors: 0,
        wirelessLeakSensors: 0,
        wirelessLeakSensorsLora: 0,
        neptun12: 0,
        neptun34: 0,
        neptun1: 0,
      });
    }
  };

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="flex items-start gap-3.5">
          <img src={safetyIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Дополнительно</div>
            <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
              Безопасность котельной и защита от протечек
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Мгновенные push/SMS-уведомления об авариях и автоматическое перекрытие воды.
            </p>
          </div>
        </div>
      )}

      {/* Блок 1: Контроль котельной (4 датчика) */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 space-y-4">
        <div>
          <div className="text-sm sm:text-base font-bold text-ecto-dark">
            1. Контроль аварий в котельной
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Включите только те датчики, которые нужны на вашем объекте
          </p>
        </div>

        <div className="space-y-3">
          {/* Газ */}
          <div className="flex items-center justify-between gap-4 bg-gray-50/70 rounded-xl px-4 py-3 border border-gray-100">
            <div>
              <div className="text-sm font-semibold text-ecto-dark flex items-center">
                Датчик утечки газа (метан / пропан)
                <Helper text="Проводной датчик утечки бытового газа для котельной или кухни." />
              </div>
              <div className="text-xs text-gray-500">Проводной</div>
            </div>
            <Counter
              value={answers.gasSensors}
              onChange={v => onUpdate({ gasSensors: v })}
              label="Датчик утечки газа"
            />
          </div>

          {/* Угарный газ CO */}
          <div className="flex items-center justify-between gap-4 bg-gray-50/70 rounded-xl px-4 py-3 border border-gray-100">
            <div>
              <div className="text-sm font-semibold text-ecto-dark flex items-center">
                Датчик угарного газа (CO)
                <Helper text="Беспроводной датчик опасной концентрации угарного газа (для газовых/твердотопливных котлов и каминов). Работает с блоком ectoControl v.4.0." />
              </div>
              <div className="text-xs text-gray-500">Беспроводной</div>
            </div>
            <Counter
              value={answers.coSensors}
              onChange={v => onUpdate({ coSensors: v })}
              label="Датчик угарного газа"
            />
          </div>

          {/* Манометр */}
          <div className="flex items-center justify-between gap-4 bg-gray-50/70 rounded-xl px-4 py-3 border border-gray-100">
            <div>
              <div className="text-sm font-semibold text-ecto-dark flex items-center">
                Контактный манометр давления
                <Helper text="Контролирует падение или превышение давления теплоносителя в системе отопления (оповестит об утечке в контуре до остановки котла)." />
              </div>
              <div className="text-xs text-gray-500">Контроль мин./макс. давления в трубах</div>
            </div>
            <Counter
              value={answers.pressureSensors}
              onChange={v => onUpdate({ pressureSensors: v })}
              label="Манометр давления"
            />
          </div>

          {/* Пожарные датчики дыма */}
          <div className="bg-gray-50/70 rounded-xl px-4 py-3 border border-gray-100 space-y-2.5">
            <div className="text-sm font-semibold text-ecto-dark">Пожарные датчики дыма</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-100">
                <span className="text-xs sm:text-sm text-ecto-dark">Проводные</span>
                <Counter
                  value={answers.wiredSmokeSensors}
                  onChange={v => onUpdate({ wiredSmokeSensors: v })}
                  label="Проводные датчики дыма"
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-100">
                <span className="text-xs sm:text-sm text-ecto-dark">Беспроводные</span>
                <Counter
                  value={answers.wirelessSmokeSensors}
                  onChange={v => onUpdate({ wirelessSmokeSensors: v })}
                  label="Беспроводные датчики дыма"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Блок 2: Защита от протечек воды */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 transition-all ${
          leakOpen || hasLeak ? 'border-ecto-gold bg-amber-50/25' : 'border-gray-200/80 bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={leakIcon} alt="" className="w-8 h-8 object-contain flex-shrink-0" />
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                2. Защита от протечки воды
                <Helper text="При попадании воды на датчик в санузле, на кухне или в котельной система мгновенно перекроет вводные шаровые краны Neptun и пришлёт тревогу." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Датчики на пол и шаровые краны с электроприводом Neptun Bugatti
              </p>
            </div>
          </div>
          <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 flex-shrink-0">
            <button
              type="button"
              onClick={() => toggleLeak(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !leakOpen && !hasLeak ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Нет
            </button>
            <button
              type="button"
              onClick={() => toggleLeak(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                leakOpen || hasLeak
                  ? 'bg-ecto-gold text-white shadow-sm'
                  : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Да
            </button>
          </div>
        </div>

        {(leakOpen || hasLeak) && (
          <div className="mt-4 pt-4 border-t border-amber-200/60 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Датчики протечки
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2.5 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Проводные</span>
                <Counter
                  value={answers.wiredLeakSensors}
                  onChange={v => onUpdate({ wiredLeakSensors: v })}
                  label="Проводные датчики протечки"
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2.5 border border-gray-100">
                <div>
                  <div className="text-sm font-medium text-ecto-dark">Беспроводные</div>
                  <div className="text-xs text-gray-400">Радиоканал 868 МГц</div>
                </div>
                <Counter
                  value={answers.wirelessLeakSensors}
                  onChange={v => onUpdate({ wirelessLeakSensors: v })}
                  label="Беспроводные датчики протечки"
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2.5 border border-gray-100">
                <div>
                  <div className="text-sm font-medium text-ecto-dark flex items-center">
                    Беспроводные LoRa
                    <Helper text="Беспроводные датчики протечки с увеличенным радиусом действия. Подходят для больших домов, подвалов с ЖБ-перекрытиями или удалённых построек." />
                  </div>
                  <div className="text-xs text-gray-400">Увеличенная дальность</div>
                </div>
                <Counter
                  value={answers.wirelessLeakSensorsLora}
                  onChange={v => onUpdate({ wirelessLeakSensorsLora: v })}
                  label="Беспроводные датчики протечки LoRa"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Краны перекрытия Neptun 12В
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Диаметр 1/2"</span>
                <Counter
                  value={answers.neptun12}
                  max={64}
                  onChange={v => onUpdate({ neptun12: v })}
                  label='Кран Neptun 1/2"'
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Диаметр 3/4"</span>
                <Counter
                  value={answers.neptun34}
                  max={64}
                  onChange={v => onUpdate({ neptun34: v })}
                  label='Кран Neptun 3/4"'
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Диаметр 1"</span>
                <Counter
                  value={answers.neptun1}
                  max={64}
                  onChange={v => onUpdate({ neptun1: v })}
                  label='Кран Neptun 1"'
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
