import React from 'react';
import { WizardAnswers } from '../../platformResolver';

export interface WizardStepMeta {
  id: number;
  shortTitle: string;
  title: string;
  hasData: (a: WizardAnswers) => boolean;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  {
    id: 1,
    shortTitle: 'Котёл',
    title: 'Источник тепла',
    hasData: a => Boolean(a.boilers[0]?.brand) || a.boilerMode !== 'single' || a.outdoorSensor,
  },
  {
    id: 2,
    shortTitle: 'Котельная',
    title: 'Котельная и ГВС',
    hasData: a => a.boilerPump > 0 || a.recirculationPump || a.heatingPumps > 0 || a.mixingValves > 0,
  },
  {
    id: 3,
    shortTitle: 'Зоны',
    title: 'Зонирование дома',
    hasData: a => a.zones > 0,
  },
  {
    id: 4,
    shortTitle: 'Датчики',
    title: 'Датчики и термостаты',
    hasData: a =>
      a.wiredSensors > 0 ||
      a.wirelessRadioSensors > 0 ||
      a.wirelessSensors > 0 ||
      a.wiredThermostats > 0 ||
      a.wirelessThermostats > 0 ||
      a.ownThermostats > 0 ||
      a.floorSensors > 0,
  },
  {
    id: 5,
    shortTitle: 'Комплект',
    title: 'Готовый комплект',
    hasData: () => false,
  },
];

interface WizardProgressProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  answers: WizardAnswers;
}

export const WizardProgress: React.FC<WizardProgressProps> = ({
  currentStep,
  onSelectStep,
  answers,
}) => {
  return (
    <nav aria-label="Шаги подбора" className="mb-5">
      <div className="bg-white rounded-2xl p-2 sm:p-2.5 shadow-sm border border-gray-100 overflow-x-auto custom-scrollbar">
        <div className="flex items-center justify-between min-w-[460px] sm:min-w-0 gap-1 sm:gap-1.5">
          {WIZARD_STEPS.map((step, index) => {
            const isActive = step.id === currentStep;
            const isPast = step.id < currentStep;
            const configured = step.hasData(answers);
            const isResult = step.id === 5;

            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className={`group flex items-center gap-2 px-2.5 xl:px-3.5 py-2 rounded-xl text-[14px] xl:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-ecto-gold text-white shadow-sm shadow-amber-200'
                      : isResult
                        ? 'bg-ecto-dark/5 text-ecto-dark hover:bg-ecto-dark hover:text-white'
                        : isPast || configured
                          ? 'bg-amber-50/70 text-ecto-dark hover:bg-amber-100/70'
                          : 'text-gray-500 hover:bg-gray-50 hover:text-ecto-dark'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
                      isActive
                        ? 'bg-white text-ecto-dark'
                        : configured
                          ? 'bg-ecto-gold text-white'
                          : isPast
                            ? 'bg-amber-200/80 text-ecto-dark'
                            : 'bg-gray-100 text-gray-500 group-hover:bg-gray-200'
                    }`}
                  >
                    {configured && !isActive ? '✓' : step.id}
                  </span>
                  <span>{step.shortTitle}</span>
                </button>
                {index < WIZARD_STEPS.length - 1 && (
                  <div className="h-px flex-grow bg-gray-200 hidden md:block max-w-[24px]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
