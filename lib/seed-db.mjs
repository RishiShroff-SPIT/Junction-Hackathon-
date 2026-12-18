const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS accounts (
    id text PRIMARY KEY NOT NULL,
    login text NOT NULL,
    host text NOT NULL,
    role text NOT NULL,
    company text NOT NULL,
    salt text NOT NULL,
    secret text NOT NULL,
    seen integer DEFAULT 0 NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS accounts_login_unique ON accounts (login)`,
  `CREATE TABLE IF NOT EXISTS attempts (
    key text PRIMARY KEY NOT NULL,
    n integer NOT NULL,
    until integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
    key text PRIMARY KEY NOT NULL,
    account text NOT NULL,
    part text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    key text PRIMARY KEY NOT NULL,
    buyer text NOT NULL,
    seller text,
    part text,
    state integer NOT NULL,
    qty integer NOT NULL,
    data text NOT NULL,
    updated integer NOT NULL,
    actor text NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS by_part ON orders (part, state)`,
  `CREATE INDEX IF NOT EXISTS by_buyer ON orders (buyer)`,
  `CREATE INDEX IF NOT EXISTS by_seller ON orders (seller)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token text PRIMARY KEY NOT NULL,
    account text NOT NULL,
    expires integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS stock (
    id text PRIMARY KEY NOT NULL,
    owner text NOT NULL,
    data text NOT NULL,
    total integer NOT NULL,
    revision integer NOT NULL
  )`,
];

const enc = new TextEncoder();
const hex = (buf) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  let bits = enc.encode(password);
  for (let i = 0; i < 6; i++) {
    const k = i ? await crypto.subtle.importKey('raw', bits, 'PBKDF2', false, ['deriveBits']) : key;
    bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`${salt}-${i}`), iterations: 100000 },
      k,
      256
    );
  }
  return hex(bits);
}

const DEMO_ACCOUNTS = [
  {
    id: 'demo-buyer-hingna',
    login: 'buyer_demo',
    role: 'buyer',
    company: 'Apex Auto Stampings',
    salt: 'partrelay-demo-buyer-salt',
  },
  {
    id: 'demo-supplier-vidarbha',
    login: 'supplier_demo',
    role: 'supplier',
    company: 'Vidarbha Industrial Spares',
    salt: 'partrelay-demo-sup1-salt',
  },
  {
    id: 'demo-supplier-mihan',
    login: 'mihan_motion',
    role: 'supplier',
    company: 'MIHAN Motion & Drives',
    salt: 'partrelay-demo-sup2-salt',
  },
  {
    id: 'demo-supplier-butibori',
    login: 'butibori_electro',
    role: 'supplier',
    company: 'Butibori ElectroControl',
    salt: 'partrelay-demo-sup3-salt',
  },
  {
    id: 'demo-supplier-fasteners',
    login: 'ganesh_fasteners',
    role: 'supplier',
    company: 'Shree Ganesh Fasteners',
    salt: 'partrelay-demo-sup4-salt',
  },
  {
    id: 'demo-supplier-repair',
    login: 'deccan_hydraulics',
    role: 'supplier',
    company: 'Deccan Hydraulics & Repair',
    salt: 'partrelay-demo-sup5-salt',
  },
];

// cat: 0=Bearings, 1=Sensors, 2=Belts, 3=Valves, 4=Electrical Parts, 5=Screws & Nuts, 6=Hydraulics & Seals
// zone: 0=Hingna MIDC, 1=MIHAN, 2=Butibori MIDC
// type: 0=Dealer, 1=Factory, 2=Repair shop
const DEMO_STOCK = [
  // Electrical Parts (4)
  {
    id: 'pr-elec-3rt2016',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'Siemens 3RT2016-1AP01 Power Contactor',
    code: '3RT2016-1AP01',
    spec: '9A AC-3, 230V AC Coil, 3-Pole DIN Mount',
    cat: 4,
    type: 0,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 1450,
    qty: 8,
  },
  {
    id: 'pr-elec-mcb32',
    owner: 'demo-supplier-butibori',
    shop: 'Butibori ElectroControl',
    name: 'Schneider C60N 32A 3-Pole MCB',
    code: 'A9F74332',
    spec: 'Curve C, 10kA Breaking Capacity, 415V AC',
    cat: 4,
    type: 0,
    zone: 2,
    km: 2.1,
    mins: 20,
    price: 1180,
    qty: 14,
  },
  {
    id: 'pr-elec-relay24',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'Omron MY4N-GS 24V DC Control Relay',
    code: 'MY4N-GS-DC24',
    spec: '4PDT 5A, LED Indicator + Socket Base Included',
    cat: 4,
    type: 0,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 420,
    qty: 19,
  },
  {
    id: 'pr-elec-smps24',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'Mean Well NDR-120-24 DIN Rail SMPS',
    code: 'NDR-120-24',
    spec: '24V DC 5A 120W Industrial Power Supply',
    cat: 4,
    type: 1,
    zone: 1,
    km: 1.9,
    mins: 18,
    price: 2350,
    qty: 4,
  },
  // Screws & Nuts (5)
  {
    id: 'pr-fast-m12ss',
    owner: 'demo-supplier-fasteners',
    shop: 'Shree Ganesh Fasteners',
    name: 'M12 × 40mm SS304 Hex Head Bolt Pack',
    code: 'DIN-933-M12X40',
    spec: 'Box of 25 pcs · A2-70 Stainless Steel, Full Thread',
    cat: 5,
    type: 0,
    zone: 0,
    km: 0.9,
    mins: 10,
    price: 390,
    qty: 42,
  },
  {
    id: 'pr-fast-m8shcs',
    owner: 'demo-supplier-fasteners',
    shop: 'Shree Ganesh Fasteners',
    name: 'M8 × 25mm High-Tensile Allen Cap Screw',
    code: 'DIN-912-12.9-M8',
    spec: 'Grade 12.9 Black Oxide · Pack of 50 pcs',
    cat: 5,
    type: 0,
    zone: 0,
    km: 0.9,
    mins: 10,
    price: 310,
    qty: 30,
  },
  {
    id: 'pr-fast-nyloc16',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'M16 Nyloc Prevailing Torque Locknut',
    code: 'DIN-985-M16',
    spec: 'Zinc Plated Grade 8 · Pack of 20 pcs',
    cat: 5,
    type: 1,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 260,
    qty: 25,
  },
  {
    id: 'pr-fast-anchor',
    owner: 'demo-supplier-butibori',
    shop: 'Butibori ElectroControl',
    name: 'M10 × 90mm Heavy-Duty Wedge Anchor Stud',
    code: 'ANCH-M10X90',
    spec: 'Machine Base Anchor · Pack of 10 pcs',
    cat: 5,
    type: 1,
    zone: 2,
    km: 2.8,
    mins: 22,
    price: 450,
    qty: 16,
  },
  // Bearings (0)
  {
    id: 'pr-brg-6205',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'SKF 6205-2RSH Deep Groove Ball Bearing',
    code: 'SKF 6205-2RSH',
    spec: '25×52×15 mm · Double Rubber Sealed, C3 Clearance',
    cat: 0,
    type: 0,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 350,
    qty: 12,
  },
  {
    id: 'pr-brg-ucp206',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'FAG UCP206 Pillow Block Bearing Unit',
    code: 'FAG UCP206',
    spec: '30 mm Bore · Cast Iron Housing, Grease Nipple',
    cat: 0,
    type: 1,
    zone: 1,
    km: 1.9,
    mins: 18,
    price: 940,
    qty: 5,
  },
  {
    id: 'pr-brg-6308',
    owner: 'demo-supplier-repair',
    shop: 'Deccan Hydraulics & Repair',
    name: 'NTN 6308ZZ Shielded Motor Bearing',
    code: 'NTN 6308ZZ',
    spec: '40×90×23 mm · Metal Shielded, High RPM',
    cat: 0,
    type: 2,
    zone: 0,
    km: 2.3,
    mins: 20,
    price: 780,
    qty: 7,
  },
  // Sensors (1)
  {
    id: 'pr-sens-lj12a3',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'Omron Inductive Proximity Sensor M12',
    code: 'LJ12A3-4-Z/BY',
    spec: '4 mm Sensing · 10-30V DC PNP NO, 2m Cable',
    cat: 1,
    type: 0,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 480,
    qty: 11,
  },
  {
    id: 'pr-sens-photo',
    owner: 'demo-supplier-butibori',
    shop: 'Butibori ElectroControl',
    name: 'Sick Photoelectric Diffuse Sensor',
    code: 'WL12G-3P2431',
    spec: '0-350 mm Range · IP67 Waterproof Housing',
    cat: 1,
    type: 1,
    zone: 2,
    km: 2.1,
    mins: 20,
    price: 1890,
    qty: 3,
  },
  {
    id: 'pr-sens-pt100',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'PT100 RTD Temperature Probe 3-Wire',
    code: 'RTD-PT100-M6',
    spec: '-50°C to +400°C · SS316 Sheath, 3m Braided Lead',
    cat: 1,
    type: 1,
    zone: 1,
    km: 1.9,
    mins: 18,
    price: 690,
    qty: 9,
  },
  // Belts (2)
  {
    id: 'pr-belt-htd5m',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'Gates PowerGrip HTD 5M Timing Belt',
    code: 'HTD-5M-750-15',
    spec: '150 Teeth, 15 mm Width, Neoprene Fiberglass Cord',
    cat: 2,
    type: 0,
    zone: 1,
    km: 1.9,
    mins: 18,
    price: 620,
    qty: 6,
  },
  {
    id: 'pr-belt-spz1250',
    owner: 'demo-supplier-vidarbha',
    shop: 'Vidarbha Industrial Spares',
    name: 'Fenner SPZ 1250 Wedge V-Belt',
    code: 'SPZ-1250-LW',
    spec: '10×8 mm Profile · Anti-Static Oil Resistant',
    cat: 2,
    type: 1,
    zone: 0,
    km: 1.4,
    mins: 15,
    price: 340,
    qty: 16,
  },
  {
    id: 'pr-belt-coupling',
    owner: 'demo-supplier-repair',
    shop: 'Deccan Hydraulics & Repair',
    name: 'Lovejoy L-095 Flexible Jaw Coupling Spider',
    code: 'L095-NBR',
    spec: 'Nitrile Buna-N Insert · Up to 9,000 RPM',
    cat: 2,
    type: 2,
    zone: 0,
    km: 2.3,
    mins: 20,
    price: 290,
    qty: 10,
  },
  // Valves (3)
  {
    id: 'pr-val-ball34',
    owner: 'demo-supplier-repair',
    shop: 'Deccan Hydraulics & Repair',
    name: 'Audco 3/4" BSP Brass Heavy Ball Valve',
    code: 'BV-BSP-075',
    spec: 'PN40 Rated, PTFE Seats, Lever Handle',
    cat: 3,
    type: 2,
    zone: 0,
    km: 2.3,
    mins: 18,
    price: 540,
    qty: 9,
  },
  {
    id: 'pr-val-solenoid',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'Festo 5/2 Way Pneumatic Solenoid Valve',
    code: 'VUVS-L25-M52',
    spec: 'G1/4 Port, 24V DC Coil, 2.5–10 bar',
    cat: 3,
    type: 0,
    zone: 1,
    km: 1.9,
    mins: 18,
    price: 2150,
    qty: 4,
  },
  {
    id: 'pr-val-nrv',
    owner: 'demo-supplier-butibori',
    shop: 'Butibori ElectroControl',
    name: 'SS316 1/2" Spring Non-Return Check Valve',
    code: 'NRV-SS316-050',
    spec: 'Cracking Pressure 0.3 bar, Viton Seal',
    cat: 3,
    type: 1,
    zone: 2,
    km: 2.8,
    mins: 22,
    price: 880,
    qty: 7,
  },
  // Hydraulics & Seals (6)
  {
    id: 'pr-hyd-oilseal',
    owner: 'demo-supplier-repair',
    shop: 'Deccan Hydraulics & Repair',
    name: 'Viton Double-Lip Rotary Shaft Oil Seal',
    code: 'TC-35-52-8-FKM',
    spec: '35×52×8 mm · High-Temp Fluorocarbon (-20 to +200°C)',
    cat: 6,
    type: 2,
    zone: 0,
    km: 2.3,
    mins: 15,
    price: 275,
    qty: 22,
  },
  {
    id: 'pr-hyd-oringkit',
    owner: 'demo-supplier-repair',
    shop: 'Deccan Hydraulics & Repair',
    name: 'NBR 70 Shore A Metric O-Ring Assortment',
    code: 'ORING-NBR-419',
    spec: '419 pcs · 32 Industrial Hydraulic Sizes',
    cat: 6,
    type: 2,
    zone: 0,
    km: 2.3,
    mins: 15,
    price: 760,
    qty: 6,
  },
  {
    id: 'pr-hyd-hose',
    owner: 'demo-supplier-mihan',
    shop: 'MIHAN Motion & Drives',
    name: 'Parker 3/8" R2AT High-Pressure Hydraulic Hose',
    code: 'R2AT-06-1M',
    spec: '330 bar Working Pressure, Crimped JIC Ends (1m)',
    cat: 6,
    type: 1,
    zone: 1,
    km: 1.9,
    mins: 20,
    price: 1120,
    qty: 8,
  },
];

const initializedHosts = new Set();

export async function ensureDatabaseReady(DB, host = 'local', { seedDemo = true } = {}) {
  const key = `${host}:${seedDemo ? 'seed' : 'clean'}`;
  if (initializedHosts.has(key)) return;

  for (const stmt of SCHEMA_STATEMENTS) {
    await DB.prepare(stmt).run();
  }

  if (seedDemo) {
    const existing = await DB.prepare('SELECT COUNT(*) AS cnt FROM accounts WHERE host=?').bind(host).first();
    if (!existing || Number(existing.cnt) === 0) {
      const secretCache = new Map();
      const getDemoSecret = async (salt) => {
        if (!secretCache.has(salt)) {
          secretCache.set(salt, await derive('PartRelay#2026', salt));
        }
        return secretCache.get(salt);
      };

      const stmts = [];
      for (const acc of DEMO_ACCOUNTS) {
        const secret = await getDemoSecret(acc.salt);
        stmts.push(
          DB.prepare(
            'INSERT OR IGNORE INTO accounts(id,login,role,company,salt,secret,host,seen) VALUES(?,?,?,?,?,?,?,0)'
          ).bind(acc.id, acc.login, acc.role, acc.company, acc.salt, secret, host)
        );
      }

      for (const p of DEMO_STOCK) {
        const data = {
          name: p.name,
          code: p.code,
          shop: p.shop,
          spec: p.spec,
          zone: p.zone,
          cat: p.cat,
          type: p.type,
          mins: p.mins,
          price: p.price,
          km: p.km,
        };
        stmts.push(
          DB.prepare('INSERT OR IGNORE INTO stock(id,owner,data,total,revision) VALUES(?,?,?,?,1)').bind(
            p.id,
            p.owner,
            JSON.stringify(data),
            p.qty
          )
        );
      }

      const now = Date.now();
      stmts.push(
        DB.prepare(
          'INSERT OR IGNORE INTO orders(key,buyer,seller,part,state,qty,data,updated,actor) VALUES(?,?,?,?,?,?,?,?,?)'
        ).bind(
          'demo-urgent-hingna-1',
          'demo-buyer-hingna',
          null,
          null,
          0,
          2,
          JSON.stringify({
            name: 'SKF 6208-2RS1 Bearing (Press Line #2 Down)',
            code: '6208-2RS1 · 40×80×18 mm',
            zone: 0,
            time: now - 180000,
            company: 'Apex Auto Stampings',
            deadline: 0,
          }),
          now - 180000,
          'demo-buyer-hingna'
        )
      );

      await DB.batch(stmts);
    }
  }

  initializedHosts.add(key);
}
