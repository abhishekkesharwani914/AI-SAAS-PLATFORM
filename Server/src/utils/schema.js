const Joi = require('joi');

const passwordPattern = /^[0-9a-zA-Z!@#$%^&*]{8,24}$/;

const userSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).optional(),
    email: Joi.string().trim().email().required(),
    password: Joi.string().min(8).max(30).pattern(passwordPattern).optional(),
    googleId: Joi.string().trim().optional(),
    role: Joi.string().valid('admin', 'agent').optional(),
    workspaceId: Joi.string().optional(),
    isActive: Joi.boolean().optional(),
    lastLoginAt: Joi.date().optional(),
    refreshTokens: Joi.array().items(Joi.string()).optional(),
    resetPasswordToken: Joi.string().allow('').optional(),
    resetPasswordTokenExpireAt: Joi.date().optional(),
    isVerified: Joi.boolean().optional(),
    verifyEmailToken: Joi.string().allow('').optional(),
    verifyEmailTokenExpireAt: Joi.date().optional(),
    createdAt: Joi.date().optional(),
    updatedAt: Joi.date().optional(),
}).options({
    abortEarly: false,
    allowUnknown: false,
});

module.exports = userSchema;