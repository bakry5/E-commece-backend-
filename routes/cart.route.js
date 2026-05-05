const express = require("express");
const router = express.Router();
const cartController = require("../controllers/cart.controller");
const verifyToken = require("../middleware/verifyToken");

router.use(verifyToken); // All cart routes require login

router.route("/")
    .get(cartController.getCart)
    .post(cartController.addToCart)
    .delete(cartController.clearCart);

router.route("/:productId")
    .patch(cartController.updateCartItem)
    .delete(cartController.removeFromCart);

module.exports = router;
