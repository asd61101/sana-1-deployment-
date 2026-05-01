export const testingProductsSeed = [
  {
    id: "T-2001",
    productName: "AeroBlend Pro Bottle",
    country: "United States",
    totalAdSpend: 12640,
    totalLeads: 2410,
    totalOrders: 301,
    totalDeliveredUnits: 267,
    status: "Winner",
    testedAt: "2026-04-18",
    initialStock: 420,
  },
  {
    id: "T-2002",
    productName: "CoreFit Smart Band",
    country: "United Kingdom",
    totalAdSpend: 10850,
    totalLeads: 1988,
    totalOrders: 188,
    totalDeliveredUnits: 141,
    status: "In Testing",
    testedAt: "2026-04-15",
    initialStock: 260,
  },
  {
    id: "T-2003",
    productName: "Nova Skin Serum Kit",
    country: "Canada",
    totalAdSpend: 9170,
    totalLeads: 1633,
    totalOrders: 102,
    totalDeliveredUnits: 76,
    status: "Loser",
    testedAt: "2026-04-10",
    initialStock: 95,
  },
  {
    id: "T-2004",
    productName: "VoltCharge Mini Hub",
    country: "Australia",
    totalAdSpend: 13300,
    totalLeads: 2090,
    totalOrders: 276,
    totalDeliveredUnits: 238,
    status: "Winner",
    testedAt: "2026-04-05",
    initialStock: 250,
  },
  {
    id: "T-2005",
    productName: "ZenTherm Posture Wrap",
    country: "Germany",
    totalAdSpend: 7420,
    totalLeads: 1290,
    totalOrders: 87,
    totalDeliveredUnits: 59,
    status: "Loser",
    testedAt: "2026-03-30",
    initialStock: 78,
  },
  {
    id: "T-2006",
    productName: "GlideX Shoe Insoles",
    country: "France",
    totalAdSpend: 9780,
    totalLeads: 1760,
    totalOrders: 211,
    totalDeliveredUnits: 184,
    status: "Winner",
    testedAt: "2026-03-28",
    initialStock: 193,
  },
  {
    id: "T-2007",
    productName: "PureMist Humidifier",
    country: "Saudi Arabia",
    totalAdSpend: 8640,
    totalLeads: 1540,
    totalOrders: 128,
    totalDeliveredUnits: 92,
    status: "In Testing",
    testedAt: "2026-03-25",
    initialStock: 110,
  },
  {
    id: "T-2008",
    productName: "HydroPulse Oral Cleaner",
    country: "Spain",
    totalAdSpend: 11240,
    totalLeads: 1866,
    totalOrders: 167,
    totalDeliveredUnits: 121,
    status: "In Testing",
    testedAt: "2026-03-22",
    initialStock: 130,
  },
];

export const productNameSuggestions = [
  "AeroBlend Pro Bottle",
  "CoreFit Smart Band",
  "Nova Skin Serum Kit",
  "VoltCharge Mini Hub",
  "ZenTherm Posture Wrap",
  "GlideX Shoe Insoles",
  "PureMist Humidifier",
  "FlexDesk Laptop Stand",
  "HydroPulse Oral Cleaner",
];

export const computeTestingRowMetrics = (row) => {
  const totalDeliveredUnits = Number(row.totalDeliveredUnits) || 0;
  const totalAdSpend = Number(row.totalAdSpend) || 0;
  const totalOrders = Number(row.totalOrders) || 0;
  const initialStock = Number(row.initialStock) || 0;

  const remainingStock = initialStock - totalDeliveredUnits;
  const costPerDelivered =
    totalDeliveredUnits > 0 ? totalAdSpend / totalDeliveredUnits : 0;
  const deliveryRate =
    totalOrders > 0 ? (totalDeliveredUnits / totalOrders) * 100 : 0;

  return {
    ...row,
    remainingStock,
    costPerDelivered,
    deliveryRate,
  };
};

export const computeTestingSummary = (rows) => {
  const totalTestingProducts = rows.length;
  const totalTestingSpend = rows.reduce(
    (sum, row) => sum + (Number(row.totalAdSpend) || 0),
    0,
  );
  const winnersCount = rows.filter((row) => row.status === "Winner").length;
  const losersCount = rows.filter((row) => row.status === "Loser").length;
  const inTestingCount = rows.filter(
    (row) => row.status === "In Testing",
  ).length;
  const lowStockAlerts = rows.filter(
    (row) =>
      (Number(row.initialStock) || 0) -
        (Number(row.totalDeliveredUnits) || 0) <=
      20,
  ).length;
  const winRate =
    totalTestingProducts > 0 ? (winnersCount / totalTestingProducts) * 100 : 0;

  return {
    totalTestingProducts,
    totalTestingSpend,
    winnersCount,
    losersCount,
    inTestingCount,
    lowStockAlerts,
    winRate,
  };
};
