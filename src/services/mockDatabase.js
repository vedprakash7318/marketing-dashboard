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

/**
 * 36 simple, easily explainable commercial & office products with realistic INR pricing
 */
const PRODUCT_CATALOG_SPECS = [
  // Stars / Best Sellers
  { sku: 'TL-MON-101', name: 'Smart 24-Inch Office Monitor', category: 'Computers & Displays', unitPrice: 12500, icon: 'monitor', palette: ['#4F46E5', '#2563EB'], profile: 'star' },
  { sku: 'TL-AUD-102', name: 'Wireless Bluetooth Headset', category: 'Audio & Accessories', unitPrice: 2450, icon: 'headphones', palette: ['#0EA5E9', '#6366F1'], profile: 'star' },
  { sku: 'TL-ACC-103', name: '4-Port USB-C Hub Adapter', category: 'Computer Accessories', unitPrice: 1150, icon: 'hub', palette: ['#10B981', '#0D9488'], profile: 'star_volume' },
  { sku: 'TL-ACC-104', name: 'Wireless Keyboard & Mouse Combo', category: 'Computer Accessories', unitPrice: 1490, icon: 'keyboard', palette: ['#6366F1', '#8B5CF6'], profile: 'star_volume' },
  { sku: 'TL-FUR-105', name: 'Executive Mesh Office Chair', category: 'Office Furniture', unitPrice: 8900, icon: 'chair', palette: ['#F59E0B', '#EA580C'], profile: 'star' },

  // High-Ticket Revenue Drivers
  { sku: 'TL-NET-201', name: '24-Port Gigabit Network Switch', category: 'Networking & Power', unitPrice: 18500, icon: 'server', palette: ['#1D4ED8', '#312E81'], profile: 'high_ticket' },
  { sku: 'TL-PRT-202', name: 'All-in-One Laser Jet Printer', category: 'Printers & Scanners', unitPrice: 24800, icon: 'cloud', palette: ['#4338CA', '#7C3AED'], profile: 'high_ticket' },
  { sku: 'TL-AUD-203', name: 'HD Office Meeting Projector', category: 'Audio & Accessories', unitPrice: 32500, icon: 'camera', palette: ['#0284C7', '#1D4ED8'], profile: 'high_ticket' },
  { sku: 'TL-FUR-204', name: 'Wooden Manager Office Table', category: 'Office Furniture', unitPrice: 16400, icon: 'desk', palette: ['#0F766E', '#047857'], profile: 'high_ticket' },

  // Steady Performers
  { sku: 'TL-MON-301', name: '27-Inch Full HD LED Monitor', category: 'Computers & Displays', unitPrice: 16900, icon: 'monitor', palette: ['#3B82F6', '#06B6D4'], profile: 'steady' },
  { sku: 'TL-ACC-302', name: 'Silent Wireless Optical Mouse', category: 'Computer Accessories', unitPrice: 690, icon: 'mouse', palette: ['#64748B', '#334155'], profile: 'steady_volume' },
  { sku: 'TL-NET-303', name: 'Dual-Band Wi-Fi 6 Router', category: 'Networking & Power', unitPrice: 3650, icon: 'wifi', palette: ['#0EA5E9', '#2563EB'], profile: 'steady' },
  { sku: 'TL-AUD-304', name: 'Conference Table Speaker Mic', category: 'Audio & Accessories', unitPrice: 4200, icon: 'mic', palette: ['#EC4899', '#8B5CF6'], profile: 'steady' },
  { sku: 'TL-PRT-305', name: '1TB Portable External SSD', category: 'Storage & Backup', unitPrice: 7800, icon: 'database', palette: ['#475569', '#1E293B'], profile: 'steady' },

  // Surging Demand Products (rapid recent growth)
  { sku: 'TL-SEC-401', name: '4-Camera HD CCTV Security Kit', category: 'Security & Surveillance', unitPrice: 14200, icon: 'camera', palette: ['#7C3AED', '#4F46E5'], profile: 'surging' },
  { sku: 'TL-AUD-402', name: 'Full-HD USB Video Calling Webcam', category: 'Audio & Accessories', unitPrice: 1950, icon: 'camera', palette: ['#06B6D4', '#3B82F6'], profile: 'surging' },
  { sku: 'TL-NET-403', name: '65W Fast Type-C Laptop Charger', category: 'Networking & Power', unitPrice: 1650, icon: 'zap', palette: ['#10B981', '#22C55E'], profile: 'surging' },
  { sku: 'TL-PRT-404', name: 'Color Ink Tank Office Printer', category: 'Printers & Scanners', unitPrice: 13800, icon: 'layers', palette: ['#6366F1', '#06B6D4'], profile: 'surging' },

  // Steady Mid-Tier
  { sku: 'TL-FUR-501', name: 'Adjustable Aluminium Laptop Stand', category: 'Office Furniture', unitPrice: 1290, icon: 'layers', palette: ['#475569', '#64748B'], profile: 'steady' },
  { sku: 'TL-NET-502', name: '20000mAh Fast Power Bank', category: 'Networking & Power', unitPrice: 1890, icon: 'zap', palette: ['#8B5CF6', '#EC4899'], profile: 'steady_volume' },
  { sku: 'TL-NET-503', name: '1100VA Battery Backup UPS', category: 'Networking & Power', unitPrice: 6400, icon: 'shield', palette: ['#DC2626', '#EA580C'], profile: 'steady' },

  // Declining Demand Products
  { sku: 'TL-MON-601', name: '19-Inch Standard Office Screen', category: 'Computers & Displays', unitPrice: 7200, icon: 'monitor', palette: ['#64748B', '#475569'], profile: 'declining' },
  { sku: 'TL-ACC-602', name: 'Wired USB Optical Mouse', category: 'Computer Accessories', unitPrice: 350, icon: 'mouse', palette: ['#78716C', '#57534E'], profile: 'declining' },
  { sku: 'TL-AUD-603', name: 'Basic Wired Call Center Headset', category: 'Audio & Accessories', unitPrice: 890, icon: 'headphones', palette: ['#71717A', '#52525B'], profile: 'declining' },
  { sku: 'TL-NET-604', name: 'Single-Band 300Mbps Wi-Fi Router', category: 'Networking & Power', unitPrice: 1250, icon: 'wifi', palette: ['#94A3B8', '#64748B'], profile: 'declining' },

  // Low-Demand / Niche Products
  { sku: 'TL-FUR-701', name: 'Cushioned Office Visitor Chair', category: 'Office Furniture', unitPrice: 3800, icon: 'chair', palette: ['#0D9488', '#115E59'], profile: 'low' },
  { sku: 'TL-ACC-702', name: '128GB High-Speed Pen Drive', category: 'Storage & Backup', unitPrice: 950, icon: 'database', palette: ['#2563EB', '#1E40AF'], profile: 'low' },
  { sku: 'TL-SEC-703', name: 'Biometric Attendance Machine', category: 'Security & Surveillance', unitPrice: 5400, icon: 'cpu', palette: ['#D97706', '#B45309'], profile: 'low' },
  { sku: 'TL-ACC-704', name: 'Padded Executive Laptop Backpack', category: 'Computer Accessories', unitPrice: 1450, icon: 'layers', palette: ['#65A30D', '#4D7C0F'], profile: 'low' },
  { sku: 'TL-AUD-705', name: 'Compact USB Desk Soundbar', category: 'Audio & Accessories', unitPrice: 1350, icon: 'mic', palette: ['#9333EA', '#6B21A8'], profile: 'low' },
  { sku: 'TL-FUR-706', name: 'LED Study & Desk Lamp', category: 'Office Furniture', unitPrice: 1100, icon: 'zap', palette: ['#F59E0B', '#D97706'], profile: 'low' },
  { sku: 'TL-PRT-707', name: '2TB External Hard Disk Drive', category: 'Storage & Backup', unitPrice: 5900, icon: 'database', palette: ['#0284C7', '#0369A1'], profile: 'steady' },
  { sku: 'TL-ACC-708', name: '6-Socket Spike Guard Extension', category: 'Networking & Power', unitPrice: 590, icon: 'hub', palette: ['#334155', '#0F172A'], profile: 'steady_volume' },
  { sku: 'TL-PRT-709', name: 'A4 Printing Paper Carton (5 Reams)', category: 'Printers & Scanners', unitPrice: 1680, icon: 'layers', palette: ['#16A34A', '#15803D'], profile: 'steady_volume' },

  // Zero Orders / Never Sold Products
  { sku: 'TL-SEC-901', name: 'Digital Biometric Office Safe', category: 'Security & Surveillance', unitPrice: 28500, icon: 'shield', palette: ['#4F46E5', '#312E81'], profile: 'zero' },
  { sku: 'TL-NET-902', name: '3KVA Enterprise Online UPS', category: 'Networking & Power', unitPrice: 42000, icon: 'server', palette: ['#0F766E', '#134E4A'], profile: 'zero' },
];

const FIRST_NAMES = [
  'Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Neha', 'Suresh', 'Anjali', 'Rohan', 'Pooja',
  'Karan', 'Divya', 'Manish', 'Kavita', 'Deepak', 'Ritu', 'Sanjay', 'Meena', 'Arjun', 'Swati',
  'Nikhil', 'Shalini', 'Vivek', 'Nandini', 'Prakash', 'Rekha', 'Gaurav', 'Ankita', 'Tarun', 'Pallavi',
  'Harish', 'Sunita', 'Abhishek', 'Komal', 'Ashok', 'Bhavna', 'Mukesh', 'Seema', 'Yogesh', 'Shruti',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Gupta', 'Singh', 'Joshi', 'Nair', 'Kulkarni', 'Mehta', 'Iyer',
  'Malhotra', 'Reddy', 'Agarwal', 'Desai', 'Tiwari', 'Saxena', 'Choudhary', 'Krishnan', 'Kapoor', 'Bansal',
  'Mishra', 'Chauhan', 'Sinha', 'Rao', 'Shetty', 'Menon', 'Dubey', 'Chatterjee', 'Bhatia', 'Deshmukh',
];

const COMPANY_SUFFIXES = [
  'Electronics Pvt Ltd',
  'Traders & Co',
  'Office Solutions',
  'Enterprises',
  'IT Distributors',
  'Hardware Mart',
  'Systems & Services',
  'Digital World',
  'Agencies',
  'Retail Hub',
  'Supermart',
  'Consultancy',
  'Infra Projects',
  'Supplies Pvt Ltd',
  'Computers',
];

const INDIAN_CITIES = [
  { city: 'Mumbai', country: 'Maharashtra' },
  { city: 'New Delhi', country: 'Delhi NCR' },
  { city: 'Bengaluru', country: 'Karnataka' },
  { city: 'Pune', country: 'Maharashtra' },
  { city: 'Ahmedabad', country: 'Gujarat' },
  { city: 'Hyderabad', country: 'Telangana' },
  { city: 'Chennai', country: 'Tamil Nadu' },
  { city: 'Jaipur', country: 'Rajasthan' },
  { city: 'Surat', country: 'Gujarat' },
  { city: 'Lucknow', country: 'Uttar Pradesh' },
  { city: 'Indore', country: 'Madhya Pradesh' },
  { city: 'Kochi', country: 'Kerala' },
  { city: 'Nagpur', country: 'Maharashtra' },
  { city: 'Chandigarh', country: 'Punjab' },
  { city: 'Kolkata', country: 'West Bengal' },
];

const CHANNELS = ['Direct Website', 'B2B Dealer Portal', 'Sales Executive', 'WhatsApp & Phone Order'];
const PAYMENT_METHODS = ['UPI / QR Pay', 'NEFT / RTGS Bank', 'Corporate Card', 'Credit Net-30', 'Cash on Delivery'];

let cachedDb = null;

export function getMockDatabase(referenceDate = new Date()) {
  if (cachedDb) return cachedDb;

  const rng = createRng(20261218);
  const now = new Date(referenceDate);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  // 1. Build 36 Products
  const products = PRODUCT_CATALOG_SPECS.map((spec, idx) => {
    const id = `PRD-${String(idx + 1).padStart(3, '0')}`;
    const launchOffsetDays =
      spec.profile === 'zero'
        ? randInt(rng, 25, 65)
        : spec.profile === 'surging'
          ? randInt(rng, 90, 260)
          : randInt(rng, 760, 1100);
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
      stockOnHand: spec.profile === 'zero' ? 12 : randInt(rng, 24, 420),
      rating: round2(spec.profile === 'zero' ? 0 : spec.profile === 'declining' ? 3.8 + rng() * 0.5 : 4.3 + rng() * 0.65),
      _profile: spec.profile,
    };
  });

  // 2. Build 120 Simple Indian Customers
  const customers = [];
  for (let i = 0; i < 120; i++) {
    const id = `CUS-${String(i + 1).padStart(3, '0')}`;
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7 + Math.floor(i / 5)) % LAST_NAMES.length];
    const name = `${first} ${last}`;
    const suffix = COMPANY_SUFFIXES[i % COMPANY_SUFFIXES.length];
    const company = i % 4 === 0 ? `${last} ${suffix}` : `${first} ${last} ${suffix}`;
    const loc = INDIAN_CITIES[i % INDIAN_CITIES.length];
    const domain = `${last.toLowerCase()}${first.toLowerCase().slice(0, 3)}.in`;
    const email = `${first.toLowerCase()}.${last.toLowerCase()}${i > 39 ? i : ''}@${domain}`;
    const phone = `+91 ${randInt(rng, 70, 99)}${String(randInt(rng, 100, 999))} ${String(randInt(rng, 10000, 99999))}`;

    let profile = 'steady';
    let segment = 'Wholesaler';
    let joinedDaysAgo = randInt(rng, 220, 1080);

    if (i < 6) {
      profile = 'vip';
      segment = 'Enterprise';
      joinedDaysAgo = randInt(rng, 650, 1090);
    } else if (i < 14) {
      profile = 'frequent';
      segment = i % 2 === 0 ? 'Enterprise' : 'Distributor';
      joinedDaysAgo = randInt(rng, 520, 1050);
    } else if (i < 22) {
      profile = 'high_aov';
      segment = 'Enterprise';
      joinedDaysAgo = randInt(rng, 450, 1000);
    } else if (i < 82) {
      profile = 'steady';
      segment = i % 3 === 0 ? 'Retailer' : i % 3 === 1 ? 'Distributor' : 'Direct Buyer';
      joinedDaysAgo = randInt(rng, 150, 1050);
    } else if (i < 94) {
      profile = 'new_recent';
      segment = i % 2 === 0 ? 'Retailer' : 'Distributor';
      joinedDaysAgo = randInt(rng, 2, 26);
    } else if (i < 112) {
      profile = 'inactive';
      segment = i % 2 === 0 ? 'Retailer' : 'Distributor';
      joinedDaysAgo = randInt(rng, 360, 1050);
    } else {
      profile = 'never';
      segment = i % 2 === 0 ? 'Retailer' : 'Direct Buyer';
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

    const maxItems = customer._profile === 'vip' || customer._profile === 'high_aov' ? 6 : 3;
    const itemCount = randInt(rng, 1, maxItems);

    const chosenIds = new Set();
    const rawItems = [];
    for (let k = 0; k < itemCount; k++) {
      const prod = pickProductForDaysAgo(daysAgo);
      if (chosenIds.has(prod.id)) continue;
      chosenIds.add(prod.id);

      let qty = 1;
      if (prod._profile === 'star_volume' || prod._profile === 'steady_volume') {
        qty = randInt(rng, 2, customer._profile === 'vip' ? 12 : 6);
      } else if (customer._profile === 'vip' || customer._profile === 'high_aov') {
        qty = randInt(rng, 1, 5);
      } else {
        qty = randInt(rng, 1, 3);
      }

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

    const hasDiscount = rng() < 0.40 || grossAmount > 40000;
    const discountRate = hasDiscount ? 0.03 + rng() * 0.10 : 0;
    const discountAmount = status === 'Cancelled' ? 0 : round2(grossAmount * discountRate);
    const afterDiscount = round2(grossAmount - discountAmount);

    let refundAmount = 0;
    if (status === 'Refunded') {
      refundAmount = afterDiscount;
    } else if (status === 'Completed' && rng() < 0.035) {
      refundAmount = round2(afterDiscount * (0.15 + rng() * 0.25));
    }

    const netAmount = status === 'Cancelled' ? 0 : round2(Math.max(0, afterDiscount - refundAmount));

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
      paymentMethod:
        customer.segment === 'Enterprise'
          ? pick(rng, ['Credit Net-30', 'NEFT / RTGS Bank', 'Corporate Card'])
          : pick(rng, PAYMENT_METHODS),
      grossAmount,
      discountAmount,
      refundAmount,
      netAmount,
      totalQuantity: items.reduce((s, it) => s + it.quantity, 0),
      items,
    });
  }

  // Historical orders across 2024, 2025, 2026
  const startHistoryDate = new Date(now.getFullYear() - 2, 0, 1, 9, 0, 0, 0);
  const ninetyOneDaysAgo = new Date(todayMidnight.getTime() - 91 * 86400000);

  let dayCursor = new Date(startHistoryDate);
  while (dayCursor < ninetyOneDaysAgo) {
    const month = dayCursor.getMonth();
    const dayOfWeek = dayCursor.getDay();
    const yearDiff = dayCursor.getFullYear() - (now.getFullYear() - 2);
    const q4Boost = month >= 9 && month <= 11 ? 1.35 : month === 0 ? 0.88 : 1.0; // Festive Q3/Q4 boost
    const weekendFactor = dayOfWeek === 0 ? 0.6 : 1.15;
    const growthFactor = 0.82 + yearDiff * 0.22;

    const expectedOrders = 1.15 * q4Boost * weekendFactor * growthFactor;
    const countToday = Math.floor(expectedOrders) + (rng() < expectedOrders % 1 ? 1 : 0);

    for (let j = 0; j < countToday; j++) {
      const hour = randInt(rng, 9, 21);
      const minute = randInt(rng, 0, 59);
      const ts = new Date(dayCursor.getFullYear(), dayCursor.getMonth(), dayCursor.getDate(), hour, minute, 0);
      buildOrderAtTimestamp(ts);
    }

    dayCursor = new Date(dayCursor.getTime() + 86400000);
  }

  // Dense last 90 days
  for (let d = 90; d >= 2; d--) {
    const targetDay = new Date(todayMidnight.getTime() - d * 86400000);
    const dow = targetDay.getDay();
    const count = dow === 0 ? randInt(rng, 2, 4) : randInt(rng, 3, 7);
    for (let j = 0; j < count; j++) {
      const hour = randInt(rng, 9, 21);
      const minute = randInt(rng, 0, 59);
      const ts = new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate(), hour, minute, 0);
      buildOrderAtTimestamp(ts);
    }
  }

  // Yesterday (9 orders)
  const yesterday = new Date(todayMidnight.getTime() - 86400000);
  for (let j = 0; j < 9; j++) {
    const hour = 9 + j;
    const ts = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), hour, randInt(rng, 5, 55), 0);
    buildOrderAtTimestamp(ts, null, j === 7 ? 'Pending' : j === 8 ? 'Cancelled' : 'Completed');
  }

  // Today (7 orders)
  const maxTodayHour = Math.max(9, now.getHours());
  for (let j = 0; j < 7; j++) {
    const hour = Math.min(maxTodayHour, 8 + Math.floor((j * (maxTodayHour - 7)) / 7));
    const minute = hour === now.getHours() ? Math.min(now.getMinutes(), randInt(rng, 1, 50)) : randInt(rng, 5, 55);
    const ts = new Date(todayMidnight.getFullYear(), todayMidnight.getMonth(), todayMidnight.getDate(), hour, minute, 0);
    buildOrderAtTimestamp(ts, null, j === 5 ? 'Pending' : 'Completed');
  }

  // Guarantee recent orders for new_recent cohort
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

  orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());

  cachedDb = {
    referenceDate: now.toISOString(),
    products: products.map(({ _profile, ...rest }) => rest),
    customers: customers.map(({ _profile, ...rest }) => rest),
    orders,
  };

  return cachedDb;
}
