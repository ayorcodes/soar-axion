# Seed Scripts

This directory contains database seeding scripts for initial setup.

## Seed Superadmin

Creates an initial superadmin user for the School Management System.

### Usage

**Basic (uses defaults):**
```bash
npm run seed:superadmin
```

**With custom credentials:**
```bash
node scripts/seedSuperadmin.js --username admin --email admin@school.com --password securepassword123
```

**Using environment variables:**
```bash
SUPERADMIN_USERNAME=admin SUPERADMIN_EMAIL=admin@school.com SUPERADMIN_PASSWORD=secure123 npm run seed:superadmin
```

### Default Credentials

If no arguments are provided, the script uses:
- **Username:** `admin`
- **Email:** `admin@school.com`
- **Password:** `admin123`

⚠️ **IMPORTANT:** Change the default password immediately after first login!

### What It Does

1. Connects to MongoDB (uses `MONGO_URI` from `.env`)
2. Checks if a superadmin already exists
3. Creates a new superadmin user if none exists
4. Hashes the password automatically (via Mongoose pre-save hook)
5. Sets role to `superadmin` and `schoolId` to `null`

### Example Output

```
Connecting to MongoDB...
✅ Connected to MongoDB

Creating superadmin user...
   Username: admin
   Email: admin@school.com
   Role: superadmin

✅ Superadmin user created successfully!
   ID: abc123xyz
   Username: admin
   Email: admin@school.com
   Role: superadmin

📝 You can now login with these credentials:
   POST /api/auth/login
   Body: { "usernameOrEmail": "admin", "password": "admin123" }

⚠️  IMPORTANT: Change the default password after first login!

✅ Seed script completed successfully
```

### Notes

- The script will not overwrite an existing superadmin
- Password is automatically hashed using bcrypt
- User is created with `status: 'active'`
- The script can be run multiple times safely (won't create duplicates)
