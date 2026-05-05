const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const verifyToken = require("../middleware/verifyToken");
const allowedTo = require("../middleware/allowedTo");
const { ADMIN } = require("../utils/users.role");
const { uploadAvatar } = require("../utils/cloudinary");

// Public
router.post("/register", uploadAvatar.single("avatar"), userController.register);
router.post("/login", userController.login);

// Logged in user
router.get("/me/wishlist", verifyToken, userController.getWishlist);
router.post("/me/wishlist", verifyToken, userController.addToWishlist);
router.delete("/me/wishlist/:productId", verifyToken, userController.removeFromWishlist);
router.patch("/me", verifyToken, uploadAvatar.single("avatar"), userController.updateProfile);
router.patch("/me/change-password", verifyToken, userController.changePassword);

// Admin only
router.get("/", verifyToken, allowedTo(ADMIN), userController.getAllUsers);
router.get("/:id", verifyToken, allowedTo(ADMIN), userController.getUserById);
router.patch("/:id/toggle-active", verifyToken, allowedTo(ADMIN), userController.toggleUserActive);

module.exports = router;
