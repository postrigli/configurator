import test from 'node:test';
import assert from 'node:assert/strict';
import { AppState, ConnectionType } from '../types';
import { BOILER_BRANDS, PRODUCTS } from '../constants';
import { calculateCart } from '../logic';
import { buildWiring, checkV40Limits, countControlCircuits, getV40ResourceUsage, MAX_V40_UNITS } from '../wiring/model';
import { layoutWiring, PAGE_H, PAGE_W } from '../wiring/layout';
import { getInitialWizardAnswers, resolvePlatform } from '../platformResolver';

const baseState: AppState = {
  baseUnitId: 'ec01v40',
  backupBoiler: false,
  boilers: [],
  outdoorSensor: false,
  heatingPumps: 0,
  boilerPump: 0,
  recirculationPump: false,
  mixingValves: 0,
  manifoldServos: 0,
  zones: 0,
  zonesWithTwoSources: 0,
  wiredSensors: 0,
  wirelessRadioSensors: 0,
  wirelessSensors: 0,
  wiredThermostats: 0,
  wirelessThermostats: 0,
  ownThermostats: 0,
  floorSensors: 0,
  ntcFloorSensors: 0,
  gasSensors: 0,
  coSensors: 0,
  pressureSensors: 0,
  wiredSmokeSensors: 0,
  wirelessSmokeSensors: 0,
  wiredLeakSensors: 0,
  wirelessLeakSensors: 0,
  wirelessLeakSensorsLora: 0,
  wiredMotionSensors: 0,
  wirelessMotionSensors: 0,
  wiredSirens: 0,
  combinedSirens: 0,
  wirelessKeyfobs: 0,
  neptun12: 0,
  neptun34: 0,
  neptun1: 0,
  manualItems: [],
  hiddenItems: [],
  customOrderNumber: '',
};

const boiler = (brand: string, model: string, type: ConnectionType, id = brand + model) =>
  ({ brand, model, id, type } as unknown as AppState['boilers'][number]);

const qtyOf = (items: ReturnType<typeof calculateCart>, id: string) =>
  items.find(i => i.id === id)?.quantity ?? 0;

// Ключевые сценарии из scripts/wiring-samples.tsx
const SAMPLES: Record<string, AppState> = {
  A_v40_opentherm: {
    ...baseState,
    boilers: [boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM)],
    heatingPumps: 2,
    outdoorSensor: true,
    wiredSensors: 2,
  },
  B_v40_relay_zones_mixers: {
    ...baseState,
    boilers: [boiler('Protherm', 'Скат', ConnectionType.RELAY)],
    boilerPump: 1,
    outdoorSensor: true,
    zones: 6,
    zonesWithTwoSources: 2,
    mixingValves: 3,
    wiredSensors: 4,
  },
  C_v40_cascade_lora_contacts: {
    ...baseState,
    boilers: [
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'b1'),
      boiler('Vaillant', 'ecoTEC', ConnectionType.EBUS, 'b2'),
    ],
    wirelessSensors: 40,
    wiredLeakSensors: 10,
    pressureSensors: 2,
  },
  D_start_baxi: {
    ...baseState,
    baseUnitId: 'ec01105',
    boilers: [boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM)],
    backupBoiler: true,
    boilerPump: 1,
    neptun12: 2,
    wiredLeakSensors: 3,
    wiredSensors: 1,
  },
  E_v40_big_2_units: {
    ...baseState,
    boilers: [boiler('Buderus', 'GB172', ConnectionType.EMS_PLUS)],
    heatingPumps: 6,
    boilerPump: 1,
    recirculationPump: true,
    zones: 12,
    zonesWithTwoSources: 3,
    mixingValves: 6,
    wiredSensors: 3,
    wirelessRadioSensors: 4,
    wiredThermostats: 3,
    ntcFloorSensors: 2,
    floorSensors: 2,
    gasSensors: 1,
    wiredSmokeSensors: 2,
    wiredLeakSensors: 4,
    coSensors: 1,
    neptun12: 3,
    wirelessSensors: 5,
    outdoorSensor: true,
  },
  F_v40_small_relay: {
    ...baseState,
    boilers: [boiler('Navien', 'Deluxe', ConnectionType.RELAY)],
    heatingPumps: 1,
    wiredLeakSensors: 2,
    neptun34: 1,
    wirelessRadioSensors: 2,
    wiredSirens: 1,
  },
  G_ivan_psu_example: {
    ...baseState,
    boilers: [boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM)],
    wiredSensors: 13,
    wiredLeakSensors: 11,
  },
  I_ivan_ntc_overflow: {
    ...baseState,
    boilers: [
      boiler('Protherm', 'Медведь KLOM17', ConnectionType.EBUS, 'p1'),
      boiler('Protherm', 'Медведь KLOM17', ConnectionType.EBUS, 'p2'),
      boiler('Protherm', 'Скат', ConnectionType.EBUS, 'p3'),
    ],
    heatingPumps: 2,
    boilerPump: 1,
    mixingValves: 2,
    zones: 4,
    zonesWithTwoSources: 2,
    wiredThermostats: 3,
    ntcFloorSensors: 3,
    floorSensors: 2,
    wirelessSensors: 3,
    gasSensors: 1,
    pressureSensors: 1,
    wiredLeakSensors: 2,
    neptun12: 1,
  },
  J_ivan_offpage: {
    ...baseState,
    boilers: [
      boiler('Bosch', 'GAS 6000W', ConnectionType.OPENTHERM, 'q1'),
      boiler('Bosch', 'GAZ 2000F', ConnectionType.RELAY, 'q2'),
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'q3'),
    ],
    heatingPumps: 4,
    boilerPump: 1,
    recirculationPump: true,
    zones: 2,
    mixingValves: 2,
    wiredSensors: 1,
    wirelessThermostats: 1,
  },
  K_ivan_side_label: {
    ...baseState,
    boilers: [
      boiler('Baxi', 'Slim-in (до 2023)', ConnectionType.RELAY, 'k1'),
      boiler('Baxi', 'Slim-in (до 2023)', ConnectionType.RELAY, 'k2'),
      boiler('Baxi', 'Ampera Plus', ConnectionType.OPENTHERM, 'k3'),
    ],
    heatingPumps: 4,
    boilerPump: 1,
    mixingValves: 4,
    zones: 12,
    wiredThermostats: 4,
    ntcFloorSensors: 4,
    wirelessSensors: 6,
    gasSensors: 1,
    pressureSensors: 1,
    wiredSmokeSensors: 1,
    coSensors: 1,
  },
  H_v40_3_units_zones: {
    ...baseState,
    boilers: [boiler('Protherm', 'Скат', ConnectionType.RELAY)],
    heatingPumps: 2,
    boilerPump: 1,
    zones: 20,
    zonesWithTwoSources: 18,
    mixingValves: 2,
    wiredSensors: 8,
    wirelessSensors: 40,
    wiredLeakSensors: 14,
    outdoorSensor: true,
  },
};

test('PRODUCTS catalog has unique ids and positive prices', () => {
  const seen = new Set<string>();
  assert.ok(PRODUCTS.length > 0);
  for (const product of PRODUCTS) {
    assert.ok(product.id.length > 0, 'Product id must be non-empty');
    assert.ok(product.name.length > 0, `Product ${product.id} must have a name`);
    assert.ok(product.price > 0, `Product ${product.id} must have positive price`);
    assert.equal(seen.has(product.id), false, `Duplicate product id: ${product.id}`);
    seen.add(product.id);
  }
});

test('calculateCart: v4.0 OpenTherm adds adapter, outdoor sensor, and ec01011 per occupied onboard relay', () => {
  const otItems = calculateCart(SAMPLES.A_v40_opentherm);
  assert.equal(qtyOf(otItems, 'ec01v40'), 1);
  assert.equal(qtyOf(otItems, 'ec01057'), 1);
  assert.equal(qtyOf(otItems, 'ec01003'), 1);
  assert.equal(qtyOf(otItems, 'ec01001'), 2);
  // 2 heating pumps on onboard ABC / DEF relays -> 2× ec01011
  assert.equal(qtyOf(otItems, 'ec01011'), 2);

  // B_v40_relay_zones_mixers: 10 relay loads fit on 1× ec01025 -> 0 onboard relays used -> 0× ec01011
  const relayItems = calculateCart(SAMPLES.B_v40_relay_zones_mixers);
  assert.equal(qtyOf(relayItems, 'ec01025'), 1);
  assert.equal(qtyOf(relayItems, 'ec01011'), 0);
});

test('calculateCart: Start with Baxi OpenTherm uses built-in digital bus without separate ec01124', () => {
  const items = calculateCart(SAMPLES.D_start_baxi);
  assert.equal(qtyOf(items, 'ec01105'), 1);
  assert.equal(qtyOf(items, 'ec01124'), 0);
  assert.equal(qtyOf(items, 'ec01057'), 0);
  assert.equal(qtyOf(items, 'ec01096'), 0);
  assert.equal(qtyOf(items, 'ec01060'), 0);
  assert.equal(qtyOf(items, 'ec01025'), 0);
});

test('calculateCart: Start with excess relays uses wireless LoRa relay ec01079', () => {
  const items = calculateCart({
    ...baseState,
    baseUnitId: 'ec01105',
    boilers: [boiler('Protherm', 'Скат', ConnectionType.RELAY)],
    boilerPump: 1,
  });
  assert.equal(qtyOf(items, 'ec01105'), 1);
  assert.equal(qtyOf(items, 'ec01079'), 1);
  assert.equal(qtyOf(items, 'ec01025'), 0);
});

test('calculateCart: v4.0 adds LoRa adapters and PSU when thresholds are exceeded', () => {
  const loraItems = calculateCart(SAMPLES.C_v40_cascade_lora_contacts);
  assert.equal(qtyOf(loraItems, 'ec01096'), 2);
  assert.equal(qtyOf(loraItems, 'ec01055') >= 1, true);

  const psuItems = calculateCart(SAMPLES.G_ivan_psu_example);
  assert.equal(qtyOf(psuItems, 'ec01039') >= 1, true);
});

test('buildWiring: builds expected units, wireless numbering, and unconnected reasons', () => {
  const startItems = calculateCart(SAMPLES.D_start_baxi);
  const startModel = buildWiring(SAMPLES.D_start_baxi, startItems);
  assert.equal(startModel.units.length, 1);
  assert.equal(startModel.units[0].model, 'ec01105');

  const startSirenState: AppState = {
    ...baseState,
    baseUnitId: 'ec01105',
    wiredSirens: 1,
  };
  const startSirenModel = buildWiring(startSirenState, calculateCart(startSirenState));
  const sirenUnconnected = startSirenModel.unconnected.find(u => u.productId === 'ec01016');
  assert.ok(sirenUnconnected, 'Start should report wired siren as unconnected');

  const ntcState: AppState = {
    ...baseState,
    baseUnitId: 'ec01v40',
    ntcFloorSensors: 1,
  };
  const ntcModel = buildWiring(ntcState, calculateCart(ntcState));
  const ntcUnconnected = ntcModel.unconnected.find(u => u.productId === 'ec01114');
  assert.ok(ntcUnconnected, 'NTC sensor without wired thermostat should be reported as unconnected');

  const bigItems = calculateCart(SAMPLES.E_v40_big_2_units);
  const bigModel = buildWiring(SAMPLES.E_v40_big_2_units, bigItems);
  assert.ok(bigModel.units.length >= 2, 'Large v4.0 setup should span multiple central units');

  const radioNodes: string[] = [];
  const walk = (n: (typeof bigModel.units)[number]['root']) => {
    for (const edge of n.children) {
      if (edge.to.productId === 'ec01005' && edge.to.subtitle) {
        radioNodes.push(edge.to.subtitle);
      }
      walk(edge.to);
    }
  };
  bigModel.units.forEach(u => walk(u.root));
  assert.deepEqual(radioNodes, ['№1', '№2', '№3', '№4']);
});

test('layoutWiring: all sample configurations produce valid sheets, boxes, and connection rows', () => {
  for (const [name, state] of Object.entries(SAMPLES)) {
    const items = calculateCart(state);
    const model = buildWiring(state, items);
    const layout = layoutWiring(model);

    assert.ok(layout.sheets.length >= 1, `${name}: expected at least 1 sheet`);
    assert.ok(layout.rows.length > 0, `${name}: expected connection table rows`);

    for (const sheet of layout.sheets) {
      assert.ok(sheet.boxes.length >= 1, `${name} sheet ${sheet.number}: expected boxes`);
      for (const box of sheet.boxes) {
        if (box.offPage) continue;
        assert.ok(Number.isFinite(box.x) && Number.isFinite(box.y), `${name}: non-finite box coordinates`);
        assert.ok(box.x >= 0 && box.y >= 0, `${name}: negative box coordinates (${box.x}, ${box.y})`);
        assert.ok(box.x + box.w <= PAGE_W + 1, `${name}: box overflows page width (${box.x + box.w})`);
      }
      for (const line of sheet.lines) {
        assert.ok(line.d.startsWith('M '), `${name}: invalid SVG path "${line.d}"`);
      }
    }
  }
});

test('layoutWiring: multi-sheet scenarios include off-page references', () => {
  const items = calculateCart(SAMPLES.E_v40_big_2_units);
  const model = buildWiring(SAMPLES.E_v40_big_2_units, items);
  const layout = layoutWiring(model);

  assert.ok(layout.sheets.length > 1, 'Expected multi-sheet layout');
  const hasRef = layout.sheets.some(s => s.boxes.some(b => typeof b.refSheet === 'number' || typeof b.fromNote === 'string'));
  assert.ok(hasRef, 'Expected cross-sheet references on multi-sheet layout');
});

test('calculateCart: clamps zonesWithTwoSources to zones to avoid extra v4.0 units', () => {
  const clampedState: AppState = {
    ...baseState,
    boilers: [boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM)],
    zones: 5,
    zonesWithTwoSources: 20, // exceeds zones: should clamp to 5 (total 1 + 5 + 5 = 11 <= 19)
  };
  const items = calculateCart(clampedState);
  assert.equal(qtyOf(items, 'ec01v40'), 1);
  const model = buildWiring(clampedState, items);
  assert.equal(model.units.length, 1);
  assert.equal(model.unconnected.length, 0);
});

test('calculateCart & buildWiring: recirculationPump and neptun count toward v4.0 19-circuit limit', () => {
  const at19: AppState = {
    ...baseState,
    boilers: [boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM)],
    zones: 17,
    recirculationPump: true, // 1 + 17 + 1 = 19 circuits -> 1 unit
  };
  assert.equal(qtyOf(calculateCart(at19), 'ec01v40'), 1);

  const at20: AppState = {
    ...at19,
    neptun12: 1, // +1 circuit -> 20 circuits -> 2 units
  };
  const items20 = calculateCart(at20);
  assert.equal(qtyOf(items20, 'ec01v40'), 2);
  const model20 = buildWiring(at20, items20);
  assert.equal(model20.units.length, 2);
});

test('calculateCart & buildWiring: Start accounts for manual DOP, RELAY, and ec01079 items', () => {
  const manualDopAndRelay: AppState = {
    ...baseState,
    baseUnitId: 'ec01105',
    boilers: [boiler('Protherm', 'Скат', ConnectionType.RELAY)],
    boilerPump: 1, // provides a pump line for inline ec01061 and uses 2nd relay
    floorSensors: 1, // occupies DOP port (ec01004)
    manualItems: [
      { productId: 'ec01030', quantity: 1 }, // RS485 humidity sensor -> needs ec01033 splitter
      { productId: 'ec01023', quantity: 1 }, // contactor (RELAY) -> needs another ec01079 wireless relay
      { productId: 'ec01061', quantity: 1 }, // intermediate relay -> attaches inline, should NOT consume extra relay channel
    ],
  };
  const items = calculateCart(manualDopAndRelay);
  assert.equal(qtyOf(items, 'ec01033'), 1);
  assert.equal(qtyOf(items, 'ec01079'), 2);

  const model = buildWiring(manualDopAndRelay, items);
  assert.equal(model.unconnected.length, 0, `Unexpected unconnected: ${JSON.stringify(model.unconnected)}`);

  // Manual ec01079 satisfies relay overflow without adding a second ec01079
  const withManualLoraRelay: AppState = {
    ...baseState,
    baseUnitId: 'ec01105',
    boilers: [boiler('Protherm', 'Скат', ConnectionType.RELAY)],
    boilerPump: 1,
    manualItems: [{ productId: 'ec01079', quantity: 1 }],
  };
  assert.equal(qtyOf(calculateCart(withManualLoraRelay), 'ec01079'), 1);
});

test('v4.0 hard cap of 3 units and checkV40Limits for LoRa, Radio, Port123, and circuits', () => {
  // Exactly at 3-unit LoRa limit (90 + 6 = 96) -> allowed, 3 units
  const lora96: AppState = { ...baseState, wirelessSensors: 90, wirelessLeakSensorsLora: 6 };
  const items96 = calculateCart(lora96);
  assert.equal(qtyOf(items96, 'ec01v40'), MAX_V40_UNITS);
  assert.equal(checkV40Limits(lora96, items96), null);

  // Adding 1 more LoRa device (97) -> still capped at 3 units, checkV40Limits blocks
  const lora97: AppState = { ...lora96, manualItems: [{ productId: 'ec01079', quantity: 1 }] };
  const items97 = calculateCart(lora97);
  assert.equal(qtyOf(items97, 'ec01v40'), MAX_V40_UNITS);
  assert.ok(checkV40Limits(lora97, items97)?.includes('LoRa'));

  // Radio > 96 and Sirens > 6 -> capped at 3 units, checkV40Limits blocks
  const radio100: AppState = { ...baseState, wirelessRadioSensors: 100 };
  const itemsRadio = calculateCart(radio100);
  assert.equal(qtyOf(itemsRadio, 'ec01v40'), MAX_V40_UNITS);
  assert.ok(checkV40Limits(radio100, itemsRadio)?.includes('868'));

  const sirens7: AppState = { ...baseState, wiredSirens: 5, combinedSirens: 2 };
  const itemsSirens = calculateCart(sirens7);
  assert.equal(qtyOf(itemsSirens, 'ec01v40'), MAX_V40_UNITS);
  assert.ok(checkV40Limits(sirens7, itemsSirens)?.includes('1-2-3'));
});

test('v4.0 scales units by RS485 (32/unit) and hidden extra channels (64/unit) and distributes ec01055', () => {
  // 5×ec01025 (45 extra) + 3×ec01055 (21 extra) = 66 extra channels > 64 -> scales to 2×ec01v40
  const extraChannelScale: AppState = {
    ...baseState,
    manualItems: [
      { productId: 'ec01025', quantity: 5 },
      { productId: 'ec01055', quantity: 3 },
    ],
  };
  const scaledItems = calculateCart(extraChannelScale);
  const usage = getV40ResourceUsage(extraChannelScale, scaledItems);
  assert.equal(usage.extraChannels, 66);
  assert.equal(qtyOf(scaledItems, 'ec01v40'), 2);
  assert.equal(checkV40Limits(extraChannelScale, scaledItems), null);

  // 60 wired leak sensors: needs >5 ec01055 -> fits cleanly with 0 unconnected
  const manyContacts: AppState = { ...baseState, wiredLeakSensors: 60 };
  const contactItems = calculateCart(manyContacts);
  const contactModel = buildWiring(manyContacts, contactItems);
  assert.equal(contactModel.unconnected.length, 0);
  assert.equal(checkV40Limits(manyContacts, contactItems), null);

  // Exceeding 192 extra channels (e.g. 22 × ec01025 = 198 > 192) -> blocked by checkV40Limits
  const tooManyChannels: AppState = {
    ...baseState,
    manualItems: [{ productId: 'ec01025', quantity: 22 }],
  };
  const tooManyItems = calculateCart(tooManyChannels);
  assert.equal(qtyOf(tooManyItems, 'ec01v40'), MAX_V40_UNITS);
  assert.ok(checkV40Limits(tooManyChannels, tooManyItems)?.includes('многоканальных'));

  // Contact inputs: 231 allowed across 3 units (3×5 + 27×8 = 231), 232 blocked
  const contacts231: AppState = { ...baseState, wiredLeakSensors: 231 };
  const items231 = calculateCart(contacts231);
  assert.equal(qtyOf(items231, 'ec01v40'), MAX_V40_UNITS);
  assert.equal(checkV40Limits(contacts231, items231), null);

  const contacts232: AppState = { ...baseState, wiredLeakSensors: 232 };
  const items232 = calculateCart(contacts232);
  assert.ok(checkV40Limits(contacts232, items232)?.includes('контактных'));
});

test('Start supports up to 32 ec01021 without counting passive RS485 splitters against the 32 DOP limit', () => {
  const start32: AppState = {
    ...baseState,
    baseUnitId: 'ec01105',
    manualItems: [{ productId: 'ec01021', quantity: 32 }],
  };
  const items = calculateCart(start32);
  assert.equal(qtyOf(items, 'ec01021'), 32);
  assert.equal(qtyOf(items, 'ec01033'), 4);

  const addressableDop = items
    .filter(i => i.consumesPort?.type === 'DOP' && i.id !== 'ec01033' && i.id !== 'ec01107')
    .reduce((sum, i) => sum + i.quantity, 0);
  assert.equal(addressableDop, 32);

  const model = buildWiring(start32, items);
  assert.equal(model.unconnected.length, 0);
});

test('v4.0 boilers & sleeve sensors: backup vs cascade, ec01003 -> ec01004 overflow, up to 10 boilers', () => {
  // 2 boilers in "Основной / резерв" (boilerCascade: false) -> NO hydro-separator ec01003
  const twoBackup: AppState = {
    ...baseState,
    boilerCascade: false,
    boilers: [
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'b1'),
      boiler('Protherm', 'Скат', ConnectionType.RELAY, 'b2'),
    ],
  };
  assert.equal(qtyOf(calculateCart(twoBackup), 'ec01003'), 0);

  // 2 boilers in "Каскад" (boilerCascade: true) -> adds 1× ec01003
  const twoCascade: AppState = { ...twoBackup, boilerCascade: true };
  assert.equal(qtyOf(calculateCart(twoCascade), 'ec01003'), 1);

  // 3 boilers -> cascade is active automatically even if boilerCascade is false
  const threeBoilers: AppState = {
    ...baseState,
    boilerCascade: false,
    boilers: [
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'b1'),
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'b2'),
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, 'b3'),
    ],
  };
  assert.equal(qtyOf(calculateCart(threeBoilers), 'ec01003'), 1);

  // "t℃ в гильзе - проводной" (floorSensors) on v4.0:
  // 1 cascade + 4 sleeve sensors = 5 -> 3× ec01003 (T1-T3) + 2× ec01004 (RS485)
  const sleeveOverflow: AppState = {
    ...threeBoilers,
    floorSensors: 4,
  };
  const sleeveItems = calculateCart(sleeveOverflow);
  assert.equal(qtyOf(sleeveItems, 'ec01003'), 3);
  assert.equal(qtyOf(sleeveItems, 'ec01004'), 2);
  assert.equal(buildWiring(sleeveOverflow, sleeveItems).unconnected.length, 0);

  // Up to 10 boilers on v4.0 fit within limits
  const tenBoilers: AppState = {
    ...baseState,
    boilers: Array.from({ length: 10 }, (_, i) =>
      boiler('Baxi', 'Luna 3', ConnectionType.OPENTHERM, `b${i + 1}`),
    ),
  };
  const tenItems = calculateCart(tenBoilers);
  assert.equal(checkV40Limits(tenBoilers, tenItems), null);
  assert.equal(buildWiring(tenBoilers, tenItems).unconnected.length, 0);
});

test('v4.0 relays: ABC/DEF/GHI labels, Neptun-first on ec01025, boilers-first overflow with ec01011', () => {
  // 12 relay loads on U0: 1 Neptun + 9 pumps + 2 dry-contact boilers -> 1× ec01025 (10) + 2 onboard (ABC, DEF)
  const overflowState: AppState = {
    ...baseState,
    boilers: [
      boiler('Protherm', 'Скат', ConnectionType.RELAY, 'b1'),
      boiler('Navien', 'Deluxe', ConnectionType.RELAY, 'b2'),
    ],
    heatingPumps: 8,
    boilerPump: 1,
    neptun12: 1,
  };
  const items = calculateCart(overflowState);
  assert.equal(qtyOf(items, 'ec01025'), 1);
  assert.equal(qtyOf(items, 'ec01011'), 2);

  const model = buildWiring(overflowState, items);
  const root = model.units[0].root;
  const onboardLinks = root.children.filter(l => l.portKeys[0].startsWith('R'));
  assert.deepEqual(onboardLinks.map(l => l.tabs[0]), ['ABC', 'DEF']);
  assert.ok(onboardLinks.every(l => l.kind === 'boiler'), 'Boilers should spill onto ABC/DEF first');

  // Find ec01025 expander in tree and verify Neptun is on Relay 1
  const findExpander = (n: typeof root): typeof root | undefined => {
    if (n.productId === 'ec01025') return n;
    for (const c of n.children) {
      const found = findExpander(c.to);
      if (found) return found;
    }
    return undefined;
  };
  const exp025 = findExpander(root);
  assert.ok(exp025, 'Expected ec01025 expander');
  assert.ok(exp025.children[0].to.title.includes('Neptun'), 'Neptun should occupy ec01025 Relay 1 first');

  // When Neptun is on onboard relay (no ec01025), it also receives ec01011
  const smallNeptun: AppState = { ...baseState, neptun12: 1, boilerPump: 1 };
  const smallItems = calculateCart(smallNeptun);
  assert.equal(qtyOf(smallItems, 'ec01025'), 0);
  assert.equal(qtyOf(smallItems, 'ec01011'), 2);
});

test('BOILER_BRANDS: models within each brand are sorted alphabetically (Latin before Cyrillic, numeric)', () => {
  const baxi = BOILER_BRANDS.find(b => b.name === 'Baxi');
  assert.ok(baxi && baxi.models.length > 5);
  assert.equal(baxi.models[0].name, 'Ampera');

  const zota = BOILER_BRANDS.find(b => b.name === 'Zota');
  assert.ok(zota);
  const firstCyrillicIdx = zota.models.findIndex(m => /[А-Яа-яЁё]/.test(m.name[0]));
  const lastLatinIdx = zota.models.map(m => !/[А-Яа-яЁё]/.test(m.name[0])).lastIndexOf(true);
  assert.ok(firstCyrillicIdx > lastLatinIdx, 'Cyrillic models should come after Latin models');
});

test('v4.0 multiple boiler pumps (up to 10): ec01003 fills T ports first, overflow uses ec01004, each takes 1 relay', () => {
  // 3 boilers: fit on 3 built-in T ports (ec01003) and 3 built-in relays (ec01011)
  const threeBoilers: AppState = { ...baseState, boilerPump: 3 };
  const items3 = calculateCart(threeBoilers);
  assert.equal(qtyOf(items3, 'ec01003'), 3);
  assert.equal(qtyOf(items3, 'ec01004'), 0);
  assert.equal(qtyOf(items3, 'ec01025'), 0);
  assert.equal(qtyOf(items3, 'ec01011'), 3);

  // 5 boilers + outdoor sensor: outdoor + 2 boilers take T1..T3 (ec01003), 3 boilers overflow to RS485 (ec01004), 5 relays -> ec01025
  const fiveBoilers: AppState = { ...baseState, boilerPump: 5, outdoorSensor: true };
  const items5 = calculateCart(fiveBoilers);
  assert.equal(qtyOf(items5, 'ec01003'), 3);
  assert.equal(qtyOf(items5, 'ec01004'), 3);
  assert.equal(qtyOf(items5, 'ec01025'), 1);
  assert.equal(qtyOf(items5, 'ec01011'), 0);
  assert.equal(countControlCircuits(fiveBoilers, 0), 5);

  // 10 boilers: 3 ec01003 + 7 ec01004, 1 ec01025 (all 10 relays), valid wiring layout with all pumps & sensors connected
  const tenBoilers: AppState = { ...baseState, boilerPump: 10 };
  const items10 = calculateCart(tenBoilers);
  assert.equal(qtyOf(items10, 'ec01003'), 3);
  assert.equal(qtyOf(items10, 'ec01004'), 7);
  assert.equal(qtyOf(items10, 'ec01025'), 1);
  assert.equal(qtyOf(items10, 'ec01033'), 1);
  assert.equal(countControlCircuits(tenBoilers, 0), 10);

  const model10 = buildWiring(tenBoilers, items10);
  assert.equal(model10.unconnected.length, 0);
  const layout10 = layoutWiring(model10);
  const pumpRows = layout10.rows.filter(r => r.to.includes('Насос бойлера ГВС'));
  const sensorRows = layout10.rows.filter(r => r.to.includes('Бойлер ГВС'));
  assert.equal(pumpRows.length, 10);
  assert.equal(sensorRows.length, 10);
});

test('resolvePlatform: auto-selects Start v.1.0 for simple home with LoRa air sensors and supports manual forceV40 upgrade', () => {
  const answers = {
    ...getInitialWizardAnswers(),
    boilers: [{ id: 'b-1', brand: 'Baxi', model: 'Luna 3' }],
    boilerMode: 'backup' as const,
    simpleBackupRelay: true,
    outdoorSensor: true,
    boilerPump: 1,
    wirelessSensors: 3, // LoRa air sensors fit natively on Start v.1.0
    wiredLeakSensors: 2,
    neptun12: 2,
  };
  const res = resolvePlatform(answers);
  assert.equal(res.canFitOnStart, true);
  assert.equal(res.selectedUnitId, 'ec01105');
  assert.equal(qtyOf(res.cartItems, 'ec01105'), 1);
  // Baxi OpenTherm on Start uses built-in bus without separate ec01124, LoRa air sensors use built-in Start LoRa without ec01096
  assert.equal(qtyOf(res.cartItems, 'ec01124'), 0);
  assert.equal(qtyOf(res.cartItems, 'ec01041'), 3);
  assert.equal(qtyOf(res.cartItems, 'ec01096'), 0);

  // Manual forceV40 upgrade keeps backup boiler via relay and adds ec01096 for LoRa sensors
  const upgraded = resolvePlatform({ ...answers, forceV40: true });
  assert.equal(upgraded.canFitOnStart, true);
  assert.equal(upgraded.selectedUnitId, 'ec01v40');
  assert.equal(qtyOf(upgraded.cartItems, 'ec01v40'), 1);
  assert.equal(qtyOf(upgraded.cartItems, 'ec01057'), 1); // OpenTherm adapter on v4.0
  assert.equal(qtyOf(upgraded.cartItems, 'ec01041'), 3);
  assert.equal(qtyOf(upgraded.cartItems, 'ec01096'), 1);
  assert.equal(upgraded.appState.boilers.length, 2);
});

test('resolvePlatform: promotes to v.4.0 on zones, 868 MHz sensors, LoRa leak sensors, >1 boiler pump, or >9 contacts', () => {
  const mixed = resolvePlatform({
    ...getInitialWizardAnswers(),
    boilers: [{ id: 'b-1', brand: 'Vaillant', model: 'turbotec plus VU / VUW' }],
    zones: 5,
    wirelessRadioSensors: 3,
    wirelessSensors: 2,
    wirelessLeakSensors: 2,
    wirelessLeakSensorsLora: 1,
  });
  assert.equal(mixed.canFitOnStart, false);
  assert.equal(mixed.selectedUnitId, 'ec01v40');
  assert.ok(mixed.v40Reasons.some(r => r.includes('покомнатное')));
  assert.equal(qtyOf(mixed.cartItems, 'ec01005'), 3);
  assert.equal(qtyOf(mixed.cartItems, 'ec01041'), 2);
  assert.equal(qtyOf(mixed.cartItems, 'ec01007'), 2);
  assert.equal(qtyOf(mixed.cartItems, 'ec01056'), 1);
  assert.equal(qtyOf(mixed.cartItems, 'ec01096'), 1);

  const loraLeakOnly = resolvePlatform({
    ...getInitialWizardAnswers(),
    wirelessLeakSensorsLora: 2,
  });
  assert.equal(loraLeakOnly.selectedUnitId, 'ec01v40');
  assert.ok(loraLeakOnly.v40Reasons.some(r => r.includes('протечки воды LoRa')));
  assert.equal(qtyOf(loraLeakOnly.cartItems, 'ec01056'), 2);
  assert.equal(qtyOf(loraLeakOnly.cartItems, 'ec01096'), 1);

  const twoDhwBoilers = resolvePlatform({
    ...getInitialWizardAnswers(),
    boilerPump: 2,
  });
  assert.equal(twoDhwBoilers.selectedUnitId, 'ec01v40');
  assert.ok(twoDhwBoilers.v40Reasons.some(r => r.includes('бойлерами ГВС')));

  const manyContacts = resolvePlatform({
    ...getInitialWizardAnswers(),
    wiredLeakSensors: 10,
  });
  assert.equal(manyContacts.selectedUnitId, 'ec01v40');
  assert.ok(manyContacts.v40Reasons.some(r => r.includes('9 контактных')));
});
