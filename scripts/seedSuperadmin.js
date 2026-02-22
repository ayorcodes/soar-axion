#!/usr/bin/env node

/**
 * Seed Superadmin User
 * 
 * This script creates an initial superadmin user for the School Management System.
 * Run this script once to set up the first admin account.
 * 
 * Usage:
 *   node scripts/seedSuperadmin.js
 *   node scripts/seedSuperadmin.js --username admin --email admin@school.com --password admin123
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../managers/entities/user/user.mongoModel');
const { nanoid } = require('nanoid');

// Parse command line arguments
const args = process.argv.slice(2);
const getArg = (flag) => {
    const index = args.indexOf(flag);
    return index !== -1 && args[index + 1] ? args[index + 1] : null;
};

const username = getArg('--username') || process.env.SUPERADMIN_USERNAME || 'admin';
const email = getArg('--email') || process.env.SUPERADMIN_EMAIL || 'admin@school.com';
const password = getArg('--password') || process.env.SUPERADMIN_PASSWORD || 'admin123';

async function seedSuperadmin() {
    try {
        // Connect to MongoDB
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/axion';
        console.log('Connecting to MongoDB...');
        await mongoose.connect(mongoUri);
        console.log('✅ Connected to MongoDB');

        // Check if superadmin already exists
        const existingSuperadmin = await User.findOne({ role: 'superadmin' });
        if (existingSuperadmin) {
            console.log('⚠️  Superadmin user already exists:');
            console.log(`   Username: ${existingSuperadmin.username}`);
            console.log(`   Email: ${existingSuperadmin.email}`);
            console.log(`   ID: ${existingSuperadmin.id}`);
            console.log('\n💡 To create a new superadmin, delete the existing one first or use a different email/username.');
            await mongoose.connection.close();
            process.exit(0);
        }

        // Check if username or email already exists
        const existingUser = await User.findOne({
            $or: [
                { username },
                { email }
            ]
        });

        if (existingUser) {
            console.log('❌ Error: User with this username or email already exists:');
            console.log(`   Username: ${existingUser.username}`);
            console.log(`   Email: ${existingUser.email}`);
            console.log(`   Role: ${existingUser.role}`);
            await mongoose.connection.close();
            process.exit(1);
        }

        // Create superadmin user
        console.log('\nCreating superadmin user...');
        console.log(`   Username: ${username}`);
        console.log(`   Email: ${email}`);
        console.log(`   Role: superadmin`);

        const superadmin = new User({
            id: nanoid(),
            username,
            email,
            password, // Will be hashed by mongoose pre-save hook
            role: 'superadmin',
            schoolId: null,
            status: 'active'
        });

        await superadmin.save();

        console.log('\n✅ Superadmin user created successfully!');
        console.log(`   ID: ${superadmin.id}`);
        console.log(`   Username: ${superadmin.username}`);
        console.log(`   Email: ${superadmin.email}`);
        console.log(`   Role: ${superadmin.role}`);
        console.log('\n📝 You can now login with these credentials:');
        console.log(`   POST /api/auth/login`);
        console.log(`   Body: { "usernameOrEmail": "${username}", "password": "${password}" }`);
        console.log('\n⚠️  IMPORTANT: Change the default password after first login!');

        await mongoose.connection.close();
        console.log('\n✅ Seed script completed successfully');
        process.exit(0);

    } catch (error) {
        console.error('\n❌ Error seeding superadmin:');
        console.error(error.message);
        if (error.code === 11000) {
            console.error('\n💡 Duplicate key error - user with this username or email already exists');
        }
        await mongoose.connection.close();
        process.exit(1);
    }
}

// Run the seed script
seedSuperadmin();
