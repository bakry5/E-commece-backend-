const asyncWrapper = require("../middleware/asyncWrapper");
const cartModel = require("../models/cart.model");
const productModel = require("../models/product.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");

const calcTotal = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);

// ===================== GET CART =====================
const getCart = asyncWrapper(async (req, res) => {
    const cart = await cartModel.findOne({ user: req.currentUser.id }).populate("items.product", "name images price");
    if (!cart) return res.status(200).json({ status: SUCCESS, data: { cart: { items: [], totalPrice: 0 } } });
    res.status(200).json({ status: SUCCESS, data: { cart } });
});

// ===================== ADD TO CART =====================
const addToCart = asyncWrapper(async (req, res, next) => {
    const { productId, quantity = 1 } = req.body;

    const product = await productModel.findById(productId);
    if (!product) return next(new AppError("product not found", 404, FAIL));
    if (product.stock < quantity) return next(new AppError("not enough stock", 400, FAIL));

    let cart = await cartModel.findOne({ user: req.currentUser.id });

    if (!cart) {
        cart = new cartModel({ user: req.currentUser.id, items: [] });
    }

    const existingItem = cart.items.find((i) => i.product.toString() === productId);

    if (existingItem) {
        existingItem.quantity += parseInt(quantity);
    } else {
        cart.items.push({ product: productId, quantity: parseInt(quantity), price: product.price });
    }

    cart.totalPrice = calcTotal(cart.items);
    await cart.save();

    res.status(200).json({ status: SUCCESS, data: { cart } });
});

// ===================== UPDATE QUANTITY =====================
const updateCartItem = asyncWrapper(async (req, res, next) => {
    const { quantity } = req.body;
    const cart = await cartModel.findOne({ user: req.currentUser.id });
    if (!cart) return next(new AppError("cart not found", 404, FAIL));

    const item = cart.items.find((i) => i.product.toString() === req.params.productId);
    if (!item) return next(new AppError("item not in cart", 404, FAIL));

    if (quantity <= 0) {
        cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    } else {
        item.quantity = parseInt(quantity);
    }

    cart.totalPrice = calcTotal(cart.items);
    await cart.save();

    res.status(200).json({ status: SUCCESS, data: { cart } });
});

// ===================== REMOVE FROM CART =====================
const removeFromCart = asyncWrapper(async (req, res, next) => {
    const cart = await cartModel.findOne({ user: req.currentUser.id });
    if (!cart) return next(new AppError("cart not found", 404, FAIL));

    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    cart.totalPrice = calcTotal(cart.items);
    await cart.save();

    res.status(200).json({ status: SUCCESS, data: { cart } });
});

// ===================== CLEAR CART =====================
const clearCart = asyncWrapper(async (req, res) => {
    await cartModel.findOneAndUpdate(
        { user: req.currentUser.id },
        { items: [], totalPrice: 0, discount: 0, promoCode: null }
    );
    res.status(200).json({ status: SUCCESS, data: null });
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
