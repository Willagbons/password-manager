# Password Manager Backend

A secure Node.js backend API for managing encrypted passwords.

## Features

-  AES-256 encryption for password storage
-  Master password protection with bcrypt hashing
-  SQLite database for local storage
-  Security middleware (Helmet, CORS, Rate limiting)
-  RESTful API endpoints
-  Password generation with customizable options

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp env.example .env
```

3. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## API Endpoints

### Authentication
- `POST /api/init` - Set master password (first time only)
- `POST /api/verify` - Verify master password

### Passwords
- `GET /api/passwords` - Get all passwords (encrypted)
- `POST /api/passwords` - Add new password
- `POST /api/passwords/:id/decrypt` - Get decrypted password
- `PUT /api/passwords/:id` - Update password
- `DELETE /api/passwords/:id` - Delete password

### Utilities
- `POST /api/generate` - Generate random password
- `GET /api/health` - Health check

## Security Features

- **AES-256-CBC encryption** for all stored passwords
- **bcrypt hashing** for master password (12 salt rounds)
- **Rate limiting** (100 requests per 15 minutes)
- **Helmet.js** for security headers
- **CORS protection** with configurable origins
- **Input validation** and sanitization

## Database Schema

### Users Table
- `id` - Primary key
- `master_password_hash` - Bcrypt hash of master password
- `salt` - Random salt for additional security
- `created_at` - Timestamp

### Passwords Table
- `id` - Primary key
- `title` - Password title/name
- `username` - Associated username (optional)
- `encrypted_password` - AES-256 encrypted password
- `url` - Associated URL (optional)
- `notes` - Additional notes (optional)
- `category` - Password category
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

## Environment Variables

- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS
- `SESSION_SECRET` - Secret for sessions (if implemented) 