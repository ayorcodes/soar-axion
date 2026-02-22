const mongoose = require('mongoose');
const { nanoid } = require('nanoid');

const schoolSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        default: () => nanoid(),
        index: true
    },
    name: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    address: {
        type: String,
        trim: true
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        index: true
    },
    establishedDate: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active',
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    createdBy: {
        type: String,
        ref: 'User',
        required: true
    }
}, {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

// Compound indexes for common queries
schoolSchema.index({ status: 1, createdAt: -1 });
schoolSchema.index({ name: 'text', email: 'text' }); // Text search index

// Pre-save hook to ensure email uniqueness
schoolSchema.pre('save', async function() {
    if (this.isModified('email')) {
        const existingSchool = await mongoose.model('School').findOne({ 
            email: this.email,
            _id: { $ne: this._id }
        });
        if (existingSchool) {
            throw new Error('School with this email already exists');
        }
    }
});

const School = mongoose.model('School', schoolSchema);

module.exports = School;
