/**
 * Deterministic seeded PRNG (Mulberry32) so mock analytics data is 100% consistent
 * across reloads while remaining anchored dynamically to the current date.
 */
function createRng(seed = 20261218) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const PRODUCT_CATALOG_SPECS = [
  // Stars / Best Sellers
  { sku: 'TL-WH-101', name: 'Apex UltraWide 38" Pro Monitor', category: 'Workspace Hardware', unitPrice: 849, icon: 'monitor', palette: ['#4F46E5', '#2563EB'], profile: 'star' },
  { sku: 'TL-AC-102', name: 'Pulse ANC Studio Headset', category: 'Audio & Collaboration', unitPrice: 289, icon: 'headphones', palette: ['#0EA5E9', '#6366F1'], profile: 'star' },
  { sku: 'TL-SA-103', name: 'Bolt Thunderbolt 5 Dock', category: 'Smart Accessories', unitPrice: 179, icon: 'hub', palette: ['#10B981', '#0D9488'], profile: 'star_volume' },
  { sku: 'TL-SA-104', name: 'KeyCraft Pro Mechanical Keyboard', category: 'Smart Accessories', unitPrice: 149, icon: 'keyboard', palette: ['#6366F1', '#8B5CF6'], profile: 'star_volume' },
  { sku: 'TL-EF-105', name: 'ErgoLift Dual-Motor Standing Desk', category: 'Ergonomic Furniture', unitPrice: 980, icon: 'desk', palette: ['#F59E0B', '#EA580C'], profile: 'star' },

  // High-Ticket Enterprise Revenue Drivers
  { sku: 'TL-NE-201', name: 'CoreMesh Enterprise 10G Switch', category: 'Networking & Edge', unitPrice: 2150, icon: 'server', palette: ['#1D4ED8', '#312E81'], profile: 'high_ticket' },
  { sku: 'TL-CA-202', name: 'OmniEdge Cloud Gateway Appliance', category: 'Cloud Appliances', unitPrice: 2890, icon: 'cloud', palette: ['#4338CA', '#7C3AED'], profile: 'high_ticket' },
  { sku: 'TL-AC-203', name: 'VisionBar 4K Conference Room Kit', category: 'Audio & Collaboration', unitPrice: 1640, icon: 'camera', palette: ['#0284C7', '#1D4ED8'], profile: 'high_ticket' },
  { sku: 'TL-EF-204', name: 'AeroMesh Executive Ergonomic Chair', category: 'Ergonomic Furniture', unitPrice: 1190, icon: 'chair', palette: ['#0F766E', '#047857'], profile: 'high_ticket' },

  // Steady Performers
  { sku: 'TL-WH-301', name: 'Lumina 27" 4K IPS Reference Display', category: 'Workspace Hardware', unitPrice: 540, icon: 'monitor', palette: ['#3B82F6', '#06B6D4'], profile: 'steady' },
  { sku: 'TL-SA-302', name: 'Glide Precision Wireless Mouse', category: 'Smart Accessories', unitPrice: 89, icon: 'mouse', palette: ['#64748B', '#334155'], profile: 'steady_volume' },
  { sku: 'TL-NE-303', name: 'AirWave Wi-Fi 7 Tri-Band Access Point', category: 'Networking & Edge', unitPrice: 420, icon: 'wifi', palette: ['#0EA5E9', '#2563EB'], profile: 'steady' },
  { sku: 'TL-AC-304', name: 'ClearVoice Pod Condenser Mic', category: 'Audio & Collaboration', unitPrice: 199, icon: 'mic', palette: ['#EC4899', '#8B5CF6'], profile: 'steady' },
  { sku: 'TL-CA-305', name: 'VaultNAS 4-Bay Edge Storage Node', category: 'Cloud Appliances', unitPrice: 1120, icon: 'database', palette: ['#475569', '#1E293B'], profile: 'steady' },

  // Surging Demand Products (strong recent momentum)
  { sku: 'TL-CA-401', name: 'NeuralBox Local AI Inference Node', category: 'Cloud Appliances', unitPrice: 1850, icon: 'cpu', palette: ['#7C3AED', '#4F46E5'], profile: 'surging' },
  { sku: 'TL-AC-402', name: 'SpatialCam AI Auto-Tracking Webcam', category: 'Audio & Collaboration', unitPrice: 249, icon: 'camera', palette: ['#06B6D4', '#3B82F6'], profile: 'surging' },
  { sku: 'TL-SA-403', name: 'GaN 240W Smart Desk Power Matrix', category: 'Smart Accessories', unitPrice: 129, icon: 'zap', palette: ['#10B981', '#22C55E'], profile: 'surging' },
  { sku: 'TL-WH-404', name: 'Slate OLED 16" Portable Second Screen', category: 'Workspace Hardware', unitPrice: 399, icon: 'monitor', palette: ['#6366F1', '#06B6D4'], profile: 'surging' },

  // Steady Mid-Tier
  { sku: 'TL-EF-501', name: 'FlexArm Dual Heavy-Duty Monitor Mount', category: 'Ergonomic Furniture', unitPrice: 165, icon: 'layers', palette: ['#475569', '#64748B'], profile: 'steady' },
  { sku: 'TL-SA-502', name: 'MagDock 3-in-1 Desk Charging Stand', category: 'Smart Accessories', unitPrice: 79, icon: 'zap', palette: ['#8B5CF6', '#EC4899'], profile: 'steady_volume' },
  { sku: 'TL-NE-503', name: 'ShieldWall Rackmount VPN Firewall', category: 'Networking & Edge', unitPrice: 780, icon: 'shield', palette: ['#DC2626', '#EA580C'], profile: 'steady' },

  // Declining Demand Products (were strong earlier, slowing recently)
  { sku: 'TL-WH-601', name: 'ClassicView 24" Full-HD Office Monitor', category: 'Workspace Hardware', unitPrice: 235, icon: 'monitor', palette: ['#64748B', '#475569'], profile: 'declining' },
  { sku: 'TL-SA-602', name: 'Legacy USB-A Multiport Adapter Hub', category: 'Smart Accessories', unitPrice: 45, icon: 'hub', palette: ['#78716C', '#57534E'], profile: 'declining' },
  { sku: 'TL-AC-603', name: 'WiredDesk Entry VoIP Headset', category: 'Audio & Collaboration', unitPrice: 69, icon: 'headphones', palette: ['#71717A', '#52525B'], profile: 'declining' },
  { sku: 'TL-NE-604', name: 'BranchLink Wi-Fi 6 Dual-Band Router', category: 'Networking & Edge', unitPrice: 189, icon: 'wifi', palette: ['#94A3B8', '#64748B'], profile: 'declining' },

  // Low-Demand / Niche Products
  { sku: 'TL-EF-701', name: 'Acoustic Felt Desk Privacy Divider', category: 'Ergonomic Furniture', unitPrice: 145, icon: 'layers', palette: ['#0D9488', '#115E59'], profile: 'low' },
  { sku: 'TL-SA-702', name: 'BioKey FIDO2 USB-C Security Token', category: 'Smart Accessories', unitPrice: 65, icon: 'shield', palette: ['#2563EB', '#1E40AF'], profile: 'low' },
  { sku: 'TL-CA-703', name: 'RackSensor Environmental Monitor', category: 'Cloud Appliances', unitPrice: 310, icon: 'cpu', palette: ['#D97706', '#B45309'], profile: 'low' },
  { sku: 'TL-EF-704', name: 'Contour Gel Ergonomic Footrest', category: 'Ergonomic Furniture', unitPrice: 58, icon: 'desk', palette: ['#65A30D', '#4D7C0F'], profile: 'low' },
  { sku: 'TL-AC-705', name: 'EchoBar Compact USB Soundbar', category: 'Audio & Collaboration', unitPrice: 115, icon: 'mic', palette: ['#9333EA', '#6B21A8'], profile: 'low' },
  { sku: 'TL-WH-706', name: 'StudioLight Halo Clip Task Lamp', category: 'Workspace Hardware', unitPrice: 95, icon: 'zap', palette: ['#F59E0B', '#D97706'], profile: 'low' },
  { sku: 'TL-NE-707', name: 'FiberLink SFP+ 10G Transceiver Pair', category: 'Networking & Edge', unitPrice: 110, icon: 'server', palette: ['#0284C7', '#0369A1'], profile: 'steady' },
  { sku: 'TL-SA-708', name: 'Braided 240W USB-C Pro Cable (2m)', category: 'Smart Accessories', unitPrice: 34, icon: 'hub', palette: ['#334155', '#0F172A'], profile: 'steady_volume' },
  { sku: 'TL-CA-709', name: 'BackupUPS 1500VA Smart Battery', category: 'Cloud Appliances', unitPrice: 460, icon: 'zap', palette: ['#16A34A', '#15803D'], profile: 'steady' },

  // Zero Orders / Never Sold Products
  { sku: 'TL-CA-901', name: 'QuantumVault Hardware HSM Module', category: 'Cloud Appliances', unitPrice: 3450, icon: 'shield', palette: ['#4F46E5', '#312E81'], profile: 'zero' },
  { sku: 'TL-EF-902', name: 'Modular Acoustic Conference Pod', category: 'Ergonomic Furniture', unitPrice: 4890, icon: 'layers', palette: ['#0F766E', '#134E4A'], profile: 'zero' },
];

const FIRST_NAMES = [
  'Aarav', 'Elena', 'Marcus', 'Sophia', 'Liam', 'Priya', 'Noah', 'Maya', 'Ethan', 'Isabella',
  'Lucas', 'Ananya', 'Oliver', 'Zoe', 'Benjamin', 'Nadia', 'Sebastian', 'Hannah', 'Daniel', 'Chloe',
  'Mateo', 'Aria', 'Julian', 'Leila', 'Samuel', 'Camila', 'Gabriel', 'Meera', 'Henry', 'Stella',
  'Victor', 'Clara', 'Adrian', 'Rohan', 'Natalie', 'Owen', 'Kavya', 'Leo', 'Grace', 'Wyatt',
];

const LAST_NAMES = [
  'Patel', 'Vance', 'Chen', 'Rodriguez', 'Kowalski', 'Sharma', 'Lindqvist', 'Bennett', 'Nakamura', 'Morales',
  'Foster', 'Kapoor', 'Sinclair', 'Alvarez', 'Houghton', 'Gupta', 'Thornton', 'Bauer', 'Ibrahim', 'Donovan',
  'Verma', 'Gallagher', 'Mendez', 'Mercer', 'Sato', 'Keller', 'Brooks', 'Nolan', 'Diaz', 'Campbell',
];

const COMPANIES = [
  'Northstar Systems', 'Vanguard Logistics', 'Apex CloudWorks', 'Meridian Retail Group', 'Helios Biotech',
  'Cobalt Financial', 'Prism Architecture', 'Stratos AI Labs', 'Cedarbrook Health', 'BlueRidge Energy',
  'Silverline Media', 'Solstice Ventures', 'Quantum Freight', 'Evergreen Robotics', 'Atlas Legal Partners',
  'Horizon Manufacturing', 'Nimbus Security', 'Kestrel Telecom', 'Cascade Design Co.', 'Beacon Analytics',
  'Summit Dynamics', 'Redwood Commerce', 'Vertex Engineering', 'Oakhaven Hospitality', 'Ironclad Defense',
  'Harborline Imports', 'Monarch Pharma', 'Lumen Education', 'Catalyst Software', 'Tidal Wave Studios',
];

const CITIES = [
  { city: 'San Francisco', country: 'USA' },
  { city: 'New York', country: 'USA' },
  { city: 'Austin', country: 'USA' },
  { city: 'Seattle', country: 'USA' },
  { city: 'Chicago', country: 'USA' },
  { city: 'London', country: 'UK' },
  { city: 'Toronto', country: 'Canada' },
  { city: 'Berlin', country: 'Germany' },
  { city: 'Singapore', country: 'Singapore' },
  { city: 'Bengaluru', country: 'India' },
];

const CHANNELS = ['Direct Web', 'B2B Portal', 'Sales Rep', 'Partner Channel'];
const PAYMENT_METHODS = ['Corporate Card', 'ACH / Wire', 'Invoice Net-30', 'Credit Card', 'Digital Wallet'];

let cachedDb = null;

export function getMockDatabase(referenceDate = new Date()) {
  if (cachedDb) return cachedDb;

  const rng = createRng(20261218);
  const now = new Date(referenceDate);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  // 1. Build 36 Products
  const products = PRODUCT_CATALOG_SPECS.map((spec, idx) => {
    const id = `PRD-${String(idx + 1).padStart(3, '0')}`;
    const launchOffsetDays = spec.profile === 'zero' ? randInt(rng, 20, 60) : spec.profile === 'surging' ? randInt(rng, 90, 260) : randInt(rng, 760, 1100);
    const launchDate = new Date(todayMidnight.getTime() - launchOffsetDays * 86400000);
    return {
      id,
      sku: spec.sku,
      name: spec.name,
      category: spec.category,
      unitPrice: spec.unitPrice,
      launchDate: launchDate.toISOString(),
      icon: spec.icon,
      palette: spec.palette,
      stockOnHand: spec.profile === 'zero' ? 14 : randInt(rng, 24, 420),
      rating: round2(spec.profile === 'zero' ? 0 : spec.profile === 'declining' ? 3.8 + rng() * 0.5 : 4.3 + rng() * 0.65),
      _profile: spec.profile,
    };
  });

  // 2. Build 120 Customers
  const customers = [];
  for (let i = 0; i < 120; i++) {
    const id = `CUS-${String(i + 1).padStart(3, '0')}`;
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7 + Math.floor(i / 5)) % LAST_NAMES.length];
    const name = `${first} ${last}`;
    const company = i % 5 === 4 ? `${first} ${last} Consulting` : COMPANIES[i % COMPANIES.length];
    const loc = CITIES[i % CITIES.length];
    const domain = company.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) + '.com';
    const email = `${first.toLowerCase()}.${last.toLowerCase()}${i > 39 ? i : ''}@${domain}`;
    const phone = `+1 (${randInt(rng, 210, 919)}) ${randInt(rng, 220, 989)}-${String(randInt(rng, 1000, 9999))}`;

    let profile = 'steady';
    let segment = 'Mid-Market';
    let joinedDaysAgo = randInt(rng, 220, 1080);

    if (i < 6) {
      profile = 'vip';
      segment = 'Enterprise';
      joinedDaysAgo = randInt(rng, 650, 1090);
    } else if (i < 14) {
      profile = 'frequent';
      segment = i % 2 === 0 ? 'Enterprise' : 'Mid-Market';
      joinedDaysAgo = randInt(rng, 520, 1050);
    } else if (i < 22) {
      profile = 'high_aov';
      segment = 'Enterprise';
      joinedDaysAgo = randInt(rng, 450, 1000);
    } else if (i < 82) {
      profile = 'steady';
      segment = i % 3 === 0 ? 'SMB' : i % 3 === 1 ? 'Mid-Market' : 'Individual';
      joinedDaysAgo = randInt(rng, 150, 1050);
    } else if (i < 94) {
      profile = 'new_recent';
      segment = i % 2 === 0 ? 'SMB' : 'Mid-Market';
      joinedDaysAgo = randInt(rng, 2, 26);
    } else if (i < 112) {
      profile = 'inactive';
      segment = i % 2 === 0 ? 'SMB' : 'Mid-Market';
      joinedDaysAgo = randInt(rng, 360, 1050);
    } else {
      profile = 'never';
      segment = i % 2 === 0 ? 'SMB' : 'Individual';
      joinedDaysAgo = randInt(rng, 15, 240);
    }

    const joinedDate = new Date(todayMidnight.getTime() - joinedDaysAgo * 86400000);

    customers.push({
      id,
      name,
      company,
      email,
      phone,
      city: loc.city,
      country: loc.country,
      segment,
      joinedDate: joinedDate.toISOString(),
      _profile: profile,
    });
  }

  // Helper to pick product weighted by date recency so surging/declining profiles shine
  const sellableProducts = products.filter((p) => p._profile !== 'zero');
  function pickProductForDaysAgo(daysAgo) {
    const weights = sellableProducts.map((p) => {
      switch (p._profile) {
        case 'star':
          return 4.6;
        case 'star_volume':
          return 5.4;
        case 'high_ticket':
          return 2.3;
        case 'surging':
          return daysAgo <= 45 ? 6.8 : daysAgo <= 90 ? 3.2 : 0.7;
        case 'declining':
          return daysAgo <= 45 ? 0.35 : daysAgo <= 90 ? 0.9 : 4.2;
        case 'steady_volume':
          return 3.4;
        case 'steady':
          return 2.2;
        case 'low':
          return 0.55;
        default:
          return 1;
      }
    });
    const total = weights.reduce((s, w) => s + w, 0);
    let r = rng() * total;
    for (let i = 0; i < sellableProducts.length; i++) {
      r -= weights[i];
      if (r <= 0) return sellableProducts[i];
    }
    return sellableProducts[0];
  }

  function pickCustomerForDaysAgo(daysAgo) {
    const eligible = customers.filter((c) => {
      if (c._profile === 'never') return false;
      const joinedDays = Math.floor((todayMidnight.getTime() - new Date(c.joinedDate).getTime()) / 86400000);
      if (daysAgo > joinedDays) return false;
      if (c._profile === 'inactive' && daysAgo < 98) return false;
      if (c._profile === 'new_recent' && daysAgo > 26) return false;
      return true;
    });
    if (eligible.length === 0) {
      return customers.find((c) => c._profile === 'vip') || customers[0];
    }
    const weights = eligible.map((c) => {
      if (c._profile === 'vip') return 5.5;
      if (c._profile === 'frequent') return 4.2;
      if (c._profile === 'high_aov') return 2.6;
      if (c._profile === 'new_recent') return daysAgo <= 20 ? 3.5 : 1.0;
      if (c._profile === 'inactive') return 1.6;
      return 1.5;
    });
    const total = weights.reduce((s, w) => s + w, 0);
    let r = rng() * total;
    for (let i = 0; i < eligible.length; i++) {
      r -= weights[i];
      if (r <= 0) return eligible[i];
    }
    return eligible[0];
  }

  const orders = [];
  let orderSeq = 1001;

  function buildOrderAtTimestamp(orderTime, forcedCustomer = null, forcedStatus = null) {
    const daysAgo = Math.max(0, Math.floor((todayMidnight.getTime() - orderTime.getTime()) / 86400000));
    const customer = forcedCustomer || pickCustomerForDaysAgo(daysAgo);

    // Determine item count based on customer profile
    const maxItems = customer._profile === 'vip' || customer._profile === 'high_aov' ? 5 : 3;
    const itemCount = randInt(rng, 1, maxItems);

    const chosenIds = new Set();
    const rawItems = [];
    for (let k = 0; k < itemCount; k++) {
      const prod = pickProductForDaysAgo(daysAgo);
      if (chosenIds.has(prod.id)) continue;
      chosenIds.add(prod.id);

      let qty = 1;
      if (prod._profile === 'star_volume' || prod._profile === 'steady_volume') {
        qty = randInt(rng, 2, customer._profile === 'vip' ? 10 : 6);
      } else if (customer._profile === 'vip' || customer._profile === 'high_aov') {
        qty = randInt(rng, 1, 5);
      } else {
        qty = randInt(rng, 1, 3);
      }

      // Slight realistic price variation over time (+/- 4% seasonal promo)
      const priceFactor = 0.97 + rng() * 0.06;
      const unitPrice = round2(prod.unitPrice * priceFactor);
      const lineGross = round2(unitPrice * qty);

      rawItems.push({
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        category: prod.category,
        quantity: qty,
        unitPrice,
        grossAmount: lineGross,
      });
    }

    if (rawItems.length === 0) {
      const fallbackProd = sellableProducts[0];
      rawItems.push({
        productId: fallbackProd.id,
        sku: fallbackProd.sku,
        productName: fallbackProd.name,
        category: fallbackProd.category,
        quantity: 1,
        unitPrice: fallbackProd.unitPrice,
        grossAmount: fallbackProd.unitPrice,
      });
    }

    const grossAmount = round2(rawItems.reduce((s, it) => s + it.grossAmount, 0));

    // Determine Status
    let status = forcedStatus;
    if (!status) {
      const r = rng();
      if (daysAgo <= 3) {
        if (r < 0.72) status = 'Completed';
        else if (r < 0.90) status = 'Pending';
        else status = 'Cancelled';
      } else if (daysAgo <= 14) {
        if (r < 0.80) status = 'Completed';
        else if (r < 0.89) status = 'Pending';
        else if (r < 0.96) status = 'Cancelled';
        else status = 'Refunded';
      } else {
        if (r < 0.84) status = 'Completed';
        else if (r < 0.88) status = 'Pending';
        else if (r < 0.955) status = 'Cancelled';
        else status = 'Refunded';
      }
    }

    // Discounts on ~40% of orders (volume or promo discount 4% - 16%)
    const hasDiscount = rng() < 0.40 || grossAmount > 2500;
    const discountRate = hasDiscount ? 0.04 + rng() * 0.11 : 0;
    const discountAmount = status === 'Cancelled' ? 0 : round2(grossAmount * discountRate);
    const afterDiscount = round2(grossAmount - discountAmount);

    // Refunds: Full refund for 'Refunded' status; occasional partial refund (~3% of Completed)
    let refundAmount = 0;
    if (status === 'Refunded') {
      refundAmount = afterDiscount;
    } else if (status === 'Completed' && rng() < 0.035) {
      refundAmount = round2(afterDiscount * (0.15 + rng() * 0.25));
    }

    const netAmount = status === 'Cancelled' ? 0 : round2(Math.max(0, afterDiscount - refundAmount));

    // Pro-rata allocate discount, refund, and net across items so sums match exactly
    let allocatedDiscount = 0;
    let allocatedRefund = 0;
    let allocatedNet = 0;
    const items = rawItems.map((it, idx) => {
      const isLast = idx === rawItems.length - 1;
      const share = grossAmount > 0 ? it.grossAmount / grossAmount : 1 / rawItems.length;
      const itemDiscount =
        status === 'Cancelled'
          ? 0
          : isLast
            ? round2(discountAmount - allocatedDiscount)
            : round2(discountAmount * share);
      const itemRefund =
        status === 'Cancelled'
          ? 0
          : isLast
            ? round2(refundAmount - allocatedRefund)
            : round2(refundAmount * share);
      const itemNet =
        status === 'Cancelled'
          ? 0
          : isLast
            ? round2(netAmount - allocatedNet)
            : round2(Math.max(0, it.grossAmount - itemDiscount - itemRefund));

      allocatedDiscount = round2(allocatedDiscount + itemDiscount);
      allocatedRefund = round2(allocatedRefund + itemRefund);
      allocatedNet = round2(allocatedNet + itemNet);

      return {
        ...it,
        discountAmount: itemDiscount,
        refundAmount: itemRefund,
        netAmount: itemNet,
      };
    });

    const year = orderTime.getFullYear();
    const id = `ORD-${year}-${String(orderSeq++).padStart(4, '0')}`;

    orders.push({
      id,
      customerId: customer.id,
      customerName: customer.name,
      customerCompany: customer.company,
      orderDate: orderTime.toISOString(),
      status,
      channel: pick(rng, CHANNELS),
      paymentMethod: customer.segment === 'Enterprise' ? pick(rng, ['Invoice Net-30', 'ACH / Wire', 'Corporate Card']) : pick(rng, PAYMENT_METHODS),
      grossAmount,
      discountAmount,
      refundAmount,
      netAmount,
      totalQuantity: items.reduce((s, it) => s + it.quantity, 0),
      items,
    });
  }

  // 3A. Guarantee rich historical orders across 2024, 2025, 2026 (up to 91 days ago)
  const startHistoryDate = new Date(now.getFullYear() - 2, 0, 1, 9, 0, 0, 0);
  const ninetyOneDaysAgo = new Date(todayMidnight.getTime() - 91 * 86400000);

  let dayCursor = new Date(startHistoryDate);
  while (dayCursor < ninetyOneDaysAgo) {
    const month = dayCursor.getMonth();
    const dayOfWeek = dayCursor.getDay();
    const yearDiff = dayCursor.getFullYear() - (now.getFullYear() - 2); // 0, 1, 2
    const q4Boost = month >= 10 ? 1.35 : month === 0 ? 0.88 : 1.0;
    const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.65 : 1.15;
    const growthFactor = 0.82 + yearDiff * 0.22;

    const expectedOrders = 1.15 * q4Boost * weekendFactor * growthFactor;
    const countToday = Math.floor(expectedOrders) + (rng() < expectedOrders % 1 ? 1 : 0);

    for (let j = 0; j < countToday; j++) {
      const hour = randInt(rng, 8, 21);
      const minute = randInt(rng, 0, 59);
      const ts = new Date(dayCursor.getFullYear(), dayCursor.getMonth(), dayCursor.getDate(), hour, minute, 0);
      buildOrderAtTimestamp(ts);
    }

    dayCursor = new Date(dayCursor.getTime() + 86400000);
  }

  // 3B. Guarantee dense last 90 days (up to 2 days ago)
  for (let d = 90; d >= 2; d--) {
    const targetDay = new Date(todayMidnight.getTime() - d * 86400000);
    const dow = targetDay.getDay();
    const count = dow === 0 || dow === 6 ? randInt(rng, 2, 4) : randInt(rng, 3, 7);
    for (let j = 0; j < count; j++) {
      const hour = randInt(rng, 8, 21);
      const minute = randInt(rng, 0, 59);
      const ts = new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate(), hour, minute, 0);
      buildOrderAtTimestamp(ts);
    }
  }

  // 3C. Guarantee Yesterday (9 orders)
  const yesterday = new Date(todayMidnight.getTime() - 86400000);
  for (let j = 0; j < 9; j++) {
    const hour = 9 + j;
    const ts = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), hour, randInt(rng, 5, 55), 0);
    buildOrderAtTimestamp(ts, null, j === 7 ? 'Pending' : j === 8 ? 'Cancelled' : 'Completed');
  }

  // 3D. Guarantee Today (7 orders placed up to current time)
  const maxTodayHour = Math.max(9, now.getHours());
  for (let j = 0; j < 7; j++) {
    const hour = Math.min(maxTodayHour, 8 + Math.floor((j * (maxTodayHour - 7)) / 7));
    const minute = hour === now.getHours() ? Math.min(now.getMinutes(), randInt(rng, 1, 50)) : randInt(rng, 5, 55);
    const ts = new Date(todayMidnight.getFullYear(), todayMidnight.getMonth(), todayMidnight.getDate(), hour, minute, 0);
    const forcedStatus = j === 5 ? 'Pending' : j === 6 ? 'Completed' : 'Completed';
    buildOrderAtTimestamp(ts, null, forcedStatus);
  }

  // 3E. Ensure every 'new_recent' customer has at least 1 order recently so segment numbers match
  customers
    .filter((c) => c._profile === 'new_recent')
    .forEach((c) => {
      const hasOrder = orders.some((o) => o.customerId === c.id);
      if (!hasOrder) {
        const joinedMs = new Date(c.joinedDate).getTime();
        const ts = new Date(Math.min(now.getTime() - 3600000, joinedMs + 3600000 * 6));
        buildOrderAtTimestamp(ts, c, 'Completed');
      }
    });

  // Sort orders chronologically descending (newest first)
  orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());

  cachedDb = {
    referenceDate: now.toISOString(),
    products: products.map(({ _profile, ...rest }) => rest),
    customers: customers.map(({ _profile, ...rest }) => rest),
    orders,
  };

  return cachedDb;
}
