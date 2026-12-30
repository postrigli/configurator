import { AppState, CartItem, ConnectionType } from './types';
import { BOILER_BRANDS, PRODUCTS } from './constants';
import { calculateCart, isUnsupportedOnStart } from './logic';
import { checkV40Limits, countNeptun } from './wiring/model';

export type BoilerMode = 'single' | 'backup' | 'cascade';

export interface WizardBoilerEntry {
  id: string;
  brand: string;
  model: string;
  type?: ConnectionType;
}

export interface WizardAnswers {
  // Шаг 1: Источник тепла
  boilerMode: BoilerMode;
  /** Для режима 'backup': true — простой запуск резервного котла по сухому контакту (совместим со Start), false — выбор марки/модели 2-го котла */
  simpleBackupRelay: boolean;
  boilers: WizardBoilerEntry[];
  outdoorSensor: boolean;

  // Шаг 2: Котельная и ГВС
  boilerPump: number; // 0..10
  recirculationPump: boolean;
  heatingPumps: number;
  mixingValves: number;

  // Шаг 3: Зонирование
  zones: number;
  zonesWithTwoSources: number;
  manifoldServos: number;

  // Шаг 4: Климат и термостаты
  wiredSensors: number;
  wirelessRadioSensors: number;
  wirelessSensors: number; // LoRa датчики температуры воздуха
  wiredThermostats: number;
  wirelessThermostats: number;
  ntcFloorSensors: number;
  ownThermostats: number;
  floorSensors: number;

  // Шаг 5: Безопасность и протечки
  gasSensors: number;
  coSensors: number;
  wiredSmokeSensors: number;
  wirelessSmokeSensors: number;
  pressureSensors: number;
  wiredLeakSensors: number;
  wirelessLeakSensors: number;
  wirelessLeakSensorsLora: number;
  neptun12: number;
  neptun34: number;
  neptun1: number;

  // Шаг 6: Охрана
  wiredMotionSensors: number;
  wirelessMotionSensors: number;
  wiredSirens: number;
  combinedSirens: number;
  wirelessKeyfobs: number;

  // Ручные позиции, номер заказа и принудительный выбор v.4.0 «на вырост»
  manualItems: { productId: string; quantity: number }[];
  hiddenItems: string[];
  customOrderNumber: string;
  forceV40: boolean;
}

export const getInitialWizardAnswers = (): WizardAnswers => ({
  boilerMode: 'single',
  simpleBackupRelay: true,
  boilers: [{ id: 'b-1', brand: '', model: '' }],
  outdoorSensor: false,

  boilerPump: 0,
  recirculationPump: false,
  heatingPumps: 0,
  mixingValves: 0,

  zones: 0,
  zonesWithTwoSources: 0,
  manifoldServos: 0,

  wiredSensors: 0,
  wirelessRadioSensors: 0,
  wirelessSensors: 0,
  wiredThermostats: 0,
  wirelessThermostats: 0,
  ntcFloorSensors: 0,
  ownThermostats: 0,
  floorSensors: 0,

  gasSensors: 0,
  coSensors: 0,
  wiredSmokeSensors: 0,
  wirelessSmokeSensors: 0,
  pressureSensors: 0,
  wiredLeakSensors: 0,
  wirelessLeakSensors: 0,
  wirelessLeakSensorsLora: 0,
  neptun12: 0,
  neptun34: 0,
  neptun1: 0,

  wiredMotionSensors: 0,
  wirelessMotionSensors: 0,
  wiredSirens: 0,
  combinedSirens: 0,
  wirelessKeyfobs: 0,

  manualItems: [],
  hiddenItems: [],
  customOrderNumber: '',
  forceV40: false,
});

export const resolveBoilerConnectionType = (brand: string, model: string): ConnectionType | undefined => {
  if (!brand || !model) return undefined;
  const brandObj = BOILER_BRANDS.find(b => b.name === brand);
  return brandObj?.models.find(m => m.name === model)?.connectionType;
};

const normalizeBoilers = (entries: WizardBoilerEntry[]): AppState['boilers'] =>
  entries.map(entry => {
    const resolvedType = entry.type ?? resolveBoilerConnectionType(entry.brand, entry.model);
    const out: { brand: string; model: string; id: string; type?: ConnectionType } = {
      id: entry.id,
      brand: entry.brand,
      model: entry.model,
    };
    if (resolvedType) out.type = resolvedType;
    return out as AppState['boilers'][number];
  });

export interface PlatformResolution {
  /** Может ли конфигурация работать на ectoControl Start v.1.0 без потери функций */
  canFitOnStart: boolean;
  /** Итоговый выбранный базовый блок */
  selectedUnitId: 'ec01105' | 'ec01v40';
  /** Причины, по которым требуется ectoControl v.4.0 (пусто, если укладывается в Start) */
  v40Reasons: string[];
  /** Готовый AppState для передачи в calculateCart и buildWiring */
  appState: AppState;
  /** Рассчитанная корзина */
  cartItems: CartItem[];
  /** Причина превышения лимита 3 блоков v.4.0 (если превышен) */
  complexSystemReason: string | null;
}

/**
 * Собирает AppState под конкретную платформу ('ec01105' или 'ec01v40') с учётом
 * умного маппинга беспроводных датчиков (868 МГц vs LoRa) и резервного котла.
 */
export const buildAppStateForUnit = (
  answers: WizardAnswers,
  unitId: 'ec01105' | 'ec01v40',
): AppState => {
  const isStart = unitId === 'ec01105';
  const normalized = normalizeBoilers(answers.boilers);
  const firstBoiler = normalized[0] || { id: 'b-1', brand: '', model: '' };

  let boilers: AppState['boilers'] = [firstBoiler];
  let backupBoiler = false;
  let boilerCascade = false;

  if (answers.boilerMode === 'single') {
    boilers = [firstBoiler];
  } else if (answers.boilerMode === 'backup') {
    if (isStart) {
      boilers = [firstBoiler];
      backupBoiler = true;
    } else if (answers.simpleBackupRelay) {
      const relayBackup = {
        id: 'backup-relay',
        brand: 'Котел с входом термостата',
        model: 'Котел с входом термостата',
        type: ConnectionType.RELAY,
      } as unknown as AppState['boilers'][number];
      boilers = [firstBoiler, relayBackup];
      boilerCascade = false;
    } else {
      boilers = normalized.slice(0, 2);
      boilerCascade = false;
    }
  } else {
    // cascade
    boilers = normalized.length >= 2 ? normalized : [firstBoiler];
    boilerCascade = true;
  }

  const zones = Math.max(0, answers.zones);
  const zonesWithTwoSources = Math.min(Math.max(0, answers.zonesWithTwoSources), zones);
  const ntcFloorSensors = Math.min(Math.max(0, answers.ntcFloorSensors), answers.wiredThermostats);

  return {
    baseUnitId: unitId,
    backupBoiler,
    boilerCascade,
    boilers,
    outdoorSensor: answers.outdoorSensor,
    heatingPumps: answers.heatingPumps,
    boilerPump: answers.boilerPump,
    recirculationPump: answers.recirculationPump,
    mixingValves: answers.mixingValves,
    manifoldServos: zones > 0 ? answers.manifoldServos : 0,
    zones,
    zonesWithTwoSources,
    wiredSensors: answers.wiredSensors,
    wirelessRadioSensors: answers.wirelessRadioSensors,
    wirelessSensors: answers.wirelessSensors,
    wiredThermostats: answers.wiredThermostats,
    wirelessThermostats: answers.wirelessThermostats,
    ownThermostats: answers.ownThermostats,
    floorSensors: answers.floorSensors,
    ntcFloorSensors,
    gasSensors: answers.gasSensors,
    coSensors: answers.coSensors,
    pressureSensors: answers.pressureSensors,
    wiredSmokeSensors: answers.wiredSmokeSensors,
    wirelessSmokeSensors: answers.wirelessSmokeSensors,
    wiredLeakSensors: answers.wiredLeakSensors,
    wirelessLeakSensors: answers.wirelessLeakSensors,
    wirelessLeakSensorsLora: answers.wirelessLeakSensorsLora,
    wiredMotionSensors: answers.wiredMotionSensors,
    wirelessMotionSensors: answers.wirelessMotionSensors,
    wiredSirens: answers.wiredSirens,
    combinedSirens: answers.combinedSirens,
    wirelessKeyfobs: answers.wirelessKeyfobs,
    neptun12: answers.neptun12,
    neptun34: answers.neptun34,
    neptun1: answers.neptun1,
    manualItems: answers.manualItems,
    hiddenItems: answers.hiddenItems,
    customOrderNumber: answers.customOrderNumber,
  };
};

/**
 * Определяет, подходит ли ectoControl Start v.1.0, или требуется ectoControl v.4.0,
 * возвращает список понятных пользователю причин и итоговый расчёт корзины.
 */
export const resolvePlatform = (answers: WizardAnswers): PlatformResolution => {
  const reasons: string[] = [];

  // 1. Котлы
  if (answers.boilerMode === 'cascade') {
    reasons.push('каскадное управление несколькими котлами');
  } else if (answers.boilerMode === 'backup' && !answers.simpleBackupRelay) {
    reasons.push('индивидуальное управление вторым котлом по выбранной модели');
  }

  // 2. Котельная и ГВС
  if (answers.boilerPump > 1) {
    reasons.push(`управление несколькими бойлерами ГВС (${answers.boilerPump} шт.)`);
  }
  if (answers.recirculationPump) {
    reasons.push('управление насосом рециркуляции ГВС');
  }
  if (answers.heatingPumps > 0) {
    reasons.push(`управление циркуляционными насосами контуров (${answers.heatingPumps} шт.)`);
  }
  if (answers.mixingValves > 0) {
    reasons.push(`управление 3-ходовыми смесительными клапанами (${answers.mixingValves} шт.)`);
  }

  // 3. Зонирование
  if (answers.zones > 0) {
    reasons.push(`покомнатное управление температурой (${answers.zones} зон)`);
  }

  // 4. Термостаты и датчики
  if (answers.wirelessRadioSensors > 0) {
    reasons.push('беспроводные датчики температуры 868 МГц');
  }
  const totalThermostats = answers.wiredThermostats + answers.wirelessThermostats;
  if (totalThermostats > 1) {
    reasons.push(`подключение нескольких комнатных термостатов (${totalThermostats} шт.)`);
  }
  if (answers.ntcFloorSensors > 0) {
    reasons.push('датчик температуры пола NTC для проводного термостата');
  }

  // 5. Безопасность и протечки
  if (answers.coSensors > 0) {
    reasons.push('беспроводной датчик угарного газа (CO)');
  }
  if (answers.wirelessSmokeSensors > 0) {
    reasons.push('беспроводные датчики дыма');
  }
  if (answers.wirelessLeakSensors > 0) {
    reasons.push('беспроводные датчики протечки воды');
  }
  if (answers.wirelessLeakSensorsLora > 0) {
    reasons.push('беспроводные датчики протечки воды LoRa');
  }

  const trialStartState = buildAppStateForUnit(answers, 'ec01105');
  if (countNeptun(trialStartState) > 3) {
    reasons.push('подключение более 3 кранов перекрытия воды Neptun');
  }

  // 6. Охрана
  const securityCount =
    answers.wiredMotionSensors +
    answers.wirelessMotionSensors +
    answers.wiredSirens +
    answers.combinedSirens +
    answers.wirelessKeyfobs;
  if (securityCount > 0) {
    reasons.push('функции охранной сигнализации (датчики движения, сирены, брелоки)');
  }

  // 7. Ручные товары и аппаратные лимиты портов Start
  const hasUnsupportedManual = answers.manualItems.some(item => {
    const prod = PRODUCTS.find(p => p.id === item.productId);
    if (!prod) return false;
    if (item.productId === 'ec01055' && item.quantity > 1) return true;
    return isUnsupportedOnStart(prod);
  });
  if (hasUnsupportedManual) {
    reasons.push('добавлено оборудование, совместимое только с ectoControl v.4.0');
  }

  const manualContactUsage = answers.manualItems.reduce((sum, item) => {
    const port = PRODUCTS.find(p => p.id === item.productId)?.consumesPort;
    return sum + (port?.type === 'CONTACT' ? port.amount * item.quantity : 0);
  }, 0);
  const totalContactUsage =
    answers.ownThermostats +
    answers.gasSensors +
    answers.pressureSensors * 2 +
    answers.wiredSmokeSensors +
    answers.wiredLeakSensors +
    answers.wiredMotionSensors +
    manualContactUsage;

  if (totalContactUsage > 9) {
    reasons.push(`более 9 контактных входов для проводных датчиков (${totalContactUsage})`);
  }

  // Если пока укладываемся в Start — проверим итоговую корзину Start на лимиты 32 DOP и 32 LoRa
  let trialStartCart: CartItem[] | null = null;
  if (reasons.length === 0) {
    trialStartCart = calculateCart(trialStartState);
    const dopCount = trialStartCart
      .filter(
        item =>
          item.consumesPort?.type === 'DOP' &&
          item.id !== 'ec01105' &&
          item.id !== 'ec01v40' &&
          item.id !== 'ec01033' &&
          item.id !== 'ec01107',
      )
      .reduce((sum, item) => sum + item.quantity, 0);
    if (dopCount > 32) {
      reasons.push('превышен лимит 32 устройств RS485 для блока Start');
    }

    const loraCount = trialStartCart
      .filter(item => item.consumesPort?.type === 'LORA' && item.id !== 'ec01105' && item.id !== 'ec01v40')
      .reduce((sum, item) => sum + item.quantity, 0);
    if (loraCount > 32) {
      reasons.push('превышен лимит 32 радиоустройств LoRa для блока Start');
    }
  }

  const canFitOnStart = reasons.length === 0;
  const selectedUnitId: 'ec01105' | 'ec01v40' =
    canFitOnStart && !answers.forceV40 ? 'ec01105' : 'ec01v40';

  if (selectedUnitId === 'ec01105') {
    const cartItems = trialStartCart ?? calculateCart(trialStartState);
    return {
      canFitOnStart: true,
      selectedUnitId: 'ec01105',
      v40Reasons: [],
      appState: trialStartState,
      cartItems,
      complexSystemReason: null,
    };
  }

  const v40State = buildAppStateForUnit(answers, 'ec01v40');
  const v40Cart = calculateCart(v40State);
  const complexSystemReason = checkV40Limits(v40State, v40Cart);

  return {
    canFitOnStart,
    selectedUnitId: 'ec01v40',
    v40Reasons: reasons,
    appState: v40State,
    cartItems: v40Cart,
    complexSystemReason,
  };
};
