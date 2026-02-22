# Database Schema Documentation

**Project:** School Management System  
**Database:** MongoDB  
**Date:** 2026-02-19

---

## Overview

The School Management System uses MongoDB for persistent data storage. All collections follow a consistent pattern with `id` (nanoid), timestamps, and createdBy fields.

---

## Entity Relationship Diagram

```
┌─────────────┐
│    Users    │
│             │
│ - id        │
│ - role      │◄────┐
│ - schoolId  │     │
└─────────────┘     │
                     │
┌─────────────┐     │
│   Schools   │     │
│             │     │
│ - id        │     │
│ - name      │     │
│ - email     │     │
│ - status    │     │
└─────────────┘     │
      │             │
      │ 1:N         │
      │             │
      ▼             │
┌─────────────┐     │
│ Classrooms  │     │
│             │     │
│ - id        │     │
│ - schoolId  │─────┘
│ - capacity  │
│ - enrollment│
└─────────────┘
      │
      │ 1:N
      │
      ▼
┌─────────────┐
│  Students   │
│             │
│ - id        │
│ - schoolId  │
│ - classroomId│
│ - studentNumber│
└─────────────┘
```

---

## Collections

### 1. users

**Purpose:** Store user accounts (superadmins and school administrators)

**Schema:**
```javascript
{
    _id: ObjectId,
    id: String (unique, indexed),
    username: String (unique, required, indexed),
    email: String (unique, required, indexed),
    password: String (hashed, required),
    role: String (required, indexed, enum: ['superadmin', 'school_admin']),
    schoolId: String (indexed, ref: 'School', nullable),
    status: String (indexed, enum: ['active', 'inactive', 'suspended'], default: 'active'),
    lastLogin: Date,
    createdAt: Date (indexed),
    updatedAt: Date,
}
```

**Indexes:**
- `id`: Unique index
- `username`: Unique index
- `email`: Unique index
- `role`: Index
- `schoolId`: Index
- `status`: Index
- `{role: 1, schoolId: 1}`: Compound index

**Relationships:**
- `schoolId` → `schools.id` (optional, null for superadmin)

**Example Document:**
```json
{
    "_id": ObjectId("..."),
    "id": "user123",
    "username": "admin",
    "email": "admin@school.com",
    "password": "$2b$10$...",
    "role": "superadmin",
    "schoolId": null,
    "status": "active",
    "lastLogin": ISODate("2026-02-19T10:00:00Z"),
    "createdAt": ISODate("2026-02-19T10:00:00Z"),
    "updatedAt": ISODate("2026-02-19T10:00:00Z")
}
```

---

### 2. schools

**Purpose:** Store school information

**Schema:**
```javascript
{
    _id: ObjectId,
    id: String (unique, indexed),
    name: String (required, indexed),
    email: String (required, unique, indexed),
    address: String,
    phone: String,
    establishedDate: Date,
    status: String (indexed, enum: ['active', 'inactive', 'suspended'], default: 'active'),
    createdAt: Date (indexed),
    updatedAt: Date,
    createdBy: String (required, ref: 'User'),
}
```

**Indexes:**
- `id`: Unique index
- `name`: Index (text search)
- `email`: Unique index
- `status`: Index
- `createdAt`: Index
- `{status: 1, createdAt: -1}`: Compound index
- `{name: 'text', email: 'text'}`: Text search index

**Relationships:**
- `createdBy` → `users.id`

**Example Document:**
```json
{
    "_id": ObjectId("..."),
    "id": "school123",
    "name": "Springfield High School",
    "email": "info@springfield.edu",
    "address": "123 Main St, Springfield",
    "phone": "+1234567890",
    "establishedDate": ISODate("1990-01-01T00:00:00Z"),
    "status": "active",
    "createdAt": ISODate("2026-02-19T10:00:00Z"),
    "updatedAt": ISODate("2026-02-19T10:00:00Z"),
    "createdBy": "user123"
}
```

---

### 3. classrooms

**Purpose:** Store classroom information and capacity

**Schema:**
```javascript
{
    _id: ObjectId,
    id: String (unique, indexed),
    schoolId: String (required, indexed, ref: 'School'),
    name: String (required),
    grade: String,
    capacity: Number (required, min: 1, default: 30),
    currentEnrollment: Number (default: 0, min: 0),
    roomNumber: String,
    resources: {
        desks: Number (default: 0),
        chairs: Number (default: 0),
        projectors: Number (default: 0),
        computers: Number (default: 0)
    },
    status: String (indexed, enum: ['active', 'inactive', 'maintenance'], default: 'active'),
    createdAt: Date (indexed),
    updatedAt: Date,
    createdBy: String (required, ref: 'User'),
}
```

**Indexes:**
- `id`: Unique index
- `schoolId`: Index
- `status`: Index
- `createdAt`: Index
- `{schoolId: 1, status: 1}`: Compound index
- `{schoolId: 1, createdAt: -1}`: Compound index
- `{schoolId: 1, grade: 1}`: Compound index

**Relationships:**
- `schoolId` → `schools.id`
- `createdBy` → `users.id`

**Constraints:**
- `currentEnrollment` cannot exceed `capacity` (enforced by pre-save hook)

**Example Document:**
```json
{
    "_id": ObjectId("..."),
    "id": "class123",
    "schoolId": "school123",
    "name": "Mathematics 101",
    "grade": "Grade 10",
    "capacity": 30,
    "currentEnrollment": 15,
    "roomNumber": "A-101",
    "resources": {
        "desks": 30,
        "chairs": 30,
        "projectors": 1,
        "computers": 0
    },
    "status": "active",
    "createdAt": ISODate("2026-02-19T10:00:00Z"),
    "updatedAt": ISODate("2026-02-19T10:00:00Z"),
    "createdBy": "user123"
}
```

---

### 4. students

**Purpose:** Store student information and enrollment

**Schema:**
```javascript
{
    _id: ObjectId,
    id: String (unique, indexed),
    schoolId: String (required, indexed, ref: 'School'),
    classroomId: String (indexed, ref: 'Classroom', nullable),
    studentNumber: String (unique, required, indexed),
    firstName: String (required),
    lastName: String (required),
    dateOfBirth: Date (required),
    gender: String (enum: ['male', 'female', 'other']),
    address: String,
    phone: String,
    email: String,
    guardianName: String,
    guardianPhone: String,
    guardianEmail: String,
    enrollmentDate: Date (default: Date.now),
    status: String (indexed, enum: ['active', 'inactive', 'transferred', 'graduated'], default: 'active'),
    transferHistory: [{
        fromSchool: String,
        toSchool: String,
        fromClassroom: String,
        toClassroom: String,
        date: Date,
        reason: String
    }],
    createdAt: Date (indexed),
    updatedAt: Date,
    createdBy: String (required, ref: 'User'),
}
```

**Indexes:**
- `id`: Unique index
- `studentNumber`: Unique index
- `schoolId`: Index
- `classroomId`: Index
- `status`: Index
- `createdAt`: Index
- `{schoolId: 1, status: 1}`: Compound index
- `{schoolId: 1, classroomId: 1}`: Compound index
- `{classroomId: 1, status: 1}`: Compound index
- `{firstName: 'text', lastName: 'text', studentNumber: 'text'}`: Text search index

**Relationships:**
- `schoolId` → `schools.id`
- `classroomId` → `classrooms.id` (nullable)
- `createdBy` → `users.id`

**Example Document:**
```json
{
    "_id": ObjectId("..."),
    "id": "student123",
    "schoolId": "school123",
    "classroomId": "class123",
    "studentNumber": "STU-2024-001",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": ISODate("2010-05-15T00:00:00Z"),
    "gender": "male",
    "address": "123 Main St",
    "phone": "+1234567890",
    "email": "john.doe@example.com",
    "guardianName": "Jane Doe",
    "guardianPhone": "+1234567891",
    "guardianEmail": "jane.doe@example.com",
    "enrollmentDate": ISODate("2026-02-19T10:00:00Z"),
    "status": "active",
    "transferHistory": [],
    "createdAt": ISODate("2026-02-19T10:00:00Z"),
    "updatedAt": ISODate("2026-02-19T10:00:00Z"),
    "createdBy": "user123"
}
```

---

## Relationships Summary

### One-to-Many Relationships

1. **School → Classrooms**
   - One school has many classrooms
   - Foreign key: `classrooms.schoolId` → `schools.id`

2. **School → Students**
   - One school has many students
   - Foreign key: `students.schoolId` → `schools.id`

3. **Classroom → Students**
   - One classroom has many students
   - Foreign key: `students.classroomId` → `classrooms.id`

4. **User → Schools** (created)
   - One user can create many schools
   - Foreign key: `schools.createdBy` → `users.id`

5. **User → Classrooms** (created)
   - One user can create many classrooms
   - Foreign key: `classrooms.createdBy` → `users.id`

6. **User → Students** (created)
   - One user can create many students
   - Foreign key: `students.createdBy` → `users.id`

### Many-to-One Relationships

1. **School Admin → School**
   - Many school admins belong to one school
   - Foreign key: `users.schoolId` → `schools.id` (nullable for superadmin)

---

## Data Integrity Rules

### Referential Integrity

1. **School Deletion**: Should check for classrooms and students before deletion
2. **Classroom Deletion**: Should check for students before deletion
3. **User Deletion**: Should handle orphaned records (schools, classrooms, students)

### Business Rules

1. **Enrollment**: `currentEnrollment` cannot exceed `capacity`
2. **Student Assignment**: Student's `schoolId` must match classroom's `schoolId`
3. **User Assignment**: School admin's `schoolId` must reference existing school
4. **Status Transitions**: Status changes should be validated

---

## Indexing Strategy

### Primary Indexes
- All `id` fields: Unique indexes for fast lookups
- All `_id` fields: MongoDB default unique index

### Secondary Indexes
- Foreign keys: Indexed for join performance
- Status fields: Indexed for filtering
- Timestamps: Indexed for sorting

### Compound Indexes
- `{schoolId: 1, status: 1}`: For filtering schools by status
- `{schoolId: 1, classroomId: 1}`: For finding students in school/classroom
- `{role: 1, schoolId: 1}`: For finding users by role and school

### Text Search Indexes
- School names and emails
- Student names and numbers

---

## Data Types

### String Types
- IDs: nanoid (21 characters)
- Emails: Validated email format
- Phone: String with validation
- Names: String with length limits

### Number Types
- Capacity: Integer, min: 1, max: 1000
- Enrollment: Integer, min: 0
- Resources: Integer fields

### Date Types
- All dates stored as MongoDB Date objects
- ISO 8601 format in JSON responses

### Enum Types
- Status fields: Predefined string values
- Gender: ['male', 'female', 'other']
- Roles: ['superadmin', 'school_admin']

---

## Caching Strategy

### Cache Keys Pattern

- `school:{schoolId}` - School data (TTL: 1 hour)
- `classroom:{classroomId}` - Classroom data (TTL: 30 minutes)
- `student:{studentId}` - Student data (TTL: 15 minutes)
- `user:{userId}` - User data (TTL: 1 hour)
- `school:{schoolId}:classrooms` - Classroom list (TTL: 5 minutes)
- `school:{schoolId}:students` - Student list (TTL: 5 minutes)
- `session:{sessionId}` - Session data (TTL: varies)

### Cache Invalidation

- On update: Cache updated
- On delete: Cache removed
- On create: Cache set
- TTL expiration: Automatic

---

## Migration Notes

### Initial Setup

1. Create indexes after collection creation
2. Set up unique constraints
3. Create initial superadmin user (manual or script)

### Future Migrations

- Add new fields with default values
- Create new indexes without downtime
- Migrate data if schema changes

---

## Performance Considerations

### Query Optimization

- Use indexes for all WHERE clauses
- Use compound indexes for common query patterns
- Limit result sets with pagination
- Use projection to return only needed fields

### Index Maintenance

- Monitor index usage
- Remove unused indexes
- Add indexes for slow queries
- Consider partial indexes for filtered queries

---

**Schema Documentation Version:** 1.0  
**Last Updated:** 2026-02-19
