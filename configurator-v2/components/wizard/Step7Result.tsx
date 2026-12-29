import React, { useMemo, useState } from 'react';
import { OPTIONAL_ITEMS } from '../../constants';
import {
  PlatformResolution,
  resolvePlatform,
  WizardAnswers,
} from '../../platformResolver';
import { CartItem } from '../../types';
import { useCartActions } from './useCartActions';
import { Step5Safety } from './Step5Safety';
import { Step6Security } from './Step6Security';
import safetyIcon from '../../assets/icons/safety.png';
import leakIcon from '../../assets/icons/leak.png';

interface Step7ResultProps {
  answers: WizardAnswers;
  resolution: PlatformResolution;
  onUpdate: (patch: Partial<WizardAnswers>) => boolean | void;
  onOpenManualAdd: () => void;
  onRemoveManual: (productId: string) => void;
}

type AddonPanel = 'safety' | 'security' | null;

export const Step7Result: React.FC<Step7ResultProps> = ({
  answers,
  resolution,
  onUpdate,
  onOpenManualAdd,
  onRemoveManual,
}) => {
  const [openAddon, setOpenAddon] = useState<AddonPanel>(null);
  const { cartItems: items, selectedUnitId, canFitOnStart, appState } = resolution;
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

  // Точная разница в стоимости при опции «Хочу систему с запасом (v.4.0)»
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

  const safetyCount =
    answers.gasSensors +
    answers.coSensors +
    answers.wiredSmokeSensors +
    answers.wirelessSmokeSensors +
    answers.pressureSensors +
    answers.wiredLeakSensors +
    answers.wirelessLeakSensors +
    answers.wirelessLeakSensorsLora +
    answers.neptun12 +
    answers.neptun34 +
    answers.neptun1;

  const securityCount =
    answers.wiredMotionSensors +
    answers.wirelessMotionSensors +
    answers.wiredSirens +
    answers.combinedSirens +
    answers.wirelessKeyfobs;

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

  const toggleAddon = (panel: Exclude<AddonPanel, null>) => {
    setOpenAddon(prev => (prev === panel ? null : panel));
  };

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
                Умное управление котлом и бойлером для небольшого дома, встроенные цифровая шина для котлов и радиомодуль LoRa, простая настройка.
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-gray-600 mt-1.5 leading-relaxed">
                Максимальные возможности: управляет каскадом котлов и многоконтурным отоплением, режим охраны, раздельные зоны для перекрытия протечки, расширяемая архитектура.
              </p>
            )}
          </div>
        </div>

        {/* Опция ручного апгрейда «Хочу систему с запасом на будущее» */}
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

      {/* Дополнительные возможности: Безопасность и Охрана (Вариант А: аккордеоны прямо на странице) */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-ecto-dark">
            Дополнить систему безопасностью и охраной
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            По желанию расширьте возможности вашего комплекта — датчики сразу добавятся в спецификацию и схему.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Карточка 1: Безопасность котельной и защита от протечек */}
          <button
            type="button"
            onClick={() => toggleAddon('safety')}
            className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
              openAddon === 'safety' || safetyCount > 0
                ? 'border-ecto-gold bg-amber-50/35 shadow-sm'
                : 'border-gray-200/80 bg-white hover:border-ecto-gold/60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <img src={leakIcon} alt="" className="w-8 h-8 object-contain flex-shrink-0" />
                  <span className="font-bold text-sm sm:text-base text-ecto-dark leading-snug">
                    Безопасность котельной и защита от протечек
                  </span>
                </div>
                {safetyCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-ecto-gold text-white text-xs font-bold whitespace-nowrap flex-shrink-0">
                    +{safetyCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Мгновенные уведомления при утечке газа, угарного газа (CO), задымлении или падении давления. При протечке воды система сама перекроет краны Neptun.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {['Газ', 'Угарный газ (CO)', 'Дым', 'Манометр', 'Протечка и краны Neptun'].map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-xs font-bold text-ecto-gold flex items-center justify-between pt-2 border-t border-gray-100">
              <span>{openAddon === 'safety' ? 'Свернуть настройки' : 'Настроить'}</span>
              <span>{openAddon === 'safety' ? '▴' : '▾'}</span>
            </div>
          </button>

          {/* Карточка 2: Охрана дома */}
          <button
            type="button"
            onClick={() => toggleAddon('security')}
            className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
              openAddon === 'security' || securityCount > 0
                ? 'border-ecto-gold bg-amber-50/35 shadow-sm'
                : 'border-gray-200/80 bg-white hover:border-ecto-gold/60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <img src={safetyIcon} alt="" className="w-8 h-8 object-contain flex-shrink-0" />
                  <span className="font-bold text-sm sm:text-base text-ecto-dark leading-snug">
                    Охрана дома
                  </span>
                </div>
                {securityCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-ecto-gold text-white text-xs font-bold whitespace-nowrap flex-shrink-0">
                    +{securityCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Используйте ту же систему как охранную сигнализацию: контроль проникновения в ваше отсутствие, громкая сирена и постановка на охрану с брелока.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {['Датчики движения', 'Сирены', 'Брелоки охраны'].map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-xs font-bold text-ecto-gold flex items-center justify-between pt-2 border-t border-gray-100">
              <span>{openAddon === 'security' ? 'Свернуть настройки' : 'Настроить'}</span>
              <span>{openAddon === 'security' ? '▴' : '▾'}</span>
            </div>
          </button>
        </div>

        {/* Раскрытая панель аккордеона */}
        {openAddon === 'safety' && (
          <div className="rounded-2xl border-2 border-ecto-gold/70 bg-gray-50/50 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-bold text-base text-ecto-dark">
                Безопасность котельной и защита от протечек
              </div>
              <button
                type="button"
                onClick={() => setOpenAddon(null)}
                className="text-xs font-bold text-gray-500 hover:text-ecto-dark px-3 py-1.5 rounded-lg bg-white border border-gray-200 cursor-pointer"
              >
                Готово ▴
              </button>
            </div>
            <Step5Safety answers={answers} onUpdate={onUpdate} embedded />
          </div>
        )}

        {openAddon === 'security' && (
          <div className="rounded-2xl border-2 border-ecto-gold/70 bg-gray-50/50 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-bold text-base text-ecto-dark">Охрана дома</div>
              <button
                type="button"
                onClick={() => setOpenAddon(null)}
                className="text-xs font-bold text-gray-500 hover:text-ecto-dark px-3 py-1.5 rounded-lg bg-white border border-gray-200 cursor-pointer"
              >
                Готово ▴
              </button>
            </div>
            <Step6Security answers={answers} onUpdate={onUpdate} embedded />
          </div>
        )}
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
