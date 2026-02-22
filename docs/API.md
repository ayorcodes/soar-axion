# School Management System API Documentation

**Version:** 1.0  
**Base URL:** `http://localhost:5111/api`  
**Date:** 2026-02-19

---

## Table of Contents

1. [Authentication](#authentication)
2. [School Management](#school-management)
3. [Classroom Management](#classroom-management)
4. [Student Management](#student-management)
5. [User Management](#user-management)
6. [Error Handling](#error-handling)
7. [Rate Limiting](#rate-limiting)

---

## Authentication

All endpoints except `/api/auth/login` require authentication via JWT token in the `token` header.

### Login

**Endpoint:** `POST /api/auth/login`

**Description:** Authenticate user and receive access tokens

**Authentication:** Not required

**Request Body:**
```json
{
  "usernameOrEmail": "admin",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "user": {
      "id": "user123",
      "username": "admin",
      "email": "admin@school.com",
      "role": "superadmin",
      "schoolId": null
    },
    "longToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "shortToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**
- `400`: Validation error
- `401`: Invalid credentials
- `403`: Account inactive or suspended

---

### Refresh Token

**Endpoint:** `POST /api/auth/refreshToken`

**Description:** Refresh short token using long token

**Authentication:** Long token required (via `__longToken` middleware)

**Request Headers:**
```
token: <long_token>
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "shortToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**
- `401`: Invalid or expired token

---

### Logout

**Endpoint:** `POST /api/auth/logout`

**Description:** Logout user and invalidate session

**Authentication:** Required (short token)

**Request Headers:**
```
token: <short_token>
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

## School Management

### Create School

**Endpoint:** `POST /api/school/createSchool`

**Description:** Create a new school (Superadmin only)

**Authentication:** Required (Superadmin role)

**Request Headers:**
```
token: <superadmin_short_token>
```

**Request Body:**
```json
{
  "name": "Springfield High School",
  "email": "info@springfield.edu",
  "address": "123 Main St, Springfield",
  "phone": "+1234567890",
  "establishedDate": "1990-01-01"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "school123",
    "name": "Springfield High School",
    "email": "info@springfield.edu",
    "address": "123 Main St, Springfield",
    "phone": "+1234567890",
    "establishedDate": "1990-01-01T00:00:00.000Z",
    "status": "active",
    "createdAt": "2026-02-19T10:00:00.000Z",
    "createdBy": "user123"
  }
}
```

**Error Responses:**
- `400`: Validation error
- `403`: Unauthorized (not superadmin)
- `409`: School with this email already exists

---

### Get School

**Endpoint:** `GET /api/school/getSchool`

**Description:** Get school by ID

**Authentication:** Required

**Request Headers:**
```
token: <short_token>
```

**Query Parameters:**
- `schoolId` (required): School ID

**Example:**
```
GET /api/school/getSchool?schoolId=school123
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "school123",
    "name": "Springfield High School",
    "email": "info@springfield.edu",
    "address": "123 Main St, Springfield",
    "phone": "+1234567890",
    "establishedDate": "1990-01-01T00:00:00.000Z",
    "status": "active",
    "createdAt": "2026-02-19T10:00:00.000Z",
    "updatedAt": "2026-02-19T10:00:00.000Z",
    "createdBy": "user123"
  }
}
```

**Error Responses:**
- `400`: Invalid schoolId format
- `403`: Unauthorized (school admin accessing other school)
- `404`: School not found

---

### List Schools

**Endpoint:** `GET /api/school/listSchools`

**Description:** List all schools with pagination (Superadmin only)

**Authentication:** Required (Superadmin role)

**Request Headers:**
```
token: <superadmin_short_token>
```

**Query Parameters:**
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset (default: 0)
- `status` (optional): Filter by status ('active', 'inactive', 'suspended')

**Example:**
```
GET /api/school/listSchools?limit=10&offset=0&status=active
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "schools": [
      {
        "id": "school123",
        "name": "Springfield High School",
        "email": "info@springfield.edu",
        "status": "active",
        ...
      }
    ],
    "total": 25,
    "limit": 10,
    "offset": 0
  }
}
```

**Error Responses:**
- `403`: Unauthorized (not superadmin)

---

### Update School

**Endpoint:** `POST /api/school/updateSchool`

**Description:** Update school information

**Authentication:** Required (Superadmin or School Admin for own school)

**Request Headers:**
```
token: <short_token>
```

**Request Body:**
```json
{
  "schoolId": "school123",
  "name": "Updated School Name",
  "phone": "+1234567891",
  "status": "active"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "school123",
    "name": "Updated School Name",
    "email": "info@springfield.edu",
    "phone": "+1234567891",
    "status": "active",
    ...
  }
}
```

**Error Responses:**
- `400`: Validation error or no fields to update
- `403`: Unauthorized
- `404`: School not found
- `409`: Email already exists

---

### Delete School

**Endpoint:** `POST /api/school/deleteSchool`

**Description:** Delete a school (Superadmin only)

**Authentication:** Required (Superadmin role)

**Request Headers:**
```
token: <superadmin_short_token>
```

**Request Body:**
```json
{
  "schoolId": "school123"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "message": "School deleted successfully",
    "id": "school123"
  }
}
```

**Error Responses:**
- `400`: schoolId is required
- `403`: Unauthorized (not superadmin)
- `404`: School not found

---

## Classroom Management

### Create Classroom

**Endpoint:** `POST /api/classroom/createClassroom`

**Description:** Create a new classroom (School Admin only)

**Authentication:** Required (School Admin role)

**Request Headers:**
```
token: <school_admin_short_token>
```

**Request Body:**
```json
{
  "schoolId": "school123",
  "name": "Mathematics 101",
  "grade": "Grade 10",
  "capacity": 30,
  "roomNumber": "A-101",
  "resources": {
    "desks": 30,
    "chairs": 30,
    "projectors": 1,
    "computers": 0
  }
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "class123",
    "schoolId": "school123",
    "name": "Mathematics 101",
    "grade": "Grade 10",
    "capacity": 30,
    "currentEnrollment": 0,
    "roomNumber": "A-101",
    "resources": {...},
    "status": "active",
    "createdAt": "2026-02-19T10:00:00.000Z",
    "createdBy": "user123"
  }
}
```

**Error Responses:**
- `400`: Validation error
- `403`: Unauthorized (not school admin or wrong school)
- `404`: School not found

---

### Get Classroom

**Endpoint:** `GET /api/classroom/getClassroom`

**Description:** Get classroom by ID

**Authentication:** Required (School Admin, own school only)

**Request Headers:**
```
token: <school_admin_short_token>
```

**Query Parameters:**
- `classroomId` (required): Classroom ID

**Example:**
```
GET /api/classroom/getClassroom?classroomId=class123
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "class123",
    "schoolId": "school123",
    "name": "Mathematics 101",
    "grade": "Grade 10",
    "capacity": 30,
    "currentEnrollment": 15,
    "roomNumber": "A-101",
    "resources": {...},
    "status": "active",
    ...
  }
}
```

---

### List Classrooms

**Endpoint:** `GET /api/classroom/listClassrooms`

**Description:** List classrooms (School Admin, own school only)

**Authentication:** Required (School Admin role)

**Request Headers:**
```
token: <school_admin_short_token>
```

**Query Parameters:**
- `schoolId` (optional): School ID (defaults to admin's school)
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset (default: 0)
- `status` (optional): Filter by status
- `grade` (optional): Filter by grade

**Example:**
```
GET /api/classroom/listClassrooms?limit=10&status=active&grade=Grade 10
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "classrooms": [...],
    "total": 25,
    "limit": 10,
    "offset": 0
  }
}
```

---

### Get Classroom Capacity

**Endpoint:** `GET /api/classroom/getClassroomCapacity`

**Description:** Get classroom capacity information

**Authentication:** Required (School Admin, own school only)

**Request Headers:**
```
token: <school_admin_short_token>
```

**Query Parameters:**
- `classroomId` (required): Classroom ID

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "classroomId": "class123",
    "name": "Mathematics 101",
    "capacity": 30,
    "currentEnrollment": 15,
    "availableSpots": 15,
    "isFull": false,
    "utilizationPercent": 50,
    "status": "active"
  }
}
```

---

### Update Classroom

**Endpoint:** `POST /api/classroom/updateClassroom`

**Description:** Update classroom information

**Authentication:** Required (School Admin, own school only)

**Request Body:**
```json
{
  "classroomId": "class123",
  "capacity": 35,
  "roomNumber": "A-102",
  "status": "active"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "class123",
    "capacity": 35,
    "currentEnrollment": 15,
    ...
  }
}
```

**Error Responses:**
- `400`: Validation error or cannot reduce capacity below enrollment
- `403`: Unauthorized

---

### Delete Classroom

**Endpoint:** `POST /api/classroom/deleteClassroom`

**Description:** Delete a classroom (School Admin, own school only)

**Authentication:** Required (School Admin role)

**Request Body:**
```json
{
  "classroomId": "class123"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "message": "Classroom deleted successfully",
    "id": "class123"
  }
}
```

**Error Responses:**
- `400`: Cannot delete classroom with active students

---

## Student Management

### Create Student

**Endpoint:** `POST /api/student/createStudent`

**Description:** Create a new student (School Admin only)

**Authentication:** Required (School Admin role)

**Request Body:**
```json
{
  "schoolId": "school123",
  "studentNumber": "STU-2024-001",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "2010-05-15",
  "gender": "male",
  "address": "123 Main St",
  "phone": "+1234567890",
  "email": "john.doe@example.com",
  "guardianName": "Jane Doe",
  "guardianPhone": "+1234567891",
  "guardianEmail": "jane.doe@example.com"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "student123",
    "schoolId": "school123",
    "classroomId": null,
    "studentNumber": "STU-2024-001",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "2010-05-15T00:00:00.000Z",
    "gender": "male",
    "status": "active",
    "enrollmentDate": "2026-02-19T10:00:00.000Z",
    ...
  }
}
```

**Error Responses:**
- `400`: Validation error
- `403`: Unauthorized
- `409`: Student number already exists

---

### Get Student

**Endpoint:** `GET /api/student/getStudent`

**Description:** Get student by ID

**Authentication:** Required (School Admin, own school only)

**Query Parameters:**
- `studentId` (required): Student ID

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "student123",
    "schoolId": "school123",
    "classroomId": "class123",
    "studentNumber": "STU-2024-001",
    "firstName": "John",
    "lastName": "Doe",
    ...
  }
}
```

---

### List Students

**Endpoint:** `GET /api/student/listStudents`

**Description:** List students (School Admin, own school only)

**Authentication:** Required (School Admin role)

**Query Parameters:**
- `schoolId` (optional): School ID (defaults to admin's school)
- `classroomId` (optional): Filter by classroom
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset
- `status` (optional): Filter by status

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "students": [...],
    "total": 150,
    "limit": 50,
    "offset": 0
  }
}
```

---

### Enroll Student

**Endpoint:** `POST /api/student/enrollStudent`

**Description:** Enroll student to classroom

**Authentication:** Required (School Admin, own school only)

**Request Body:**
```json
{
  "studentId": "student123",
  "classroomId": "class123"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "message": "Student enrolled successfully",
    "student": {
      "id": "student123",
      "studentNumber": "STU-2024-001",
      "firstName": "John",
      "lastName": "Doe",
      "classroomId": "class123"
    },
    "classroom": {
      "id": "class123",
      "name": "Mathematics 101",
      "currentEnrollment": 16,
      "capacity": 30
    }
  }
}
```

**Error Responses:**
- `400`: Classroom at full capacity or validation error
- `403`: Unauthorized

---

### Transfer Student

**Endpoint:** `POST /api/student/transferStudent`

**Description:** Transfer student between schools/classrooms

**Authentication:** Required (School Admin, own school only)

**Request Body:**
```json
{
  "studentId": "student123",
  "toSchoolId": "school456",
  "toClassroomId": "class789",
  "reason": "Family relocation"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "message": "Student transferred successfully",
    "student": {
      "id": "student123",
      "schoolId": "school456",
      "classroomId": "class789",
      "status": "transferred"
    },
    "transfer": {
      "fromSchool": "school123",
      "toSchool": "school456",
      "fromClassroom": "class123",
      "toClassroom": "class789",
      "date": "2026-02-19T10:00:00.000Z",
      "reason": "Family relocation"
    }
  }
}
```

**Error Responses:**
- `400`: Target classroom at full capacity or validation error
- `403`: Unauthorized

---

### Get Student History

**Endpoint:** `GET /api/student/getStudentHistory`

**Description:** Get student transfer history

**Authentication:** Required (School Admin, own school only)

**Query Parameters:**
- `studentId` (required): Student ID

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "studentId": "student123",
    "studentNumber": "STU-2024-001",
    "firstName": "John",
    "lastName": "Doe",
    "currentSchool": "school456",
    "currentClassroom": "class789",
    "status": "transferred",
    "transferHistory": [
      {
        "fromSchool": "school123",
        "toSchool": "school456",
        "fromClassroom": "class123",
        "toClassroom": "class789",
        "date": "2026-02-19T10:00:00.000Z",
        "reason": "Family relocation"
      }
    ]
  }
}
```

---

## User Management

### Create User

**Endpoint:** `POST /api/user/createUser`

**Description:** Create a new user/admin (Superadmin only)

**Authentication:** Required (Superadmin role)

**Request Body:**
```json
{
  "username": "newadmin",
  "email": "admin@school.com",
  "password": "securepassword123",
  "role": "school_admin",
  "schoolId": "school123"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "user": {
      "id": "user123",
      "username": "newadmin",
      "email": "admin@school.com",
      "role": "school_admin",
      "schoolId": "school123",
      "status": "active"
    },
    "longToken": "..."
  }
}
```

---

### Get Profile

**Endpoint:** `GET /api/user/getProfile`

**Description:** Get authenticated user's profile

**Authentication:** Required

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "user123",
    "username": "admin",
    "email": "admin@school.com",
    "role": "superadmin",
    "schoolId": null,
    "status": "active",
    "createdAt": "2026-02-19T10:00:00.000Z",
    "lastLogin": "2026-02-19T10:00:00.000Z"
  }
}
```

---

### Update Profile

**Endpoint:** `POST /api/user/updateProfile`

**Description:** Update authenticated user's profile

**Authentication:** Required

**Request Body:**
```json
{
  "username": "updatedusername",
  "email": "newemail@school.com"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "data": {
    "id": "user123",
    "username": "updatedusername",
    "email": "newemail@school.com",
    ...
  }
}
```

---

## Error Handling

All endpoints return consistent error responses:

### Error Response Format

```json
{
  "ok": false,
  "code": 400,
  "message": "Error message",
  "errors": {
    "field": "Field-specific error message"
  }
}
```

### HTTP Status Codes

- `200`: Success
- `400`: Bad Request (validation error)
- `401`: Unauthorized (authentication required)
- `403`: Forbidden (authorization failed)
- `404`: Not Found
- `409`: Conflict (duplicate resource)
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error

### Common Error Messages

- `"Unauthorized: Only superadmin can create schools"`
- `"Unauthorized: You can only access your assigned school"`
- `"School not found"`
- `"Classroom is at full capacity"`
- `"Invalid credentials"`
- `"Rate limit exceeded"`

---

## Rate Limiting

Rate limiting is applied to all endpoints:

- **Authenticated users**: 100 requests/minute
- **Anonymous IPs**: 200 requests/minute
- **Login endpoint**: 5 attempts/minute
- **Create operations**: 20 requests/minute
- **List operations**: 60 requests/minute

Rate limit information is returned in response headers (if implemented).

---

## Authentication Flow

1. **Login**: POST `/api/auth/login` with credentials
2. **Receive Tokens**: Get `longToken` and `shortToken`
3. **Use Short Token**: Include `shortToken` in `token` header for API requests
4. **Refresh Token**: Use `longToken` to refresh `shortToken` when expired
5. **Logout**: POST `/api/auth/logout` to invalidate session

---

## Authorization

### Roles

- **superadmin**: Full system access
- **school_admin**: School-specific access only

### Access Rules

- Superadmin can access all schools
- School Admin can only access their assigned school
- School Admin cannot create/delete schools
- School Admin cannot change school status

---

**API Documentation Version:** 1.0  
**Last Updated:** 2026-02-19
