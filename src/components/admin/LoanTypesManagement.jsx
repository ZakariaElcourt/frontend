import React, { useState, useEffect, useCallback } from 'react';
import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiToggleLeft, 
  FiToggleRight, 
  FiDollarSign,
  FiCalendar
} from 'react-icons/fi';

const LoanTypesManagement = () => {
  const [loanTypes, setLoanTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [currentLoanType, setCurrentLoanType] = useState(null);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    min_amount: '',
    max_amount: '',
    annual_rate: '',
    is_active: true,
    min_income: '',
    required_documents: '',
    min_duration: '',
    max_duration: ''
  });

  // Récupérer tous les types de prêt
  const fetchLoanTypes = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      
      // Correction de l'URL - en ajoutant le préfixe /credit si nécessaire pour correspondre à la configuration d'Apache
      const url = window.location.hostname === 'localhost' && window.location.port === '3000' 
        ? '/api/admin/loan-types' 
        : '/credit/api/admin/loan-types';
        
      console.log('Fetching loan types from:', url);
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Réponse API d\'erreur:', errorText);
        throw new Error(`Erreur ${response.status}: ${errorText || response.statusText}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Réponse non-JSON:', text);
        throw new Error('La réponse du serveur n\'est pas au format JSON');
      }

      const data = await response.json();
      console.log('Loan types data:', data);
      
      if (data.success) {
        setLoanTypes(data.data || []);
      } else {
        throw new Error(data.message || 'Erreur serveur');
      }
    } catch (error) {
      console.error('Erreur complète:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLoanTypes();
  }, [fetchLoanTypes]);

  // Ouvrir le modal pour ajouter/modifier un type de prêt
  const openModal = (loanType = null) => {
    if (loanType) {
      // Mode modification
      setFormData({
        name: loanType.name,
        description: loanType.description || '',
        min_amount: loanType.min_amount,
        max_amount: loanType.max_amount,
        annual_rate: loanType.annual_rate,
        is_active: loanType.is_active === 1 || loanType.is_active === true,
        min_income: loanType.min_income || 0,
        required_documents: loanType.required_documents || '',
        min_duration: loanType.min_duration || 1,
        max_duration: loanType.max_duration || 120
      });
      setCurrentLoanType(loanType);
    } else {
      // Mode ajout
      setFormData({
        name: '',
        description: '',
        min_amount: '',
        max_amount: '',
        annual_rate: '',
        is_active: true,
        min_income: '',
        required_documents: '',
        min_duration: '',
        max_duration: ''
      });
      setCurrentLoanType(null);
    }
    setShowModal(true);
  };

  // Gérer les changements dans le formulaire
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  // Soumettre le formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      
      // Correction de l'URL
      const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000'
        ? '/api/admin/loan-types'
        : '/credit/api/admin/loan-types';
      
      const url = currentLoanType 
        ? `${baseUrl}/${currentLoanType.id}`
        : baseUrl;
      
      const method = currentLoanType ? 'PUT' : 'POST';
      
      console.log(`Sending ${method} request to:`, url);
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Réponse API d\'erreur:', errorText);
        throw new Error(`Erreur ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setShowModal(false);
        fetchLoanTypes(); // Rafraîchir la liste
      } else {
        throw new Error(data.message || 'Erreur serveur');
      }
    } catch (error) {
      console.error('Erreur complète:', error);
      setError(error.message);
    }
  };

  // Supprimer un type de prêt
  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce type de prêt ?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      
      // Correction de l'URL
      const url = window.location.hostname === 'localhost' && window.location.port === '3000'
        ? `/api/admin/loan-types/${id}`
        : `/credit/api/admin/loan-types/${id}`;
        
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Réponse API d\'erreur:', errorText);
        throw new Error(`Erreur ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        fetchLoanTypes(); // Rafraîchir la liste
      } else {
        throw new Error(data.message || 'Erreur serveur');
      }
    } catch (error) {
      console.error('Erreur complète:', error);
      setError(error.message);
    }
  };

  // Activer/désactiver un type de prêt
  const toggleStatus = async (id, currentStatus) => {
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      
      // Correction de l'URL
      const url = window.location.hostname === 'localhost' && window.location.port === '3000'
        ? `/api/admin/loan-types/${id}/status`
        : `/credit/api/admin/loan-types/${id}/status`;
        
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ is_active: !currentStatus })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Réponse API d\'erreur:', errorText);
        throw new Error(`Erreur ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        fetchLoanTypes(); // Rafraîchir la liste
      } else {
        throw new Error(data.message || 'Erreur serveur');
      }
    } catch (error) {
      console.error('Erreur complète:', error);
      setError(error.message);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-800">Gestion des types de prêts</h1>
        <button
          onClick={() => openModal()}
          className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg flex items-center"
        >
          <FiPlus className="mr-2" /> Ajouter un type de prêt
        </button>
      </div>

      {error && (
        <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-3 text-gray-600">Chargement des types de prêts...</p>
        </div>
      ) : (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Taux</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durée</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loanTypes.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    Aucun type de prêt trouvé
                  </td>
                </tr>
              ) : (
                loanTypes.map((loanType) => (
                  <tr key={loanType.id}>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{loanType.name}</div>
                      <div className="text-sm text-gray-500">{loanType.description}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {loanType.min_amount} DH - {loanType.max_amount} DH
                      </div>
                      {loanType.min_income > 0 && (
                        <div className="text-xs text-gray-500">
                          Revenu min: {loanType.min_income} DH
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {(loanType.annual_rate * 100).toFixed(2)}%
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {loanType.min_duration || 1} - {loanType.max_duration || 120} mois
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          loanType.is_active === 1 || loanType.is_active === true
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {loanType.is_active === 1 || loanType.is_active === true ? 'Actif' : 'Inactif'}
                        </span>
                        <button
                          onClick={() => toggleStatus(loanType.id, loanType.is_active === 1 || loanType.is_active === true)}
                          className={`ml-2 text-sm ${
                            loanType.is_active === 1 || loanType.is_active === true
                              ? 'text-green-600 hover:text-green-900'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                          title={loanType.is_active === 1 || loanType.is_active === true ? "Désactiver" : "Activer"}
                        >
                          {loanType.is_active === 1 || loanType.is_active === true ? <FiToggleRight size={20} /> : <FiToggleLeft size={20} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex space-x-3">
                        <button
                          onClick={() => openModal(loanType)}
                          className="flex items-center justify-center text-white bg-blue-500 hover:bg-blue-600 px-2 py-1 rounded-md text-xs"
                          title="Modifier"
                        >
                          <FiEdit2 className="mr-1" /> Modifier
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal pour ajouter/modifier un type de prêt */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSubmit}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    {currentLoanType ? 'Modifier le type de prêt' : 'Ajouter un type de prêt'}
                  </h3>
                  
                  <div className="mb-4">
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea
                      id="description"
                      name="description"
                      rows="3"
                      value={formData.description}
                      onChange={handleChange}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    ></textarea>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="min_amount" className="block text-sm font-medium text-gray-700">Montant minimum (DH)</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiDollarSign className="text-gray-400" />
                        </div>
                        <input
                          type="number"
                          id="min_amount"
                          name="min_amount"
                          value={formData.min_amount}
                          onChange={handleChange}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          min="0"
                          step="100"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="max_amount" className="block text-sm font-medium text-gray-700">Montant maximum (DH)</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiDollarSign className="text-gray-400" />
                        </div>
                        <input
                          type="number"
                          id="max_amount"
                          name="max_amount"
                          value={formData.max_amount}
                          onChange={handleChange}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          min="0"
                          step="100"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label htmlFor="annual_rate" className="block text-sm font-medium text-gray-700">Taux annuel (%)</label>
                    <input
                      type="number"
                      id="annual_rate"
                      name="annual_rate"
                      value={formData.annual_rate}
                      onChange={handleChange}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="min_duration" className="block text-sm font-medium text-gray-700">Durée minimum (mois)</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiCalendar className="text-gray-400" />
                        </div>
                        <input
                          type="number"
                          id="min_duration"
                          name="min_duration"
                          value={formData.min_duration}
                          onChange={handleChange}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          min="1"
                          step="1"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="max_duration" className="block text-sm font-medium text-gray-700">Durée maximum (mois)</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiCalendar className="text-gray-400" />
                        </div>
                        <input
                          type="number"
                          id="max_duration"
                          name="max_duration"
                          value={formData.max_duration}
                          onChange={handleChange}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          min="1"
                          step="1"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label htmlFor="min_income" className="block text-sm font-medium text-gray-700">Revenu minimum (DH)</label>
                    <div className="mt-1 relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FiDollarSign className="text-gray-400" />
                      </div>
                      <input
                        type="number"
                        id="min_income"
                        name="min_income"
                        value={formData.min_income}
                        onChange={handleChange}
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        min="0"
                        step="100"
                      />
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label htmlFor="required_documents" className="block text-sm font-medium text-gray-700">Documents requis</label>
                    <textarea
                      id="required_documents"
                      name="required_documents"
                      rows="2"
                      value={formData.required_documents}
                      onChange={handleChange}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Ex: Carte d'identité, justificatif de revenus, etc."
                    ></textarea>
                  </div>
                  
                  <div className="flex items-center mb-4">
                    <input
                      id="is_active"
                      name="is_active"
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={handleChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                      Type de prêt actif
                    </label>
                  </div>
                </div>
                
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {currentLoanType ? 'Mettre à jour' : 'Ajouter'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoanTypesManagement; 