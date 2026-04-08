const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const subscriptionSchema = new Schema({
    workspaceId: {type: Schema.Types.ObjectId, ref: 'Workspace', required: true},
    plan: {type: String, required: true},
    status: {type: String, enum: ['active', 'cancelled', 'expired'], default: 'active'},
    stripeCustomerId: {type: String, required: true},
    stripeSubscriptionId: {type: String, required: true},
    stripePriceId: {type: String, required: true},
    currentPeriodStart: {type: Date, required: true},
    currentPeriodEnd: {type: Date, required: true},
    cancelAtPeriodEnd: {type: Boolean, default: false},
    trialEnd: {type: Date},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
});

subscriptionSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = Subscription;