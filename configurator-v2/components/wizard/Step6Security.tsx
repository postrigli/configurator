import React, { useState } from 'react';
import { WizardAnswers } from '../../platformResolver';
import { Counter } from '../ui/Counter';
import { Helper } from '../ui/Helper';
import safetyIcon from '../../assets/icons/safety.png';

interface Step6SecurityProps {
  answers: WizardAnswers;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
  embedded?: boolean;
}

export const Step6Security: React.FC<Step6SecurityProps> = ({ answers, onUpdate, embedded = false }) => {
  const hasSecurity =
    answers.wiredMotionSensors +
      answers.wirelessMotionSensors +
      answers.wiredSirens +
      answers.combinedSirens +
      answers.wirelessKeyfobs >
    0;
  const [enabled, setEnabled] = useState(hasSecurity);

  const toggleSecurity = (on: boolean) => {
    setEnabled(on);
    if (!on) {
      onUpdate({
        wiredMotionSensors: 0,
        wirelessMotionSensors: 0,
        wiredSirens: 0,
        combinedSirens: 0,
        wirelessKeyfobs: 0,
      });
    }
  };

  return (
    <div className="space-y-5">
      {!embedded && (
        <>
          <div className="flex items-start gap-3.5">
            <img src={safetyIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Дополнительно</div>
              <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
                Охранная сигнализация
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Дополнительно система может охранять дом в ваше отсутствие и включать сирену при проникновении.
              </p>
            </div>
          </div>

          {/* Главный выбор */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => toggleSecurity(false)}
              className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                !enabled && !hasSecurity
                  ? 'border-ecto-gold bg-amber-50/40 shadow-sm'
                  : 'border-gray-100 bg-white hover:border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-base text-ecto-dark">Охрана не требуется</span>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    !enabled && !hasSecurity ? 'border-ecto-gold bg-ecto-gold' : 'border-gray-300'
                  }`}
                >
                  {!enabled && !hasSecurity && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                Используем систему только для управления отоплением, ГВС и контроля инженерных аварий.
              </p>
            </button>

            <button
              type="button"
              onClick={() => toggleSecurity(true)}
              className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                enabled || hasSecurity
                  ? 'border-ecto-gold bg-amber-50/40 shadow-sm'
                  : 'border-gray-100 bg-white hover:border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-base text-ecto-dark">Добавить охрану дома</span>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    enabled || hasSecurity ? 'border-ecto-gold bg-ecto-gold' : 'border-gray-300'
                  }`}
                >
                  {(enabled || hasSecurity) && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                Датчики движения, светозвуковая сирена и брелоки постановки на охрану (реализуется на блоке ectoControl v.4.0).
              </p>
            </button>
          </div>
        </>
      )}

      {(embedded || enabled || hasSecurity) && (
        <div className="bg-amber-50/30 border border-amber-200/80 rounded-2xl p-4 sm:p-6 space-y-5">
          {/* 1. Датчики движения */}
          <div className="space-y-2.5 pb-4 border-b border-amber-200/50">
            <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
              1. ИК-датчики движения
              <Helper text="Реагируют на движение человека в охраняемом помещении (с защитой от мелких домашних животных)." />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Проводные</span>
                <Counter
                  value={answers.wiredMotionSensors}
                  onChange={v => onUpdate({ wiredMotionSensors: v })}
                  label="Проводные датчики движения"
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Беспроводные</span>
                <Counter
                  value={answers.wirelessMotionSensors}
                  onChange={v => onUpdate({ wirelessMotionSensors: v })}
                  label="Беспроводные датчики движения"
                />
              </div>
            </div>
          </div>

          {/* 2. Сирены */}
          <div className="space-y-2.5 pb-4 border-b border-amber-200/50">
            <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
              2. Оповещатели (сирены 12 В)
              <Helper text="Подключаются к выходам 1-2-3 базового блока ectoControl v.4.0 для отпугивания нарушителей и громкого сигнала тревоги." />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Светозвуковая сирена</span>
                <Counter
                  value={answers.combinedSirens}
                  onChange={v => onUpdate({ combinedSirens: v })}
                  label="Светозвуковая сирена"
                />
              </div>
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-gray-100">
                <span className="text-sm font-medium text-ecto-dark">Звуковая сирена</span>
                <Counter
                  value={answers.wiredSirens}
                  onChange={v => onUpdate({ wiredSirens: v })}
                  label="Звуковая сирена"
                />
              </div>
            </div>
          </div>

          {/* 3. Брелоки */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
                3. Беспроводные брелоки охраны
                <Helper text="Для быстрой постановки и снятия дома с охраны без смартфона." />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Постановка и снятие с охраны нажатием кнопки (помимо мобильного приложения)
              </p>
            </div>
            <Counter
              value={answers.wirelessKeyfobs}
              onChange={v => onUpdate({ wirelessKeyfobs: v })}
              label="Брелоки охраны"
            />
          </div>
        </div>
      )}
    </div>
  );
};
