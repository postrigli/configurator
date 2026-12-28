import React, { useMemo, useRef, useState } from 'react';
import {
  getInitialWizardAnswers,
  resolvePlatform,
  WizardAnswers,
} from './platformResolver';
import { ComplexSystemModal } from './components/ComplexSystemModal';
import { WizardProgress } from './components/wizard/WizardProgress';
import { LiveSummaryCard } from './components/wizard/LiveSummaryCard';
import { ManualAddModal } from './components/wizard/ManualAddModal';
import { Step1HeatSource } from './components/wizard/Step1HeatSource';
import { Step2BoilerRoom } from './components/wizard/Step2BoilerRoom';
import { Step3Zoning } from './components/wizard/Step3Zoning';
import { Step4Climate } from './components/wizard/Step4Climate';
import { Step5Safety } from './components/wizard/Step5Safety';
import { Step6Security } from './components/wizard/Step6Security';
import { Step7Result } from './components/wizard/Step7Result';

const App: React.FC = () => {
  const [answers, setAnswers] = useState<WizardAnswers>(getInitialWizardAnswers);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [showResetModal, setShowResetModal] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [complexSystemReason, setComplexSystemReason] = useState<string | null>(null);
  const cardTopRef = useRef<HTMLDivElement>(null);

  const resolution = useMemo(() => resolvePlatform(answers), [answers]);

  const handleUpdate = (patch: Partial<WizardAnswers>): boolean => {
    const nextAnswers: WizardAnswers = { ...answers, ...patch };
    try {
      const nextRes = resolvePlatform(nextAnswers);
      if (nextRes.complexSystemReason) {
        setComplexSystemReason(nextRes.complexSystemReason);
        return false;
      }
    } catch (e) {
      console.error('Validation error:', e);
    }
    setAnswers(nextAnswers);
    return true;
  };

  const goToStep = (step: number) => {
    const clamped = Math.max(1, Math.min(7, step));
    setCurrentStep(clamped);
    if (cardTopRef.current) {
      const rect = cardTopRef.current.getBoundingClientRect();
      if (rect.top < 0) {
        window.scrollTo({ top: window.scrollY + rect.top - 80, behavior: 'smooth' });
      }
    }
  };

  const handleManualAdd = (item: { productId: string; quantity: number }) => {
    const existing = answers.manualItems.find(i => i.productId === item.productId);
    const nextManual = existing
      ? answers.manualItems.map(i =>
          i.productId === item.productId ? { ...i, quantity: i.quantity + item.quantity } : i,
        )
      : [...answers.manualItems, item];
    handleUpdate({ manualItems: nextManual });
  };

  const handleRemoveManual = (productId: string) => {
    handleUpdate({
      manualItems: answers.manualItems.filter(i => i.productId !== productId),
    });
  };

  const confirmReset = () => {
    setAnswers(getInitialWizardAnswers());
    setCurrentStep(1);
    setShowResetModal(false);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans print:hidden bg-[#F9FAFB] text-ecto-dark selection:bg-ecto-gold/20 pb-24 lg:pb-10">
      {/* Шапка */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-100 py-3.5 px-4 md:px-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 relative md:sticky md:top-0 z-20 shadow-xs no-print">
        <div className="text-gray-500 font-medium text-sm flex flex-wrap items-center gap-2">
          <a
            href="https://ectocontrol.ru/"
            className="hover:text-ecto-gold underline underline-offset-4 decoration-1"
          >
            Главная
          </a>
          <span className="text-gray-300">—</span>
          <a
            href="https://ectocontrol.ru/ready-made-solutions"
            className="hover:text-ecto-gold underline underline-offset-4 decoration-1"
          >
            Продукция
          </a>
          <span className="text-gray-300">—</span>
          <span className="text-ecto-dark font-semibold">Подбор комплекта</span>
        </div>

        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="px-5 py-1.5 border border-gray-200 rounded-full font-bold text-ecto-dark text-xs sm:text-sm hover:bg-ecto-dark hover:text-white transition-all cursor-pointer"
        >
          НАЧАТЬ ЗАНОВО
        </button>
      </header>

      <main className="flex-grow p-4 md:p-8 max-w-[1380px] mx-auto w-full" ref={cardTopRef}>
        {/* Пошаговая навигация */}
        <WizardProgress
          currentStep={currentStep}
          onSelectStep={goToStep}
          answers={answers}
        />

        <div className="flex flex-col lg:flex-row gap-7 items-start">
          {/* Основная карточка текущего шага */}
          <div className="w-full lg:w-[66%] bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-gray-100">
            {currentStep === 1 && (
              <Step1HeatSource answers={answers} onUpdate={handleUpdate} />
            )}
            {currentStep === 2 && (
              <Step2BoilerRoom answers={answers} onUpdate={handleUpdate} />
            )}
            {currentStep === 3 && (
              <Step3Zoning answers={answers} onUpdate={handleUpdate} />
            )}
            {currentStep === 4 && (
              <Step4Climate
                answers={answers}
                selectedUnitId={resolution.selectedUnitId}
                onUpdate={handleUpdate}
              />
            )}
            {currentStep === 5 && (
              <Step5Safety answers={answers} onUpdate={handleUpdate} />
            )}
            {currentStep === 6 && (
              <Step6Security answers={answers} onUpdate={handleUpdate} />
            )}
            {currentStep === 7 && (
              <Step7Result
                answers={answers}
                resolution={resolution}
                onUpdate={handleUpdate}
                onSelectStep={goToStep}
                onOpenManualAdd={() => setIsManualModalOpen(true)}
                onRemoveManual={handleRemoveManual}
              />
            )}

            {/* Подсказка и кнопки навигации Назад / Далее */}
            <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
              {currentStep < 7 && (
                <p className="text-xs text-gray-400 text-center sm:text-right">
                  {currentStep < 6
                    ? 'Если на этом шаге у вас нет задач — просто нажмите «Далее», чтобы перейти к следующему разделу.'
                    : 'Если на этом шаге у вас нет задач — просто нажмите «Посмотреть готовый комплект».'}
                </p>
              )}

              <div className="flex items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => goToStep(currentStep - 1)}
                    className="px-5 py-3 rounded-xl border border-gray-200 font-bold text-sm text-ecto-dark hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    ← Назад
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < 6 && (
                  <button
                    type="button"
                    onClick={() => goToStep(currentStep + 1)}
                    className="px-7 py-3 rounded-xl bg-ecto-gold text-white font-bold text-sm sm:text-base hover:bg-[#e6aa00] shadow-md shadow-amber-100 transition-all cursor-pointer"
                  >
                    Далее →
                  </button>
                )}

                {currentStep === 6 && (
                  <button
                    type="button"
                    onClick={() => goToStep(7)}
                    className="px-7 py-3 rounded-xl bg-ecto-gold text-white font-bold text-sm sm:text-base hover:bg-[#e6aa00] shadow-md shadow-amber-100 transition-all cursor-pointer"
                  >
                    Посмотреть готовый комплект →
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Живая мини-смета (справа на десктопе + нижняя панель на смартфоне) */}
          <div className="w-full lg:w-[34%] lg:sticky lg:top-24">
            <LiveSummaryCard
              resolution={resolution}
              forceV40={answers.forceV40}
              currentStep={currentStep}
              customOrderNumber={answers.customOrderNumber}
              onUpdateOrderNumber={val => handleUpdate({ customOrderNumber: val })}
              onOpenManualAdd={() => setIsManualModalOpen(true)}
              onRemoveManual={handleRemoveManual}
              onGoToResult={() => goToStep(7)}
            />
          </div>
        </div>
      </main>

      {/* Модалка добавления вручную */}
      <ManualAddModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onAdd={handleManualAdd}
      />

      {/* Модалка сброса */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white p-7 rounded-2xl max-w-sm w-full shadow-2xl text-center border border-gray-100">
            <h3 className="text-xl font-bold mb-2 text-ecto-dark">Начать подбор заново?</h3>
            <p className="text-gray-500 mb-7 text-sm">
              Все отмеченные ответы и добавленные вручную позиции будут сброшены.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={confirmReset}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors cursor-pointer"
              >
                Да, сбросить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка превышения лимита 3 блоков v.4.0 */}
      <ComplexSystemModal
        isOpen={Boolean(complexSystemReason)}
        reason={complexSystemReason || undefined}
        onClose={() => setComplexSystemReason(null)}
      />
    </div>
  );
};

export default App;
