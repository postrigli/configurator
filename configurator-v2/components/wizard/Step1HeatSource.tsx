import React from 'react';
import { BOILER_BRANDS } from '../../constants';
import { ConnectionType } from '../../types';
import {
  BoilerMode,
  resolveBoilerConnectionType,
  WizardAnswers,
  WizardBoilerEntry,
} from '../../platformResolver';
import { SearchableSelect } from '../ui/SearchableSelect';
import { Helper } from '../ui/Helper';
import boilerIcon from '../../assets/icons/boiler.png';

interface Step1HeatSourceProps {
  answers: WizardAnswers;
  onUpdate: (patch: Partial<WizardAnswers>) => void;
}

const DIGITAL_BUS_TYPES = new Set<ConnectionType>([
  ConnectionType.OPENTHERM,
  ConnectionType.EBUS,
  ConnectionType.BSB,
  ConnectionType.NAVIEN,
  ConnectionType.RINNAI,
  ConnectionType.ARDERIA,
  ConnectionType.LEMAX,
  ConnectionType.KITURAMI,
  ConnectionType.EMS_PLUS,
  ConnectionType.V0_10,
]);

const connectionBadge = (brand: string, model: string) => {
  const type = resolveBoilerConnectionType(brand, model);
  if (!type) return null;
  if (DIGITAL_BUS_TYPES.has(type)) {
    return (
      <div className="mt-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-2 rounded-xl flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
        <span>
          Цифровое управление по шине <strong>{type}</strong> — плавная регулировка мощности, контроль параметров и кодов ошибок котла.
        </span>
      </div>
    );
  }
  return (
    <div className="mt-3 text-xs text-slate-600 bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-slate-400 flex-shrink-0" />
      <span>
        Релейное управление (<strong>{type}</strong>) — включение и отключение нагрева по заданной температуре.
      </span>
    </div>
  );
};

export const Step1HeatSource: React.FC<Step1HeatSourceProps> = ({ answers, onUpdate }) => {
  const sepIdx = BOILER_BRANDS.findIndex(b => b.name === '------------------------------');
  const featuredBrandOptions = (sepIdx > 0 ? BOILER_BRANDS.slice(0, sepIdx) : []).map(b => ({
    value: b.name,
    label: b.name,
  }));
  const brandOptions = (sepIdx >= 0 ? BOILER_BRANDS.slice(sepIdx + 1) : BOILER_BRANDS).map(b => ({
    value: b.name,
    label: b.name,
    disabled: b.models.length === 0,
  }));

  const updateBoilerAt = (index: number, field: 'brand' | 'model', val: string) => {
    const list = [...answers.boilers];
    while (list.length <= index) {
      list.push({ id: `b-${Date.now()}-${list.length}`, brand: '', model: '' });
    }
    const current = { ...list[index], [field]: val };
    if (field === 'brand') {
      current.model = '';
      current.type = undefined;
    } else {
      current.type = resolveBoilerConnectionType(current.brand, val);
    }
    list[index] = current;
    onUpdate({ boilers: list });
  };

  const handleModeChange = (mode: BoilerMode) => {
    let nextBoilers: WizardBoilerEntry[] = [...answers.boilers];
    if (mode === 'single') {
      nextBoilers = [nextBoilers[0] || { id: 'b-1', brand: '', model: '' }];
    } else if (mode === 'backup') {
      if (!answers.simpleBackupRelay && nextBoilers.length < 2) {
        nextBoilers = [
          nextBoilers[0] || { id: 'b-1', brand: '', model: '' },
          { id: `b-${Date.now()}`, brand: '', model: '' },
        ];
      }
    } else if (mode === 'cascade') {
      if (nextBoilers.length < 2) {
        nextBoilers = [
          nextBoilers[0] || { id: 'b-1', brand: '', model: '' },
          { id: `b-${Date.now()}`, brand: '', model: '' },
        ];
      }
    }
    onUpdate({ boilerMode: mode, boilers: nextBoilers });
  };

  const handleBackupTypeToggle = (simpleRelay: boolean) => {
    let nextBoilers = [...answers.boilers];
    if (!simpleRelay && nextBoilers.length < 2) {
      nextBoilers = [
        nextBoilers[0] || { id: 'b-1', brand: '', model: '' },
        { id: `b-${Date.now()}`, brand: '', model: '' },
      ];
    }
    onUpdate({ simpleBackupRelay: simpleRelay, boilers: nextBoilers });
  };

  const addCascadeBoiler = () => {
    if (answers.boilers.length >= 10) return;
    onUpdate({
      boilers: [...answers.boilers, { id: `b-${Date.now()}`, brand: '', model: '' }],
    });
  };

  const removeBoilerAt = (idx: number) => {
    const next = answers.boilers.filter((_, i) => i !== idx);
    if (answers.boilerMode === 'cascade' && next.length < 2) {
      onUpdate({ boilerMode: 'single', boilers: next });
    } else {
      onUpdate({ boilers: next });
    }
  };

  const renderBoilerCard = (entry: WizardBoilerEntry, idx: number, title: string, removable: boolean) => {
    const brandObj = BOILER_BRANDS.find(b => b.name === entry.brand);
    const modelOptions = (brandObj?.models || []).map(m => ({ value: m.name, label: m.name }));

    return (
      <div key={entry.id} className="bg-gray-50/80 border border-gray-200/70 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{title}</span>
          {removable && (
            <button
              type="button"
              onClick={() => removeBoilerAt(idx)}
              className="text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer"
            >
              Удалить
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Марка котла</label>
            <SearchableSelect
              value={entry.brand}
              onChange={val => updateBoilerAt(idx, 'brand', val)}
              options={brandOptions}
              featuredOptions={featuredBrandOptions}
              featuredLabel="Популярные марки"
              placeholder="Выберите или введите марку..."
              searchPlaceholder="Например: Baxi, Protherm, Vaillant..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Модель</label>
            <SearchableSelect
              value={entry.model}
              onChange={val => updateBoilerAt(idx, 'model', val)}
              options={modelOptions}
              placeholder={entry.brand ? 'Выберите модель...' : 'Сначала выберите марку'}
              searchPlaceholder="Поиск модели..."
              disabled={!entry.brand || modelOptions.length === 0}
            />
          </div>
        </div>
        {entry.brand && entry.model && connectionBadge(entry.brand, entry.model)}
      </div>
    );
  };

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3.5">
        <img src={boilerIcon} alt="" className="w-10 h-10 sm:w-12 sm:h-12 object-contain flex-shrink-0" />
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-ecto-gold mb-0.5">Шаг 1 из 4</div>
          <h2 className="text-xl sm:text-2xl font-bold text-ecto-dark leading-tight">
            Какой у вас источник тепла?
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Укажите ваш котёл — конфигуратор сам определит тип подключения и нужные адаптеры.
          </p>
        </div>
      </div>

      {/* Вопрос 1: Сколько котлов */}
      <div>
        <label className="block text-sm sm:text-base font-bold text-ecto-dark mb-3">
          1. Сколько котлов в вашей котельной?
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              mode: 'single' as BoilerMode,
              title: 'Один котёл',
              desc: 'Основной газовый, электрический или твердотопливный котёл',
            },
            {
              mode: 'backup' as BoilerMode,
              title: 'Основной + резервный',
              desc: 'Второй котёл автоматически включается при аварии основного',
            },
            {
              mode: 'cascade' as BoilerMode,
              title: 'Каскад котлов',
              desc: 'Котлы работают совместно на общую гидрострелку',
            },
          ].map(card => {
            const active = answers.boilerMode === card.mode;
            return (
              <button
                key={card.mode}
                type="button"
                onClick={() => handleModeChange(card.mode)}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? 'border-ecto-gold bg-amber-50/40 shadow-sm'
                    : 'border-gray-100 bg-white hover:border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-sm sm:text-base text-ecto-dark">{card.title}</span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      active ? 'border-ecto-gold bg-ecto-gold' : 'border-gray-300'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <span className="text-xs text-gray-500 leading-relaxed">{card.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Вопрос 2: Марка и модель котла(ов) */}
      <div className="space-y-3.5">
        <label className="block text-sm sm:text-base font-bold text-ecto-dark">
          2. Выберите марку и модель котла
          <Helper text="Если точной модели нет в списке или котёл управляется обычным комнатным термостатом, выберите в начале списка «Котел с входом термостата» (или тип шины: OpenTherm / eBus / BSB)." />
        </label>

        {answers.boilerMode === 'single' &&
          renderBoilerCard(answers.boilers[0] || { id: 'b-1', brand: '', model: '' }, 0, 'Основной котёл', false)}

        {answers.boilerMode === 'backup' && (
          <div className="space-y-3.5">
            {renderBoilerCard(answers.boilers[0] || { id: 'b-1', brand: '', model: '' }, 0, 'Основной котёл', false)}

            <div className="bg-amber-50/40 border border-amber-200/70 rounded-2xl p-4 space-y-3">
              <div className="text-xs sm:text-sm font-semibold text-ecto-dark">
                Как управлять резервным котлом?
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleBackupTypeToggle(true)}
                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-all cursor-pointer ${
                    answers.simpleBackupRelay
                      ? 'border-ecto-gold bg-white font-semibold text-ecto-dark shadow-sm'
                      : 'border-gray-200 bg-white/60 text-gray-600 hover:bg-white'
                  }`}
                >
                  <div>Простой запуск по реле (сухой контакт)</div>
                  <div className="text-xs font-normal text-gray-500 mt-0.5">
                    Подходит для большинства электрокотлов в резерве
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleBackupTypeToggle(false)}
                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-all cursor-pointer ${
                    !answers.simpleBackupRelay
                      ? 'border-ecto-gold bg-white font-semibold text-ecto-dark shadow-sm'
                      : 'border-gray-200 bg-white/60 text-gray-600 hover:bg-white'
                  }`}
                >
                  <div>Указать точную модель второго котла</div>
                  <div className="text-xs font-normal text-gray-500 mt-0.5">
                    Если резервный котёл тоже подключается по цифровой шине
                  </div>
                </button>
              </div>
            </div>

            {!answers.simpleBackupRelay &&
              renderBoilerCard(
                answers.boilers[1] || { id: 'b-2', brand: '', model: '' },
                1,
                'Резервный котёл',
                false,
              )}
          </div>
        )}

        {answers.boilerMode === 'cascade' && (
          <div className="space-y-3">
            {answers.boilers.map((b, idx) =>
              renderBoilerCard(b, idx, `Котёл №${idx + 1} в каскаде`, answers.boilers.length > 2),
            )}
            {answers.boilers.length < 10 && (
              <button
                type="button"
                onClick={addCascadeBoiler}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-ecto-gold text-sm font-bold text-ecto-dark hover:bg-amber-50/50 transition-colors cursor-pointer"
              >
                <span className="text-ecto-gold text-lg leading-none">+</span>
                Добавить ещё котёл в каскад
              </button>
            )}
            <p className="text-xs text-gray-500">
              Для согласованной работы каскада в комплект автоматически добавляется датчик температуры гидрострелки.
            </p>
          </div>
        )}
      </div>

      {/* Вопрос 3: Погодозависимая автоматика (уличный датчик) */}
      <div className="pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between gap-4 bg-gray-50/70 border border-gray-200/70 rounded-2xl p-4">
          <div>
            <div className="text-sm sm:text-base font-bold text-ecto-dark flex items-center">
              3. Погодозависимая автоматика (датчик улицы)
              <Helper text="Проводной уличный датчик температуры позволяет системе заранее повышать или снижать температуру теплоносителя при резкой смене погоды, экономя газ/электричество и избегая перетопа." />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Автоматическая работа котла/контуров по температуре на улице. Можно использовать интернет-датчик, но проводной надежнее.
            </p>
          </div>
          <div className="flex bg-white p-1 rounded-xl border border-gray-200 flex-shrink-0">
            <button
              type="button"
              onClick={() => onUpdate({ outdoorSensor: false })}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !answers.outdoorSensor ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Нет
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ outdoorSensor: true })}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                answers.outdoorSensor ? 'bg-ecto-gold text-white shadow-sm' : 'text-gray-500 hover:text-ecto-dark'
              }`}
            >
              Да
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
