const asyncWrapper = require("../middleware/asyncWrapper");
const productModel = require("../models/product.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");

// ===================== GET ALL PRODUCTS =====================
const getAllProducts = asyncWrapper(async (req, res) => {
    let { limit = 10, page = 1, search, category, minPrice, maxPrice, sort } = req.query;
    limit = parseInt(limit);
    page = parseInt(page);
    const skip = (page - 1) * limit;

    // Build filter
    let filter = { isActive: true };
    if (search) filter.name = { $regex: search, $options: "i" };
    if (category) filter.category = category;
    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = parseFloat(minPrice);
        if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    // Build sort
    let sortOption = {};
    if (sort === "price_asc") sortOption.price = 1;
    else if (sort === "price_desc") sortOption.price = -1;
    else if (sort === "rating") sortOption.ratingsAverage = -1;
    else sortOption.createdAt = -1;

    const total = await productModel.countDocuments(filter);
    const products = await productModel
        .find(filter, { __v: 0 })
        .populate("category", "name")
        .populate("seller", "username email")
        .limit(limit)
        .skip(skip)
        .sort(sortOption);

    res.status(200).json({ status: SUCCESS, data: { total, page, products } });
});

// ===================== GET SINGLE PRODUCT =====================
const getSingleProduct = asyncWrapper(async (req, res, next) => {
    const product = await productModel
        .findById(req.params.id, { __v: 0 })
        .populate("category", "name")
        .populate("seller", "username email");

    if (!product) return next(new AppError("product not found", 404, FAIL));
    res.status(200).json({ status: SUCCESS, data: { product } });
});

// ===================== ADD PRODUCT =====================
const addProduct = asyncWrapper(async (req, res, next) => {
    const images = req.files ? req.files.map((f) => f.path) : [];

    const newProduct = new productModel({
        ...req.body,
        seller: req.currentUser.id,
        images,
    });
    await newProduct.save();
    res.status(201).json({ status: SUCCESS, data: { product: newProduct } });
});

// ===================== UPDATE PRODUCT =====================
const updateProduct = asyncWrapper(async (req, res, next) => {
    const product = await productModel.findById(req.params.id);
    if (!product) return next(new AppError("product not found", 404, FAIL));

    // Seller can only update his own products
    if (req.currentUser.role === "SELLER" && product.seller.toString() !== req.currentUser.id) {
        return next(new AppError("not authorized to update this product", 403, FAIL));
    }

    const updated = await productModel.findByIdAndUpdate(
        req.params.id,
        { $set: { ...req.body } },
        { new: true }
    );
    res.status(200).json({ status: SUCCESS, data: { product: updated } });
});

// ===================== DELETE PRODUCT =====================
const deleteProduct = asyncWrapper(async (req, res, next) => {
    const product = await productModel.findById(req.params.id);
    if (!product) return next(new AppError("product not found", 404, FAIL));

    if (req.currentUser.role === "SELLER" && product.seller.toString() !== req.currentUser.id) {
        return next(new AppError("not authorized to delete this product", 403, FAIL));
    }

    await productModel.findByIdAndDelete(req.params.id);
    res.status(200).json({ status: SUCCESS, data: null });
});

module.exports = { getAllProducts, getSingleProduct, addProduct, updateProduct, deleteProduct };
