const User = require("../models/users");
const Product = require("../models/products");
const Order = require("../models/orders");
const OrderItem = require("../models/orderItems");
const Payment = require("../models/payments");

class ShopController {

  // CREATE USER //
  async createUser(req, res) {
    try {
      const { name, email, city } = req.body;
      if (!name || !email) {
        return res.status(400).json({ message: "Name and Email are required" });
      }

      const newUser = new User({ name, email, city });
      await newUser.save();

      res.status(201).json({
        message: "User created successfully!",
        user: newUser,
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  // CREATE PRODUCTS //
  async createProduct(req, res) {
    try {
      const { name, category, price, stock } = req.body;
      if (!name || !category || !price) {
        return res
          .status(400)
          .json({ message: "Name, category, and price are required." });
      }

      const newProduct = new Product({
        name,
        category,
        price,
        stock: stock || 0,
      });

      await newProduct.save();

      res.status(201).json({
        message: "Product created successfully!",
        product: newProduct,
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  // CREATE ORDER //
  async createOrder(req, res) {
    try {
      const { userId, items, paymentMethod } = req.body;
      const totalAmount = items.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0,
      );
      const newOrder = new Order({
        userId,
        totalAmount,
        status: "completed",
      });
      const savedOrder = await newOrder.save();

      const orderItemsData = items.map((item) => ({
        orderId: savedOrder._id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
      }));
      await OrderItem.insertMany(orderItemsData);

      const newPayment = new Payment({
        orderId: savedOrder._id,
        paymentMethod: paymentMethod || "UPI",
        amount: totalAmount,
        status: "paid",
        paidAt: new Date(),
      });
      await newPayment.save();

      res.status(201).json({
        message: "Order placed successfully!",
        orderId: savedOrder._id,
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  // DASHBOARD //

  async getDashboard(req, res) {
  try {
    const stats = await User.aggregate([
      {
        $facet: {
          totalUsers: [{ $count: "count" }],
          totalOrders: [
            { $lookup: { from: "orders", pipeline: [{ $count: "count" }], as: "o" } },
            { $unwind: "$o" },
            { $project: { count: "$o.count" } }
          ],
          totalRevenue: [
            { $lookup: { from: "orders", pipeline: [{ $group: { _id: null, total: { $sum: "$totalAmount" } } }], as: "rev" } },
            { $unwind: "$rev" },
            { $project: { total: "$rev.total" } }
          ],
          topUser: [
            { $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "o" } },
            { $project: { name: 1, totalSpent: { $sum: "$o.totalAmount" } } },
            { $sort: { totalSpent: -1 } },
            { $limit: 1 }
          ]
        }
      }
    ]);

    const dashboardData = {
      totalUsers: stats[0].totalUsers[0]?.count || 0,
      totalOrders: stats[0].totalOrders[0]?.count || 0,
      totalRevenue: stats[0].totalRevenue[0]?.total || 0,
      topUser: stats[0].topUser[0] || { name: "No Data", totalSpent: 0 }
    };
    res.render("dashboard", { stats: dashboardData });

  } catch (error) {
    console.error("Dashboard Error:", error);
    res.status(500).send("Error generating dashboard");
  }
}

  //SECTION 1 - LOOK UP //

  // 1. USERS WITH THEIR ORDERS //
  async getUsersWithOrders(req, res) {
    const data = await User.aggregate([
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "userId",
          as: "orders",
        },
      },
    ]);
    res.json(data);
  }

  // 2. ORDERS WITH USER DETAILS //
  async getOrdersWithUserDetails(req, res) {
    const data = await Order.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          totalAmount: 1,
          status: 1,
          "user.name": 1,
          "user.email": 1,
        },
      },
    ]);
    res.json(data);
  }

  // 3. ONE ORDDER PLACED USERS //
  async getUsersWithAtLeastOneOrder(req, res) {
    const data = await User.aggregate([
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "userId",
          as: "orders",
        },
      },
      { $match: { "orders.0": { $exists: true } } },
    ]);
    res.json(data);
  }

  // 4. NEVER PLACED ANY 0RDER//
  async getUsersWithNoOrders(req, res) {
    const data = await User.aggregate([
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "userId",
          as: "orders",
        },
      },
      { $match: { orders: { $size: 0 } } },
    ]);
    res.json(data);
  }

  // 5. FETCH ORDERS WITH ORDERITEMS //
  async getOrdersWithItems(req, res) {
    const data = await Order.aggregate([
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "orderId",
          as: "items",
        },
      },
    ]);
    res.json(data);
  }

  // 6. ORDER DETAILS WITH PRODUCT INFO //
  async getOrderDetailsWithProducts(req, res) {
    const data = await OrderItem.aggregate([
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
    ]);
    res.json(data);
  }

  // 7.FETCH FULL ORDER DESC //
  async getFullOrderSummary(req, res) {
    const data = await Order.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "orderId",
          as: "items",
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "items.productId",
          foreignField: "_id",
          as: "productDetails",
        },
      },
      { $project: { "user.name": 1, totalAmount: 1, productDetails: 1 } },
    ]);
    res.json(data);
  }

  // 8. ORDERS WITH PAYMENTS STATUS //
  async getOrdersWithPayments(req, res) {
    const data = await Order.aggregate([
      {
        $lookup: {
          from: "payments",
          localField: "_id",
          foreignField: "orderId",
          as: "paymentInfo",
        },
      },
      { $unwind: "$paymentInfo" },
    ]);
    res.json(data);
  }

  // 9. PAYMENT IS COMPLETED OR NOT //
  async getIncompletePayments(req, res) {
    const data = await Order.aggregate([
      {
        $lookup: {
          from: "payments",
          localField: "_id",
          foreignField: "orderId",
          as: "pay",
        },
      },
      { $match: { "pay.status": { $ne: "paid" } } },
    ]);
    res.json(data);
  }

  // 10. FETCH LATEST ORDERS //
  async getUsersWithLatestOrder(req, res) {
    const data = await User.aggregate([
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "userId",
          pipeline: [{ $sort: { createdAt: -1 } }, { $limit: 1 }],
          as: "latestOrder",
        },
      },
    ]);
    res.json(data);
  }

  //SECTION 2 - GROUP //

  // 11. TOTAL REVENUE //
  async getTotalRevenue(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]);
    res.json(data);
  }

  // 12. TOTAL NO OF ORDERS  //
  async getOrderCountPerUser(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: "$userId", totalOrders: { $sum: 1 } } },
    ]);
    res.json(data);
  }

  // 13. AVERAGE ORDER VALUE  //
  async getAverageOrderValue(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: "$userId", avgValue: { $avg: "$totalAmount" } } },
    ]);
    res.json(data);
  }

  // 14. MAXIMUM ORDER AMOUNT  //
  async getMaxOrderAmount(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: null, maxAmount: { $max: "$totalAmount" } } },
    ]);
    res.json(data);
  }

  // 15. ORDERS BY STATUS ND COUNT  //
  async getOrdersCountByStatus(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    res.json(data);
  }

  // 16. CALCULATE MONTHLY REVENUE //
  async getMonthlyRevenue(req, res) {
    const data = await Order.aggregate([
      {
        $group: {
          _id: {
            month: { $month: "$createdAt" },
            year: { $year: "$createdAt" },
          },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.year": -1, "_id.month": -1 } },
    ]);
    res.json(data);
  }

  // 17. TOP 5 USERS //
  async getTopSpenders(req, res) {
    const data = await Order.aggregate([
      { $group: { _id: "$userId", totalSpent: { $sum: "$totalAmount" } } },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 },
    ]);
    res.json(data);
  }


  // 18. COUNT PRO SOLD BY CAT //
  async getProductsPerCategory(req, res) {
    const data = await Product.aggregate([
      { $group: { _id: "$category", productCount: { $sum: 1 } } }
    ]);
    res.json(data);
  }

  // 19. DUPLICATE USERS ON EMAIL //
  async getDuplicateEmails(req, res) {
    const data = await User.aggregate([
      { $group: { _id: "$email", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]);
    res.json(data);
  }

  // 20. TOTAL QUAN SOLD PRO //
  async getTotalQtyPerProduct(req, res) {
    const data = await OrderItem.aggregate([
      { $group: { _id: "$productId", totalQuantity: { $sum: "$quantity" } } }
    ]);
    res.json(data);
  }


  // SECTION : 3 - LOOKUP + GROUP //

  // 21. TOTAL USERS + ORDERS //
    async getTotalSpendingPerUser(req, res) {
    const data = await User.aggregate([
      { $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "userOrders" } },
      { $project: { name: 1, totalSpent: { $sum: "$userOrders.totalAmount" } } }
    ]);
    res.json(data);
  }


  // 22. USERS WHO SPEND 50K //
async getHighSpenders(req, res) {
    const data = await User.aggregate([
      { $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "userOrders" } },
      { $project: { name: 1, totalSpent: { $sum: "$userOrders.totalAmount" } } },
      { $match: { totalSpent: { $gt: 50000 } } }
    ]);
    res.json(data);
  }

  // 23. TOP SELLING PRO //
async getTopSellingProducts(req, res) {
    const data = await OrderItem.aggregate([
      { $group: { _id: "$productId", totalSold: { $sum: "$quantity" } } },
      { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "details" } },
      { $unwind: "$details" },
      { $sort: { totalSold: -1 } }
    ]);
    res.json(data);
  }


  // 24. AVG ORDER PER CAT  //
async getAvgValuePerCategory(req, res) {
    const data = await OrderItem.aggregate([
      { $lookup: { from: "products", localField: "productId", foreignField: "_id", as: "prod" } },
      { $unwind: "$prod" },
      { $group: { _id: "$prod.category", avgPrice: { $avg: "$price" } } }
    ]);
    res.json(data);
  }

  // 25. TOTAL REV PER USER WITH DETAILS //
async getUserRevenueDetailed(req, res) {
    const data = await User.aggregate([
      { $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "orders" } },
      { 
        $project: { 
          name: 1, email: 1, city: 1,
          revenue: { $sum: "$orders.totalAmount" },
          orderCount: { $size: "$orders" }
        } 
      }
    ]);
    res.json(data);
  }

  // 26. USERS WHO REPLACED //
async getFrequentShoppers(req, res) {
    const data = await User.aggregate([
      { $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "orders" } },
      { $match: { $expr: { $gt: [{ $size: "$orders" }, 3] } } },
      { $project: { name: 1, orderCount: { $size: "$orders" } } }
    ]);
    res.json(data);
  }

  // 27. GET DAILY REVENUE //
async getDailyRevenue(req, res) {
    const data = await Order.aggregate([
      { 
        $group: { 
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          dailyTotal: { $sum: "$totalAmount" }
        } 
      },
      { $sort: { _id: -1 } }
    ]);
    res.json(data);
  }

  // 28. JOIN ORDERS + PAYMENTS //
async getTotalPaidAmount(req, res) {
    const data = await Order.aggregate([
      { $lookup: { from: "payments", localField: "_id", foreignField: "orderId", as: "pay" } },
      { $unwind: "$pay" },
      { $match: { "pay.status": "paid" } },
      { $group: { _id: null, totalPaid: { $sum: "$pay.amount" } } }
    ]);
    res.json(data);
  }

  // 29. NEVER ORDERED //
async getNeverOrderedProducts(req, res) {
    const data = await Product.aggregate([
      { $lookup: { from: "orderitems", localField: "_id", foreignField: "productId", as: "ordered" } },
      { $match: { ordered: { $size: 0 } } }
    ]);
    res.json(data);
  }

  // 30. DASHBOARD -- USEING $facet //

  
}

module.exports = new ShopController();
