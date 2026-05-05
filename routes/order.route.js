const express = require("express");
const router = express.Router();
const orderController = require("../controllers/order.controller");
const verifyToken = require("../middleware/verifyToken");
const allowedTo = require("../middleware/allowedTo");
const { ADMIN } = require("../utils/users.role");

router.use(verifyToken); // All order routes require login

router.post("/", orderController.placeOrder);
router.get("/my-orders", orderController.getMyOrders);
router.get("/", allowedTo(ADMIN), orderController.getAllOrders);
router.get("/:id", orderController.getSingleOrder);
router.patch("/:id/cancel", orderController.cancelOrder);
router.patch("/:id/status", allowedTo(ADMIN), orderController.updateOrderStatus);

module.exports = router;
