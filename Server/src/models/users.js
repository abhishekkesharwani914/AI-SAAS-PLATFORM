const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const bcrypt = require('bcrypt');

const userSchema = new Schema({
    name: {type: String},
    email: {type: String, required: true, unique: true},
    password: {type: String},
    googleId: {type: String},
    role: {type: String, enum: ['admin', 'agent'], default: 'admin'},
    workspaceId: {type: Schema.Types.ObjectId, ref: 'Workspace'},
    isActive: {type: Boolean, default: true},
    lastLoginAt: {type: Date},
    refreshTokens: [{type: String}],
    resetPasswordToken: {type: String},
    resetPasswordTokenExpireAt: {type: Date},
    isVerified: {type: Boolean, default: false},
    verifyEmailToken: {type: String},
    verifyEmailTokenExpireAt: {type: Date},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
})

const User = mongoose.model('User', userSchema);

module.exports = User;
