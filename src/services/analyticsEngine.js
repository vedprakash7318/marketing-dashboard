import {
  buildTimeBuckets,
  getBucketKeyForDate,
  getRecommendedGranularity,
  endOfDay,
} from '../utils/dateUtils.js';
import { calcGrowthPct } from '../utils/formatters.js';

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function filterOrdersByRange(orders, start, end) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return orders.filter((o) => {
    const t = new Date(o.orderDate).getTime();
    return t >= s && t <= e;
  });
}

export function isRevenueOrder(order, includePending = false) {
  if (order.status === 'Cancelled') return false;
  if (order.status === 'Pending') return Boolean(includePending);
  return order.status === 'Completed' || order.status === 'Refunded';
}

export function isFulfilledUnitsOrder(order, includePending = false) {
  if (order.status === 'Cancelled' || order.status === 'Refunded') return false;
  if (order.status === 'Pending') return Boolean(includePending);
  return order.status === 'Completed';
}

export function isDemandOrder(order) {
  return order.status !== 'Cancelled';
}

function summarizeOrders(orders, includePending = false) {
  let grossRevenue = 0;
  let totalDiscounts = 0;
  let totalRefunds = 0;
  let netRevenue = 0;
  let completedOrders = 0;
  let pendingOrders = 0;
  let cancelledOrders = 0;
  let refundedOrders = 0;
  let totalProductsSold = 0;
  let aovOrderCount = 0;
  const orderingCustomerIds = new Set();

  for (const order of orders) {
    if (order.status === 'Completed') completedOrders += 1;
    else if (order.status === 'Pending') pendingOrders += 1;
    else if (order.status === 'Cancelled') cancelledOrders += 1;
    else if (order.status === 'Refunded') refundedOrders += 1;

    if (order.status !== 'Cancelled') {
      orderingCustomerIds.add(order.customerId);
    }

    if (isRevenueOrder(order, includePending)) {
      grossRevenue += order.grossAmount;
      totalDiscounts += order.discountAmount;
      totalRefunds += order.refundAmount;
      netRevenue += order.netAmount;
    }

    if (isFulfilledUnitsOrder(order, includePending)) {
      totalProductsSold += order.totalQuantity;
      aovOrderCount += 1;
    }
  }

  const totalOrders = orders.length;
  const averageOrderValue = aovOrderCount > 0 ? netRevenue / aovOrderCount : 0;

  return {
    totalOrders,
    completedOrders,
    pendingOrders,
    cancelledOrders,
    refundedOrders,
    grossRevenue: round2(grossRevenue),
    totalDiscounts: round2(totalDiscounts),
    totalRefunds: round2(totalRefunds),
    netRevenue: round2(netRevenue),
    totalProductsSold,
    averageOrderValue: round2(averageOrderValue),
    orderingCustomersCount: orderingCustomerIds.size,
  };
}

/**
 * Computes product metrics for a given order subset.
 */
export function computeProductMetrics(products, currentOrders, previousOrders, includePending = false, dayCount = 30) {
  const curMap = new Map();
  const prevMap = new Map();
  const demandCurMap = new Map();
  const demandPrevMap = new Map();

  for (const p of products) {
    curMap.set(p.id, {
      quantitySold: 0,
      orderIds: new Set(),
      grossRevenue: 0,
      discounts: 0,
      refunds: 0,
      netRevenue: 0,
    });
    prevMap.set(p.id, {
      quantitySold: 0,
      orderIds: new Set(),
      netRevenue: 0,
    });
    demandCurMap.set(p.id, {
      unitsDemanded: 0,
      orderIds: new Set(),
      customerIds: new Set(),
    });
    demandPrevMap.set(p.id, {
      unitsDemanded: 0,
      orderIds: new Set(),
    });
  }

  for (const order of currentOrders) {
    const revEligible = isRevenueOrder(order, includePending);
    const unitsEligible = isFulfilledUnitsOrder(order, includePending);
    const demandEligible = isDemandOrder(order);

    for (const item of order.items) {
      const cEntry = curMap.get(item.productId);
      if (cEntry) {
        if (revEligible) {
          cEntry.grossRevenue += item.grossAmount;
          cEntry.discounts += item.discountAmount;
          cEntry.refunds += item.refundAmount;
          cEntry.netRevenue += item.netAmount;
          cEntry.orderIds.add(order.id);
        }
        if (unitsEligible) {
          cEntry.quantitySold += item.quantity;
        }
      }
      const dEntry = demandCurMap.get(item.productId);
      if (dEntry && demandEligible) {
        dEntry.unitsDemanded += item.quantity;
        dEntry.orderIds.add(order.id);
        dEntry.customerIds.add(order.customerId);
      }
    }
  }

  for (const order of previousOrders) {
    const revEligible = isRevenueOrder(order, includePending);
    const unitsEligible = isFulfilledUnitsOrder(order, includePending);
    const demandEligible = isDemandOrder(order);

    for (const item of order.items) {
      const pEntry = prevMap.get(item.productId);
      if (pEntry) {
        if (revEligible) {
          pEntry.netRevenue += item.netAmount;
          pEntry.orderIds.add(order.id);
        }
        if (unitsEligible) {
          pEntry.quantitySold += item.quantity;
        }
      }
      const dpEntry = demandPrevMap.get(item.productId);
      if (dpEntry && demandEligible) {
        dpEntry.unitsDemanded += item.quantity;
        dpEntry.orderIds.add(order.id);
      }
    }
  }

  // Max demand units & order frequency for normalized 0-100 Demand Index (qty + frequency only!)
  let maxUnits = 1;
  let maxFreq = 1;
  for (const d of demandCurMap.values()) {
    if (d.unitsDemanded > maxUnits) maxUnits = d.unitsDemanded;
    if (d.orderIds.size > maxFreq) maxFreq = d.orderIds.size;
  }

  const weeks = Math.max(1, dayCount / 7);

  return products.map((product) => {
    const cur = curMap.get(product.id);
    const prev = prevMap.get(product.id);
    const dCur = demandCurMap.get(product.id);
    const dPrev = demandPrevMap.get(product.id);

    const totalQuantitySold = cur.quantitySold;
    const totalOrders = cur.orderIds.size;
    const totalRevenue = round2(cur.netRevenue);
    const grossRevenue = round2(cur.grossRevenue);
    const averageSellingPrice = totalQuantitySold > 0 ? round2(totalRevenue / totalQuantitySold) : product.unitPrice;
    const growthPct = round2(calcGrowthPct(totalRevenue, prev.netRevenue));
    const quantityGrowthPct = round2(calcGrowthPct(totalQuantitySold, prev.quantitySold));

    const unitsDemanded = dCur.unitsDemanded;
    const demandOrderFrequency = dCur.orderIds.size;
    const demandCustomers = dCur.customerIds.size;
    const prevUnitsDemanded = dPrev.unitsDemanded;
    const prevDemandFrequency = dPrev.orderIds.size;
    const demandGrowthPct = round2(calcGrowthPct(unitsDemanded, prevUnitsDemanded));
    const frequencyGrowthPct = round2(calcGrowthPct(demandOrderFrequency, prevDemandFrequency));
    const demandVelocityPerWeek = round2(unitsDemanded / weeks);

    // Demand score strictly uses actual order quantity (55%) and order frequency (45%), NEVER revenue
    const demandScore =
      unitsDemanded === 0
        ? 0
        : Math.round(((unitsDemanded / maxUnits) * 0.55 + (demandOrderFrequency / maxFreq) * 0.45) * 100);

    let performanceStatus = 'Steady';
    if (totalOrders === 0 && unitsDemanded === 0) {
      performanceStatus = 'Never Sold';
    } else if (growthPct >= 20 && totalRevenue > 0) {
      performanceStatus = 'Top Growth';
    } else if (growthPct >= 5) {
      performanceStatus = 'Growing';
    } else if (growthPct <= -20) {
      performanceStatus = 'Declining';
    } else if (totalQuantitySold <= 3 && demandScore < 20) {
      performanceStatus = 'Low Demand';
    }

    let demandTrend = 'Stable';
    if (unitsDemanded === 0) {
      demandTrend = 'Zero Demand';
    } else if (demandGrowthPct >= 30 && unitsDemanded >= 3) {
      demandTrend = 'Surging';
    } else if (demandGrowthPct >= 10) {
      demandTrend = 'Rising';
    } else if (demandGrowthPct <= -30) {
      demandTrend = 'Declining';
    } else if (demandGrowthPct <= -10) {
      demandTrend = 'Cooling';
    }

    return {
      ...product,
      totalQuantitySold,
      totalOrders,
      totalRevenue,
      grossRevenue,
      discounts: round2(cur.discounts),
      refunds: round2(cur.refunds),
      averageSellingPrice,
      prevRevenue: round2(prev.netRevenue),
      prevQuantitySold: prev.quantitySold,
      growthPct,
      quantityGrowthPct,
      performanceStatus,
      // Demand analytics fields (pure quantity & order frequency)
      unitsDemanded,
      demandOrderFrequency,
      demandCustomers,
      prevUnitsDemanded,
      prevDemandFrequency,
      demandGrowthPct,
      frequencyGrowthPct,
      demandVelocityPerWeek,
      demandScore,
      demandTrend,
    };
  });
}

/**
 * Computes customer metrics combining lifetime history (for inactivity / first-order cohort)
 * and selected date range metrics.
 */
export function computeCustomerMetrics(
  customers,
  allOrders,
  currentOrders,
  previousOrders,
  {
    referenceDate = new Date(),
    rangeStart,
    rangeEnd,
    inactivityDays = 90,
    recentWarningDays = 45,
    includePending = false,
  }
) {
  const refMs = endOfDay(referenceDate).getTime();
  const rStartMs = new Date(rangeStart).getTime();
  const rEndMs = new Date(rangeEnd).getTime();

  // Lifetime stats per customer
  const lifetimeMap = new Map();
  for (const c of customers) {
    lifetimeMap.set(c.id, {
      lifetimeOrders: 0,
      lifetimeValidOrders: 0,
      lifetimeUnits: 0,
      lifetimeSpending: 0,
      firstOrderDate: null,
      lastOrderDate: null,
      orderDates: [],
    });
  }

  for (const order of allOrders) {
    const entry = lifetimeMap.get(order.customerId);
    if (!entry) continue;
    entry.lifetimeOrders += 1;
    if (order.status === 'Cancelled') continue;

    entry.lifetimeValidOrders += 1;
    const ts = new Date(order.orderDate);
    entry.orderDates.push(ts.getTime());
    if (!entry.firstOrderDate || ts < entry.firstOrderDate) entry.firstOrderDate = ts;
    if (!entry.lastOrderDate || ts > entry.lastOrderDate) entry.lastOrderDate = ts;

    if (isFulfilledUnitsOrder(order, includePending)) {
      entry.lifetimeUnits += order.totalQuantity;
    }
    if (isRevenueOrder(order, includePending)) {
      entry.lifetimeSpending += order.netAmount;
    }
  }

  // Period stats
  const curMap = new Map();
  const prevMap = new Map();
  for (const c of customers) {
    curMap.set(c.id, {
      orders: 0,
      validOrders: 0,
      fulfilledOrders: 0,
      units: 0,
      spending: 0,
    });
    prevMap.set(c.id, {
      validOrders: 0,
      spending: 0,
    });
  }

  for (const order of currentOrders) {
    const entry = curMap.get(order.customerId);
    if (!entry) continue;
    entry.orders += 1;
    if (order.status === 'Cancelled') continue;
    entry.validOrders += 1;
    if (isFulfilledUnitsOrder(order, includePending)) {
      entry.fulfilledOrders += 1;
      entry.units += order.totalQuantity;
    }
    if (isRevenueOrder(order, includePending)) {
      entry.spending += order.netAmount;
    }
  }

  for (const order of previousOrders) {
    const entry = prevMap.get(order.customerId);
    if (!entry || order.status === 'Cancelled') continue;
    entry.validOrders += 1;
    if (isRevenueOrder(order, includePending)) {
      entry.spending += order.netAmount;
    }
  }

  const totalPeriodRevenue = Array.from(curMap.values()).reduce((s, e) => s + e.spending, 0);

  return customers.map((c) => {
    const life = lifetimeMap.get(c.id);
    const cur = curMap.get(c.id);
    const prev = prevMap.get(c.id);

    const neverOrdered = life.lifetimeValidOrders === 0;
    const daysSinceLastOrder =
      life.lastOrderDate !== null
        ? Math.max(0, Math.floor((refMs - life.lastOrderDate.getTime()) / 86400000))
        : null;

    const isInactive = !neverOrdered && daysSinceLastOrder > inactivityDays;
    const isActive = !neverOrdered && daysSinceLastOrder <= inactivityDays;
    const notOrderedRecently = !neverOrdered && daysSinceLastOrder > recentWarningDays;

    const firstMs = life.firstOrderDate ? life.firstOrderDate.getTime() : null;
    const orderedInPeriod = cur.validOrders > 0;
    const isNewInPeriod = orderedInPeriod && firstMs !== null && firstMs >= rStartMs && firstMs <= rEndMs;
    const isReturningInPeriod = orderedInPeriod && firstMs !== null && firstMs < rStartMs;

    // Average days between orders (lifetime)
    let avgDaysBetweenOrders = null;
    if (life.orderDates.length >= 2) {
      const sorted = [...life.orderDates].sort((a, b) => a - b);
      const spanDays = (sorted[sorted.length - 1] - sorted[0]) / 86400000;
      avgDaysBetweenOrders = round2(spanDays / (sorted.length - 1));
    }

    // Purchase frequency (orders per month active)
    const monthsSinceFirst =
      firstMs !== null ? Math.max(1, (refMs - firstMs) / (86400000 * 30.4)) : 1;
    const purchaseFrequencyPerMonth = neverOrdered
      ? 0
      : round2(life.lifetimeValidOrders / monthsSinceFirst);

    let customerStatus = 'Active';
    if (neverOrdered) customerStatus = 'Never Ordered';
    else if (isInactive) customerStatus = 'Inactive';
    else if (isNewInPeriod) customerStatus = 'New';
    else if (isReturningInPeriod) customerStatus = 'Returning';

    const aovPeriod = cur.fulfilledOrders > 0 ? round2(cur.spending / cur.fulfilledOrders) : 0;
    const aovLifetime =
      life.lifetimeValidOrders > 0 ? round2(life.lifetimeSpending / life.lifetimeValidOrders) : 0;

    return {
      ...c,
      totalOrders: cur.validOrders,
      allOrdersIncludingCancelled: cur.orders,
      totalProductsPurchased: cur.units,
      totalSpending: round2(cur.spending),
      averageOrderValue: aovPeriod,
      prevSpending: round2(prev.spending),
      spendingGrowthPct: round2(calcGrowthPct(cur.spending, prev.spending)),
      revenueContributionPct:
        totalPeriodRevenue > 0 ? round2((cur.spending / totalPeriodRevenue) * 100) : 0,

      // Lifetime & behavioral fields
      lifetimeOrders: life.lifetimeValidOrders,
      lifetimeUnits: life.lifetimeUnits,
      lifetimeSpending: round2(life.lifetimeSpending),
      lifetimeAOV: aovLifetime,
      firstOrderDate: life.firstOrderDate ? life.firstOrderDate.toISOString() : null,
      lastOrderDate: life.lastOrderDate ? life.lastOrderDate.toISOString() : null,
      daysSinceLastOrder,
      avgDaysBetweenOrders,
      purchaseFrequencyPerMonth,

      // Classification flags
      neverOrdered,
      isActive,
      isInactive,
      notOrderedRecently,
      orderedInPeriod,
      isNewInPeriod,
      isReturningInPeriod,
      customerStatus,
    };
  });
}

/**
 * Generates aligned time-series points comparing current period vs previous equivalent period.
 */
export function buildTimeSeriesWithComparison(
  allOrders,
  dateWindow,
  granularity = 'auto',
  includePending = false
) {
  const effectiveGranularity =
    granularity === 'auto' ? getRecommendedGranularity(dateWindow.dayCount) : granularity;

  const curBuckets = buildTimeBuckets(dateWindow.start, dateWindow.end, effectiveGranularity);
  const prevBuckets = buildTimeBuckets(dateWindow.prevStart, dateWindow.prevEnd, effectiveGranularity);

  const curOrders = filterOrdersByRange(allOrders, dateWindow.start, dateWindow.end);
  const prevOrders = filterOrdersByRange(allOrders, dateWindow.prevStart, dateWindow.prevEnd);

  const curFirstOrderByCustomer = new Map();
  for (const order of allOrders) {
    if (order.status === 'Cancelled') continue;
    const t = new Date(order.orderDate).getTime();
    const existing = curFirstOrderByCustomer.get(order.customerId);
    if (!existing || t < existing) curFirstOrderByCustomer.set(order.customerId, t);
  }

  const curAcc = new Map(
    curBuckets.map((b) => [
      b.key,
      {
        grossRevenue: 0,
        discounts: 0,
        refunds: 0,
        netRevenue: 0,
        orders: 0,
        completedOrders: 0,
        pendingOrders: 0,
        cancelledOrders: 0,
        refundedOrders: 0,
        unitsSold: 0,
        unitsDemanded: 0,
        demandOrders: 0,
        customers: new Set(),
        newCustomers: new Set(),
        returningCustomers: new Set(),
      },
    ])
  );

  for (const o of curOrders) {
    const key = getBucketKeyForDate(o.orderDate, effectiveGranularity);
    const slot = curAcc.get(key);
    if (!slot) continue;

    slot.orders += 1;
    if (o.status === 'Completed') slot.completedOrders += 1;
    else if (o.status === 'Pending') slot.pendingOrders += 1;
    else if (o.status === 'Cancelled') slot.cancelledOrders += 1;
    else if (o.status === 'Refunded') slot.refundedOrders += 1;

    if (isRevenueOrder(o, includePending)) {
      slot.grossRevenue += o.grossAmount;
      slot.discounts += o.discountAmount;
      slot.refunds += o.refundAmount;
      slot.netRevenue += o.netAmount;
    }
    if (isFulfilledUnitsOrder(o, includePending)) {
      slot.unitsSold += o.totalQuantity;
    }
    if (isDemandOrder(o)) {
      slot.unitsDemanded += o.totalQuantity;
      slot.demandOrders += 1;
      slot.customers.add(o.customerId);
      const firstTs = curFirstOrderByCustomer.get(o.customerId);
      const orderTs = new Date(o.orderDate).getTime();
      if (firstTs && Math.abs(orderTs - firstTs) < 86400000 && firstTs >= dateWindow.start.getTime()) {
        slot.newCustomers.add(o.customerId);
      } else {
        slot.returningCustomers.add(o.customerId);
      }
    }
  }

  const prevAcc = new Map(
    prevBuckets.map((b) => [
      b.key,
      {
        netRevenue: 0,
        grossRevenue: 0,
        orders: 0,
        unitsSold: 0,
        unitsDemanded: 0,
        demandOrders: 0,
      },
    ])
  );

  for (const o of prevOrders) {
    const key = getBucketKeyForDate(o.orderDate, effectiveGranularity);
    const slot = prevAcc.get(key);
    if (!slot) continue;
    slot.orders += 1;
    if (isRevenueOrder(o, includePending)) {
      slot.netRevenue += o.netAmount;
      slot.grossRevenue += o.grossAmount;
    }
    if (isFulfilledUnitsOrder(o, includePending)) {
      slot.unitsSold += o.totalQuantity;
    }
    if (isDemandOrder(o)) {
      slot.unitsDemanded += o.totalQuantity;
      slot.demandOrders += 1;
    }
  }

  return {
    granularity: effectiveGranularity,
    series: curBuckets.map((bucket, idx) => {
      const c = curAcc.get(bucket.key);
      const pBucket = prevBuckets[idx];
      const p = pBucket ? prevAcc.get(pBucket.key) : null;
      return {
        key: bucket.key,
        label: bucket.label,
        fullLabel: bucket.fullLabel,
        prevFullLabel: pBucket ? pBucket.fullLabel : 'Prior period',
        netRevenue: round2(c.netRevenue),
        grossRevenue: round2(c.grossRevenue),
        discounts: round2(c.discounts),
        refunds: round2(c.refunds),
        prevRevenue: round2(p?.netRevenue || 0),
        orders: c.orders,
        prevOrders: p?.orders || 0,
        completedOrders: c.completedOrders,
        pendingOrders: c.pendingOrders,
        cancelledOrders: c.cancelledOrders,
        refundedOrders: c.refundedOrders,
        unitsSold: c.unitsSold,
        prevUnitsSold: p?.unitsSold || 0,
        unitsDemanded: c.unitsDemanded,
        prevUnitsDemanded: p?.unitsDemanded || 0,
        demandOrders: c.demandOrders,
        prevDemandOrders: p?.demandOrders || 0,
        uniqueCustomers: c.customers.size,
        newCustomers: c.newCustomers.size,
        returningCustomers: c.returningCustomers.size,
      };
    }),
  };
}

/**
 * Full master analytics computation from raw dataset + date filter + settings.
 */
export function computeDashboardAnalytics(db, dateWindow, settings) {
  const referenceDate = new Date(db.referenceDate || Date.now());
  const includePending = Boolean(settings.includePendingRevenue);
  const inactivityDays = Number(settings.inactivityDays || 90);
  const recentWarningDays = Number(settings.recentWarningDays || 45);
  const currency = settings.currency || 'INR';

  const currentOrders = filterOrdersByRange(db.orders, dateWindow.start, dateWindow.end);
  const previousOrders = filterOrdersByRange(db.orders, dateWindow.prevStart, dateWindow.prevEnd);

  const currentSummary = summarizeOrders(currentOrders, includePending);
  const previousSummary = summarizeOrders(previousOrders, includePending);

  const productMetrics = computeProductMetrics(
    db.products,
    currentOrders,
    previousOrders,
    includePending,
    dateWindow.dayCount
  );

  // Also check lifetime never-sold products across entire DB
  const everSoldProductIds = new Set();
  for (const o of db.orders) {
    if (o.status === 'Cancelled') continue;
    for (const it of o.items) everSoldProductIds.add(it.productId);
  }
  const enrichedProducts = productMetrics.map((p) => ({
    ...p,
    neverSoldEver: !everSoldProductIds.has(p.id),
  }));

  const customerMetrics = computeCustomerMetrics(
    db.customers,
    db.orders,
    currentOrders,
    previousOrders,
    {
      referenceDate,
      rangeStart: dateWindow.start,
      rangeEnd: dateWindow.end,
      inactivityDays,
      recentWarningDays,
      includePending,
    }
  );

  const activeCustomersCount = customerMetrics.filter((c) => c.isActive).length;
  const inactiveCustomersCount = customerMetrics.filter((c) => c.isInactive).length;
  const neverOrderedCount = customerMetrics.filter((c) => c.neverOrdered).length;
  const notOrderedRecentlyCount = customerMetrics.filter((c) => c.notOrderedRecently).length;
  const newCustomersInPeriod = customerMetrics.filter((c) => c.isNewInPeriod).length;
  const returningCustomersInPeriod = customerMetrics.filter((c) => c.isReturningInPeriod).length;

  // Compute previous period active customers (relative to dateWindow.prevEnd) for comparison
  const prevEndMs = new Date(dateWindow.prevEnd).getTime();
  let prevActiveCustomers = 0;
  for (const c of db.customers) {
    let lastValid = null;
    for (const o of db.orders) {
      if (o.customerId !== c.id || o.status === 'Cancelled') continue;
      const t = new Date(o.orderDate).getTime();
      if (t <= prevEndMs && (!lastValid || t > lastValid)) lastValid = t;
    }
    if (lastValid && (prevEndMs - lastValid) / 86400000 <= inactivityDays) {
      prevActiveCustomers += 1;
    }
  }

  // Total customer base created by end of current vs end of previous period
  const curEndMs = new Date(dateWindow.end).getTime();
  const totalCustomers = db.customers.filter((c) => new Date(c.joinedDate).getTime() <= curEndMs).length || db.customers.length;
  const prevTotalCustomers = db.customers.filter((c) => new Date(c.joinedDate).getTime() <= prevEndMs).length || 1;

  // Best Selling Product (by quantity sold) & Highest Revenue Product
  const sortedByQty = [...enrichedProducts].sort((a, b) => b.totalQuantitySold - a.totalQuantitySold);
  const sortedByRev = [...enrichedProducts].sort((a, b) => b.totalRevenue - a.totalRevenue);
  const bestSellingProduct = sortedByQty[0]?.totalQuantitySold > 0 ? sortedByQty[0] : null;
  const highestRevenueProduct = sortedByRev[0]?.totalRevenue > 0 ? sortedByRev[0] : null;

  // Sparkline series (always ~8-12 clean buckets for mini KPI charts)
  const sparkGranularity =
    dateWindow.dayCount <= 14 ? 'daily' : dateWindow.dayCount <= 90 ? 'weekly' : 'monthly';
  const sparkSeries = buildTimeSeriesWithComparison(
    db.orders,
    dateWindow,
    sparkGranularity,
    includePending
  ).series;

  // Category & Channel breakdown
  const categoryMap = new Map();
  for (const p of enrichedProducts) {
    const existing = categoryMap.get(p.category) || {
      category: p.category,
      revenue: 0,
      grossRevenue: 0,
      quantitySold: 0,
      orders: 0,
      productsCount: 0,
    };
    existing.revenue = round2(existing.revenue + p.totalRevenue);
    existing.grossRevenue = round2(existing.grossRevenue + p.grossRevenue);
    existing.quantitySold += p.totalQuantitySold;
    existing.orders += p.totalOrders;
    existing.productsCount += 1;
    categoryMap.set(p.category, existing);
  }
  const categoryBreakdown = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue);

  const channelMap = new Map();
  const paymentMap = new Map();
  for (const o of currentOrders) {
    if (!isRevenueOrder(o, includePending)) continue;
    const ch = channelMap.get(o.channel) || { name: o.channel, revenue: 0, orders: 0 };
    ch.revenue = round2(ch.revenue + o.netAmount);
    ch.orders += 1;
    channelMap.set(o.channel, ch);

    const pm = paymentMap.get(o.paymentMethod) || { name: o.paymentMethod, revenue: 0, orders: 0 };
    pm.revenue = round2(pm.revenue + o.netAmount);
    pm.orders += 1;
    paymentMap.set(o.paymentMethod, pm);
  }

  // Order Analytics distributions (Day of Week, Hour of Day, Value Buckets)
  const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dowBuckets = dowNames.map((name, idx) => ({ day: name, idx, orders: 0, revenue: 0 }));
  const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    hourNum: h,
    orders: 0,
    revenue: 0,
  }));
  const isINR = currency === 'INR';
  const valueRanges = isINR
    ? [
        { label: '< ₹5K', min: 0, max: 5000, orders: 0, revenue: 0 },
        { label: '₹5K–₹15K', min: 5000, max: 15000, orders: 0, revenue: 0 },
        { label: '₹15K–₹40K', min: 15000, max: 40000, orders: 0, revenue: 0 },
        { label: '₹40K–₹1L', min: 40000, max: 100000, orders: 0, revenue: 0 },
        { label: '₹1L+', min: 100000, max: Infinity, orders: 0, revenue: 0 },
      ]
    : [
        { label: '< $150', min: 0, max: 150, orders: 0, revenue: 0 },
        { label: '$150–$499', min: 150, max: 500, orders: 0, revenue: 0 },
        { label: '$500–$1,499', min: 500, max: 1500, orders: 0, revenue: 0 },
        { label: '$1,500–$3,999', min: 1500, max: 4000, orders: 0, revenue: 0 },
        { label: '$4,000+', min: 4000, max: Infinity, orders: 0, revenue: 0 },
      ];

  for (const o of currentOrders) {
    const d = new Date(o.orderDate);
    const dow = d.getDay();
    const hr = d.getHours();
    dowBuckets[dow].orders += 1;
    hourBuckets[hr].orders += 1;
    if (isRevenueOrder(o, includePending)) {
      dowBuckets[dow].revenue = round2(dowBuckets[dow].revenue + o.netAmount);
      hourBuckets[hr].revenue = round2(hourBuckets[hr].revenue + o.netAmount);
    }
    const val = o.status === 'Cancelled' ? o.grossAmount : o.netAmount;
    const vBucket = valueRanges.find((b) => val >= b.min && val < b.max);
    if (vBucket) {
      vBucket.orders += 1;
      vBucket.revenue = round2(vBucket.revenue + (o.status === 'Cancelled' ? 0 : o.netAmount));
    }
  }

  // Reorder Monday..Sunday for business view
  const ordersByDayOfWeek = [...dowBuckets.slice(1), dowBuckets[0]];

  // Revenue KPIs per product & per customer
  const activeSellingProductsCount = enrichedProducts.filter((p) => p.totalRevenue > 0).length || 1;
  const orderingCustomersCount = currentSummary.orderingCustomersCount || 1;

  // Company Growth Perspectives (Retention, Concentration Risk, Win-back & Leakage)
  const buyersWithOrders = customerMetrics.filter((c) => c.lifetimeOrders >= 1);
  const repeatBuyers = buyersWithOrders.filter((c) => c.lifetimeOrders >= 2);
  const repeatPurchaseRate =
    buyersWithOrders.length > 0 ? round2((repeatBuyers.length / buyersWithOrders.length) * 100) : 0;

  const top10CustomersRev = [...customerMetrics]
    .sort((a, b) => b.totalSpending - a.totalSpending)
    .slice(0, 10)
    .reduce((s, c) => s + c.totalSpending, 0);
  const top10ConcentrationPct =
    currentSummary.netRevenue > 0 ? round2((top10CustomersRev / currentSummary.netRevenue) * 100) : 0;

  const top5ProductsRev = [...enrichedProducts]
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 5)
    .reduce((s, p) => s + p.totalRevenue, 0);
  const top5ProductSharePct =
    currentSummary.netRevenue > 0 ? round2((top5ProductsRev / currentSummary.netRevenue) * 100) : 0;

  const inactiveCustomersList = customerMetrics.filter((c) => c.isInactive);
  const winBackHistoricalValue = round2(
    inactiveCustomersList.reduce((s, c) => s + c.lifetimeSpending, 0)
  );

  const cancelledLostGross = round2(
    currentOrders
      .filter((o) => o.status === 'Cancelled')
      .reduce((s, o) => s + o.grossAmount, 0)
  );

  const surgingProductsCount = enrichedProducts.filter(
    (p) => p.demandTrend === 'Surging' || p.demandTrend === 'Rising'
  ).length;
  const decliningProductsCount = enrichedProducts.filter(
    (p) => p.demandTrend === 'Declining' || p.demandTrend === 'Cooling'
  ).length;

  return {
    referenceDate,
    dateWindow,
    currentOrders,
    previousOrders,
    summary: {
      ...currentSummary,
      previous: previousSummary,
      revenueGrowthPct: round2(calcGrowthPct(currentSummary.netRevenue, previousSummary.netRevenue)),
      grossRevenueGrowthPct: round2(calcGrowthPct(currentSummary.grossRevenue, previousSummary.grossRevenue)),
      ordersGrowthPct: round2(calcGrowthPct(currentSummary.totalOrders, previousSummary.totalOrders)),
      unitsGrowthPct: round2(calcGrowthPct(currentSummary.totalProductsSold, previousSummary.totalProductsSold)),
      aovGrowthPct: round2(calcGrowthPct(currentSummary.averageOrderValue, previousSummary.averageOrderValue)),
      totalCustomers,
      prevTotalCustomers,
      totalCustomersGrowthPct: round2(calcGrowthPct(totalCustomers, prevTotalCustomers)),
      activeCustomers: activeCustomersCount,
      prevActiveCustomers,
      activeCustomersGrowthPct: round2(calcGrowthPct(activeCustomersCount, prevActiveCustomers)),
      inactiveCustomers: inactiveCustomersCount,
      neverOrderedCustomers: neverOrderedCount,
      notOrderedRecentlyCustomers: notOrderedRecentlyCount,
      newCustomersInPeriod,
      returningCustomersInPeriod,
      avgOrdersPerDay: round2(currentSummary.totalOrders / dateWindow.dayCount),
      prevAvgOrdersPerDay: round2(previousSummary.totalOrders / dateWindow.dayCount),
      revenuePerProduct: round2(currentSummary.netRevenue / activeSellingProductsCount),
      revenuePerProductCatalog: round2(currentSummary.netRevenue / enrichedProducts.length),
      revenuePerCustomer: round2(currentSummary.netRevenue / orderingCustomersCount),
      bestSellingProduct,
      highestRevenueProduct,
    },
    growthMetrics: {
      repeatPurchaseRate,
      repeatBuyersCount: repeatBuyers.length,
      buyersWithOrdersCount: buyersWithOrders.length,
      top10ConcentrationPct,
      top5ProductSharePct,
      winBackHistoricalValue,
      inactiveCustomersCount: inactiveCustomersList.length,
      cancelledLostGross,
      discountRatePct:
        currentSummary.grossRevenue > 0
          ? round2((currentSummary.totalDiscounts / currentSummary.grossRevenue) * 100)
          : 0,
      surgingProductsCount,
      decliningProductsCount,
    },
    sparkSeries,
    products: enrichedProducts,
    customers: customerMetrics,
    categoryBreakdown,
    channelBreakdown: Array.from(channelMap.values()).sort((a, b) => b.revenue - a.revenue),
    paymentBreakdown: Array.from(paymentMap.values()).sort((a, b) => b.revenue - a.revenue),
    ordersByDayOfWeek,
    ordersByHour: hourBuckets.filter((h) => h.hourNum >= 7 && h.hourNum <= 22),
    orderValueDistribution: valueRanges,
  };
}

/**
 * Computes deep Product Detail analytics for `/products/:productId`
 */
export function computeProductDetailAnalytics(db, productId, dateWindow, settings) {
  const product = db.products.find((p) => p.id === productId);
  if (!product) return null;

  const includePending = Boolean(settings.includePendingRevenue);
  const currentOrders = filterOrdersByRange(db.orders, dateWindow.start, dateWindow.end);
  const previousOrders = filterOrdersByRange(db.orders, dateWindow.prevStart, dateWindow.prevEnd);

  const [metrics] = computeProductMetrics(
    [product],
    currentOrders,
    previousOrders,
    includePending,
    dateWindow.dayCount
  );

  // Total company revenue in period for % share
  let totalPeriodNetRevenue = 0;
  for (const o of currentOrders) {
    if (isRevenueOrder(o, includePending)) totalPeriodNetRevenue += o.netAmount;
  }

  // Orders containing this product (in selected date range AND lifetime)
  const productOrdersInRange = [];
  const customerBuyerMap = new Map();

  for (const order of currentOrders) {
    const matchingItem = order.items.find((it) => it.productId === productId);
    if (!matchingItem) continue;

    productOrdersInRange.push({
      orderId: order.id,
      orderDate: order.orderDate,
      customerId: order.customerId,
      customerName: order.customerName,
      customerCompany: order.customerCompany,
      status: order.status,
      quantity: matchingItem.quantity,
      unitPrice: matchingItem.unitPrice,
      grossAmount: matchingItem.grossAmount,
      discountAmount: matchingItem.discountAmount,
      refundAmount: matchingItem.refundAmount,
      netAmount: matchingItem.netAmount,
    });

    if (order.status !== 'Cancelled') {
      const cust = customerBuyerMap.get(order.customerId) || {
        customerId: order.customerId,
        customerName: order.customerName,
        customerCompany: order.customerCompany,
        orders: 0,
        quantity: 0,
        spending: 0,
      };
      cust.orders += 1;
      if (isFulfilledUnitsOrder(order, includePending)) cust.quantity += matchingItem.quantity;
      if (isRevenueOrder(order, includePending)) cust.spending = round2(cust.spending + matchingItem.netAmount);
      customerBuyerMap.set(order.customerId, cust);
    }
  }

  // Time series for this product (within range, fallback to all-time monthly if narrow range empty)
  const granularity = getRecommendedGranularity(dateWindow.dayCount);
  const buckets = buildTimeBuckets(dateWindow.start, dateWindow.end, granularity);
  const acc = new Map(buckets.map((b) => [b.key, { revenue: 0, quantity: 0, orders: 0 }]));

  for (const order of currentOrders) {
    const matchingItem = order.items.find((it) => it.productId === productId);
    if (!matchingItem || order.status === 'Cancelled') continue;
    const key = getBucketKeyForDate(order.orderDate, granularity);
    const slot = acc.get(key);
    if (!slot) continue;
    slot.orders += 1;
    if (isFulfilledUnitsOrder(order, includePending)) slot.quantity += matchingItem.quantity;
    if (isRevenueOrder(order, includePending)) slot.revenue = round2(slot.revenue + matchingItem.netAmount);
  }

  const trendSeries = buckets.map((b) => ({
    label: b.label,
    fullLabel: b.fullLabel,
    ...acc.get(b.key),
  }));

  return {
    product: {
      ...metrics,
      revenueSharePct:
        totalPeriodNetRevenue > 0 ? round2((metrics.totalRevenue / totalPeriodNetRevenue) * 100) : 0,
    },
    trendSeries,
    granularity,
    topBuyers: Array.from(customerBuyerMap.values()).sort((a, b) => b.spending - a.spending),
    orders: productOrdersInRange,
  };
}

/**
 * Computes deep Customer Detail analytics for `/customers/:customerId`
 */
export function computeCustomerDetailAnalytics(db, customerId, dateWindow, settings) {
  const customer = db.customers.find((c) => c.id === customerId);
  if (!customer) return null;

  const includePending = Boolean(settings.includePendingRevenue);
  const inactivityDays = Number(settings.inactivityDays || 90);
  const recentWarningDays = Number(settings.recentWarningDays || 45);
  const referenceDate = new Date(db.referenceDate || Date.now());

  const currentOrders = filterOrdersByRange(db.orders, dateWindow.start, dateWindow.end);
  const previousOrders = filterOrdersByRange(db.orders, dateWindow.prevStart, dateWindow.prevEnd);

  const [customerStats] = computeCustomerMetrics(
    [customer],
    db.orders,
    currentOrders,
    previousOrders,
    {
      referenceDate,
      rangeStart: dateWindow.start,
      rangeEnd: dateWindow.end,
      inactivityDays,
      recentWarningDays,
      includePending,
    }
  );

  // Total company lifetime & period revenue for contribution %
  let companyLifetimeNet = 0;
  let companyPeriodNet = 0;
  for (const o of db.orders) {
    if (isRevenueOrder(o, includePending)) companyLifetimeNet += o.netAmount;
  }
  for (const o of currentOrders) {
    if (isRevenueOrder(o, includePending)) companyPeriodNet += o.netAmount;
  }

  const allCustomerOrders = db.orders.filter((o) => o.customerId === customerId);
  const productCatalogMap = new Map(db.products.map((p) => [p.id, p]));

  // Monthly ordering behavior over last 12 months up to referenceDate
  const twelveMonthsAgo = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 11, 1);
  const monthBuckets = buildTimeBuckets(twelveMonthsAgo, referenceDate, 'monthly');
  const monthAcc = new Map(
    monthBuckets.map((b) => [b.key, { spending: 0, orders: 0, units: 0 }])
  );

  const purchasedProductsMap = new Map();
  const categorySpendMap = new Map();

  for (const o of allCustomerOrders) {
    const mKey = getBucketKeyForDate(o.orderDate, 'monthly');
    const slot = monthAcc.get(mKey);
    if (slot && o.status !== 'Cancelled') {
      slot.orders += 1;
      if (isFulfilledUnitsOrder(o, includePending)) slot.units += o.totalQuantity;
      if (isRevenueOrder(o, includePending)) slot.spending = round2(slot.spending + o.netAmount);
    }

    if (o.status === 'Cancelled') continue;
    const orderTs = new Date(o.orderDate);

    for (const item of o.items) {
      const catProduct = productCatalogMap.get(item.productId);
      const pEntry = purchasedProductsMap.get(item.productId) || {
        productId: item.productId,
        sku: item.sku,
        productName: item.productName,
        category: item.category,
        icon: catProduct?.icon || 'layers',
        palette: catProduct?.palette || ['#4F46E5', '#2563EB'],
        catalogUnitPrice: catProduct?.unitPrice || item.unitPrice,
        orders: 0,
        quantity: 0,
        grossSpending: 0,
        discounts: 0,
        refunds: 0,
        spending: 0,
        firstPurchasedDate: null,
        lastPurchasedDate: null,
        monthlyAcc: new Map(monthBuckets.map((b) => [b.key, { spending: 0, quantity: 0, orders: 0 }])),
        orderLines: [],
      };

      pEntry.orders += 1;
      if (!pEntry.firstPurchasedDate || orderTs < pEntry.firstPurchasedDate) {
        pEntry.firstPurchasedDate = orderTs;
      }
      if (!pEntry.lastPurchasedDate || orderTs > pEntry.lastPurchasedDate) {
        pEntry.lastPurchasedDate = orderTs;
      }

      if (isFulfilledUnitsOrder(o, includePending)) {
        pEntry.quantity += item.quantity;
      }
      if (isRevenueOrder(o, includePending)) {
        pEntry.grossSpending = round2(pEntry.grossSpending + item.grossAmount);
        pEntry.discounts = round2(pEntry.discounts + item.discountAmount);
        pEntry.refunds = round2(pEntry.refunds + item.refundAmount);
        pEntry.spending = round2(pEntry.spending + item.netAmount);

        const cEntry = categorySpendMap.get(item.category) || {
          category: item.category,
          revenue: 0,
          quantity: 0,
          orders: 0,
        };
        cEntry.revenue = round2(cEntry.revenue + item.netAmount);
        cEntry.quantity += item.quantity;
        cEntry.orders += 1;
        categorySpendMap.set(item.category, cEntry);
      }

      const pMonthSlot = pEntry.monthlyAcc.get(mKey);
      if (pMonthSlot) {
        pMonthSlot.orders += 1;
        if (isFulfilledUnitsOrder(o, includePending)) pMonthSlot.quantity += item.quantity;
        if (isRevenueOrder(o, includePending)) {
          pMonthSlot.spending = round2(pMonthSlot.spending + item.netAmount);
        }
      }

      pEntry.orderLines.push({
        orderId: o.id,
        orderDate: o.orderDate,
        status: o.status,
        channel: o.channel,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        grossAmount: item.grossAmount,
        discountAmount: item.discountAmount,
        refundAmount: item.refundAmount,
        netAmount: item.netAmount,
      });

      purchasedProductsMap.set(item.productId, pEntry);
    }
  }

  const totalCustLifetimeSpend = customerStats.lifetimeSpending || 0;
  const enrichedPurchasedProducts = Array.from(purchasedProductsMap.values())
    .map((p) => {
      const avgPricePaid = p.quantity > 0 ? round2(p.spending / p.quantity) : p.catalogUnitPrice;
      const avgQtyPerOrder = p.orders > 0 ? round2(p.quantity / p.orders) : 0;
      const shareOfCustomerSpendPct =
        totalCustLifetimeSpend > 0 ? round2((p.spending / totalCustLifetimeSpend) * 100) : 0;
      const monthlySeries = monthBuckets.map((b) => ({
        label: b.label,
        fullLabel: b.fullLabel,
        ...p.monthlyAcc.get(b.key),
      }));

      return {
        productId: p.productId,
        sku: p.sku,
        productName: p.productName,
        category: p.category,
        icon: p.icon,
        palette: p.palette,
        catalogUnitPrice: p.catalogUnitPrice,
        orders: p.orders,
        quantity: p.quantity,
        grossSpending: p.grossSpending,
        discounts: p.discounts,
        refunds: p.refunds,
        spending: p.spending,
        avgPricePaid,
        avgQtyPerOrder,
        shareOfCustomerSpendPct,
        firstPurchasedDate: p.firstPurchasedDate ? p.firstPurchasedDate.toISOString() : null,
        lastPurchasedDate: p.lastPurchasedDate ? p.lastPurchasedDate.toISOString() : null,
        monthlySeries,
        orderLines: p.orderLines,
      };
    })
    .sort((a, b) => b.spending - a.spending || b.quantity - a.quantity);

  // Unpurchased catalog products for Cross-Sell / Upsell recommendations
  const purchasedIds = new Set(purchasedProductsMap.keys());
  const globalProdMetrics = computeProductMetrics(
    db.products,
    currentOrders,
    previousOrders,
    includePending,
    dateWindow.dayCount
  );
  const unpurchasedProducts = globalProdMetrics
    .filter((p) => !purchasedIds.has(p.id) && p.unitsDemanded > 0)
    .sort((a, b) => b.demandScore - a.demandScore || b.totalRevenue - a.totalRevenue);

  const monthlyBehavior = monthBuckets.map((b) => ({
    label: b.label,
    fullLabel: b.fullLabel,
    ...monthAcc.get(b.key),
  }));

  return {
    customer: {
      ...customerStats,
      lifetimeRevenueContributionPct:
        companyLifetimeNet > 0 ? round2((customerStats.lifetimeSpending / companyLifetimeNet) * 100) : 0,
      periodRevenueContributionPct:
        companyPeriodNet > 0 ? round2((customerStats.totalSpending / companyPeriodNet) * 100) : 0,
    },
    monthlyBehavior,
    mostPurchasedProducts: enrichedPurchasedProducts,
    unpurchasedProducts,
    categoryAffinity: Array.from(categorySpendMap.values()).sort((a, b) => b.revenue - a.revenue),
    orders: allCustomerOrders,
  };
}
