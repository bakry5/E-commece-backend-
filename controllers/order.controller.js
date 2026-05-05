const asyncWrapper = require("../middleware/asyncWrapper");
const orderModel = require("../models/order.model");
const cartModel = require("../models/cart.model");
const productModel = require("../models/product.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");

// ===================== PLACE ORDER =====================
const placeOrder = asyncWrapper(async (req, res, next) => {
    const { shippingAddress, paymentMethod } = req.body;

    const cart = await cartModel.findOne({ user: req.currentUser.id }).populate("items.product");
    if (!cart || cart.items.length === 0) return next(new AppError("cart is empty", 400, FAIL));

    // Check stock for all items
    for (const item of cart.items) {
        if (item.product.stock < item.quantity) {
            return next(new AppError(`not enough stock for ${item.product.name}`, 400, FAIL));
        }
    }

    const finalPrice = cart.totalPrice - (cart.discount || 0);

    const order = new orderModel({
        user: req.currentUser.id,
        items: cart.items.map((i) => ({
            product: i.product._id,
            quantity: i.quantity,
            price: i.price,
        })),
        totalPrice: cart.totalPrice,
        discount: cart.discount || 0,
        finalPrice,
        shippingAddress,
        paymentMethod,
        promoCode: cart.promoCode || null,
    });

    await order.save();

    // Reduce stock
    for (const item of cart.items) {
        await productModel.findByIdAndUpdate(item.product._id, { $inc: { stock: -item.quantity } });
    }

    // Clear cart
    await cartModel.findByIdAndUpdate(cart._id, { items: [], totalPrice: 0, discount: 0, promoCode: null });

    res.status(201).json({ status: SUCCESS, data: { order } });
});

// ===================== GET MY ORDERS =====================
const getMyOrders = asyncWrapper(async (req, res) => {
    const orders = await orderModel
        .find({ user: req.currentUser.id })
        .populate("items.product", "name images price")
        .sort({ createdAt: -1 });

    res.status(200).json({ status: SUCCESS, data: { orders } });
});

// ===================== GET SINGLE ORDER =====================
const getSingleOrder = asyncWrapper(async (req, res, next) => {
    const order = await orderModel
        .findById(req.params.id)
        .populate("items.product", "name images price")
        .populate("user", "username email");

    if (!order) return next(new AppError("order not found", 404, FAIL));

    // User can only see his own orders
    if (req.currentUser.role === "USER" && order.user._id.toString() !== req.currentUser.id) {
        return next(new AppError("not authorized", 403, FAIL));
    }

    res.status(200).json({ status: SUCCESS, data: { order } });
});

// ===================== ADMIN: GET ALL ORDERS =====================
const getAllOrders = asyncWrapper(async (req, res) => {
    let { limit = 10, page = 1, status } = req.query;
    limit = parseInt(limit);
    page = parseInt(page);
    const skip = (page - 1) * limit;

    let filter = {};
    if (status) filter.orderStatus = status;

    const orders = await orderModel
        .find(filter)
        .populate("user", "username email")
        .populate("items.product", "name")
        .limit(limit)
        .skip(skip)
        .sort({ createdAt: -1 });

    res.status(200).json({ status: SUCCESS, data: { orders } });
});

// ===================== ADMIN: UPDATE ORDER STATUS =====================
const updateOrderStatus = asyncWrapper(async (req, res, next) => {
    const { orderStatus } = req.body;

    const updated = await orderModel.findByIdAndUpdate(
        req.params.id,
        { $set: { orderStatus } },
        { new: true }
    );
    if (!updated) return next(new AppError("order not found", 404, FAIL));

    res.status(200).json({ status: SUCCESS, data: { order: updated } });
});

// ===================== CANCEL ORDER =====================
const cancelOrder = asyncWrapper(async (req, res, next) => {
    const order = await orderModel.findById(req.params.id);
    if (!order) return next(new AppError("order not found", 404, FAIL));

    if (order.user.toString() !== req.currentUser.id) return next(new AppError("not authorized", 403, FAIL));
    if (["shipped", "delivered"].includes(order.orderStatus)) {
        return next(new AppError("cannot cancel this order", 400, FAIL));
    }

    // Restore stock
    for (const item of order.items) {
        await productModel.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }

    order.orderStatus = "cancelled";
    await order.save();

    res.status(200).json({ status: SUCCESS, data: { order } });
});

module.exports = { placeOrder, getMyOrders, getSingleOrder, getAllOrders, updateOrderStatus, cancelOrder };
