const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const bcrypt = require('bcrypt');

const workspaceSchema = new Schema({
    name: {type: String, required: true},
    ownerId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    plan: {type: String, enum: ['free', 'pro', 'enterprise'], default: 'free'},
    systemPrompt: {type: String, maxLength: 1000},
    settings: {
        maxContextMessages: {type: Number, default: 10},
        responseLanguage: {type: String, default: 'en'},
        enableStreaming: {type: Boolean, default: true},
        allowedOrigins: [{type: String}]
    },
    limits: {
        conversationsPerMonth: {type: Number, default: 50},
        tokensPerMonth: {type: Number, default: 100000},
        apiCallsPerMonth: {type: Number, default: 1000}
    },
    apiKey: {type: String, required: true, unique: true},
    isActive: {type: Boolean, default: true},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
})

workspaceSchema.pre('save', async function(next) {
    if(this.isModified('apiKey')) {
        const salt = await bcrypt.genSalt(10);
        this.apiKey = await bcrypt.hash(this.apiKey, salt);
    }
    next();
})

workspaceSchema.index({ ownerId: 1 }, { unique: true });

const Workspace = mongoose.model('Workspace', workspaceSchema);

module.exports = Workspace;
