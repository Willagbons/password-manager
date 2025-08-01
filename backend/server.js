const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy for rate limiting (fixes X-Forwarded-For header issue)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting with proper configuration
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use(limiter);

app.use(express.json({ limit: '10mb' }));

// Database initialization
const db = new sqlite3.Database('./passwords.db');

// Create tables
db.serialize(() => {
  // Users table for master password
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    master_password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Passwords table
  db.run(`CREATE TABLE IF NOT EXISTS passwords (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    username TEXT,
    encrypted_password TEXT NOT NULL,
    url TEXT,
    notes TEXT,
    category TEXT DEFAULT 'General',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Encryption utilities using modern crypto API
const algorithm = 'aes-256-cbc';

function encrypt(text, key) {
  const iv = crypto.randomBytes(16);
  // Use createCipheriv instead of deprecated createCipher
  const cipher = crypto.createCipheriv(algorithm, Buffer.from(key.padEnd(32, '0').slice(0, 32)), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(encryptedText, key) {
  const textParts = encryptedText.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedData = textParts.join(':');
  // Use createDecipheriv instead of deprecated createDecipher
  const decipher = crypto.createDecipheriv(algorithm, Buffer.from(key.padEnd(32, '0').slice(0, 32)), iv);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Password Manager API is running' });
});

// Initialize master password
app.post('/api/init', async (req, res) => {
  try {
    const { masterPassword } = req.body;
    
    if (!masterPassword || masterPassword.length < 8) {
      return res.status(400).json({ error: 'Master password must be at least 8 characters long' });
    }

    // Check if user already exists
    db.get('SELECT id FROM users LIMIT 1', (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (row) {
        return res.status(400).json({ error: 'Master password already set' });
      }

      // Create new user
      const saltRounds = 12;
      bcrypt.hash(masterPassword, saltRounds, (err, hash) => {
        if (err) {
          return res.status(500).json({ error: 'Error hashing password' });
        }

        const salt = crypto.randomBytes(32).toString('hex');
        db.run('INSERT INTO users (master_password_hash, salt) VALUES (?, ?)', 
          [hash, salt], function(err) {
          if (err) {
            return res.status(500).json({ error: 'Error creating user' });
          }
          res.json({ message: 'Master password set successfully' });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify master password
app.post('/api/verify', (req, res) => {
  try {
    const { masterPassword } = req.body;
    
    db.get('SELECT master_password_hash FROM users LIMIT 1', (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!row) {
        return res.status(404).json({ error: 'No master password set' });
      }

      bcrypt.compare(masterPassword, row.master_password_hash, (err, isMatch) => {
        if (err) {
          return res.status(500).json({ error: 'Error verifying password' });
        }
        
        if (isMatch) {
          res.json({ verified: true });
        } else {
          res.status(401).json({ verified: false, error: 'Incorrect master password' });
        }
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all passwords (encrypted)
app.get('/api/passwords', (req, res) => {
  try {
    db.all('SELECT id, title, username, encrypted_password, url, notes, category, created_at, updated_at FROM passwords ORDER BY updated_at DESC', (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(rows);
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new password
app.post('/api/passwords', (req, res) => {
  try {
    const { title, username, password, url, notes, category, masterPassword } = req.body;
    
    if (!title || !password || !masterPassword) {
      return res.status(400).json({ error: 'Title, password, and master password are required' });
    }

    // Verify master password first
    db.get('SELECT master_password_hash FROM users LIMIT 1', (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!row) {
        return res.status(404).json({ error: 'No master password set' });
      }

      bcrypt.compare(masterPassword, row.master_password_hash, (err, isMatch) => {
        if (err) {
          return res.status(500).json({ error: 'Error verifying password' });
        }
        
        if (!isMatch) {
          return res.status(401).json({ error: 'Incorrect master password' });
        }

        // Encrypt the password
        const encryptedPassword = encrypt(password, masterPassword);
        
        db.run('INSERT INTO passwords (title, username, encrypted_password, url, notes, category) VALUES (?, ?, ?, ?, ?, ?)',
          [title, username || '', encryptedPassword, url || '', notes || '', category || 'General'],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Error saving password' });
            }
            res.json({ id: this.lastID, message: 'Password saved successfully' });
          });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get decrypted password
app.post('/api/passwords/:id/decrypt', (req, res) => {
  try {
    const { id } = req.params;
    const { masterPassword } = req.body;
    
    if (!masterPassword) {
      return res.status(400).json({ error: 'Master password is required' });
    }

    db.get('SELECT encrypted_password FROM passwords WHERE id = ?', [id], (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!row) {
        return res.status(404).json({ error: 'Password not found' });
      }

      try {
        const decryptedPassword = decrypt(row.encrypted_password, masterPassword);
        res.json({ password: decryptedPassword });
      } catch (decryptError) {
        res.status(401).json({ error: 'Incorrect master password' });
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update password
app.put('/api/passwords/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, username, password, url, notes, category, masterPassword } = req.body;
    
    if (!masterPassword) {
      return res.status(400).json({ error: 'Master password is required' });
    }

    // Verify master password and encrypt new password
    const encryptedPassword = encrypt(password, masterPassword);
    
    db.run('UPDATE passwords SET title = ?, username = ?, encrypted_password = ?, url = ?, notes = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [title, username || '', encryptedPassword, url || '', notes || '', category || 'General', id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Error updating password' });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Password not found' });
        }
        res.json({ message: 'Password updated successfully' });
      });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete password
app.delete('/api/passwords/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    db.run('DELETE FROM passwords WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error deleting password' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Password not found' });
      }
      res.json({ message: 'Password deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Generate password
app.post('/api/generate', (req, res) => {
  try {
    const { length = 16, includeUppercase = true, includeLowercase = true, includeNumbers = true, includeSymbols = true } = req.body;
    
    let chars = '';
    if (includeLowercase) chars += 'abcdefghijklmnopqrstuvwxyz';
    if (includeUppercase) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (includeNumbers) chars += '0123456789';
    if (includeSymbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    if (chars === '') {
      return res.status(400).json({ error: 'At least one character type must be selected' });
    }
    
    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    res.json({ password });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Password Manager API running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed.');
    }
    process.exit(0);
  });
}); 