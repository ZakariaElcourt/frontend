import React, { useState, useEffect } from 'react';
// import { useTranslation } from 'react-i18next';
import { FiUser, FiMail, FiPhone, FiLock } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import Profile from './Profile';
import ChangePassword from './ChangePassword';

const ClientProfile = () => {
  // const { t } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    // Récupérer les informations de l'utilisateur du localStorage
    const userString = localStorage.getItem('user');
    const userData = userString ? JSON.parse(userString) : null;
    setUser(userData);

    // Si le mot de passe est temporaire, afficher le modal
    if (userData?.needsPasswordChange) {
      setShowPasswordModal(true);
    }
  }, []);

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordData.new_password !== passwordData.confirm_password) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erreur lors du changement de mot de passe');
      }

      setSuccess('Mot de passe mis à jour avec succès');
      setShowPasswordModal(false);
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: ''
      });

      // Mettre à jour les informations utilisateur dans le localStorage
      const updatedUser = { ...user, needsPasswordChange: false };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);

      // Rediriger vers le tableau de bord client
      navigate('/client');
    } catch (error) {
      setError(error.message);
    }
  };

  if (!user) {
    return <div>Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <Profile />
      <ChangePassword />

      {/* Modal de changement de mot de passe obligatoire */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Changement de mot de passe obligatoire</h2>
            <p className="text-gray-600 mb-4">
              Pour des raisons de sécurité, vous devez changer votre mot de passe avant de continuer.
            </p>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Mot de passe actuel</label>
                <input
                  type="password"
                  name="current_password"
                  value={passwordData.current_password}
                  onChange={handlePasswordChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Nouveau mot de passe</label>
                <input
                  type="password"
                  name="new_password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  name="confirm_password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                />
              </div>
              {error && (
                <div className="text-red-600 text-sm">{error}</div>
              )}
              {success && (
                <div className="text-green-600 text-sm">{success}</div>
              )}
              <div className="flex justify-end space-x-3">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Changer le mot de passe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Informations du profil */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="space-y-4">
          <div className="flex items-center">
            <FiUser className="w-5 h-5 text-gray-400 mr-3" />
            <div>
              <p className="text-sm text-gray-500">Nom complet</p>
              <p className="font-medium">{user.first_name} {user.last_name}</p>
            </div>
          </div>
          <div className="flex items-center">
            <FiMail className="w-5 h-5 text-gray-400 mr-3" />
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center">
            <FiPhone className="w-5 h-5 text-gray-400 mr-3" />
            <div>
              <p className="text-sm text-gray-500">Téléphone</p>
              <p className="font-medium">{user.phone || 'Non renseigné'}</p>
            </div>
          </div>
        </div>

        {/* Bouton pour changer le mot de passe */}
        {!user.needsPasswordChange && (
          <div className="mt-6">
            <button
              onClick={() => setShowPasswordModal(true)}
              className="flex items-center text-blue-600 hover:text-blue-800"
            >
              <FiLock className="w-5 h-5 mr-2" />
              Changer le mot de passe
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientProfile; 