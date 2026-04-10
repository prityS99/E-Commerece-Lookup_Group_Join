
const express = require('express');
const ShopController = require('../controllers/shopController');
const router = express.Router();

router.post('/users', ShopController.createUser )
router.post('/products', ShopController.createProduct )
router.post('/orders', ShopController.createOrder)
router.get('/users/orders', ShopController.getUsersWithOrders);
router.get('/dashboard', ShopController.getDashboard)

//LOOKUP //
router.get('/userswithorders', ShopController.getUsersWithOrders)
router.get('/orderswithusers', ShopController.getOrdersWithUserDetails)
router.get('/userswithoneorder', ShopController.getUsersWithAtLeastOneOrder)
router.get('/usersneverplacedorder', ShopController.getUsersWithNoOrders)
router.get('/orderswithitems', ShopController.getOrdersWithItems)
router.get('/orderwithproductsinfo', ShopController.getOrderDetailsWithProducts)
router.get('/fullordersummary', ShopController.getFullOrderSummary)
router.get('/paymentstatus', ShopController.getOrdersWithPayments)
router.get('/paidornot', ShopController.getIncompletePayments)
router.get('/latestorders', ShopController.getUsersWithLatestOrder)

// GROUP //
router.get('/totalspending', ShopController.getTotalSpendingPerUser)
router.get('/highspenders', ShopController.getHighSpenders)
router.get('/topsellingpro', ShopController.getTopSellingProducts)
router.get('/avgorder', ShopController.getAvgValuePerCategory)
router.get('/revenuedetails', ShopController.getUserRevenueDetailed)
router.get('/userswiththreeorders', ShopController.getFrequentShoppers)
router.get('/dailyrevenue', ShopController.getDailyRevenue)
router.get('/calculateall', ShopController.getTotalPaidAmount)
router.get('/neverordered', ShopController.getNeverOrderedProducts)


module.exports = router