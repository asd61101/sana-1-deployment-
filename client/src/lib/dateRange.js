export const buildDateFilters = (preset, fromDate, toDate) => {
  if (preset === "Custom Range" && fromDate && toDate) {
    return { fromDate, toDate };
  }

  const today = new Date();

  if (preset === "Today") {
    const todayISO = today.toISOString().slice(0, 10);
    return { fromDate: todayISO, toDate: todayISO };
  }

  if (preset === "This Week") {
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(today.getFullYear(), today.getMonth(), diff)
      .toISOString()
      .slice(0, 10);
    return { fromDate: startOfWeek, toDate: today.toISOString().slice(0, 10) };
  }

  if (preset === "This Month") {
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    return { fromDate: startOfMonth, toDate: today.toISOString().slice(0, 10) };
  }

  if (preset === "Last 30 Days") {
    const last30Days = new Date();
    last30Days.setDate(today.getDate() - 30);
    return {
      fromDate: last30Days.toISOString().slice(0, 10),
      toDate: today.toISOString().slice(0, 10),
    };
  }

  if (preset === "This Quarter") {
    const month = today.getMonth();
    const quarterStartMonth = Math.floor(month / 3) * 3;
    const startOfQuarter = new Date(today.getFullYear(), quarterStartMonth, 1)
      .toISOString()
      .slice(0, 10);

    return {
      fromDate: startOfQuarter,
      toDate: today.toISOString().slice(0, 10),
    };
  }

  return {};
};
