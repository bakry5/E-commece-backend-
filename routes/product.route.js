const express = require("express");
const router = express.Router();
const productController = require("../controllers/product.controller");
const reviewController = require("../controllers/review.controller");
const verifyToken = require("../middleware/verifyToken");
const allowedTo = require("../middleware/allowedTo");
const { ADMIN, SELLER } = require("../utils/users.role");
const { uploadProduct } = require("../utils/cloudinary");

// Products
router.route("/")
    .get(productController.getAllProducts)
    .post(verifyToken, allowedTo(ADMIN, SELLER), uploadProduct.array("images", 5), productController.addProduct);

router.route("/:id")
    .get(productController.getSingleProduct)
    .patch(verifyToken, allowedTo(ADMIN, SELLER), productController.updateProduct)
    .delete(verifyToken, allowedTo(ADMIN, SELLER), productController.deleteProduct);

// Reviews (nested under product)
router.get("/:productId/reviews", reviewController.getProductReviews);
router.post("/:productId/reviews", verifyToken, reviewController.addReview);
router.patch("/:productId/reviews/:id", verifyToken, reviewController.updateReview);
router.delete("/:productId/reviews/:id", verifyToken, reviewController.deleteReview);

module.exports = router;
