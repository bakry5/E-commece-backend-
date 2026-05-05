const AppError = require("../utils/appError");
const { ERROR } = require("../utils/httpStatusText");

module.exports = (...allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.currentUser.role)) {
            const error = new AppError("you are not allowed to access this route", 403, ERROR);
            return next(error);
        }
        next();
    };
};
