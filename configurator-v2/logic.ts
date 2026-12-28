import { AppState, CartItem, ConnectionType, Product } from './types';
import { PRODUCTS, OPTIONAL_ITEMS } from './constants';
import {
  buildWiring,
  countControlCircuits,
  countNeptun,
  EXTRA_CHANNELS_PER_UNIT,
  getV40ResourceUsage,
  isBoilerAdapter,
  isBoilerCascade,
  LORA_PER_UNIT,
  MAX_V40_UNITS,
  needsStartContactPower,
  PLANNED_IDS,
  PORT123_PER_UNIT,
  RADIO_PER_UNIT,
  RS485_PER_UNIT,
  UNIT_CIRCUITS,
  usesSeparateRelayChannel,
} from './wiring/model';

const findProduct = (id: string): Product => {
  const p = PRODUCTS.find((p) => p.id === id);
  if (!p) throw new Error(`Product ${id} not found`);
  return p;
};

const START_UNSUPPORTED_IDS = new Set(['ec01101', 'ec01060', 'ec01025', 'ec01056', 'ec01096']);

export const isUnsupportedOnStart = (product: Product): boolean =>
  product.consumesPort?.type === 'RADIO' || START_UNSUPPORTED_IDS.has(product.id);

interface PortUsage {
  RELAY: number;
  CONTACT: number;
  TC: number;
  DOP: number;
  RADIO: number;
  LORA: number;
  MIXER: number;
  TS: number;
  PORT123: number;
  DigitalBus: number;
}

export const calculateCart = (state: AppState): CartItem[] => {
  const cart: Map<string, CartItem> = new Map();
  
  const addItem = (id: string, qty: number = 1, isManual = false) => {
    if (qty <= 0) return;
    if (!isManual && OPTIONAL_ITEMS.includes(id) && state.hiddenItems?.includes(id)) return;
    const product = findProduct(id);
    const current = cart.get(id);
    if (current) current.quantity += qty;
    else cart.set(id, { ...product, quantity: qty, isManual });
  };

  const baseUnitId = state.baseUnitId || 'ec01v40';
  const isStart = baseUnitId === 'ec01105';

  const usage: PortUsage = { RELAY: 0, CONTACT: 0, TC: 0, DOP: 0, RADIO: 0, LORA: 0, MIXER: 0, TS: 0, PORT123: 0, DigitalBus: 0 };
  const available: PortUsage = isStart
    ? { RELAY: 1, CONTACT: 1, TC: 2, DOP: 1, RADIO: 0, LORA: 32, MIXER: 0, TS: 0, PORT123: 0, DigitalBus: 1 }
    : { RELAY: 3, CONTACT: 5, TC: 3, DOP: 1, RADIO: 32, LORA: 0, MIXER: 0, TS: 0, PORT123: 2, DigitalBus: 0 };

  // Initial unit added first to Map to maintain top position
  addItem(baseUnitId, 1);

  // Filter boilers: ec01105 only supports 1 boiler
  const boilersToProcess = isStart ? state.boilers.slice(0, 1) : state.boilers;
  const boilerCount = boilersToProcess.filter(b => b.brand).length;

  boilersToProcess.forEach((b, idx) => {
    const type = (b as any).type as ConnectionType;
    if (!type) return;

    if (isStart) {
      const isBaxi = b.brand?.toLowerCase() === 'baxi';
      
      // 1. DigitalBus connection types: OpenTherm, eBus, Navien, Rinnai, BSB
      if ([
        ConnectionType.OPENTHERM,
        ConnectionType.EBUS,
        ConnectionType.NAVIEN,
        ConnectionType.RINNAI,
        ConnectionType.BSB
      ].includes(type)) {
        usage.DigitalBus += 1;
        // 4. Baxi logic: if brand is Baxi and ConnectionType is OPENTHERM, add ec01124
        if (isBaxi && type === ConnectionType.OPENTHERM) {
          addItem('ec01124', 1);
        }
      } 
      // 2. RELAY or CONTACTOR: consumes one RELAY port
      else if (type === ConnectionType.RELAY || type === ConnectionType.CONTACTOR) {
        usage.RELAY += 1;
        addItem('ec01011', 1);
      } 
      // 3. Adapter connection types: EMS+, Kiturami, Arderia, 0-10В, Lemax
      else if ([
        ConnectionType.EMS_PLUS,
        ConnectionType.KITURAMI,
        ConnectionType.ARDERIA,
        ConnectionType.V0_10,
        ConnectionType.LEMAX
      ].includes(type)) {
        usage.DOP += 1;
        if (type === ConnectionType.EMS_PLUS) addItem('ec01125', 1);
        if (type === ConnectionType.KITURAMI) addItem('ec01108', 1);
        if (type === ConnectionType.ARDERIA) addItem('ec01093', 1);
        if (type === ConnectionType.V0_10) addItem('ec01098', 1);
        if (type === ConnectionType.LEMAX) addItem('ec01092', 1);
      }
    } else {
      // ec01v40 base unit: no DigitalBus port, uses standard connectors/adapters
      if (type === ConnectionType.RELAY || type === ConnectionType.CONTACTOR) {
        usage.RELAY += 1;
      } else if (type) {
        usage.DOP += 1;
        if (type === ConnectionType.OPENTHERM) addItem('ec01057', 1);
        if (type === ConnectionType.EBUS) addItem('ec01045', 1);
        if (type === ConnectionType.NAVIEN) addItem('ec01058', 1);
        if (type === ConnectionType.ARDERIA) addItem('ec01093', 1);
        if (type === ConnectionType.BSB) addItem('ec01095', 1);
        if (type === ConnectionType.RINNAI) addItem('ec01094', 1);
        if (type === ConnectionType.LEMAX) addItem('ec01092', 1);
        if (type === ConnectionType.V0_10) addItem('ec01098', 1);
        if (type === ConnectionType.KITURAMI) addItem('ec01108', 1);
        if (type === ConnectionType.EMS_PLUS) addItem('ec01125', 1);
      }
    }
  });

  // Start v.1.0 backup boiler option
  if (isStart && state.backupBoiler) {
    usage.RELAY += 1;
    addItem('ec01011', 1);
  }

  // Датчик гидрострелки добавляется только при каскадной работе (при 2 котлах — по переключателю, при 3+ — всегда)
  if (!isStart && isBoilerCascade(state, boilerCount)) {
      usage.TC += 1;
      addItem('ec01003', 1);
  }

  if (state.outdoorSensor) { usage.TC += 1; addItem('ec01003', 1); }
  usage.RELAY += state.heatingPumps;
  const boilerPumpsCount = isStart ? Math.min(1, state.boilerPump) : state.boilerPump;
  if (boilerPumpsCount > 0) { usage.RELAY += boilerPumpsCount; usage.TC += boilerPumpsCount; addItem('ec01003', boilerPumpsCount); }
  if (state.recirculationPump) usage.RELAY += 1;
  usage.MIXER += state.mixingValves;
  usage.TS += state.mixingValves; 
  addItem('ec01003', state.mixingValves);

  addItem('ec01099', state.manifoldServos);
  const zonesWithTwoSources = Math.min(state.zonesWithTwoSources, state.zones);
  usage.RELAY += state.zones;
  usage.RELAY += zonesWithTwoSources;
  
  // Air temperature sensors
  usage.TC += state.wiredSensors; addItem('ec01001', state.wiredSensors);
  
  // Rule 2.5: No RADIO ports on ec01105
  const wirelessRadioSensors = isStart ? 0 : state.wirelessRadioSensors;
  usage.RADIO += wirelessRadioSensors; addItem('ec01005', wirelessRadioSensors); 
  
  usage.LORA += state.wirelessSensors; addItem('ec01041', state.wirelessSensors);
  
  // Thermostats
  usage.DOP += state.wiredThermostats; addItem('ec01091', state.wiredThermostats);
  
  // Rule 2.2: thermostat ec01080 can be connected <= 1
  const wirelessThermostats = isStart ? Math.min(1, state.wirelessThermostats) : state.wirelessThermostats;
  usage.LORA += wirelessThermostats; addItem('ec01080', wirelessThermostats);
  
  usage.CONTACT += state.ownThermostats; // Dry contact thermostats consumes CONTACT ports

  if (isStart) {
    usage.DOP += state.floorSensors; addItem('ec01004', state.floorSensors);
  } else {
    usage.TC += state.floorSensors; addItem('ec01003', state.floorSensors);
  }
  addItem('ec01114', isStart ? 0 : state.ntcFloorSensors);

  const gasSensors = state.gasSensors;
  usage.CONTACT += gasSensors; addItem('ec01008', gasSensors);
  
  // Rule 2.5: No RADIO ports
  const coSensors = isStart ? 0 : state.coSensors;
  usage.RADIO += coSensors; addItem('ec01068', coSensors);
  
  usage.CONTACT += state.pressureSensors * 2; addItem('ec01010', state.pressureSensors);
  usage.CONTACT += state.wiredSmokeSensors; addItem('ec01015', state.wiredSmokeSensors);
  
  // Rule 2.5: No RADIO ports
  const wirelessSmokeSensors = isStart ? 0 : state.wirelessSmokeSensors;
  usage.RADIO += wirelessSmokeSensors; addItem('ec01017', wirelessSmokeSensors);
  
  usage.CONTACT += state.wiredLeakSensors; addItem('ec01006', state.wiredLeakSensors);
  
  // Rule 2.5: No RADIO ports
  const wirelessLeakSensors = isStart ? 0 : state.wirelessLeakSensors;
  usage.RADIO += wirelessLeakSensors; addItem('ec01007', wirelessLeakSensors);
  
  // Rule 2.2: Cannot connect leak sensors ec01056
  const wirelessLeakSensorsLora = isStart ? 0 : state.wirelessLeakSensorsLora;
  usage.LORA += wirelessLeakSensorsLora; addItem('ec01056', wirelessLeakSensorsLora);

  // Security
  usage.CONTACT += state.wiredMotionSensors; addItem('ec01013', state.wiredMotionSensors);
  
  // Rule 2.5: No RADIO ports
  const wirelessMotionSensors = isStart ? 0 : state.wirelessMotionSensors;
  usage.RADIO += wirelessMotionSensors; addItem('ec01014', wirelessMotionSensors);
  
  usage.PORT123 += state.wiredSirens; addItem('ec01016', state.wiredSirens);
  usage.PORT123 += state.combinedSirens; addItem('ec01016-1', state.combinedSirens);
  
  // Rule 2.5: No RADIO ports
  const wirelessKeyfobs = isStart ? 0 : state.wirelessKeyfobs;
  usage.RADIO += wirelessKeyfobs; addItem('ec01019', wirelessKeyfobs);

  // Neptun actuators: all of them are connected to a single relay.
  // The first actuator consumes 1 RELAY port, the second and third do not consume any.
  if (countNeptun(state) > 0) {
    usage.RELAY += 1;
  }
  addItem('ec01065', state.neptun12);
  addItem('ec01066', state.neptun34);
  addItem('ec01067', state.neptun1);

  state.manualItems.forEach(item => {
    const prod = findProduct(item.productId);
    const port = prod.consumesPort;
    if (isStart) {
      if (isUnsupportedOnStart(prod)) return;

      if (port?.type === 'CONTACT') {
        usage.CONTACT += port.amount * item.quantity;
      } else if (item.productId === 'ec01033' || item.productId === 'ec01107') {
        available.DOP += 9 * item.quantity;
        usage.DOP += item.quantity;
      } else if (item.productId !== 'ec01055' && (port?.type === 'DOP' || isBoilerAdapter(item.productId))) {
        usage.DOP += (port?.amount ?? 1) * item.quantity;
      } else if (port?.type === 'RELAY' && usesSeparateRelayChannel(item.productId)) {
        usage.RELAY += port.amount * item.quantity;
      } else if (port?.type === 'LORA') {
        usage.LORA += port.amount * item.quantity;
        if (item.productId === 'ec01079') available.RELAY += item.quantity;
      }
    } else {
      if (port?.type === 'LORA') usage.LORA += port.amount * item.quantity;
      if (port?.type === 'RADIO') usage.RADIO += port.amount * item.quantity;
      if (port?.type === '123') usage.PORT123 += port.amount * item.quantity;
      if (port?.type === 'CONTACT') usage.CONTACT += port.amount * item.quantity;
    }
    addItem(item.productId, isStart && item.productId === 'ec01055' ? 1 : item.quantity, true);
  });

  // Central unit scaling logic (applies only to ec01v40, hard cap = MAX_V40_UNITS = 3)
  const logicSum = countControlCircuits(state, boilerCount);
  const maxContactPerV40 = 5 + Math.floor(EXTRA_CHANNELS_PER_UNIT / 7) * 8; // 5 встроенных + 9×8 на ec01055 = 77
  let finalBaseQty = Math.min(
    MAX_V40_UNITS,
    Math.max(
      1,
      Math.ceil(logicSum / UNIT_CIRCUITS),
      Math.ceil(usage.RADIO / RADIO_PER_UNIT),
      Math.ceil(usage.PORT123 / PORT123_PER_UNIT),
      Math.ceil(usage.LORA / LORA_PER_UNIT),
      Math.ceil(usage.CONTACT / maxContactPerV40),
    ),
  );

  // v4.0: расширители, разветвители, питание и замены датчиков считает общий расчёт схемы
  // (wiring/model.ts → buildV40): так корзина и схема подключения всегда совпадают.
  if (!isStart) {
    const buildWithUnits = (unitQty: number) => {
      const nextCart = new Map(Array.from(cart.entries()).map(([k, v]) => [k, { ...v }]));
      const baseV40 = nextCart.get(baseUnitId);
      if (baseV40) baseV40.quantity = unitQty;
      const plan = buildWiring(state, Array.from(nextCart.values()));
      PLANNED_IDS.forEach(id => {
        const n = plan.counts[id] || 0;
        const cur = nextCart.get(id);
        if (cur) { if (n > 0) cur.quantity = n; else nextCart.delete(id); }
        else if (n > 0) {
          if (!(OPTIONAL_ITEMS.includes(id) && state.hiddenItems?.includes(id))) {
            nextCart.set(id, { ...findProduct(id), quantity: n, isManual: false });
          }
        }
      });
      return Array.from(nextCart.values());
    };

    let result = buildWithUnits(finalBaseQty);
    // Домасштабируем до 3 блоков, если не хватает шины RS485 (32/блок) или доп. каналов (64/блок).
    while (finalBaseQty < MAX_V40_UNITS) {
      const resUsage = getV40ResourceUsage(state, result);
      const needed = Math.min(
        MAX_V40_UNITS,
        Math.max(
          finalBaseQty,
          Math.ceil(resUsage.rs485 / RS485_PER_UNIT),
          Math.ceil(resUsage.extraChannels / EXTRA_CHANNELS_PER_UNIT),
        ),
      );
      if (needed <= finalBaseQty) break;
      finalBaseQty = needed;
      result = buildWithUnits(finalBaseQty);
    }
    return result;
  }

  // Resolve adapters and blocks
  // Rule 2.2: Cannot add ec01096 adapter to increase LORA ports on ec01105
  if (usage.LORA > available.LORA && !isStart) {
    const adapters = Math.ceil((usage.LORA - available.LORA) / 32);
    available.LORA += adapters * 32; usage.DOP += adapters; addItem('ec01096', adapters);
  }
  
  // Rule 2.3: Cannot connect ec01060 on ec01105
  if (usage.TS > available.TS && !isStart) {
    const blocks = Math.ceil((usage.TS - available.TS) / 4);
    available.TS += blocks * 4; available.MIXER += blocks * 4; usage.DOP += blocks; addItem('ec01060', blocks);
  }
  
  // Rule 2.3: Cannot connect ec01025 on ec01105
  if (!isStart) {
    while (usage.RELAY > available.RELAY) { addItem('ec01025', 1); available.RELAY += 10; usage.DOP += 1; }
  } else {
    // Under Start, if RELAY is exceeded, use the LoRa Wireless Relay (ec01079) which adds 1 RELAY and consumes 1 LORA
    while (usage.RELAY > available.RELAY) { addItem('ec01079', 1); available.RELAY += 1; usage.LORA += 1; }
  }
  
  // Rule 2.3: Splitter ec01055 can be <= 1 on ec01105
  if (isStart) {
    if (usage.CONTACT > available.CONTACT) {
      if (!cart.has('ec01055')) addItem('ec01055', 1);
      available.CONTACT += 8;
    }
  } else {
    while (usage.CONTACT > available.CONTACT) { addItem('ec01055', 1); available.CONTACT += 8; usage.DOP += 1; }
  }
  
  // Swap TC for DOP if ports are full
  if (usage.TC > available.TC) {
    let excess = usage.TC - available.TC;
    
    // Priority 1: Move ec01001 to ec01002 (RS485)
    const item001 = cart.get('ec01001');
    if (item001 && item001.quantity > 0 && excess > 0) {
      const swap = Math.min(item001.quantity, excess);
      item001.quantity -= swap; if(item001.quantity === 0) cart.delete('ec01001');
      addItem('ec01002', swap); usage.TC -= swap; usage.DOP += swap; excess -= swap;
    }

    // Priority 2: Move ec01003 to ec01004 (RS485)
    const item003 = cart.get('ec01003');
    if (item003 && item003.quantity > state.mixingValves && excess > 0) {
      const swap = Math.min(item003.quantity - state.mixingValves, excess);
      item003.quantity -= swap; if(item003.quantity === 0) cart.delete('ec01003');
      addItem('ec01004', swap); usage.TC -= swap; usage.DOP += swap;
    }
  }
  if (cart.has('ec01055')) usage.DOP += 1;
  // Разветвитель RS485: 1 вход + 9 выходов (занимает один выход, даёт девять).
  while (usage.DOP > available.DOP) {
    addItem('ec01033', 1);
    available.DOP += 9;
    usage.DOP += 1;
  }
  if (needsStartContactPower(Array.from(cart.values())) && !cart.has('ec01039')) addItem('ec01039', 1);

  const baseItem = cart.get(baseUnitId);
  if (baseItem) baseItem.quantity = isStart ? 1 : finalBaseQty;

  // PSU logic
  return Array.from(cart.values());
};