const asyncWrapper = require("../middleware/asyncWrapper");
const reviewModel = require("../models/review.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");

const getProductReviews = asyncWrapper(async (req, res) => {
    const reviews = await reviewModel
        .find({ product: req.params.productId })
        .populate("user", "username avatar");
    res.status(200).json({ status: SUCCESS, data: { reviews } });
});

const addReview = asyncWrapper(async (req, res, next) => {
    const existing = await reviewModel.findOne({ user: req.currentUser.id, product: req.params.productId });
    if (existing) return next(new AppError("you already reviewed this product", 400, FAIL));

    const review = new reviewModel({
        user: req.currentUser.id,
        product: req.params.productId,
        rating: req.body.rating,
        comment: req.body.comment,
    });
    await review.save();

    res.status(201).json({ status: SUCCESS, data: { review } });
});

const updateReview = asyncWrapper(async (req, res, next) => {
    const review = await reviewModel.findById(req.params.id);
    if (!review) return next(new AppError("review not found", 404, FAIL));
    if (review.user.toString() !== req.currentUser.id) return next(new AppError("not authorized", 403, FAIL));

    review.rating = req.body.rating || review.rating;
    review.comment = req.body.comment || review.comment;
    await review.save();

    res.status(200).json({ status: SUCCESS, data: { review } });
});

const deleteReview = asyncWrapper(async (req, res, next) => {
    const review = await reviewModel.findById(req.params.id);
    if (!review) return next(new AppError("review not found", 404, FAIL));

    const isOwner = review.user.toString() === req.currentUser.id;
    const isAdmin = req.currentUser.role === "ADMIN";
    if (!isOwner && !isAdmin) return next(new AppError("not authorized", 403, FAIL));

    await reviewModel.findByIdAndDelete(req.params.id);
    res.status(200).json({ status: SUCCESS, data: null });
});

module.exports = { getProductReviews, addReview, updateReview, deleteReview };
