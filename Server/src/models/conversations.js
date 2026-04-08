const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const conversationSchema = new Schema({
    workspaceId: {type: Schema.Types.ObjectId, ref: 'Workspace'},
    title: {type: String},
    status: {type: String, enum:['active', 'resolved', 'escalated', 'archived'], default: 'active'},
    customerEmail: {type: String},
    agentId: {type: Schema.Types.ObjectId, ref: 'User'},
    metadata: {
        source: {type: String}, // 'widget' | 'dashboard' | 'api'
        page: {type: String},
        userAgent: {type: String},
        ipAddress: {type: String},
    },
    tokenCount: {type: Number},
    messageCount: {type: Number},
    lastMessageAt: {type: Date},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
})

db.conversationSchema.createIndex({ workspaceId: 1, createedAt: -1 });
db.conversationSchema.createIndex({ workspaceId: 1, status: 1 });
db.conversationSchema.createIndex({ workspaceId: 1, lastMessageAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;