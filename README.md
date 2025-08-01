# Secure Password Manager

* Created by: Will Agbonselobho
* Powered by React, Node.js, Express, and SQLite
* Current OS support: **Windows**, **Linux**, **macOS**
* MIT License

# Appendix

1. **About Secure Password Manager**  
   * Features
2. **Installation and Set Up**  
   * Prerequisites
   * Installation
   * Usage

# About Secure Password Manager


This password manager is built using React for the frontend and Node.js/Express for the backend, with SQLite for local data storage. It's self-hosted and open-source, meaning you as the user have full control over everything. The master password for each user is used to encrypt and decrypt all user data with AES-256 encryption to provide secure storage.

## Features

* **Secure Authentication**: Master password protection with bcrypt hashing
* **AES-256 Encryption**: All passwords encrypted with military-grade encryption
* **Adding Password Entries**: Create new or add existing password entries with categories
* **Updating Password Entries**: Modify password entries with new information
* **Deleting Password Entries**: Remove unwanted password entries
* **Listing Password Entries**: Display a list of all or filtered password entries
* **Password Generation**: Generate random, complex passwords with customizable options
* **Search & Filter**: Find passwords quickly with search and category filtering
* **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
* **Web Interface**: Modern, intuitive web-based user interface
* **Security Features**: Rate limiting, CORS protection, and security headers

# Installation and Set Up

## Prerequisites

Before installing Secure Password Manager, ensure you have the following installed:

* **Node.js** (version 16 or higher)
* **npm** (comes with Node.js)
* **Git** (for cloning the repository)

### Installing Node.js

**Windows:**
* Download from [nodejs.org](https://nodejs.org/)
* Run the installer and follow the setup wizard

**Linux (Ubuntu/Debian):**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**macOS:**
```bash
brew install node
```

## Installation

1. **Clone the repository:**
```bash
git clone https://github.com/yourusername/secure-password-manager.git
cd secure-password-manager
```

2. **Install dependencies:**
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

3. **Start the application:**
```bash
# Start backend server (from backend directory)
npm run dev

# Start frontend server (from frontend directory, in a new terminal)
npm start
```

4. **Access the application:**
* Open your browser and navigate to `http://localhost:3000`
* The backend API will be running on `http://localhost:5000`


## Security Features

### Encryption
* **AES-256-CBC**: Military-grade encryption for all stored passwords
* **Zero-Knowledge**: Server never sees plain text passwords
* **Master Password**: Used as encryption key for all data
* **Secure Transmission**: All data encrypted in transit

### Authentication
* **bcrypt Hashing**: Master password hashed with 12 salt rounds
* **Session Management**: Secure session handling
* **Rate Limiting**: Protection against brute force attacks

### Data Protection
* **Local Storage**: All data stored locally on your device
* **No Cloud Sync**: Your data never leaves your control
* **Secure Headers**: Helmet.js for additional security
* **CORS Protection**: Configurable cross-origin resource sharing

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---



