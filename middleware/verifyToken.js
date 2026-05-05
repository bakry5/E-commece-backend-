const jwt = require("jsonwebtoken");
const { ERROR } = require("../utils/httpStatusText");
const AppError = require("../utils/appError");

const verifyToken = (req, res, next) => {
    const authHeader = req.headers["authorization"] || req.headers["Authorization"];

    if (!authHeader) {
        const error = new AppError("no token exist", 401, ERROR);
        return next(error);
    }

    const token = authHeader.split(" ")[1];

    try {
        const currentUser = jwt.verify(token, process.env.JWT_SECRET_KEY);
        req.currentUser = currentUser;
        next();
    } catch (err) {
        const error = new AppError("invalid token", 401, ERROR);
        return next(error);
    }
};

module.exports = verifyToken;
