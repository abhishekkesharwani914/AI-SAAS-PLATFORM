const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const usageStatsSchema = new Schema({
    workspaceId: {type: Schema.Types.ObjectId, ref: 'Workspace', required: true},
    date: {type: Date, default: Date.now},
    conversations: {type: Number, default: 0},
    messages: {type: Number, default: 0},
    uniqueUsers: {type: Number, default: 0},
    apiCalls: {type: Number, default: 0},
    tokensUsed: {type: Number, default: 0},
    cacheHits: {type: Number, default: 0},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
});

usageStatsSchema.index({ workspaceId: 1, date: -1 });
usageStatsSchema.index({ workspaceId: 1, date: 1 }, { unique: true });

const UsageStats = mongoose.model('UsageStats', usageStatsSchema);
module.exports = UsageStats;
