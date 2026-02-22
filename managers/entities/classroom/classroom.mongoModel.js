const mongoose = require('mongoose');
const { nanoid } = require('nanoid');

const classroomSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        default: () => nanoid(),
        index: true
    },
    schoolId: {
        type: String,
        required: true,
        ref: 'School',
        index: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    grade: {
        type: String,
        trim: true
    },
    capacity: {
        type: Number,
        required: true,
        min: 1,
        default: 30
    },
    currentEnrollment: {
        type: Number,
        default: 0,
        min: 0
    },
    roomNumber: {
        type: String,
        trim: true
    },
    resources: {
        desks: { type: Number, default: 0 },
        chairs: { type: Number, default: 0 },
        projectors: { type: Number, default: 0 },
        computers: { type: Number, default: 0 }
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'maintenance'],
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
classroomSchema.index({ schoolId: 1, status: 1 });
classroomSchema.index({ schoolId: 1, createdAt: -1 });
classroomSchema.index({ schoolId: 1, grade: 1 });

// Validation: currentEnrollment cannot exceed capacity
classroomSchema.pre('save', async function() {
    if (this.currentEnrollment > this.capacity) {
        throw new Error('Current enrollment cannot exceed capacity');
    }
});

// Method to check if classroom has available space
classroomSchema.methods.hasAvailableSpace = function() {
    return this.currentEnrollment < this.capacity;
};

// Method to get available spots
classroomSchema.methods.getAvailableSpots = function() {
    return Math.max(0, this.capacity - this.currentEnrollment);
};

const Classroom = mongoose.model('Classroom', classroomSchema);

module.exports = Classroom;
