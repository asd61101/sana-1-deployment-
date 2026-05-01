const parseJsonEnv = (value, fallback) => {
  if (!value) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const buildDatePresets = () =>
  parseJsonEnv(process.env.APP_DATE_PRESETS, [
    "Today",
    "This Week",
    "This Month",
    "Custom Range",
  ]);

const buildModuleConfigs = () => ({
  products: {
    statusOptions: parseJsonEnv(process.env.PRODUCT_STATUS_OPTIONS, [
      "Active",
      "Testing",
      "Paused",
    ]),
  },
  expenses: {
    categoryOptions: parseJsonEnv(process.env.EXPENSE_CATEGORY_OPTIONS, [
      "Salaries & Wages",
      "Logistics & Shipping",
      "Marketing Tools",
      "Software & Subscriptions",
      "Office Rent",
      "Utilities",
      "Travel",
      "Miscellaneous",
    ]),
  },
  testing: {
    statusOptions: parseJsonEnv(process.env.TESTING_STATUS_OPTIONS, [
      "Winner",
      "Loser",
      "In Testing",
    ]),
  },
  shipments: {
    shipmentStatusOptions: parseJsonEnv(process.env.SHIPMENT_STATUS_OPTIONS, [
      "Ordered",
      "In Production",
      "In Transit",
      "Delivered",
    ]),
    paymentStatusOptions: parseJsonEnv(process.env.SHIPMENT_PAYMENT_OPTIONS, [
      "Paid",
      "Pending",
    ]),
  },
});

export const getAppConfig = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "App config fetched successfully",
    data: {
      datePresets: buildDatePresets(),
      modules: buildModuleConfigs(),
    },
  });
};
