const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const messageSchema = new Schema({
    conversationId: {type: Schema.Types.ObjectId, ref: 'Conversation'},
    workspaceId: {type: Schema.Types.ObjectId, ref: 'Workspace'},
    role: {type: String, enum: ['user', 'assistant', 'system'], default: 'user'},
    content: {type: String},
    tokenCount: {type: Number, default: 0},
    cached: {type: Boolean, default: true},
    model: {type: String},
    metaData: {
        latencyMs: {type: Number},
        finishReason: {type: String},  // 'stop', 'length', 'error', etc.
    },
    createdAt: {type: Date, default: Date.now}
})

db.messagesSchema.createIndex({ conversationId: 1, createdAt: 1 }); // Index for efficient retrieval of messages in a conversation
db.messagesSchema.createIndex({ workspaceId: 1, createdAt: -1 }); // Index for efficient retrieval of messages in a workspace

const Message = mongoose.model('Message', 'messageSchema');

module.exports = Message;