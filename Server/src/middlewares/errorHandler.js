const errorHandler = (err, req, res, next) => {
    const error = err || {};

    error.statusCode = error.statusCode || 500;
    error.status = error.status || 'error';

    res.status(error.statusCode).json({
        success: false,
        status: error.status,
        message: error.message || 'Something went wrong',
    });
};

module.exports = errorHandler;
