import React, { useMemo } from 'react';
import { OPTIONAL_ITEMS } from '../../constants';
import {
  PlatformResolution,
  resolvePlatform,
  WizardAnswers,
} from '../../platformResolver';
import { CartItem } from '../../types';
import { useCartActions } from './useCartActions';

interface Step7ResultProps {
  answers: WizardAnswers;
  resolution: PlatformResolution;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
  onSelectStep: (step: number) => void;
  onOpenManualAdd: () => void;
  onRemoveManual: (productId: string) => void;
}

export const Step7Result: React.FC<Step7ResultProps> = ({
  answers,
  resolution,
  onUpdate,
  onSelectStep,
  onOpenManualAdd,
  onRemoveManual,
}) => {
  const { cartItems: items, selectedUnitId, canFitOnStart, v40Reasons, appState } = resolution;
  const isStart = selectedUnitId === 'ec01105';
  const baseUnitItem = items.find(i => i.id === selectedUnitId);

  const {
    isGeneratingPDF,
    isGeneratingWiring,
    handleDownloadPDF,
    handleDownloadWiring,
    handleOrder,
    ReadyFileModal,
  } = useCartActions(items, appState, answers.customOrderNumber);

  // Для показа точной разницы в стоимости при опции «Хочу систему с запасом (v.4.0)»
  const v40ComparisonDiff = useMemo(() => {
    if (!canFitOnStart) return 0;
    const startRes = resolvePlatform({ ...answers, forceV40: false });
    const v40Res = resolvePlatform({ ...answers, forceV40: true });
    const startSum = startRes.cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const v40Sum = v40Res.cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
    return v40Sum - startSum;
  }, [answers, canFitOnStart]);

  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalModules = items.reduce(
    (sum, item) => sum + (item.dinModules ? item.dinModules * item.quantity : 0),
    0,
  );

  // Группировка позиций для удобного чтения спецификации
  const groups = useMemo(() => {
    const baseAndExp: CartItem[] = [];
    const adapters: CartItem[] = [];
    const sensorsAndOther: CartItem[] = [];

    items.forEach(item => {
      if (item.category === 'base' || item.category === 'expansion') {
        baseAndExp.push(item);
      } else if (item.category === 'adapter') {
        adapters.push(item);
      } else {
        sensorsAndOther.push(item);
      }
    });

    return [
      { title: 'Центральный блок и модули расширения', list: baseAndExp },
      { title: 'Адаптеры подключения котлов', list: adapters },
      { title: 'Датчики, приводы и аксессуары', list: sensorsAndOther },
    ].filter(g => g.list.length > 0);
  }, [items]);

  // Краткие карточки ответов для быстрого возврата на нужный шаг
  const stepSummaries = [
    {
      step: 1,
      label: 'Источник тепла',
      text: answers.boilers[0]?.brand
        ? `${answers.boilers[0].brand} ${answers.boilers[0].model}${
            answers.boilerMode === 'backup'
              ? ' + резерв'
              : answers.boilerMode === 'cascade'
                ? ` (каскад ${answers.boilers.length} шт.)`
                : ''
          }${answers.outdoorSensor ? ', ПЗА' : ''}`
        : 'Котёл не указан',
    },
    {
      step: 2,
      label: 'Котельная и ГВС',
      text:
        [
          answers.boilerPump > 0 ? `бойлер ×${answers.boilerPump}` : '',
          answers.recirculationPump ? 'рециркуляция' : '',
          answers.heatingPumps > 0 ? `насосы ×${answers.heatingPumps}` : '',
          answers.mixingValves > 0 ? `смесители ×${answers.mixingValves}` : '',
        ]
          .filter(Boolean)
          .join(', ') || 'Без доп. насосов',
    },
    {
      step: 3,
      label: 'Зонирование',
      text:
        answers.zones > 0
          ? `${answers.zones} зон${
              answers.zonesWithTwoSources > 0 ? ` (${answers.zonesWithTwoSources} с 2 контурами)` : ''
            }`
          : 'Только котел (насосы)',
    },
    {
      step: 4,
      label: 'Климат',
      text:
        [
          answers.wiredSensors + answers.wirelessRadioSensors + answers.wirelessSensors > 0
            ? `датчики воздуха ×${answers.wiredSensors + answers.wirelessRadioSensors + answers.wirelessSensors}`
            : '',
          answers.wiredThermostats + answers.wirelessThermostats > 0
            ? `термостаты ×${answers.wiredThermostats + answers.wirelessThermostats}`
            : '',
          answers.floorSensors > 0 ? `в гильзе ×${answers.floorSensors}` : '',
        ]
          .filter(Boolean)
          .join(', ') || 'Базовый состав',
    },
    {
      step: 5,
      label: 'Безопасность',
      text:
        [
          answers.gasSensors > 0 ? `газ ×${answers.gasSensors}` : '',
          answers.coSensors > 0 ? `CO ×${answers.coSensors}` : '',
          answers.wiredSmokeSensors + answers.wirelessSmokeSensors > 0
            ? `дым ×${answers.wiredSmokeSensors + answers.wirelessSmokeSensors}`
            : '',
          answers.pressureSensors > 0 ? `манометр ×${answers.pressureSensors}` : '',
          answers.wiredLeakSensors + answers.wirelessLeakSensors + answers.wirelessLeakSensorsLora > 0
            ? `протечка ×${answers.wiredLeakSensors + answers.wirelessLeakSensors + answers.wirelessLeakSensorsLora}`
            : '',
          answers.neptun12 + answers.neptun34 + answers.neptun1 > 0
            ? `Neptun ×${answers.neptun12 + answers.neptun34 + answers.neptun1}`
            : '',
        ]
          .filter(Boolean)
          .join(', ') || 'Не выбрано',
    },
    {
      step: 6,
      label: 'Охрана',
      text:
        answers.wiredMotionSensors +
          answers.wirelessMotionSensors +
          answers.wiredSirens +
          answers.combinedSirens +
          answers.wirelessKeyfobs >
        0
          ? 'Охрана включена'
          : 'Не требуется',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Карточка подобранной платформы */}
      <div
        className={`rounded-2xl p-5 sm:p-6 border-2 ${
          isStart
            ? 'border-emerald-300 bg-gradient-to-br from-emerald-50/70 to-white'
            : 'border-ecto-gold bg-gradient-to-br from-amber-50/70 to-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-24 h-24 rounded-2xl bg-white border border-gray-100 p-2 flex items-center justify-center flex-shrink-0 shadow-xs">
            <img
              src={isStart ? '/download/images_resized/ec01105.jpg' : '/download/images_resized/ec01v40.jpg'}
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-grow">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-white border border-gray-200 text-ecto-dark mb-2">
              <span
                className={`w-2 h-2 rounded-full ${isStart ? 'bg-emerald-500' : 'bg-ecto-gold'}`}
              />
              {answers.forceV40 && canFitOnStart
                ? 'Выбрана система с запасом для расширения'
                : 'Автоматически подобранная основа комплекта'}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-ecto-dark">
              {isStart
                ? 'ectoControl Start v.1.0'
                : `ectoControl v.4.0${
                    baseUnitItem && baseUnitItem.quantity > 1 ? ` (${baseUnitItem.quantity} блока)` : ''
                  }`}
            </h2>
            {isStart ? (
              <p className="text-xs sm:text-sm text-gray-600 mt-1.5 leading-relaxed">
                Оптимальный выбор под ваши ответы: блок уже содержит встроенную цифровую шину для котла и дальнобойный радиомодуль LoRa — вы получаете полное управление со смартфона без переплаты за избыточные порты.
              </p>
            ) : canFitOnStart && answers.forceV40 ? (
              <p className="text-xs sm:text-sm text-gray-600 mt-1.5 leading-relaxed">
                Вы выбрали старшую платформу <strong>ectoControl v.4.0</strong> с запасом на будущее: к ней в любой момент можно докупить позонное управление комнатами, смесительные контуры, рециркуляцию и охранные датчики.
              </p>
            ) : (
              <div className="text-xs sm:text-sm text-gray-700 mt-1.5 leading-relaxed">
                <span className="font-semibold">Почему подобран ectoControl v.4.0: </span>
                в вашей системе предусмотрены {v40Reasons.join(', ')}.
              </div>
            )}
          </div>
        </div>

        {/* Опция ручного апгрейда «Хочу систему с запасом на будущее» (пункт 3 плана) */}
        {canFitOnStart && (
          <div className="mt-5 pt-4 border-t border-gray-200/70">
            <label className="flex items-start sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-white border border-gray-200 hover:border-ecto-gold transition-colors cursor-pointer select-none">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={answers.forceV40}
                  onChange={e => onUpdate({ forceV40: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-ecto-dark">
                    Хочу систему с запасом для будущего расширения (ectoControl v.4.0)
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Позволит в будущем добавить покомнатное зонирование, смесители тёплого пола, рециркуляцию ГВС и охрану
                  </div>
                </div>
              </div>
              {v40ComparisonDiff !== 0 && (
                <span className="text-xs font-bold whitespace-nowrap px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  {v40ComparisonDiff > 0
                    ? `+${v40ComparisonDiff.toLocaleString('ru-RU')} ₽`
                    : `${v40ComparisonDiff.toLocaleString('ru-RU')} ₽`}
                </span>
              )}
            </label>
          </div>
        )}
      </div>

      {/* Быстрая сводка ответов с переходом на редактирование любого шага */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
          Ваши параметры (нажмите, чтобы изменить)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {stepSummaries.map(s => (
            <button
              key={s.step}
              type="button"
              onClick={() => onSelectStep(s.step)}
              className="p-3 rounded-xl border border-gray-200/80 bg-gray-50/60 hover:bg-white hover:border-ecto-gold text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 group-hover:text-ecto-gold">
                <span>
                  Шаг {s.step} · {s.label}
                </span>
                <span>Изм. ✎</span>
              </div>
              <div className="text-xs font-semibold text-ecto-dark mt-0.5 truncate">{s.text}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Полная спецификация по группам */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-ecto-dark">Спецификация оборудования</h3>
          <button
            type="button"
            onClick={onOpenManualAdd}
            className="px-3.5 py-2 rounded-xl border border-ecto-gold text-ecto-gold text-xs sm:text-sm font-bold hover:bg-amber-50/60 transition-colors cursor-pointer"
          >
            + Добавить позицию вручную
          </button>
        </div>

        {groups.map(group => (
          <div
            key={group.title}
            className="rounded-2xl border border-gray-200/80 bg-white overflow-hidden"
          >
            <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
              {group.title}
            </div>
            <div className="divide-y divide-gray-100">
              {group.list.map((item, idx) => (
                <div
                  key={item.id + idx}
                  className="p-3.5 sm:px-5 flex items-center justify-between gap-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt="" className="w-full h-full object-contain" />
                      ) : (
                        <span className="text-[10px] text-gray-300">Нет фото</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ecto-dark leading-snug">
                        {item.name}
                        {OPTIONAL_ITEMS.includes(item.id) && !item.isManual && (
                          <span className="text-xs text-gray-400 font-normal italic ml-1.5">
                            (рекомендуется)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        Арт: <span className="uppercase">{item.id}</span> ·{' '}
                        {item.price.toLocaleString('ru-RU')} ₽/шт.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-bold text-ecto-dark whitespace-nowrap">
                        {(item.price * item.quantity).toLocaleString('ru-RU')} ₽
                      </div>
                      <div className="text-xs text-gray-500">{item.quantity} шт.</div>
                    </div>
                    {item.isManual && (
                      <button
                        type="button"
                        onClick={() => onRemoveManual(item.id)}
                        className="p-1.5 text-red-400 hover:text-red-600 cursor-pointer"
                        title="Удалить"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Финальный блок цены, PDF и заказа */}
      <div className="rounded-2xl bg-gray-50 border border-gray-200 p-5 sm:p-6 space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-sm text-gray-500 font-medium">Итоговая стоимость комплекта:</div>
            {totalModules > 0 && (
              <div className="text-xs text-gray-400 mt-0.5">
                Ориентировочное место в щите на DIN-рейке: ~{Math.ceil(totalModules)} модулей
              </div>
            )}
          </div>
          <div className="text-3xl font-extrabold text-ecto-dark">
            {totalPrice.toLocaleString('ru-RU')} ₽
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={isGeneratingPDF}
            className="flex items-center justify-center gap-2 px-4 py-3.5 bg-white border border-gray-200 rounded-xl font-bold text-sm text-ecto-dark hover:border-gray-300 hover:bg-gray-100/60 transition-all disabled:opacity-50 cursor-pointer"
          >
            <span>{isGeneratingPDF ? 'Формируем PDF...' : 'Скачать спецификацию PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWiring}
            disabled={isGeneratingWiring}
            className="flex items-center justify-center gap-2 px-4 py-3.5 bg-white border border-gray-200 rounded-xl font-bold text-sm text-ecto-dark hover:border-gray-300 hover:bg-gray-100/60 transition-all disabled:opacity-50 cursor-pointer"
          >
            <span>{isGeneratingWiring ? 'Строим схему...' : 'Схема подключения PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleOrder}
            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-ecto-gold text-white rounded-xl font-bold text-sm sm:text-base hover:bg-[#e6aa00] shadow-lg shadow-amber-200/70 transition-all cursor-pointer"
          >
            <span>Оформить заказ</span>
          </button>
        </div>
      </div>

      {ReadyFileModal}
    </div>
  );
};
