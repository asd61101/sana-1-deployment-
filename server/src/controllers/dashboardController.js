import Expense from "../models/Expense.js";
import PartnerPayment from "../models/PartnerPayment.js";
import Product from "../models/Product.js";
import Shipment from "../models/Shipment.js";
import TestingLab from "../models/TestingLab.js";

const toCurrency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const toPercent = (value) => `${Number(value || 0).toFixed(2)}%`;

const toNumber = (value) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const getDashboardMetrics = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [productAgg, expenseAgg, testingAgg, shipmentAgg, partnerPaymentAgg] =
      await Promise.all([
        Product.aggregate([
          {
            $addFields: {
              remainingStock: {
                $subtract: ["$initialStock", "$totalDeliveredUnits"],
              },
              deliveryRateForAverage: {
                $cond: [
                  { $gt: ["$totalLeads", 0] },
                  {
                    $multiply: [
                      { $divide: ["$totalDeliveredUnits", "$totalLeads"] },
                      100,
                    ],
                  },
                  0,
                ],
              },
              profitMarginForAverage: {
                $cond: [
                  { $gt: ["$sellingPrice", 0] },
                  {
                    $multiply: [
                      {
                        $divide: [
                          { $subtract: ["$sellingPrice", "$costPerUnit"] },
                          "$sellingPrice",
                        ],
                      },
                      100,
                    ],
                  },
                  0,
                ],
              },
              profitPerOrderForAverage: {
                $cond: [
                  { $gt: ["$totalOrders", 0] },
                  {
                    $divide: [
                      {
                        $subtract: [
                          {
                            $multiply: [
                              { $subtract: ["$sellingPrice", "$costPerUnit"] },
                              "$totalDeliveredUnits",
                            ],
                          },
                          "$totalAdSpend",
                        ],
                      },
                      "$totalOrders",
                    ],
                  },
                  0,
                ],
              },
              grossRevenueContribution: {
                $multiply: ["$sellingPrice", "$totalDeliveredUnits"],
              },
              cogsContribution: {
                $multiply: ["$costPerUnit", "$totalDeliveredUnits"],
              },
            },
          },
          {
            $group: {
              _id: null,
              totalProducts: { $sum: 1 },
              totalGrossRevenue: { $sum: "$grossRevenueContribution" },
              totalCOGS: { $sum: "$cogsContribution" },
              totalAdSpendProducts: { $sum: "$totalAdSpend" },
              totalAdSpendTikTok: { $sum: "$adSpendTikTok" },
              totalAdSpendFacebook: { $sum: "$adSpendFacebook" },
              totalAdSpendGoogle: { $sum: "$adSpendGoogle" },
              totalRemittance: { $sum: "$totalRemittance" },
              totalLeads: { $sum: "$totalLeads" },
              totalOrders: { $sum: "$totalOrders" },
              totalDeliveredUnits: { $sum: "$totalDeliveredUnits" },
              averageDeliveryRate: { $avg: "$deliveryRateForAverage" },
              averageProfitMargin: { $avg: "$profitMarginForAverage" },
              averageProfitPerOrder: { $avg: "$profitPerOrderForAverage" },
              totalStockAvailable: { $sum: "$remainingStock" },
              lowStockAlerts: {
                $sum: {
                  $cond: [{ $lte: ["$remainingStock", 20] }, 1, 0],
                },
              },
            },
          },
        ]),
        Expense.aggregate([
          {
            $group: {
              _id: null,
              totalExpenses: { $sum: "$amount" },
            },
          },
        ]),
        TestingLab.aggregate([
          {
            $group: {
              _id: null,
              totalTestingProducts: { $sum: 1 },
              totalTestingSpend: {
                $sum: {
                  $cond: [
                    { $eq: ["$status", "In Testing"] },
                    "$totalAdSpend",
                    0,
                  ],
                },
              },
              totalTestingSpendOverall: { $sum: "$totalAdSpend" },
              winnerProducts: {
                $sum: {
                  $cond: [{ $eq: ["$status", "Winner"] }, 1, 0],
                },
              },
              loserProducts: {
                $sum: {
                  $cond: [{ $eq: ["$status", "Loser"] }, 1, 0],
                },
              },
            },
          },
        ]),
        Shipment.aggregate([
          {
            $group: {
              _id: null,
              totalShipments: { $sum: 1 },
              stockInTransit: {
                $sum: {
                  $cond: [
                    { $eq: ["$shipmentStatus", "In Transit"] },
                    "$quantity",
                    0,
                  ],
                },
              },
              stockExpectedThisMonth: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $gte: ["$expectedDeliveryDate", startOfMonth] },
                        { $lt: ["$expectedDeliveryDate", startOfNextMonth] },
                      ],
                    },
                    "$quantity",
                    0,
                  ],
                },
              },
              unpaidShipments: {
                $sum: {
                  $cond: [{ $eq: ["$paymentStatus", "Pending"] }, 1, 0],
                },
              },
              stockNotPaid: {
                $sum: {
                  $cond: [
                    { $eq: ["$paymentStatus", "Pending"] },
                    "$quantity",
                    0,
                  ],
                },
              },
            },
          },
        ]),
        PartnerPayment.aggregate([
          {
            $group: {
              _id: null,
              totalPartnerPayments: { $sum: 1 },
              totalPaidAmount: {
                $sum: {
                  $cond: [{ $eq: ["$status", "Paid"] }, "$amount", 0],
                },
              },
              totalPendingAmount: {
                $sum: {
                  $cond: [{ $eq: ["$status", "Pending"] }, "$amount", 0],
                },
              },
              pendingPaymentsCount: {
                $sum: {
                  $cond: [{ $eq: ["$status", "Pending"] }, 1, 0],
                },
              },
            },
          },
        ]),
      ]);

    const product = productAgg[0] || {};
    const expense = expenseAgg[0] || {};
    const testing = testingAgg[0] || {};
    const shipment = shipmentAgg[0] || {};
    const partner = partnerPaymentAgg[0] || {};

    const totalGrossRevenue = Number(product.totalGrossRevenue) || 0;
    const totalCOGS = Number(product.totalCOGS) || 0;
    const totalExpenses = Number(expense.totalExpenses) || 0;
    const totalAdSpendProducts = Number(product.totalAdSpendProducts) || 0;
    const totalAdSpendTikTok = Number(product.totalAdSpendTikTok) || 0;
    const totalAdSpendFacebook = Number(product.totalAdSpendFacebook) || 0;
    const totalAdSpendGoogle = Number(product.totalAdSpendGoogle) || 0;
    const totalTestingSpend = Number(testing.totalTestingSpend) || 0;
    const totalTestingSpendOverall =
      Number(testing.totalTestingSpendOverall) || 0;
    const totalAdSpendOverall = totalAdSpendProducts + totalTestingSpendOverall;
    const totalNetProfit =
      totalGrossRevenue - totalCOGS - totalExpenses - totalAdSpendOverall;

    const totalLeads = Number(product.totalLeads) || 0;
    const totalDeliveredUnits = Number(product.totalDeliveredUnits) || 0;
    const totalTestingProducts = Number(testing.totalTestingProducts) || 0;
    const winnerProducts = Number(testing.winnerProducts) || 0;
    const loserProducts = Number(testing.loserProducts) || 0;

    const globalDeliveryRate =
      totalLeads > 0 ? (totalDeliveredUnits / totalLeads) * 100 : 0;
    const globalProfitMargin =
      totalGrossRevenue > 0 ? (totalNetProfit / totalGrossRevenue) * 100 : 0;
    const netProfitPercentFromRevenue =
      totalGrossRevenue > 0 ? (totalNetProfit / totalGrossRevenue) * 100 : 0;
    const totalRemittance = Number(product.totalRemittance) || 0;
    const isRemittanceApplicable = totalRemittance > 0;
    const netProfitFromRemittancePercent =
      totalRemittance > 0 ? (totalNetProfit / totalRemittance) * 100 : 0;
    const winRate =
      totalTestingProducts > 0
        ? (winnerProducts / totalTestingProducts) * 100
        : 0;

    const adSpendChannelTotal =
      totalAdSpendTikTok + totalAdSpendFacebook + totalAdSpendGoogle;
    const normalizedAdSpendTikTok =
      adSpendChannelTotal > 0 ? totalAdSpendTikTok : totalAdSpendProducts;
    const normalizedAdSpendFacebook =
      adSpendChannelTotal > 0 ? totalAdSpendFacebook : 0;
    const normalizedAdSpendGoogle =
      adSpendChannelTotal > 0 ? totalAdSpendGoogle : 0;

    const payload = {
      generatedAt: now,
      globalMetrics: {
        totalGrossRevenue,
        totalNetProfit,
        totalExpenses,
        totalAdSpendOverall,
        totalAdSpendTikTok: normalizedAdSpendTikTok,
        totalAdSpendFacebook: normalizedAdSpendFacebook,
        totalAdSpendGoogle: normalizedAdSpendGoogle,
        globalDeliveryRate,
        globalProfitMargin,
        netProfitPercentFromRevenue,
        netProfitFromRemittancePercent,
        isRemittanceApplicable,
      },
      productKpis: {
        totalProducts: Number(product.totalProducts) || 0,
        averageDeliveryRate: Number(product.averageDeliveryRate) || 0,
        averageProfitMargin: Number(product.averageProfitMargin) || 0,
        averageProfitPerOrder: Number(product.averageProfitPerOrder) || 0,
      },
      stockKpis: {
        totalStockAvailable: Number(product.totalStockAvailable) || 0,
        stockInTransit: Number(shipment.stockInTransit) || 0,
        stockNotPaid: Number(shipment.stockNotPaid) || 0,
        lowStockAlerts: Number(product.lowStockAlerts) || 0,
        stockExpectedThisMonth: Number(shipment.stockExpectedThisMonth) || 0,
        unpaidShipments: Number(shipment.unpaidShipments) || 0,
      },
      partnerKpis: {
        totalPartnerPayments: Number(partner.totalPartnerPayments) || 0,
        totalPaidAmount: Number(partner.totalPaidAmount) || 0,
        totalPendingAmount: Number(partner.totalPendingAmount) || 0,
        pendingPaymentsCount: Number(partner.pendingPaymentsCount) || 0,
      },
      testingKpis: {
        totalTestingSpend,
        winnerProducts,
        loserProducts,
        totalTestingProducts,
        winRate,
      },
      totals: {
        totalOrders: Number(product.totalOrders) || 0,
        totalLeads,
        totalDeliveredUnits,
        totalShipments: Number(shipment.totalShipments) || 0,
      },
      formatted: {
        globalMetrics: {
          totalGrossRevenue: toCurrency(totalGrossRevenue),
          totalNetProfit: toCurrency(totalNetProfit),
          totalExpenses: toCurrency(totalExpenses),
          totalAdSpendOverall: toCurrency(totalAdSpendOverall),
          totalAdSpendTikTok: toCurrency(normalizedAdSpendTikTok),
          totalAdSpendFacebook: toCurrency(normalizedAdSpendFacebook),
          totalAdSpendGoogle: toCurrency(normalizedAdSpendGoogle),
          globalDeliveryRate: toPercent(globalDeliveryRate),
          globalProfitMargin: toPercent(globalProfitMargin),
          netProfitPercentFromRevenue: toPercent(netProfitPercentFromRevenue),
          netProfitFromRemittancePercent: toPercent(
            netProfitFromRemittancePercent,
          ),
        },
        productKpis: {
          totalProducts: toNumber(Number(product.totalProducts) || 0),
          averageDeliveryRate: toPercent(
            Number(product.averageDeliveryRate) || 0,
          ),
          averageProfitMargin: toPercent(
            Number(product.averageProfitMargin) || 0,
          ),
          averageProfitPerOrder: toCurrency(
            Number(product.averageProfitPerOrder) || 0,
          ),
        },
        stockKpis: {
          totalStockAvailable: toNumber(
            Number(product.totalStockAvailable) || 0,
          ),
          stockInTransit: toNumber(Number(shipment.stockInTransit) || 0),
          stockNotPaid: toNumber(Number(shipment.stockNotPaid) || 0),
          lowStockAlerts: toNumber(Number(product.lowStockAlerts) || 0),
          stockExpectedThisMonth: toNumber(
            Number(shipment.stockExpectedThisMonth) || 0,
          ),
          unpaidShipments: toNumber(Number(shipment.unpaidShipments) || 0),
        },
        partnerKpis: {
          totalPartnerPayments: toNumber(
            Number(partner.totalPartnerPayments) || 0,
          ),
          totalPaidAmount: toCurrency(Number(partner.totalPaidAmount) || 0),
          totalPendingAmount: toCurrency(
            Number(partner.totalPendingAmount) || 0,
          ),
          pendingPaymentsCount: toNumber(
            Number(partner.pendingPaymentsCount) || 0,
          ),
        },
        testingKpis: {
          totalTestingSpend: toCurrency(totalTestingSpend),
          winnerProducts: toNumber(winnerProducts),
          loserProducts: toNumber(loserProducts),
          totalTestingProducts: toNumber(totalTestingProducts),
          winRate: toPercent(winRate),
        },
      },
    };

    return res.status(200).json({
      success: true,
      message: "Dashboard metrics fetched successfully",
      data: payload,
    });
  } catch (error) {
    return next(error);
  }
};
