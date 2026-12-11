import React from 'react';
import { BOILER_BRANDS } from '../constants';
import { AppState, ConnectionType } from '../types';
import { Helper } from './ui/Helper';
import { CustomSelect } from './ui/CustomSelect';
import boilerIcon from '../assets/icons/boiler.png';
import boilerRoomIcon from '../assets/icons/boiler-room.png';

interface BoilerSectionProps {
  baseUnitId?: 'ec01v40' | 'ec01105';
  backupBoiler?: boolean;
  boilerCascade?: boolean;
  boilerPump?: boolean;
  boilers: AppState['boilers'];
  outdoorSensor: boolean;
  onUpdate: (updates: Partial<AppState>) => boolean | void;
}

export const BoilerSection: React.FC<BoilerSectionProps> = ({ 
  baseUnitId, 
  backupBoiler = false, 
  boilerCascade = false,
  boilerPump = false, 
  boilers, 
  outdoorSensor, 
  onUpdate 
}) => {
  const isStart = baseUnitId === 'ec01105';
  const maxBoilers = isStart ? 1 : 10;
  const isCascadeLocked = boilers.length >= 3;
  const isCascadeActive = isCascadeLocked || boilerCascade;
  
  const handleAddBoiler = () => {
    if (boilers.length < maxBoilers) {
      const nextBoilers = [...boilers, { brand: '', model: '', id: Date.now().toString() }];
      onUpdate(nextBoilers.length >= 3 ? { boilers: nextBoilers, boilerCascade: true } : { boilers: nextBoilers });
    }
  };

  const handleToggleBoilerOption = (index: number, field: 'hasTempSensor' | 'hasPump', checked: boolean) => {
    const newBoilers = [...boilers];
    newBoilers[index] = { ...newBoilers[index], [field]: checked };
    onUpdate({ boilers: newBoilers });
  };

  const handleUpdateBoiler = (index: number, field: 'brand' | 'model', value: string) => {
    const newBoilers = [...boilers];
    newBoilers[index] = { ...newBoilers[index], [field]: value };
    
    // Reset model if brand changes
    if (field === 'brand') {
      newBoilers[index].model = '';
    }

    // Determine Connection Type if model changes
    if (field === 'model') {
       const brandObj = BOILER_BRANDS.find(b => b.name === newBoilers[index].brand);
       const modelObj = brandObj?.models.find(m => m.name === value);
       if (modelObj) {
         // We inject type into the state object for logic processing
         (newBoilers[index] as any).type = modelObj.connectionType;
       }
    }

    onUpdate({ boilers: newBoilers });
  };

  const handleRemoveBoiler = (index: number) => {
    const newBoilers = boilers.filter((_, i) => i !== index);
    onUpdate({ boilers: newBoilers });
  };

  return (
    <div className="bg-white rounded-2xl p-4 md:p-8 shadow-sm border border-gray-100 mb-8">
      <div className="flex items-center gap-2.5 sm:gap-3.5 mb-6">
        <img
          src={isStart ? boilerRoomIcon : boilerIcon}
          alt=""
          className="w-9 h-9 sm:w-11 sm:h-11 object-contain flex-shrink-0"
        />
        <h3 className="text-lg sm:text-xl font-bold uppercase text-ecto-dark leading-tight">
          {isStart ? 'Оборудование котельной' : 'Источник тепла'}
        </h3>
      </div>
      
      <div className="space-y-6">
        <label className="font-bold block text-sm md:text-base text-ecto-lightgray uppercase tracking-wider">Котел</label>
        
        {boilers.map((boiler, index) => {
           const brandObj = BOILER_BRANDS.find(b => b.name === boiler.brand);
           
           const brandOptions = BOILER_BRANDS.map(b => ({
             value: b.name === '------------------------------' ? 'SEPARATOR' : b.name,
             label: b.name,
             disabled: b.models.length === 0 && b.name !== '------------------------------'
           }));

           return (
            <div key={boiler.id} className="bg-gray-50 p-4 md:p-6 rounded-xl border border-gray-100 transition-all hover:shadow-md">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label className="block text-xs font-bold text-ecto-lightgray mb-2">Марка</label>
                  <CustomSelect
                    value={boiler.brand}
                    onChange={(val) => handleUpdateBoiler(index, 'brand', val)}
                    options={brandOptions}
                    placeholder="Выберите марку"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-ecto-lightgray mb-2">Модель</label>
                  <CustomSelect
                    value={boiler.model}
                    onChange={(val) => handleUpdateBoiler(index, 'model', val)}
                    options={brandObj?.models.map(m => ({ value: m.name, label: m.name })) || []}
                    placeholder="Выберите модель"
                    disabled={!boiler.brand || brandObj?.models.length === 0}
                  />
                </div>
              </div>

              {isStart && boiler.model && (() => {
                const connectionType = (boiler as any).type as ConnectionType;
                
                const isDigitalBus = [
                  ConnectionType.OPENTHERM,
                  ConnectionType.EBUS,
                  ConnectionType.NAVIEN,
                  ConnectionType.RINNAI,
                  ConnectionType.BSB
                ].includes(connectionType);

                const isRelay = [
                  ConnectionType.RELAY,
                  ConnectionType.CONTACTOR
                ].includes(connectionType);

                if (isDigitalBus) {
                  return (
                    <div className="mt-4 text-xs text-green-600 bg-green-50 px-3 py-2.5 rounded-xl border border-green-100 font-medium font-sans">
                      <span>Подключение к встроенной цифровой шине (внешний адаптер не требуется)</span>
                    </div>
                  );
                } else if (isRelay) {
                  return (
                    <div className="mt-4 text-xs text-green-600 bg-green-50 px-3 py-2.5 rounded-xl border border-green-100 font-medium font-sans">
                      <span>Подключение к встроенному реле Start v.1.0</span>
                    </div>
                  );
                } else if (connectionType) {
                  return (
                    <div className="mt-4 text-xs text-amber-600 bg-amber-50 px-3 py-2.5 rounded-xl border border-amber-100 font-medium font-sans">
                      <span>Подключение через внешний адаптер цифровой шины</span>
                    </div>
                  );
                }
                return null;
              })()}

              {!isStart && boiler.model && (
                <div className="mt-4 pt-3.5 border-t border-gray-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-gray-100">
                    <span className="text-xs sm:text-sm font-medium text-ecto-dark flex items-center min-w-0">
                      <span>Датчик t°C котла</span>
                      <Helper text="Отдельный проводной датчик температуры теплоносителя для этого котла. Добавит в корзину датчик температуры теплоносителя." />
                    </span>
                    <label className="cursor-pointer flex-shrink-0">
                      <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${boiler.hasTempSensor ? 'bg-ecto-gold' : 'bg-gray-200'}`}>
                        <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform duration-200 ${boiler.hasTempSensor ? 'translate-x-5' : ''}`}></div>
                      </div>
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={Boolean(boiler.hasTempSensor)}
                        onChange={(e) => handleToggleBoilerOption(index, 'hasTempSensor', e.target.checked)}
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-gray-100">
                    <span className="text-xs sm:text-sm font-medium text-ecto-dark flex items-center min-w-0">
                      <span>Котловой насос</span>
                      <Helper text="Управление внешним циркуляционным насосом этого котла. Займет 1 релейный выход в системе ectoControl." />
                    </span>
                    <label className="cursor-pointer flex-shrink-0">
                      <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${boiler.hasPump ? 'bg-ecto-gold' : 'bg-gray-200'}`}>
                        <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform duration-200 ${boiler.hasPump ? 'translate-x-5' : ''}`}></div>
                      </div>
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={Boolean(boiler.hasPump)}
                        onChange={(e) => handleToggleBoilerOption(index, 'hasPump', e.target.checked)}
                      />
                    </label>
                  </div>
                </div>
              )}

              {index > 0 && (
                <button 
                  onClick={() => handleRemoveBoiler(index)}
                  className="text-red-500 text-xs mt-4 hover:underline font-medium"
                >
                  Удалить котел
                </button>
              )}
            </div>
           );
        })}

        {boilers.length < maxBoilers ? (
          <button 
            onClick={handleAddBoiler}
            className="flex items-center text-sm font-bold text-ecto-blue hover:text-ecto-gold transition-colors mt-2"
          >
            <div className="w-6 h-6 border-2 border-current flex items-center justify-center mr-2 rounded-full text-lg leading-none pb-0.5">+</div>
            ДОБАВИТЬ КОТЕЛ
          </button>
        ) : null}

        {!isStart && boilers.length >= 2 && (
          <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3.5 sm:p-4 mt-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-sm font-medium text-ecto-dark flex items-center">
                <span>Режим работы котлов</span>
                <Helper text="«Основной / резерв» — один котёл основной, второй резервный (датчик гидрострелки не добавляется). «Каскад» — котлы работают совместно на общую гидрострелку; добавит в корзину датчик температуры теплоносителя. При 3 и более котлах каскад активен автоматически." />
              </div>

              <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl border border-gray-200 w-full sm:w-auto sm:min-w-[260px]">
                <button
                  type="button"
                  disabled={isCascadeLocked}
                  onClick={() => onUpdate({ boilerCascade: false })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all text-center whitespace-nowrap ${
                    !isCascadeActive
                      ? 'bg-ecto-gold text-white shadow-sm'
                      : isCascadeLocked
                        ? 'text-gray-300 cursor-not-allowed'
                        : 'text-ecto-dark hover:bg-gray-50'
                  }`}
                >
                  Основной / резерв
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ boilerCascade: true })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all text-center whitespace-nowrap ${
                    isCascadeActive
                      ? 'bg-ecto-gold text-white shadow-sm'
                      : 'text-ecto-dark hover:bg-gray-50'
                  }`}
                >
                  Каскад
                </button>
              </div>
            </div>
            {isCascadeLocked && (
              <p className="text-xs text-gray-500 mt-2">
                При 3 и более котлах активен каскадный режим — в комплект добавлен датчик гидрострелки.
              </p>
            )}
          </div>
        )}

        {isStart && (
          <>
            <div className="flex justify-between items-center py-4 border-t border-gray-100 mt-4">
              <label className="text-sm md:text-base font-medium text-ecto-dark flex items-center cursor-pointer select-none">
                Подключение резервного котла
                <Helper text="ectoControl Start v.1.0 поддерживает подключение только одного основного котла. Активируйте этот пункт, если нужно подключить запуск резервного котла при остановке основного." />
              </label>
              <label className="cursor-pointer flex-shrink-0">
                <div className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ease-in-out ${backupBoiler ? 'bg-ecto-gold' : 'bg-gray-200'}`}>
                   <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-300 ease-in-out ${backupBoiler ? 'translate-x-6' : ''}`}></div>
                </div>
                <input type="checkbox" className="hidden" checked={backupBoiler} onChange={(e) => onUpdate({ backupBoiler: e.target.checked })} />
              </label>
            </div>

            <div className="flex justify-between items-center py-4 border-t border-gray-100 mt-4">
              <label className="text-sm md:text-base font-medium text-ecto-dark flex items-center cursor-pointer select-none">
                Насос загрузки бойлера
                <Helper text="Если в системе предусмотрен отдельный насос для бойлера (ГВС), этот пункт добавит его управление и датчик температуры для бойлера." />
              </label>
              <label className="cursor-pointer flex-shrink-0">
                <div className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ease-in-out ${boilerPump ? 'bg-ecto-gold' : 'bg-gray-200'}`}>
                   <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-300 ease-in-out ${boilerPump ? 'translate-x-6' : ''}`}></div>
                </div>
                <input type="checkbox" className="hidden" checked={boilerPump} onChange={(e) => onUpdate({ boilerPump: e.target.checked })} />
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
