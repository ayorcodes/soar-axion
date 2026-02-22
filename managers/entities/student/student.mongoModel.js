const mongoose = require('mongoose');
const { nanoid } = require('nanoid');

const studentSchema = new mongoose.Schema({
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
    classroomId: {
        type: String,
        ref: 'Classroom',
        index: true,
        default: null
    },
    studentNumber: {
        type: String,
        unique: true, // unique: true automatically creates an index
        required: true,
        trim: true
    },
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
        default: null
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
        trim: true,
        lowercase: true
    },
    guardianName: {
        type: String,
        trim: true
    },
    guardianPhone: {
        type: String,
        trim: true
    },
    guardianEmail: {
        type: String,
        trim: true,
        lowercase: true
    },
    enrollmentDate: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'transferred', 'graduated'],
        default: 'active',
        index: true
    },
    transferHistory: [{
        fromSchool: String,
        toSchool: String,
        fromClassroom: String,
        toClassroom: String,
        date: Date,
        reason: String
    }],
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
studentSchema.index({ schoolId: 1, status: 1 });
studentSchema.index({ schoolId: 1, classroomId: 1 });
studentSchema.index({ classroomId: 1, status: 1 });
studentSchema.index({ firstName: 'text', lastName: 'text', studentNumber: 'text' }); // Text search

// Note: studentNumber already has a unique index from the field definition (unique: true)

// Virtual for full name
studentSchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Method to add transfer record
studentSchema.methods.addTransferRecord = function({ fromSchool, toSchool, fromClassroom, toClassroom, reason }) {
    this.transferHistory.push({
        fromSchool,
        toSchool,
        fromClassroom: fromClassroom || null,
        toClassroom: toClassroom || null,
        date: Date.now(),
        reason: reason || 'No reason provided'
    });
    return this;
};

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
