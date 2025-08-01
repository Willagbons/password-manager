import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { passwordAPI } from '../utils/api';
import { 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  EyeOff, 
  Copy, 
  Edit, 
  Trash2, 
  LogOut,
  Key,
  Settings
} from 'lucide-react';
import toast from 'react-hot-toast';
import AddPasswordModal from '../components/AddPasswordModal';
import EditPasswordModal from '../components/EditPasswordModal';

function Dashboard() {
  const { logout, masterPassword } = useAuth();
  const [passwords, setPasswords] = useState([]);
  const [filteredPasswords, setFilteredPasswords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPassword, setEditingPassword] = useState(null);
  const [revealedPasswords, setRevealedPasswords] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPasswords();
  }, []);

  useEffect(() => {
    filterPasswords();
  }, [passwords, searchTerm, selectedCategory]);

  const fetchPasswords = async () => {
    try {
      const response = await passwordAPI.getPasswords();
      setPasswords(response.data);
    } catch (error) {
      toast.error('Failed to load passwords');
    } finally {
      setIsLoading(false);
    }
  };

  const filterPasswords = () => {
    let filtered = passwords;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(password =>
        password.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        password.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        password.url?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(password => password.category === selectedCategory);
    }

    setFilteredPasswords(filtered);
  };

  const handleAddPassword = async (passwordData) => {
    try {
      const response = await passwordAPI.addPassword({
        ...passwordData,
        masterPassword
      });
      
      if (response.status === 200) {
        toast.success('Password added successfully');
        setShowAddModal(false);
        fetchPasswords();
      }
    } catch (error) {
      toast.error('Failed to add password');
    }
  };

  const handleEditPassword = async (passwordData) => {
    try {
      const response = await passwordAPI.updatePassword(editingPassword.id, {
        ...passwordData,
        masterPassword
      });
      
      if (response.status === 200) {
        toast.success('Password updated successfully');
        setShowEditModal(false);
        setEditingPassword(null);
        fetchPasswords();
      }
    } catch (error) {
      toast.error('Failed to update password');
    }
  };

  const handleDeletePassword = async (id) => {
    if (window.confirm('Are you sure you want to delete this password?')) {
      try {
        await passwordAPI.deletePassword(id);
        toast.success('Password deleted successfully');
        fetchPasswords();
      } catch (error) {
        toast.error('Failed to delete password');
      }
    }
  };

  const togglePasswordVisibility = (id) => {
    const newRevealed = new Set(revealedPasswords);
    if (newRevealed.has(id)) {
      newRevealed.delete(id);
    } else {
      newRevealed.add(id);
    }
    setRevealedPasswords(newRevealed);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const getDecryptedPassword = async (id) => {
    try {
      const response = await passwordAPI.getDecryptedPassword(id, masterPassword);
      return response.data.password;
    } catch (error) {
      toast.error('Failed to decrypt password');
      return null;
    }
  };

  const categories = ['All', ...new Set(passwords.map(p => p.category))];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Key className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Password Manager</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/generator"
                className="btn-secondary flex items-center"
              >
                <Plus className="h-4 w-4 mr-2" />
                Generator
              </Link>
              <button
                onClick={logout}
                className="btn-secondary flex items-center"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filter */}
        <div className="mb-8 flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search passwords..."
              className="input-field pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <select
              className="input-field"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Password
          </button>
        </div>

        {/* Passwords Grid */}
        {filteredPasswords.length === 0 ? (
          <div className="text-center py-12">
            <Key className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {passwords.length === 0 ? 'No passwords yet' : 'No passwords found'}
            </h3>
            <p className="text-gray-500 mb-4">
              {passwords.length === 0 
                ? 'Get started by adding your first password'
                : 'Try adjusting your search or filter criteria'
              }
            </p>
            {passwords.length === 0 && (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
              >
                Add Your First Password
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPasswords.map((password) => (
              <PasswordCard
                key={password.id}
                password={password}
                isRevealed={revealedPasswords.has(password.id)}
                onToggleVisibility={() => togglePasswordVisibility(password.id)}
                onCopy={copyToClipboard}
                onEdit={() => {
                  setEditingPassword(password);
                  setShowEditModal(true);
                }}
                onDelete={() => handleDeletePassword(password.id)}
                getDecryptedPassword={() => getDecryptedPassword(password.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modals */}
      {showAddModal && (
        <AddPasswordModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddPassword}
        />
      )}

      {showEditModal && editingPassword && (
        <EditPasswordModal
          password={editingPassword}
          onClose={() => {
            setShowEditModal(false);
            setEditingPassword(null);
          }}
          onEdit={handleEditPassword}
        />
      )}
    </div>
  );
}

// Password Card Component
function PasswordCard({ 
  password, 
  isRevealed, 
  onToggleVisibility, 
  onCopy, 
  onEdit, 
  onDelete,
  getDecryptedPassword 
}) {
  const [decryptedPassword, setDecryptedPassword] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleReveal = async () => {
    if (!decryptedPassword && !isRevealed) {
      setIsLoading(true);
      const pwd = await getDecryptedPassword();
      setDecryptedPassword(pwd);
      setIsLoading(false);
    }
    onToggleVisibility();
  };

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 truncate">{password.title}</h3>
          {password.username && (
            <p className="text-sm text-gray-600 truncate">{password.username}</p>
          )}
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={handleReveal}
            className="p-1 text-gray-400 hover:text-gray-600"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
            ) : isRevealed ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={() => onCopy(isRevealed ? decryptedPassword : '••••••••')}
            className="p-1 text-gray-400 hover:text-gray-600"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1 text-gray-400 hover:text-blue-600"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-1 text-gray-400 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Password:</span>
          <span className="text-sm font-mono">
            {isRevealed ? decryptedPassword : '••••••••'}
          </span>
        </div>
        
        {password.url && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">URL:</span>
            <a
              href={password.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:text-blue-800 truncate max-w-32"
            >
              {password.url}
            </a>
          </div>
        )}

        {password.category && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Category:</span>
            <span className="text-sm text-gray-600">{password.category}</span>
          </div>
        )}
      </div>

      {password.notes && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-600 line-clamp-2">{password.notes}</p>
        </div>
      )}
    </div>
  );
}

export default Dashboard; 