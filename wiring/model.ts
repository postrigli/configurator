// Расчёт схемы подключения: какое устройство к какой клемме какого блока подключено.
// v4.0: общий расчёт для корзины и схемы (buildV40). Start: схема строится по готовой корзине.
import { AppState, CartItem, ConnectionType, Product } from '../types';
import { PRODUCTS } from '../constants';

export type LineKind = 'power230' | 'boiler' | 'rs485' | 'temp' | 'contact' | 'low12' | 'radio' | 'lora';
export type NodeKind = 'unit' | 'expander' | 'device' | 'load' | 'group';

export interface WLink {
  /** Ключи портов родителя. У манометра их два. */
  portKeys: string[];
  /** Короткая подпись порта на «язычке» родителя-коробки: «3», «Т2». */
  tabs: string[];
  /** Полное имя порта для подписей и таблицы: «Д1», «Реле 2 (D–F)», «Выход 3». */
  portName: string;
  kind: LineKind;
  /** Тип кабеля без имени порта. */
  cable: string;
  label: string;
  to: WNode;
}

export interface WNode {
  id: string;
  productId?: string;
  title: string;
  subtitle?: string;
  kind: NodeKind;
  /** Подпись входного «язычка» на верхней грани. */
  inTab?: string;
  /** Все выходы устройства (для отрисовки свободных «язычков»). */
  outs?: string[];
  qty?: number;
  reserve?: boolean;
  children: WLink[];
}

export interface UnitTree {
  root: WNode;
  model: 'ec01v40' | 'ec01105';
  index: number; // 1..N
}

export interface Unconnected { productId: string; name: string; qty: number; reason: string }

export interface WiringModel {
  units: UnitTree[];
  unconnected: Unconnected[];
  notes: string[];
}

// ---------------------------------------------------------------------------
// Подписи линий. Меняйте тексты здесь: схема и таблица берут их отсюда.
export const CABLE = {
  rs485: 'RS485, 4 жилы 0,5 мм',
  temp: '3 жилы 0,5 мм',
  contact: '4 жилы 0,5 мм',
  power230: '~230 В, 3×0,75 мм',
  zone230: '~230 В, 2×0,75 мм',
  boilerRelay: 'сухой контакт, 2×0,75 мм',
  boilerBus: '2×0,75 мм',
  neptun: '3x0.75мм; 12В',
  siren: '12 В, 2 жилы 0,5 мм',
  mixer: '~230 В, 3×0,75 мм',
  radio: '868 МГц',
  lora: 'LoRa',
};

const SHORT_NAMES: Record<string, string> = {
  ec01v40: 'ectoControl v.4.0', ec01105: 'ectoControl Start',
  ec01001: 'Датчик t° воздуха', ec01002: 'Датчик t° воздуха RS485', ec01003: 'Датчик t° в гильзе',
  ec01004: 'Датчик t° в гильзе RS485', ec01005: 'Беспр. датчик t°', ec01041: 'Датчик t° LoRa',
  ec01064: 'Датчик t° с гильзой LoRa', ec01006: 'Датчик протечки', ec01007: 'Беспр. датчик протечки',
  ec01056: 'Датчик протечки LoRa', ec01008: 'Датчик газа', ec01010: 'Манометр', ec01012: 'Датчик открытия',
  ec01013: 'Датчик движения', ec01014: 'Беспр. датчик движения', ec01015: 'Датчик дыма',
  ec01017: 'Беспр. датчик дыма', ec01068: 'Датчик CO', ec01016: 'Сирена', 'ec01016-1': 'Сирена комбинир.',
  ec01019: 'Брелок охраны', ec01091: 'Термостат RS485', ec01080: 'Термостат LoRa', ec01114: 'Датчик пола NTC',
  ec01025: 'Блок 10 реле', ec01033: 'Разветвитель RS485', ec01107: 'Разветвитель RS485 DIN',
  ec01055: 'Адресный разветвитель', ec01060: 'Блок смесит. контуров', ec01096: 'Адаптер LoRa',
  ec01079: 'Беспр. реле LoRa', ec01039: 'Адаптер питания', ec01030: 'Датчик влажности RS485', ec01026: 'Датчик сети 220В',
  ec01029: 'Датчик уровня', ec01054: 'Беспр. датчик влажности', ec01043: 'Беспр. датчик открытия',
  ec01042: 'Адаптер OpenTherm', ec01057: 'Адаптер OpenTherm', ec01045: 'Адаптер E-Bus', ec01058: 'Адаптер Navien',
  ec01095: 'Адаптер BSB', ec01094: 'Адаптер Rinnai', ec01093: 'Адаптер Arderia', ec01092: 'Адаптер Lemax',
  ec01108: 'Адаптер Kiturami', ec01125: 'Адаптер EMS+', ec01098: 'Адаптер 0-10В', ec01097: 'Адаптер ШИМ',
};

const product = (id: string): Product | undefined => PRODUCTS.find(p => p.id === id);
export const shortName = (id: string): string => {
  if (SHORT_NAMES[id]) return SHORT_NAMES[id];
  const n = product(id)?.name || id;
  return n.length > 34 ? n.slice(0, 32) + '…' : n;
};

const BOILER_ADAPTER: Partial<Record<ConnectionType, string>> = {
  [ConnectionType.OPENTHERM]: 'ec01057', [ConnectionType.EBUS]: 'ec01045', [ConnectionType.NAVIEN]: 'ec01058',
  [ConnectionType.ARDERIA]: 'ec01093', [ConnectionType.BSB]: 'ec01095', [ConnectionType.RINNAI]: 'ec01094',
  [ConnectionType.LEMAX]: 'ec01092', [ConnectionType.V0_10]: 'ec01098', [ConnectionType.KITURAMI]: 'ec01108',
  [ConnectionType.EMS_PLUS]: 'ec01125',
};
export const isBoilerAdapter = (id: string) => Object.values(BOILER_ADAPTER).includes(id) || id === 'ec01042' || id === 'ec01097';

const BUS_NAME: Partial<Record<ConnectionType, string>> = {
  [ConnectionType.OPENTHERM]: 'OpenTherm', [ConnectionType.EBUS]: 'eBus', [ConnectionType.NAVIEN]: 'Navien',
  [ConnectionType.ARDERIA]: 'Arderia', [ConnectionType.BSB]: 'BSB', [ConnectionType.RINNAI]: 'Rinnai',
  [ConnectionType.LEMAX]: 'Lemax', [ConnectionType.V0_10]: '0-10 В', [ConnectionType.KITURAMI]: 'Kiturami',
  [ConnectionType.EMS_PLUS]: 'EMS+',
};
const START_DIGITAL = [ConnectionType.OPENTHERM, ConnectionType.EBUS, ConnectionType.NAVIEN, ConnectionType.RINNAI, ConnectionType.BSB];

const V40_RELAY_LETTERS = ['ABC', 'DEF', 'GHI'];

// ---------------------------------------------------------------------------

let uid = 0;
const node = (kind: NodeKind, title: string, extra: Partial<WNode> = {}): WNode =>
  ({ id: `n${++uid}`, kind, title, children: [], ...extra });

const dev = (productId: string, subtitle?: string, extra: Partial<WNode> = {}): WNode =>
  node('device', shortName(productId), { productId, subtitle, ...extra });

type RelayRole = 'neptun' | 'pump' | 'zone' | 'boiler' | 'manual';
type RelayLoad = { n: WNode; kind: LineKind; cable: string; role?: RelayRole };

const INTERMEDIATE_RELAY_ID = 'ec01061';

export const usesSeparateRelayChannel = (id: string) =>
  id !== INTERMEDIATE_RELAY_ID && !neptunModels.some(model => model.id === id);

const neptunModels = [
  { field: 'neptun12', id: 'ec01065', size: '1/2"' },
  { field: 'neptun34', id: 'ec01066', size: '3/4"' },
  { field: 'neptun1', id: 'ec01067', size: '1"' },
] as const;

const neptunSizes = (state: AppState) => neptunModels.flatMap(({ field, id, size }) => {
  const qty = state[field] + state.manualItems.filter(item => item.productId === id).reduce((sum, item) => sum + item.quantity, 0);
  return qty ? [{ size, qty }] : [];
});

export const countNeptun = (state: AppState) => neptunSizes(state).reduce((sum, item) => sum + item.qty, 0);

const neptunLoad = (state: AppState) => {
  const sizes = neptunSizes(state);
  if (!sizes.length) return undefined;
  const total = sizes.reduce((sum, item) => sum + item.qty, 0);
  return {
    n: node('load', `Краны Neptun × ${total}`, { subtitle: sizes.map(({ size, qty }) => `${size}×${qty}`).join(', ') }),
    kind: 'low12' as const,
    cable: CABLE.neptun,
  };
};

const link = (parent: WNode, to: WNode, kind: LineKind, portName: string, portKeys: string[], tabs: string[], cable: string) => {
  parent.children.push({ to, kind, portName, portKeys, tabs, cable, label: cable ? `${portName} · ${cable}` : portName });
};

const assignIntermediateRelays = (
  quantity: number,
  loads: RelayLoad[],
  miss: (productId: string, qty: number, reason: string) => void,
) => {
  const assigned = Math.min(quantity, loads.length);
  for (const load of loads.slice(0, assigned)) {
    const relay = dev(INTERMEDIATE_RELAY_ID, undefined, { kind: 'expander' });
    link(relay, load.n, load.kind, 'Выход реле', ['OUT'], ['Вых.'], load.cable);
    load.n = relay;
  }
  if (quantity > assigned) {
    miss(INTERMEDIATE_RELAY_ID, quantity - assigned, 'нет свободной линии насоса или зоны отопления');
  }
};

const buildStart = (state: AppState, items: CartItem[]): WiringModel => {
  uid = 0;
  const qty = (id: string) => items.filter(i => i.id === id).reduce((s, i) => s + i.quantity, 0);
  const isStart = (state.baseUnitId || 'ec01v40') === 'ec01105';
  const model: 'ec01v40' | 'ec01105' = isStart ? 'ec01105' : 'ec01v40';
  const unitCount = isStart ? 1 : Math.max(1, qty('ec01v40'));
  const unconnected: Unconnected[] = [];
  const notes: string[] = [];
  const miss = (productId: string, q: number, reason: string) => {
    if (q <= 0) return;
    const ex = unconnected.find(u => u.productId === productId && u.reason === reason);
    if (ex) ex.qty += q; else unconnected.push({ productId, name: product(productId)?.name || productId, qty: q, reason });
  };

  const units: UnitTree[] = [];
  for (let i = 1; i <= unitCount; i++) {
    units.push({
      model, index: i,
      root: node('unit', shortName(model), { productId: model, subtitle: unitCount > 1 ? `блок ${i} из ${unitCount}` : undefined }),
    });
  }
  const u1 = units[0].root;

  // Ручные позиции по типу порта (сколько добавлено вручную).
  const manualByType = (type: string) => state.manualItems
    .map(m => ({ m, p: product(m.productId) }))
    .filter(x => x.p?.consumesPort?.type === type)
    .flatMap(x => Array.from({ length: x.m.quantity }, () => x.m.productId));

  // ---------------------------------------------------------------- котлы
  const boilers = (isStart ? state.boilers.slice(0, 1) : state.boilers)
    .map(b => ({ b, type: (b as any).type as ConnectionType | undefined }))
    .filter(x => x.b.brand && x.type);
  const boilerName = (b: { brand: string; model: string }) => {
    const modelPart = b.model && b.model !== b.brand ? ` ${b.model}` : '';
    const full = `${b.brand}${modelPart}`;
    return /^кот[её]л\b/i.test(full) ? full : `Котёл ${full}`;
  };

  const relayBoilers: WNode[] = []; // сухой контакт: всегда на реле блока
  const busBoilers: { adapter: string; boiler: WNode; bus: string }[] = [];
  boilers.forEach(({ b, type }, idx) => {
    const bn = node('load', boilerName(b), { subtitle: boilers.length > 1 ? `котёл ${idx + 1}` : undefined });
    if (type === ConnectionType.RELAY || type === ConnectionType.CONTACTOR) {
      if (type === ConnectionType.CONTACTOR) bn.subtitle = [bn.subtitle, 'через контактор'].filter(Boolean).join(', ');
      relayBoilers.push(bn);
    } else if (isStart && START_DIGITAL.includes(type!)) {
      const baxi = qty('ec01124') > 0 && b.brand.toLowerCase() === 'baxi';
      if (baxi) bn.subtitle = [bn.subtitle, 'кабель ec01124'].filter(Boolean).join(', ');
      link(u1, bn, 'boiler', 'ЦШ', ['CSH'], ['ЦШ'], `${BUS_NAME[type!]}, ${CABLE.boilerBus}`);
    } else {
      busBoilers.push({ adapter: BOILER_ADAPTER[type!]!, boiler: bn, bus: BUS_NAME[type!] || '' });
    }
  });
  if (isStart && state.backupBoiler) relayBoilers.push(node('load', 'Резервный котёл', { subtitle: 'сух. контакт' }));

  // ---------------------------------------------------------------- реле
  type RelaySlot = { parent: WNode; portName: string; key: string; tab: string };
  const baseRelays: RelaySlot[] = [];
  units.forEach(u => {
    if (isStart) baseRelays.push({ parent: u.root, portName: 'Реле (B-A-C)', key: 'R1', tab: 'BAC' });
    else V40_RELAY_LETTERS.forEach((l, i) => baseRelays.push({ parent: u.root, portName: `Реле ${i + 1} (${l})`, key: `R${i + 1}`, tab: l }));
  });

  const loads: RelayLoad[] = [];
  const pushLoad = (title: string, subtitle?: string, kind: LineKind = 'power230', cable = CABLE.power230, productId?: string) =>
    loads.push({ n: node('load', title, { subtitle, productId }), kind, cable });
  const boilerPumpsCount = isStart ? Math.min(1, state.boilerPump) : state.boilerPump;
  for (let i = 1; i <= boilerPumpsCount; i++) {
    pushLoad(boilerPumpsCount > 1 ? `Насос бойлера ГВС ${i}` : 'Насос бойлера ГВС');
  }
  for (let i = 1; i <= (isStart ? 0 : state.heatingPumps); i++) pushLoad(`Насос отопления ${i}`);
  if (state.recirculationPump && !isStart) pushLoad('Насос рециркуляции');
  for (let i = 1; i <= (isStart ? 0 : state.zones); i++) pushLoad(`Зона ${i}`, qty('ec01099') ? 'сервоприводы ec01099' : 'сервоприводы коллектора', 'power230', CABLE.zone230);
  for (let i = 1; i <= (isStart ? 0 : Math.min(state.zonesWithTwoSources, state.zones)); i++) pushLoad(`Зона ${i}, 2-й контур`, 'тёплый пол / радиаторы', 'power230', CABLE.zone230);
  assignIntermediateRelays(qty(INTERMEDIATE_RELAY_ID), loads, miss);
  const neptun = neptunLoad(state);
  if (neptun) loads.push(neptun);
  manualByType('RELAY').filter(usesSeparateRelayChannel).forEach(id => loads.push({ n: dev(id, 'добавлено вручную', { kind: 'load' }), kind: 'power230', cable: CABLE.power230 }));

  // Котлы с сухим контактом: реле блоков по порядку (A–C первым).
  const freeBase = [...baseRelays];
  const boilerOverflow: WNode[] = [];
  relayBoilers.forEach(bn => {
    const s = freeBase.shift();
    if (!s) { boilerOverflow.push(bn); return; }
    if (qty('ec01011')) bn.subtitle = [bn.subtitle, 'кабель ec01011'].filter(Boolean).join(', ');
    link(s.parent, bn, 'boiler', s.portName, [s.key], [s.tab], CABLE.boilerRelay);
  });

  // Силовые нагрузки: сначала блоки реле (ec01025 / ec01079), потом реле блока.
  const relayExpanders: WNode[] = [];
  const bigRelaySlots: { parent: WNode; portName: string; tab: string; key: string }[] = [];
  if (!isStart) {
    for (let i = 1; i <= qty('ec01025'); i++) {
      const e = dev('ec01025', qty('ec01025') > 1 ? `№${i}` : undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: 10 }, (_, k) => String(k + 1)) });
      relayExpanders.push(e);
      for (let r = 1; r <= 10; r++) bigRelaySlots.push({ parent: e, portName: `Реле ${r}`, tab: String(r), key: String(r) });
    }
  }
  const wirelessRelays: WNode[] = [];
  if (isStart) {
    for (let i = 1; i <= qty('ec01079'); i++) {
      const e = dev('ec01079', qty('ec01079') > 1 ? `№${i}` : undefined, { kind: 'expander', inTab: 'LoRa' });
      wirelessRelays.push(e);
      bigRelaySlots.push({ parent: e, portName: 'Реле 10 А', tab: '10А', key: '1' });
    }
  }
  const relayOrder = [...boilerOverflow.map(n => ({ n, kind: 'boiler' as LineKind, cable: CABLE.boilerRelay })), ...loads];
  const slots = [...bigRelaySlots, ...freeBase.map(s => ({ parent: s.parent, portName: s.portName, tab: s.tab, key: s.key }))];
  relayOrder.forEach(l => {
    const s = slots.shift();
    if (!s) { miss(l.n.productId || 'ec01025', 1, `${l.n.title}: нет свободного реле`); return; }
    link(s.parent, l.n, l.kind, s.portName, [s.key], [s.tab], l.cable);
  });
  relayExpanders.forEach(e => { if (!e.children.length) e.reserve = true; });

  // ---------------------------------------------------------------- датчики температуры (Т)
  const tPorts: { parent: WNode; n: number }[] = [];
  units.forEach(u => { for (let t = 1; t <= (isStart ? 2 : 3); t++) tPorts.push({ parent: u.root, n: t }); });
  const tRoles: string[] = [];
  if (boilers.length > 1) tRoles.push('Каскад, гидрострелка');
  if (state.outdoorSensor) tRoles.push('Уличный');
  for (let i = 1; i <= boilerPumpsCount; i++) {
    tRoles.push(boilerPumpsCount > 1 ? `Бойлер ГВС ${i}` : 'Бойлер ГВС');
  }
  const n003 = Math.max(0, qty('ec01003') - (isStart ? 0 : state.mixingValves));
  const n001 = qty('ec01001');
  const n002 = qty('ec01002');
  const n004 = qty('ec01004');
  const tDevices: WNode[] = [];
  tRoles.slice(0, n003).forEach(r => tDevices.push(dev('ec01003', r)));
  for (let i = tRoles.length; i < n003; i++) tDevices.push(dev('ec01003', 'добавлено вручную'));
  for (let i = 1; i <= n001; i++) tDevices.push(dev('ec01001', `Комната ${i}`));
  const rsTemp: WNode[] = [];
  tRoles.slice(n003).forEach(r => rsTemp.push(dev('ec01004', r)));
  for (let i = 1; i <= state.floorSensors; i++) rsTemp.push(dev('ec01004', isStart ? `В гильзе ${i}` : `Пол ${i}`));
  const extra004 = n004 - rsTemp.length;
  for (let i = 0; i < extra004; i++) rsTemp.push(dev('ec01004', 'добавлено вручную'));
  const airStart = n001 + 1;
  for (let i = 0; i < n002; i++) rsTemp.push(dev('ec01002', `Комната ${airStart + i}`));
  tDevices.forEach(d => {
    const p = tPorts.shift();
    if (!p) { miss(d.productId!, 1, 'нет свободного входа Т'); return; }
    const name = !isStart && p.n === 3 ? 'Т3/КЛ' : `Т${p.n}`;
    link(p.parent, d, 'temp', name, [`T${p.n}`], [`Т${p.n}`], CABLE.temp);
  });

  // ---------------------------------------------------------------- контакты (Д)
  type CSlot = { parent: WNode; key: string; name: string; tab: string; group: string };
  const cSlots: CSlot[] = [];
  units.forEach(u => { for (let d = 1; d <= (isStart ? 1 : 5); d++) cSlots.push({ parent: u.root, key: `D${d}`, name: `Д${d}`, tab: `Д${d}`, group: u.root.id }); });
  const contactExp: WNode[] = [];
  for (let i = 1; i <= qty('ec01055'); i++) {
    const e = dev('ec01055', qty('ec01055') > 1 ? `№${i}` : undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: 8 }, (_, k) => String(k + 1)) });
    contactExp.push(e);
    for (let k = 1; k <= 8; k++) cSlots.push({ parent: e, key: String(k), name: `Вход ${k}`, tab: String(k), group: e.id });
  }
  const contactDevs: { n: WNode; ports: number }[] = [];
  const addC = (id: string, count: number, label?: (i: number) => string, ports = 1) => {
    for (let i = 1; i <= count; i++) contactDevs.push({ n: dev(id, label ? label(i) : count > 1 ? `№${i}` : undefined), ports });
  };
  addC('ec01008', state.gasSensors);
  addC('ec01010', state.pressureSensors, i => state.pressureSensors > 1 ? `№${i}, мин./макс.` : 'мин./макс.', 2);
  addC('ec01015', state.wiredSmokeSensors);
  addC('ec01006', state.wiredLeakSensors);
  addC('ec01013', state.wiredMotionSensors);
  for (let i = 1; i <= state.ownThermostats; i++) contactDevs.push({ n: node('device', 'Термостат', { subtitle: 'сух. контакт' }), ports: 1 });
  manualByType('CONTACT').forEach(id => contactDevs.push({ n: dev(id, 'добавлено вручную'), ports: product(id)?.consumesPort?.amount || 1 }));
  contactDevs.forEach(c => {
    let idx = 0;
    while (idx < cSlots.length) {
      const g = cSlots[idx].group;
      const run = cSlots.slice(idx, idx + c.ports);
      if (run.length === c.ports && run.every(s => s.group === g)) break;
      idx++;
    }
    const run = cSlots.slice(idx, idx + c.ports);
    if (run.length < c.ports) { miss(c.n.productId || 'ec01055', 1, 'нет свободного контактного входа'); return; }
    cSlots.splice(idx, c.ports);
    link(run[0].parent, c.n, 'contact', run.map(r => r.name).join(' + '), run.map(r => r.key), run.map(r => r.tab), CABLE.contact);
  });
  contactExp.forEach(e => { if (!e.children.length) e.reserve = true; });

  // ---------------------------------------------------------------- сирены (1-2-3)
  if (!isStart) {
    const sSlots: { parent: WNode; key: string; name: string; tab: string }[] = [];
    units.forEach(u => {
      sSlots.push({ parent: u.root, key: 'S1', name: 'Клеммы 3 и 2', tab: '3,2' });
      sSlots.push({ parent: u.root, key: 'S2', name: 'Клеммы 1 и 2', tab: '1,2' });
    });
    const sirens = [
      ...Array.from({ length: state.wiredSirens }, () => 'ec01016'),
      ...Array.from({ length: state.combinedSirens }, () => 'ec01016-1'),
      ...manualByType('123'),
    ];
    sirens.forEach((id, i) => {
      const s = sSlots.shift();
      if (!s) { miss(id, 1, 'нет свободного выхода 1-2-3'); return; }
      link(s.parent, dev(id, sirens.length > 1 ? `№${i + 1}` : undefined), 'low12', s.name, [s.key], [s.tab], CABLE.siren);
    });
  }

  // ---------------------------------------------------------------- смесительные контуры
  const mixerBlocks: WNode[] = [];
  if (!isStart) {
    for (let i = 1; i <= qty('ec01060'); i++) mixerBlocks.push(dev('ec01060', qty('ec01060') > 1 ? `№${i}` : undefined, { kind: 'expander', inTab: 'ДОП', outs: ['Т1', 'M1', 'Т2', 'M2', 'Т3', 'M3', 'Т4', 'M4'] }));
    for (let c = 1; c <= state.mixingValves; c++) {
      const b = mixerBlocks[Math.floor((c - 1) / 4)];
      if (!b) { miss('ec01003', 1, `смеситель ${c}: нет блока ec01060`); continue; }
      const k = ((c - 1) % 4) + 1;
      link(b, dev('ec01003', `Смеситель ${c}`), 'temp', `Т${k}`, [`T${k}`], [`Т${k}`], CABLE.temp);
      link(b, node('load', `Сервопривод смесителя ${c}`, { subtitle: '230 В, 3-точечный' }), 'power230', `M${k}`, [`M${k}`], [`M${k}`], CABLE.mixer);
    }
    mixerBlocks.forEach(e => { if (!e.children.length) e.reserve = true; });
  }

  // ---------------------------------------------------------------- LoRa
  const loraGroups: { id: string; count: number }[] = [];
  const addLora = (id: string, count: number) => { if (count > 0) { const g = loraGroups.find(x => x.id === id); if (g) g.count += count; else loraGroups.push({ id, count }); } };
  addLora('ec01041', state.wirelessSensors);
  addLora('ec01080', isStart ? Math.min(1, state.wirelessThermostats) : state.wirelessThermostats);
  if (!isStart) addLora('ec01056', state.wirelessLeakSensorsLora);
  manualByType('LORA').filter(id => id !== 'ec01079').forEach(id => addLora(id, 1));
  let loraLeft = 32 - wirelessRelays.length;
  const loraNodes: WNode[] = [];
  loraGroups.forEach(g => {
    const n = Math.min(g.count, Math.max(0, loraLeft));
    loraLeft -= n;
    if (n > 0) loraNodes.push(...each(g.id, n));
    if (g.count > n) miss(g.id, g.count - n, 'превышен лимит 32 LoRa-устройства на систему');
  });
  const loraAdapters: WNode[] = [];
  if (isStart) {
    [...loraNodes, ...wirelessRelays].forEach(n => link(u1, n, 'lora', 'LoRa', ['LORA'], ['LoRa'], ''));
  } else {
    for (let i = 1; i <= qty('ec01096'); i++) loraAdapters.push(dev('ec01096', qty('ec01096') > 1 ? `№${i}` : undefined, { kind: 'expander', inTab: 'ДОП' }));
    if (loraNodes.length && !loraAdapters.length) loraNodes.forEach(n => miss(n.productId!, n.qty || 1, 'нет адаптера LoRa ec01096'));
    else loraNodes.forEach(n => link(loraAdapters[0], n, 'lora', 'LoRa', ['LORA'], ['LoRa'], ''));
    loraAdapters.slice(1).forEach(a => { a.reserve = true; });
    if (loraAdapters.length > 1) notes.push('LoRa: на систему не более 32 LoRa-устройств, сколько бы ни было адаптеров ec01096. Дополнительный адаптер используется только для зоны покрытия.');
  }

  // ---------------------------------------------------------------- радио 868 МГц (v4.0)
  if (!isStart) {
    const radio: { id: string; count: number }[] = [];
    const addR = (id: string, c: number) => { if (c > 0) { const g = radio.find(x => x.id === id); if (g) g.count += c; else radio.push({ id, count: c }); } };
    addR('ec01005', state.wirelessRadioSensors); addR('ec01068', state.coSensors); addR('ec01017', state.wirelessSmokeSensors);
    addR('ec01007', state.wirelessLeakSensors); addR('ec01014', state.wirelessMotionSensors); addR('ec01019', state.wirelessKeyfobs);
    manualByType('RADIO').forEach(id => addR(id, 1));
    let ui = 0; let left = 32;
    radio.forEach(g => {
      let rest = g.count;
      while (rest > 0 && ui < units.length) {
        const n = Math.min(rest, left);
        if (n > 0) each(g.id, n).forEach(d => link(units[ui].root, d, 'radio', '868 МГц', ['RADIO'], ['868'], ''));
        rest -= n; left -= n;
        if (left === 0) { ui++; left = 32; }
      }
      if (rest > 0) miss(g.id, rest, 'превышен лимит 32 радиоустройства на блок');
    });
  }

  // ---------------------------------------------------------------- шина RS485 (ДОП)
  const rs: WNode[] = [];
  busBoilers.forEach(({ adapter, boiler, bus }) => {
    const a = dev(adapter, undefined, { kind: 'expander', inTab: 'ДОП' });
    link(a, boiler, 'boiler', bus, ['OUT'], ['Котёл'], CABLE.boilerBus);
    rs.push(a);
  });
  rs.push(...mixerBlocks, ...relayExpanders, ...contactExp, ...loraAdapters);
  const ntc = isStart ? 0 : Math.min(qty('ec01114'), state.wiredThermostats);
  for (let i = 1; i <= qty('ec01091'); i++) {
    const t = dev('ec01091', qty('ec01091') > 1 ? `№${i}` : undefined, { inTab: 'ДОП' });
    if (i <= ntc) { t.kind = 'expander'; link(t, dev('ec01114', 'в стяжке'), 'temp', 'NTC', ['OUT'], ['NTC'], '2 жилы, кабель датчика'); }
    rs.push(t);
  }
  rsTemp.forEach(d => { d.inTab = 'ДОП'; rs.push(d); });
  manualByType('DOP')
    .filter(id => !['ec01025', 'ec01055', 'ec01060', 'ec01096', 'ec01091', 'ec01004', 'ec01002', 'ec01033', 'ec01107'].includes(id))
    .forEach(id => rs.push(dev(id, 'добавлено вручную', { inTab: 'ДОП' })));

  const splitterIds = [...Array(qty('ec01033')).fill('ec01033'), ...Array(qty('ec01107')).fill('ec01107')] as string[];
  const splitters = splitterIds.map((id, i) => dev(id, splitterIds.length > 1 ? `№${i + 1}` : undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: SPLITTER_OUTS }, (_, k) => String(k + 1)) }));
  const rsLabel = CABLE.rs485;
  if (!splitters.length) {
    rs.forEach((d, i) => {
      if (i === 0) link(u1, d, 'rs485', 'ДОП', ['DOP'], ['ДОП'], rsLabel);
      else miss(d.productId || 'ec01033', 1, 'порт ДОП занят: нужен разветвитель ec01033');
    });
  } else {
    link(u1, splitters[0], 'rs485', 'ДОП', ['DOP'], ['ДОП'], rsLabel);
    let si = 0; let out = 1;
    const queue = [...rs];
    while (queue.length && si < splitters.length) {
      const sp = splitters[si];
      const isLastOut = out === SPLITTER_OUTS;
      if (isLastOut && si + 1 < splitters.length) {
        link(sp, splitters[si + 1], 'rs485', `Выход ${out}`, [String(out)], [String(out)], rsLabel);
        si++; out = 1; continue;
      }
      const d = queue.shift()!;
      link(sp, d, 'rs485', `Выход ${out}`, [String(out)], [String(out)], rsLabel);
      out++;
      if (out > SPLITTER_OUTS) { si++; out = 1; }
    }
    queue.forEach(d => miss(d.productId || 'ec01033', 1, 'не хватает выходов разветвителей RS485'));
    // разветвители, до которых не дошли устройства
    for (let k = si + 1; k < splitters.length; k++) if (!splitters[k].children.length) splitters[k].reserve = true;
  }
  const contactSplitter = contactExp[0];
  if (contactSplitter && qty('ec01039') && needsStartContactPower(items)) {
    linkContactPower(contactSplitter);
  }

  // Порядок детей у блока = порядок клемм слева направо (это исключает пересечения линий).
  const order = isStart ? START_PORT_ORDER : V40_PORT_ORDER;
  units.forEach(u => u.root.children.sort((a, b) => order.indexOf(a.portKeys[0]) - order.indexOf(b.portKeys[0])));

  return { units, unconnected, notes };
};

// Разветвитель RS485 (ec01033 / ec01107): 10 гнёзд, одно — вход, 9 выходов; последний может вести к следующему разветвителю.
const SPLITTER_OUTS = 9;

export const V40_PORT_ORDER = ['DOP', 'D1', 'D2', 'D3', 'D4', 'D5', 'T1', 'T2', 'T3', 'R1', 'R2', 'R3', 'S2', 'S1', 'RADIO'];
export const START_PORT_ORDER = ['CSH', 'PU', 'R1', 'T1', 'T2', 'D1', 'DOP', 'LORA'];

// ===========================================================================
// ectoControl v4.0: единый расчёт для корзины и для схемы.
// Корзина (logic.ts) вызывает buildWiring и берёт отсюда количество расширителей и датчиков
// из PLANNED_IDS, поэтому корзина и схема не расходятся.
//
// Правила распределения по блокам (Иван, 2026-11-12):
//  - блок 1 «котельная»: котлы, насосы отопления/ГВС/рециркуляции, смесительные контуры,
//    датчики котельной (каскад, уличный, бойлер ГВС), краны Neptun;
//  - блоки 2…N «зоны»: зоны отопления (и их 2-й контур), комнатные датчики температуры
//    (проводные, радио, LoRa), термостаты, датчики пола;
//  - датчики безопасности: сначала блок 1, потом блок 2…, потом адресный разветвитель ec01055;
//  - у каждого блока своя шина ДОП, свои разветвители и своё питание ec01039.
export const PLANNED_IDS = ['ec01025', 'ec01060', 'ec01055', 'ec01096', 'ec01033', 'ec01039', 'ec01011', 'ec01001', 'ec01002', 'ec01003', 'ec01004'];
export const MAX_V40_UNITS = 3;
export const UNIT_CIRCUITS = 19; // контуров управления на один блок (20 и больше → второй блок)
export const RS485_PER_UNIT = 32; // адресных устройств RS485 на один блок v4.0
export const EXTRA_CHANNELS_PER_UNIT = 64; // скрытый бюджет доп. каналов многоканальных RS485-устройств на блок v4.0
export const LORA_PER_UNIT = 32;
export const RADIO_PER_UNIT = 32;
export const PORT123_PER_UNIT = 2;

export const EXTRA_CHANNELS_BY_ID: Record<string, number> = {
  ec01060: 3, // блок смесит. контуров (1 RS485 + 3 доп. канала)
  ec01055: 7, // адресный разветвитель на 8 входов (1 RS485 + 7 доп. каналов)
  ec01025: 9, // блок на 10 реле (1 RS485 + 9 доп. каналов)
  ec01021: 1, // блок управления 2 розетками (1 RS485 + 1 доп. канал)
};
const PASSIVE_DOP_IDS = new Set(['ec01033', 'ec01107']);

export const countBoilerRoomBaseCircuits = (state: AppState, boilerCount: number) =>
  boilerCount + state.boilerPump + (state.recirculationPump ? 1 : 0) + (countNeptun(state) > 0 ? 1 : 0);

export const isBoilerCascade = (state: AppState, boilerCount: number) =>
  boilerCount >= 3 || (boilerCount === 2 && Boolean(state.boilerCascade));

export const countControlCircuits = (state: AppState, boilerCount: number) =>
  Math.max(state.mixingValves, state.heatingPumps) +
  countBoilerRoomBaseCircuits(state, boilerCount) +
  state.zones +
  Math.min(state.zonesWithTwoSources, state.zones);

export interface V40ResourceUsage {
  circuits: number;
  lora: number;
  radio: number;
  port123: number;
  rs485: number;
  extraChannels: number;
  contacts: number;
}

export const getV40ResourceUsage = (state: AppState, items: CartItem[]): V40ResourceUsage => {
  const boilerCount = state.boilers.filter(b => b.brand).length;
  let lora = 0;
  let radio = 0;
  let port123 = 0;
  let rs485 = 0;
  let extraChannels = 0;
  let contacts = state.ownThermostats;

  for (const item of items) {
    const qty = item.quantity;
    if (qty <= 0) continue;
    const type = item.consumesPort?.type;
    if (type === 'LORA') lora += qty;
    else if (type === 'RADIO') radio += qty;
    else if (type === '123') port123 += qty;
    else if (type === 'CONTACT') contacts += (item.consumesPort?.amount ?? 1) * qty;
    else if (type === 'DOP' && !PASSIVE_DOP_IDS.has(item.id)) rs485 += qty;

    const extra = EXTRA_CHANNELS_BY_ID[item.id];
    if (extra) extraChannels += extra * qty;
  }

  return {
    circuits: countControlCircuits(state, boilerCount),
    lora,
    radio,
    port123,
    rs485,
    extraChannels,
    contacts,
  };
};

export const checkV40Limits = (state: AppState, items: CartItem[]): string | null => {
  const u = getV40ResourceUsage(state, items);
  const maxCircuits = MAX_V40_UNITS * UNIT_CIRCUITS;
  const maxLora = MAX_V40_UNITS * LORA_PER_UNIT;
  const maxRadio = MAX_V40_UNITS * RADIO_PER_UNIT;
  const maxPort123 = MAX_V40_UNITS * PORT123_PER_UNIT;
  const maxRs485 = MAX_V40_UNITS * RS485_PER_UNIT;
  const maxExtra = MAX_V40_UNITS * EXTRA_CHANNELS_PER_UNIT;
  const maxContacts = MAX_V40_UNITS * (5 + MAX_EC01055_PER_UNIT * 8);

  if (u.circuits > maxCircuits) return `Превышен лимит контуров управления (${u.circuits} из ${maxCircuits} для 3 блоков v4.0).`;
  if (u.lora > maxLora) return `Превышен лимит LoRa-устройств (${u.lora} из ${maxLora} для 3 блоков v4.0).`;
  if (u.radio > maxRadio) return `Превышен лимит радиоустройств 868 МГц (${u.radio} из ${maxRadio} для 3 блоков v4.0).`;
  if (u.port123 > maxPort123) return `Превышен лимит выходов 1-2-3 для оповещателей (${u.port123} из ${maxPort123} для 3 блоков v4.0).`;
  if (u.contacts > maxContacts) return `Превышен лимит контактных входов (${u.contacts} из ${maxContacts} для 3 блоков v4.0).`;
  if (u.rs485 > maxRs485) return `Превышен лимит устройств на шине RS485 (${u.rs485} из ${maxRs485} для 3 блоков v4.0).`;
  if (u.extraChannels > maxExtra) return `Превышен лимит каналов многоканальных RS485-устройств для 3 блоков v4.0.`;
  return null;
};

const MAX_SPLITTERS_PER_LINE = 6;
const MAX_EC01055_PER_UNIT = Math.floor(EXTRA_CHANNELS_PER_UNIT / EXTRA_CHANNELS_BY_ID.ec01055); // 9 шт. на блок

export interface PlannedWiring extends WiringModel { counts: Record<string, number> }

const linkContactPower = (splitter: WNode) => {
  splitter.outs = [...(splitter.outs || []), 'ПИТ'];
  link(splitter, dev('ec01039', '14 В, 2 А'), 'low12', 'Питание', ['PSU'], ['ПИТ'], '14 В');
};

export const needsStartContactPower = (items: CartItem[]) =>
  items.some(item => item.id === 'ec01008' && item.quantity > 0) &&
  items.filter(item => item.consumesPort?.type === 'CONTACT').reduce((sum, item) => sum + item.quantity, 0) >= 4;

/** Адаптеры питания ec01039 на одной линии ДОП v4.0: разветвители и ec01055 с 5+ датчиками. */
export const attachPsu = (splitters: WNode[], contactExps: WNode[], count: (id: string, n?: number) => void) => {
  const big = contactExps.filter(e => e.children.length >= 5);
  const need = Math.max(Math.floor(splitters.length / 2), big.length);
  const targets: WNode[] = [...big];
  // остальные — в каждый второй разветвитель, начиная с самого дальнего
  const even = splitters.filter((_, i) => i % 2 === 1).reverse();
  while (targets.length < need && even.length) targets.push(even.shift()!);
  targets.forEach(target => {
    linkContactPower(target);
    count('ec01039');
  });
};

const buildV40 = (state: AppState, items: CartItem[]): PlannedWiring => {
  uid = 0;
  const qty = (id: string) => items.filter(i => i.id === id).reduce((s, i) => s + i.quantity, 0);
  const manualQty = (id: string) => state.manualItems.filter(m => m.productId === id).reduce((s, m) => s + m.quantity, 0);
  const N = Math.max(1, qty('ec01v40'));
  const counts: Record<string, number> = {};
  const count = (id: string, n = 1) => { counts[id] = (counts[id] || 0) + n; };
  const unconnected: Unconnected[] = [];
  const notes: string[] = [];
  const miss = (productId: string, q: number, reason: string) => {
    if (q <= 0) return;
    const ex = unconnected.find(u => u.productId === productId && u.reason === reason);
    if (ex) ex.qty += q; else unconnected.push({ productId, name: product(productId)?.name || productId, qty: q, reason });
  };
  const manualByType = (type: string) => state.manualItems
    .map(m => ({ m, p: product(m.productId) }))
    .filter(x => x.p?.consumesPort?.type === type && !PLANNED_IDS.includes(x.m.productId))
    .flatMap(x => Array.from({ length: x.m.quantity }, () => x.m.productId));

  const units: UnitTree[] = [];
  for (let i = 1; i <= N; i++) {
    const role = N > 1 ? (i === 1 ? 'котельная' : 'зоны') : '';
    units.push({ model: 'ec01v40', index: i, root: node('unit', shortName('ec01v40'), { productId: 'ec01v40', subtitle: N > 1 ? `блок ${i} из ${N}, ${role}` : undefined }) });
  }
  const U = units.map(u => u.root);
  const U0 = U[0];
  const zoneUnits = N > 1 ? U.slice(1) : [U0];
  const zoneFirst = N > 1 ? [...U.slice(1), U0] : [U0];

  // Шина ДОП каждого блока: группы в порядке, в котором они встают на разветвитель.
  type Bus = { adapters: WNode[]; mixers: WNode[]; relays: WNode[]; contacts: WNode[]; lora: WNode[]; thermostats: WNode[]; temps: WNode[]; manual: WNode[] };
  const buses = new Map<WNode, Bus>(U.map(u => [u, { adapters: [], relays: [], contacts: [], mixers: [], lora: [], thermostats: [], temps: [], manual: [] }]));
  const bus = (u: WNode) => buses.get(u)!;
  const num = (n: number, total: number) => total > 1 ? `№${n}` : undefined;

  // ---------------------------------------------------------------- котлы
  const boilers = state.boilers.map(b => ({ b, type: (b as any).type as ConnectionType | undefined })).filter(x => x.b.brand && x.type);
  const boilerName = (b: { brand: string; model: string }) => {
    const modelPart = b.model && b.model !== b.brand ? ` ${b.model}` : '';
    const full = `${b.brand}${modelPart}`;
    return /^кот[её]л\b/i.test(full) ? full : `Котёл ${full}`;
  };
  const dryBoilers: WNode[] = [];
  boilers.forEach(({ b, type }, idx) => {
    const bn = node('load', boilerName(b), { subtitle: boilers.length > 1 ? `котёл ${idx + 1}` : undefined });
    if (type === ConnectionType.RELAY || type === ConnectionType.CONTACTOR) {
      if (type === ConnectionType.CONTACTOR) bn.subtitle = [bn.subtitle, 'через контактор'].filter(Boolean).join(', ');
      dryBoilers.push(bn);
    } else {
      const a = dev(BOILER_ADAPTER[type!]!, undefined, { kind: 'expander', inTab: 'ДОП' });
      link(a, bn, 'boiler', BUS_NAME[type!] || '', ['OUT'], ['Котёл'], CABLE.boilerBus);
      bus(U0).adapters.push(a);
    }
  });

  // ---------------------------------------------------------------- нагрузки 230 В
  const mk = (title: string, subtitle?: string, kind: LineKind = 'power230', cable = CABLE.power230, role: RelayRole = 'pump'): RelayLoad =>
    ({ n: node('load', title, { subtitle }), kind, cable, role });
  const loads = new Map<WNode, RelayLoad[]>(U.map(u => [u, []]));
  const C = UNIT_CIRCUITS;
  const used = new Map<WNode, number>(U.map(u => [u, 0]));
  const roomOf = (u: WNode) => C - used.get(u)!;
  const mostRoom = () => [...zoneUnits].sort((a, b) => roomOf(b) - roomOf(a))[0];

  // Котельная перегружена (больше 19 контуров) → группами на блок зон: сначала насосы отопления, потом смесители.
  // Котлы, насос бойлера, рециркуляция и краны Neptun всегда остаются на блоке 1.
  const base1 = countBoilerRoomBaseCircuits(state, boilers.length);
  let pumpsUnit = U0; let mixUnit = U0;
  const u1 = () => Math.max(pumpsUnit === U0 ? state.heatingPumps : 0, mixUnit === U0 ? state.mixingValves : 0) + base1;
  if (N > 1 && u1() > C && state.heatingPumps > 0) pumpsUnit = mostRoom();
  if (N > 1 && u1() > C && state.mixingValves > 0) mixUnit = pumpsUnit !== U0 ? pumpsUnit : mostRoom();
  used.set(U0, u1());
  if (pumpsUnit !== U0 || mixUnit !== U0) {
    const z = pumpsUnit !== U0 ? pumpsUnit : mixUnit;
    used.set(z, used.get(z)! + Math.max(pumpsUnit === z ? state.heatingPumps : 0, mixUnit === z ? state.mixingValves : 0));
  }

  const boilerPumps: RelayLoad[] = [];
  for (let i = 1; i <= state.boilerPump; i++) {
    boilerPumps.push(mk(state.boilerPump > 1 ? `Насос бойлера ГВС ${i}` : 'Насос бойлера ГВС'));
  }
  if (state.recirculationPump) boilerPumps.push(mk('Насос рециркуляции'));
  const boilerLoads = [...boilerPumps];
  const neptun = neptunLoad(state);
  if (neptun) boilerLoads.push({ ...neptun, role: 'neptun' });
  manualByType('RELAY').filter(usesSeparateRelayChannel).forEach(id => boilerLoads.push({ n: dev(id, 'добавлено вручную', { kind: 'load' }), kind: 'power230', cable: CABLE.power230, role: 'manual' }));
  const pumps: RelayLoad[] = [];
  for (let i = 1; i <= state.heatingPumps; i++) pumps.push(mk(`Насос отопления ${i}`));
  loads.get(pumpsUnit)!.push(...pumps);
  loads.get(U0)!.push(...boilerLoads);

  // Зоны: зона и её 2-й контур всегда на одном блоке. Блоки зон заполняются до 19 контуров,
  // остаток зон переходит на блок 1 одной группой (сколько там поместится), лишнее — на последний блок зон.
  const zoneSub = 'тёплый пол / радиаторы';
  const z2 = Math.min(state.zonesWithTwoSources, state.zones);
  const zoneGroups: RelayLoad[][] = [];
  for (let i = 1; i <= state.zones; i++) {
    zoneGroups.push(i <= z2
      ? [mk(`Зона ${i}, 1-й контур`, zoneSub, 'power230', CABLE.zone230, 'zone'), mk(`Зона ${i}, 2-й контур`, zoneSub, 'power230', CABLE.zone230, 'zone')]
      : [mk(`Зона ${i}`, zoneSub, 'power230', CABLE.zone230, 'zone')]);
  }
  assignIntermediateRelays(qty(INTERMEDIATE_RELAY_ID), [
    ...pumps,
    ...boilerPumps,
    ...zoneGroups.map(([first]) => first),
    ...zoneGroups.flatMap(([, second]) => second ? [second] : []),
  ], miss);

  const putZone = (u: WNode, g: RelayLoad[]) => { loads.get(u)!.push(...g); used.set(u, used.get(u)! + g.length); };
  const restZones: RelayLoad[][] = [];
  if (N === 1) zoneGroups.forEach(g => putZone(U0, g));
  else {
    let zi = 0;
    zoneGroups.forEach(g => {
      while (zi < zoneUnits.length && roomOf(zoneUnits[zi]) < g.length) zi++;
      if (zi < zoneUnits.length) putZone(zoneUnits[zi], g); else restZones.push(g);
    });
    restZones.forEach(g => {
      if (roomOf(U0) >= g.length) { putZone(U0, g); return; }
      // целиком не помещается нигде: зону и её 2-й контур можно развести по свободным местам
      g.forEach(l => putZone([U0, ...zoneUnits].find(u => roomOf(u) >= 1) || zoneUnits[zoneUnits.length - 1], [l]));
    });
  }
  const objects = countControlCircuits(state, boilers.length);
  if (objects > 3 * C) notes.push(`Объектов управления больше ${3 * C} (${objects}): такую систему лучше проработать с инженером ectoControl.`);

  // ---------------------------------------------------------------- реле: сначала ec01025 (Neptun → насосы → зоны → котлы),
  // при заполнении ec01025 на встроенные реле ABC / DEF / GHI переносятся сначала котлы, затем насосы, зоны и в последнюю очередь Neptun.
  // На каждое занятое встроенное реле ABC / DEF / GHI добавляется кабель ec01011.
  const ec01025Priority: Record<RelayRole, number> = { neptun: 0, pump: 1, zone: 2, manual: 3, boiler: 4 };
  const onboardPriority: Record<RelayRole, number> = { boiler: 0, pump: 1, zone: 2, manual: 3, neptun: 4 };
  const roleOf = (l: RelayLoad): RelayRole => l.role || 'manual';
  const showCable011 = !state.hiddenItems?.includes('ec01011');

  let manual025 = manualQty('ec01025');
  let n025 = 0;
  const total025 = () => n025;
  U.forEach((u, ui) => {
    const base = V40_RELAY_LETTERS.map((l, i) => ({ parent: u, portName: `Реле ${i + 1} (${l})`, key: `R${i + 1}`, tab: l }));
    const allLoads: RelayLoad[] = [
      ...(ui === 0 ? dryBoilers.map(bn => ({ n: bn, kind: 'boiler' as LineKind, cable: CABLE.boilerRelay, role: 'boiler' as RelayRole })) : []),
      ...loads.get(u)!,
    ];
    const manualHere = ui === 0 ? manual025 : 0;
    const needNew = Math.max(0, Math.ceil((allLoads.length - base.length - manualHere * 10) / 10));
    const exps: WNode[] = [];
    for (let i = 0; i < manualHere + needNew; i++) exps.push(dev('ec01025', undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: 10 }, (_, k) => String(k + 1)) }));
    if (ui === 0) manual025 = 0;
    count('ec01025', exps.length); n025 += exps.length;

    const expSlots = exps.flatMap(e => Array.from({ length: 10 }, (_, k) => ({ parent: e, portName: `Реле ${k + 1}`, key: String(k + 1), tab: String(k + 1) })));
    const overflowCount = Math.max(0, allLoads.length - expSlots.length);
    const onboardLoads = overflowCount > 0
      ? [...allLoads].sort((a, b) => onboardPriority[roleOf(a)] - onboardPriority[roleOf(b)]).slice(0, overflowCount)
      : [];
    const onboardSet = new Set(onboardLoads);
    const expLoads = allLoads
      .filter(l => !onboardSet.has(l))
      .sort((a, b) => ec01025Priority[roleOf(a)] - ec01025Priority[roleOf(b)]);

    expLoads.forEach(l => {
      const s = expSlots.shift();
      if (!s) { miss(l.n.productId || 'ec01025', 1, `${l.n.title}: нет свободного реле`); return; }
      link(s.parent, l.n, l.kind, s.portName, [s.key], [s.tab], l.cable);
    });
    onboardLoads.forEach(l => {
      const s = base.shift();
      if (!s) { miss(l.n.productId || 'ec01025', 1, `${l.n.title}: нет свободного реле`); return; }
      count('ec01011');
      if (showCable011) l.n.subtitle = [l.n.subtitle, 'кабель ec01011'].filter(Boolean).join(', ');
      link(s.parent, l.n, l.kind, s.portName, [s.key], [s.tab], l.cable);
    });
    exps.forEach(e => { if (!e.children.length) e.reserve = true; });
    bus(u).relays.push(...exps);
  });
  count('ec01011', manualQty('ec01011'));
  // номера ec01025 по всей системе
  { let k = 0; U.forEach(u => bus(u).relays.forEach(e => { e.subtitle = num(++k, total025()); })); }

  // ---------------------------------------------------------------- смесительные контуры (блок 1)
  const mixAuto = Math.ceil(state.mixingValves / 4);
  const mixTotal = Math.max(mixAuto, 0) + manualQty('ec01060');
  const mixers: WNode[] = [];
  for (let i = 1; i <= mixTotal; i++) mixers.push(dev('ec01060', num(i, mixTotal), { kind: 'expander', inTab: 'ДОП', outs: ['Т1', 'M1', 'Т2', 'M2', 'Т3', 'M3', 'Т4', 'M4'] }));
  count('ec01060', mixTotal);
  for (let c = 1; c <= state.mixingValves; c++) {
    const b = mixers[Math.floor((c - 1) / 4)];
    const k = ((c - 1) % 4) + 1;
    link(b, dev('ec01003', `Смеситель ${c}`), 'temp', `Т${k}`, [`T${k}`], [`Т${k}`], CABLE.temp); count('ec01003');
    link(b, node('load', `Сервопривод смесителя ${c}`, { subtitle: '230 В, 3-точечный' }), 'power230', `M${k}`, [`M${k}`], [`M${k}`], CABLE.mixer);
  }
  mixers.forEach(e => { if (!e.children.length) e.reserve = true; });
  bus(mixUnit).mixers.push(...mixers);

  // ---------------------------------------------------------------- датчики температуры (Т)
  const tFree = new Map<WNode, number[]>(U.map(u => [u, [1, 2, 3]]));
  const linkT = (u: WNode, d: WNode) => {
    const t = tFree.get(u)!.shift()!;
    link(u, d, 'temp', t === 3 ? 'Т3/КЛ' : `Т${t}`, [`T${t}`], [`Т${t}`], CABLE.temp);
  };
  const roles: string[] = [];
  if (isBoilerCascade(state, boilers.length)) roles.push('Каскад, гидрострелка');
  if (state.outdoorSensor) roles.push('Уличный');
  for (let i = 1; i <= state.boilerPump; i++) {
    roles.push(state.boilerPump > 1 ? `Бойлер ГВС ${i}` : 'Бойлер ГВС');
  }
  roles.forEach(r => {
    if (tFree.get(U0)!.length) { linkT(U0, dev('ec01003', r)); count('ec01003'); }
    else { bus(U0).temps.push(dev('ec01004', r, { inTab: 'ДОП' })); count('ec01004'); }
  });
  for (let i = 0; i < manualQty('ec01003'); i++) {
    count('ec01003');
    if (tFree.get(U0)!.length) linkT(U0, dev('ec01003', 'добавлено вручную')); else miss('ec01003', 1, 'нет свободного входа Т');
  }
  // комнатные: Т-входы блоков зон, затем ec01002 на шину блока зон
  const room = state.wiredSensors + manualQty('ec01001');
  let rz = 0;
  for (let i = 1; i <= room; i++) {
    const u = zoneFirst.find(x => tFree.get(x)!.length);
    if (u) { linkT(u, dev('ec01001', `Комната ${i}`)); count('ec01001'); continue; }
    const zu2 = zoneUnits[rz++ % zoneUnits.length];
    bus(zu2).temps.push(dev('ec01002', `Комната ${i}`, { inTab: 'ДОП' })); count('ec01002');
  }
  for (let i = 0; i < manualQty('ec01002'); i++) { bus(zoneUnits[0]).temps.push(dev('ec01002', 'добавлено вручную', { inTab: 'ДОП' })); count('ec01002'); }
  for (let i = 1; i <= state.floorSensors; i++) {
    const u = U.find(x => tFree.get(x)!.length);
    if (u) { linkT(u, dev('ec01003', `В гильзе ${i}`)); count('ec01003'); continue; }
    bus(zoneUnits[(i - 1) % zoneUnits.length]).temps.push(dev('ec01004', `В гильзе ${i}`, { inTab: 'ДОП' }));
    count('ec01004');
  }
  for (let i = 0; i < manualQty('ec01004'); i++) { bus(U0).temps.push(dev('ec01004', 'добавлено вручную', { inTab: 'ДОП' })); count('ec01004'); }
  // термостаты RS485 (+ датчик пола NTC)
  const ntc = Math.min(qty('ec01114'), state.wiredThermostats);
  for (let i = 1; i <= qty('ec01091'); i++) {
    const t = dev('ec01091', num(i, qty('ec01091')), { inTab: 'ДОП' });
    if (i <= ntc) { t.kind = 'expander'; link(t, dev('ec01114', 'в стяжке'), 'temp', 'NTC', ['OUT'], ['NTC'], '2 жилы, кабель датчика'); }
    bus(zoneUnits[(i - 1) % zoneUnits.length]).thermostats.push(t);
  }

  // ---------------------------------------------------------------- контакты (Д)
  type CSlot = { parent: WNode; key: string; name: string; tab: string };
  const dFree = new Map<WNode, CSlot[]>(U.map(u => [u, [1, 2, 3, 4, 5].map(d => ({ parent: u, key: `D${d}`, name: `Д${d}`, tab: `Д${d}` }))]));
  const c055: WNode[] = [];
  const new055 = () => {
    const e = dev('ec01055', undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: 8 }, (_, k) => String(k + 1)) });
    c055.push(e);
    dFree.set(e, Array.from({ length: 8 }, (_, k) => ({ parent: e, key: String(k + 1), name: `Вход ${k + 1}`, tab: String(k + 1) })));
    return e;
  };
  for (let i = 0; i < manualQty('ec01055'); i++) new055();
  const placeContact = (n: WNode, ports: number, order: WNode[]) => {
    const tryIn = (g: WNode) => {
      const free = dFree.get(g)!;
      if (free.length < ports) return false;
      const run = free.splice(0, ports);
      link(run[0].parent, n, 'contact', run.map(r => r.name).join(' + '), run.map(r => r.key), run.map(r => r.tab), CABLE.contact);
      return true;
    };
    for (const g of [...order, ...c055]) if (tryIn(g)) return;
    if (c055.length < N * MAX_EC01055_PER_UNIT && tryIn(new055())) return;
    miss(n.productId || 'ec01055', 1, 'нет свободного контактного входа');
  };
  for (let i = 1; i <= state.ownThermostats; i++) placeContact(node('device', 'Термостат', { subtitle: 'сух. контакт' }), 1, zoneFirst);
  const safety: { id: string; n: number; label?: (i: number) => string; ports?: number }[] = [
    { id: 'ec01008', n: state.gasSensors },
    { id: 'ec01010', n: state.pressureSensors, label: i => state.pressureSensors > 1 ? `№${i}, мин./макс.` : 'мин./макс.', ports: 2 },
    { id: 'ec01015', n: state.wiredSmokeSensors },
    { id: 'ec01006', n: state.wiredLeakSensors },
    { id: 'ec01013', n: state.wiredMotionSensors },
  ];
  safety.forEach(s => { for (let i = 1; i <= s.n; i++) placeContact(dev(s.id, s.label ? s.label(i) : num(i, s.n)), s.ports || 1, U); });
  manualByType('CONTACT').forEach(id => placeContact(dev(id, 'добавлено вручную'), product(id)?.consumesPort?.amount || 1, U));
  c055.forEach((e, i) => { e.subtitle = num(i + 1, c055.length); if (!e.children.length) e.reserve = true; });
  count('ec01055', c055.length);
  // Распределяем ec01055 по блокам: первые 5 — на блок 1 (котельная), далее по блокам с наименьшей нагрузкой.
  c055.forEach(e => {
    const target = bus(U0).contacts.length < 5
      ? U0
      : [...U].sort((a, b) => bus(a).contacts.length - bus(b).contacts.length)[0];
    bus(target).contacts.push(e);
  });

  // ---------------------------------------------------------------- сирены (1-2-3)
  const sSlots = U.flatMap(u => [{ parent: u, key: 'S1', name: 'Клеммы 3 и 2', tab: '3,2' }, { parent: u, key: 'S2', name: 'Клеммы 1 и 2', tab: '1,2' }]);
  const sirens = [...Array(state.wiredSirens).fill('ec01016'), ...Array(state.combinedSirens).fill('ec01016-1'), ...manualByType('123')] as string[];
  sirens.forEach((id, i) => {
    const s = sSlots.shift();
    if (!s) { miss(id, 1, 'нет свободного выхода 1-2-3'); return; }
    link(s.parent, dev(id, num(i + 1, sirens.length)), 'low12', s.name, [s.key], [s.tab], CABLE.siren);
  });

  // ---------------------------------------------------------------- радио 868 МГц (на каждый блок до 32)
  const radioLeft = new Map<WNode, number>(U.map(u => [u, RADIO_PER_UNIT]));
  const radioGroups = new Map<WNode, Map<string, number>>(U.map(u => [u, new Map()]));
  const placeRadio = (id: string, n: number, order: WNode[]) => {
    let rest = n;
    for (const u of order) {
      const k = Math.min(rest, radioLeft.get(u)!);
      if (k > 0) { radioLeft.set(u, radioLeft.get(u)! - k); const g = radioGroups.get(u)!; g.set(id, (g.get(id) || 0) + k); rest -= k; }
      if (!rest) break;
    }
    if (rest > 0) miss(id, rest, `превышен лимит ${RADIO_PER_UNIT} радиоустройства на блок`);
  };
  placeRadio('ec01005', state.wirelessRadioSensors, zoneFirst);
  [['ec01068', state.coSensors], ['ec01017', state.wirelessSmokeSensors], ['ec01007', state.wirelessLeakSensors], ['ec01014', state.wirelessMotionSensors], ['ec01019', state.wirelessKeyfobs]]
    .forEach(([id, n]) => placeRadio(id as string, n as number, U));
  manualByType('RADIO').forEach(id => placeRadio(id, 1, U));
  radioGroups.forEach((g, u) => g.forEach((n, id) => each(id, n).forEach(d => link(u, d, 'radio', '868 МГц', ['RADIO'], ['868'], ''))));

  // ---------------------------------------------------------------- LoRa (на каждый блок до 32, свой адаптер ec01096)
  const loraLeft = new Map<WNode, number>(U.map(u => [u, LORA_PER_UNIT]));
  const loraGroups = new Map<WNode, Map<string, number>>(U.map(u => [u, new Map()]));
  const placeLora = (id: string, n: number, order: WNode[]) => {
    let rest = n;
    for (const u of order) {
      const k = Math.min(rest, loraLeft.get(u)!);
      if (k > 0) { loraLeft.set(u, loraLeft.get(u)! - k); const g = loraGroups.get(u)!; g.set(id, (g.get(id) || 0) + k); rest -= k; }
      if (!rest) break;
    }
    if (rest > 0) miss(id, rest, `превышен лимит ${LORA_PER_UNIT} LoRa-устройства на блок`);
  };
  placeLora('ec01041', state.wirelessSensors, zoneFirst);
  placeLora('ec01080', state.wirelessThermostats, zoneFirst);
  placeLora('ec01056', state.wirelessLeakSensorsLora, U);
  manualByType('LORA').forEach(id => placeLora(id, 1, U));
  let manual096 = manualQty('ec01096');
  const adapters: WNode[] = [];
  U.forEach(u => {
    const g = loraGroups.get(u)!;
    if (!g.size) return;
    const a = dev('ec01096', undefined, { kind: 'expander', inTab: 'ДОП' });
    if (manual096 > 0) manual096--;
    g.forEach((n, id) => each(id, n).forEach(d => link(a, d, 'lora', 'LoRa', ['LORA'], ['LoRa'], '')));
    bus(u).lora.push(a); adapters.push(a);
  });
  for (let i = 0; i < manual096; i++) { const a = dev('ec01096', undefined, { kind: 'expander', inTab: 'ДОП', reserve: true }); bus(U0).lora.push(a); adapters.push(a); }
  count('ec01096', adapters.length);
  adapters.forEach((a, i) => { a.subtitle = num(i + 1, adapters.length); });

  // ---------------------------------------------------------------- ручные устройства RS485
  manualByType('DOP')
    .filter(id => !['ec01091', 'ec01107'].includes(id))
    .forEach(id => bus(U0).manual.push(dev(id, 'добавлено вручную', { inTab: 'ДОП' })));

  // ---------------------------------------------------------------- шина ДОП каждого блока: разветвители и питание
  const manualSplit = [...Array(manualQty('ec01033')).fill('ec01033'), ...Array(manualQty('ec01107')).fill('ec01107')] as string[];
  let splitNo = 0;
  const allSplitters: WNode[] = [];
  U.forEach((u, ui) => {
    const b = bus(u);
    const rs = [...b.adapters, ...b.mixers, ...b.relays, ...b.contacts, ...b.lora, ...b.thermostats, ...b.temps, ...b.manual];
    const ids = ui === 0 ? manualSplit : [];
    const needed = rs.length > 1 ? Math.ceil((rs.length - 1) / (SPLITTER_OUTS - 1)) : 0;
    const total = Math.max(needed, ids.length);
    const splitters = Array.from({ length: total }, (_, i) => dev(ids[i] || 'ec01033', undefined, { kind: 'expander', inTab: 'ДОП', outs: Array.from({ length: SPLITTER_OUTS }, (_, k) => String(k + 1)) }));
    count('ec01033', splitters.filter(s => s.productId === 'ec01033').length);
    allSplitters.push(...splitters);
    if (!splitters.length) { if (rs[0]) link(u, rs[0], 'rs485', 'ДОП', ['DOP'], ['ДОП'], CABLE.rs485); }
    else {
      link(u, splitters[0], 'rs485', 'ДОП', ['DOP'], ['ДОП'], CABLE.rs485);
      let si = 0; let out = 1;
      const q = [...rs];
      while (q.length && si < splitters.length) {
        const sp = splitters[si];
        if (out === SPLITTER_OUTS && si + 1 < splitters.length) {
          link(sp, splitters[si + 1], 'rs485', `Выход ${out}`, [String(out)], [String(out)], CABLE.rs485);
          si++; out = 1; continue;
        }
        link(sp, q.shift()!, 'rs485', `Выход ${out}`, [String(out)], [String(out)], CABLE.rs485);
        out++;
        if (out > SPLITTER_OUTS) { si++; out = 1; }
      }
      q.forEach(d => miss(d.productId || 'ec01033', 1, 'не хватает выходов разветвителей RS485'));
      splitters.forEach(s => { if (!s.children.length) s.reserve = true; });
      if (splitters.length > MAX_SPLITTERS_PER_LINE) notes.push(`${N > 1 ? `Блок ${ui + 1}: ` : ''}больше ${MAX_SPLITTERS_PER_LINE} разветвителей RS485 на одной линии ДОП.`);
    }
    attachPsu(splitters, bus(u).contacts, count);
  });
  allSplitters.forEach(s => { s.subtitle = num(++splitNo, allSplitters.length); });

  // Порядок детей у блока = порядок клемм слева направо (это исключает пересечения линий).
  units.forEach(u => u.root.children.sort((a, b) => V40_PORT_ORDER.indexOf(a.portKeys[0]) - V40_PORT_ORDER.indexOf(b.portKeys[0])));
  return { units, unconnected, notes, counts };
};

export const buildWiring = (state: AppState, items: CartItem[]): PlannedWiring => {
  const m = (state.baseUnitId || 'ec01v40') === 'ec01105' ? { ...buildStart(state, items), counts: {} } : buildV40(state, items);
  addUnassignedItems(m, items);
  numberWireless(m);
  return m;
};

// Беспроводные устройства рисуются каждое отдельной карточкой со своей линией до приёмника.
const WIRELESS = new WeakSet<WNode>();
const each = (id: string, n: number): WNode[] => Array.from({ length: n }, () => { const d = dev(id); WIRELESS.add(d); return d; });
// Номера «№k» сквозные по системе для каждого артикула (если таких больше одного).
const numberWireless = (m: WiringModel) => {
  const byId = new Map<string, WNode[]>();
  const walk = (n: WNode) => n.children.forEach(l => {
    if (WIRELESS.has(l.to) && l.to.productId) { const a = byId.get(l.to.productId) || []; a.push(l.to); byId.set(l.to.productId, a); }
    walk(l.to);
  });
  m.units.forEach(u => walk(u.root));
  byId.forEach(list => { if (list.length > 1) list.forEach((d, i) => { d.subtitle = `№${i + 1}`; }); });
};

// Позиции, которым схема не назначает линию автоматически.
const addUnassignedItems = (model: WiringModel, items: CartItem[]) => {
  const reasons: Record<string, string> = {
    ec01114: 'нужно назначить совместимый проводной термостат',
    ec01018: 'нужно уточнить разъём микрофона',
    ec01027: 'нужно уточнить разъём антенны',
    ec01028: 'нужно уточнить подключение аккумулятора',
    ec01063: 'нужно назначить устройство, которое будет получать питание',
    ec01016: 'на схеме Start нет выхода 1-2-3',
    'ec01016-1': 'на схеме Start нет выхода 1-2-3',
  };
  const connected = new Map<string, number>();
  const visit = (device: WNode) => {
    if (device.productId) connected.set(device.productId, (connected.get(device.productId) || 0) + (device.qty || 1));
    device.children.forEach(edge => visit(edge.to));
  };
  model.units.forEach(unit => visit(unit.root));

  for (const item of items) {
    const reason = reasons[item.id];
    if (!reason) continue;
    if ((item.id === 'ec01016' || item.id === 'ec01016-1') && model.units[0]?.model !== 'ec01105') continue;
    const reported = model.unconnected.reduce((sum, row) => sum + (row.productId === item.id ? row.qty : 0), 0);
    const missing = item.quantity - (connected.get(item.id) || 0) - reported;
    if (missing > 0) model.unconnected.push({ productId: item.id, name: item.name, qty: missing, reason });
  }
};
