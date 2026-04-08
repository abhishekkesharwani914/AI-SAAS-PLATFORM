const userSchema = require('../utils/schema.js');
const AppError = require('../utils/appError.js');

const validateUser = (req, res, next) => {
    const { error, value } = userSchema.validate(req.body);

    if (error) {
        console.log(error, value);
        throw new AppError(400, `Validation error : ${error.details.map((detail) => detail.message)}`);
    }

    req.body = value;
    next();
};

module.exports = validateUser;