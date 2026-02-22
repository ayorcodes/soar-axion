const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { nanoid } = require('nanoid');

const userSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        default: () => nanoid(),
        index: true
    },
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        index: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        required: true,
        enum: ['superadmin', 'school_admin'],
        default: 'school_admin',
        index: true
    },
    schoolId: {
        type: String,
        ref: 'School',
        index: true,
        default: null
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active',
        index: true
    },
    lastLogin: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

// Compound index for role-based queries
userSchema.index({ role: 1, schoolId: 1 });

// Hash password before saving
// Mongoose 9.x uses async/await instead of callbacks
userSchema.pre('save', async function() {
    if (!this.isModified('password')) return;
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
        throw error;
    }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get user key (for token generation)
userSchema.methods.getUserKey = function() {
    return this.id + ':' + this.email;
};

// Static method to find by username or email
userSchema.statics.findByCredentials = async function(usernameOrEmail) {
    const user = await this.findOne({
        $or: [
            { username: usernameOrEmail },
            { email: usernameOrEmail }
        ]
    });
    return user;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
