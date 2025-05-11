import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  FiSearch, 
  FiFilter, 
  FiEye, 
  FiCheckCircle, 
  FiXCircle, 
  FiClock, 
  FiDownload 
} from 'react-icons/fi';

const LoansList = () => {
  // États
  const [loans, setLoans] = useState([]);
  const [filteredLoans, setFilteredLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loanTypes, setLoanTypes] = useState([]);
  
  // États pour les filtres
  const [filters, setFilters] = useState({
    status: '',
    loanType: '',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
    search: ''
  });
  
  // État pour le tri
  const [sort, setSort] = useState({ field: 'date', direction: 'desc' });
  
  // Récupérer le token admin
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  
  // Fonction pour charger les données
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Récupération des prêts et des types de prêts...');
      
      // Charger les types de prêts et tous les prêts en parallèle
      const [loansResponse, typesResponse] = await Promise.all([
        axios.get('/api/admin/loans', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('/api/loans/types', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      
      console.log('Réponse de l\'API des prêts:', loansResponse.data);
      console.log('Réponse de l\'API des types de prêts:', typesResponse.data);
      
      if (loansResponse.data.success) {
        setLoans(loansResponse.data.data);
        setFilteredLoans(loansResponse.data.data);
        console.log(`${loansResponse.data.data.length} prêts chargés`);
      }
      
      if (typesResponse.data.success) {
        setLoanTypes(typesResponse.data.data);
        console.log(`${typesResponse.data.data.length} types de prêts chargés`);
      }
      
    } catch (err) {
      console.error('Erreur lors du chargement des données:', err);
      setError(err.response?.data?.message || err.message || 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };
  
  // Charger les données au chargement du composant
  useEffect(() => {
    fetchData();
  }, [token]);
  
  // Appliquer les filtres lorsqu'ils changent
  useEffect(() => {
    applyFilters();
  }, [filters, loans]);
  
  // Fonction pour appliquer les filtres
  const applyFilters = () => {
    let filtered = [...loans];
    
    // Filtrer par statut
    if (filters.status) {
      filtered = filtered.filter(loan => loan.status === filters.status);
    }
    
    // Filtrer par type de prêt
    if (filters.loanType) {
      filtered = filtered.filter(loan => loan.loan_type === filters.loanType);
    }
    
    // Filtrer par montant
    if (filters.minAmount) {
      filtered = filtered.filter(loan => Number(loan.amount) >= Number(filters.minAmount));
    }
    if (filters.maxAmount) {
      filtered = filtered.filter(loan => Number(loan.amount) <= Number(filters.maxAmount));
    }
    
    // Filtrer par date
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter(loan => new Date(loan.date) >= startDate);
    }
    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      filtered = filtered.filter(loan => new Date(loan.date) <= endDate);
    }
    
    // Filtrer par recherche
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(loan => 
        loan.client_name.toLowerCase().includes(searchTerm) ||
        loan.loan_type.toLowerCase().includes(searchTerm) ||
        String(loan.amount).includes(searchTerm)
      );
    }
    
    // Trier les résultats
    filtered.sort((a, b) => {
      const direction = sort.direction === 'asc' ? 1 : -1;
      
      switch (sort.field) {
        case 'date':
          return direction * (new Date(a.date) - new Date(b.date));
        case 'amount':
          return direction * (Number(a.amount) - Number(b.amount));
        case 'client':
          return direction * a.client_name.localeCompare(b.client_name);
        default:
          return 0;
      }
    });
    
    setFilteredLoans(filtered);
  };
  
  // Fonction pour gérer les changements dans les filtres
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };
  
  // Fonction pour réinitialiser les filtres
  const resetFilters = () => {
    setFilters({
      status: '',
      loanType: '',
      minAmount: '',
      maxAmount: '',
      startDate: '',
      endDate: '',
      search: ''
    });
  };
  
  // Fonction pour exporter les données au format CSV
  const exportToCsv = () => {
    // Créer l'en-tête
    const headers = [
      'ID',
      'Client',
      'Type de prêt',
      'Montant',
      'Durée (mois)',
      'Statut',
      'Date'
    ];
    
    // Créer les lignes de données
    const rows = filteredLoans.map(loan => [
      loan.id,
      loan.client_name,
      loan.loan_type,
      loan.amount,
      loan.duration,
      loan.status,
      loan.date
    ]);
    
    // Combiner l'en-tête et les lignes
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    // Créer et télécharger le fichier CSV
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `demandes-prets-${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // Fonction pour afficher le statut avec icône
  const getStatusBadge = (status) => {
    switch (status) {
      case 'approuvé':
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" />
            Approuvé
          </span>
        );
      case 'rejeté':
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <FiXCircle className="mr-1" />
            Rejeté
          </span>
        );
      default:
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <FiClock className="mr-1" />
            En attente
          </span>
        );
    }
  };
  
  // Fonction pour formater les montants
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(amount);
  };
  
  // Fonction pour changer le tri
  const handleSort = (field) => {
    if (sort.field === field) {
      setSort({
        field,
        direction: sort.direction === 'asc' ? 'desc' : 'asc'
      });
    } else {
      setSort({
        field,
        direction: 'desc'
      });
    }
  };
  
  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 mb-4 md:mb-0">Gestion des demandes de prêt</h1>
        
        <div className="flex space-x-2">
          <button 
            onClick={exportToCsv}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiDownload className="mr-2 -ml-1 h-5 w-5" />
            Exporter
          </button>
          <button 
            onClick={fetchData}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiFilter className="mr-2 -ml-1 h-5 w-5" />
            Actualiser
          </button>
        </div>
      </div>
      
      {/* Filtres */}
      <div className="bg-white shadow rounded-lg mb-6 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Recherche */}
          <div className="col-span-1 md:col-span-3 lg:col-span-4">
            <div className="relative flex w-full">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="text" 
                name="search" 
                value={filters.search} 
                onChange={handleFilterChange}
                placeholder="Rechercher un client, un type de prêt..." 
                className="pl-10 shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
              />
            </div>
          </div>
          
          {/* Statut */}
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700">
              Statut
            </label>
            <select 
              id="status" 
              name="status" 
              value={filters.status} 
              onChange={handleFilterChange}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            >
              <option value="">Tous</option>
              <option value="en_attente">En attente</option>
              <option value="approuvé">Approuvé</option>
              <option value="rejeté">Rejeté</option>
            </select>
          </div>
          
          {/* Type de prêt */}
          <div>
            <label htmlFor="loanType" className="block text-sm font-medium text-gray-700">
              Type de prêt
            </label>
            <select 
              id="loanType" 
              name="loanType" 
              value={filters.loanType} 
              onChange={handleFilterChange}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            >
              <option value="">Tous</option>
              {loanTypes.map(type => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          
          {/* Montant min */}
          <div>
            <label htmlFor="minAmount" className="block text-sm font-medium text-gray-700">
              Montant min (€)
            </label>
            <input 
              type="number" 
              name="minAmount" 
              id="minAmount" 
              value={filters.minAmount} 
              onChange={handleFilterChange}
              placeholder="Montant minimum" 
              className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
            />
          </div>
          
          {/* Montant max */}
          <div>
            <label htmlFor="maxAmount" className="block text-sm font-medium text-gray-700">
              Montant max (€)
            </label>
            <input 
              type="number" 
              name="maxAmount" 
              id="maxAmount" 
              value={filters.maxAmount} 
              onChange={handleFilterChange}
              placeholder="Montant maximum" 
              className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
            />
          </div>
          
          {/* Date de début */}
          <div>
            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
              Date de début
            </label>
            <input 
              type="date" 
              name="startDate" 
              id="startDate" 
              value={filters.startDate} 
              onChange={handleFilterChange}
              className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
            />
          </div>
          
          {/* Date de fin */}
          <div>
            <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
              Date de fin
            </label>
            <input 
              type="date" 
              name="endDate" 
              id="endDate" 
              value={filters.endDate} 
              onChange={handleFilterChange}
              className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
            />
          </div>
          
          {/* Réinitialiser les filtres */}
          <div className="flex items-end">
            <button 
              onClick={resetFilters}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      </div>
      
      {/* Tableau des prêts */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="text-center py-10">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-sm text-gray-500">Chargement des demandes de prêt...</p>
          </div>
        ) : error ? (
          <div className="text-center py-10">
            <div className="inline-flex items-center justify-center rounded-full h-12 w-12 bg-red-100">
              <FiXCircle className="h-6 w-6 text-red-600" />
            </div>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <button 
              onClick={fetchData}
              className="mt-3 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Réessayer
            </button>
          </div>
        ) : filteredLoans.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm text-gray-500">Aucune demande de prêt ne correspond aux critères.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th 
                    scope="col" 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort('client')}
                  >
                    Client
                    {sort.field === 'client' && (
                      <span className="ml-1">
                        {sort.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type de prêt
                  </th>
                  <th 
                    scope="col" 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort('amount')}
                  >
                    Montant
                    {sort.field === 'amount' && (
                      <span className="ml-1">
                        {sort.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Durée
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th 
                    scope="col" 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort('date')}
                  >
                    Date
                    {sort.field === 'date' && (
                      <span className="ml-1">
                        {sort.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{loan.client_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{loan.loan_type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatCurrency(loan.amount)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{loan.duration} mois</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(loan.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">{loan.date}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link 
                        to={`/admin/loans/${loan.id}`}
                        className="text-blue-600 hover:text-blue-900 flex items-center justify-end"
                      >
                        <FiEye className="mr-1" /> Détails
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Pagination (à implémenter si nécessaire) */}
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          <div className="flex-1 flex justify-between items-center">
            <p className="text-sm text-gray-700">
              Affichage de <span className="font-medium">{filteredLoans.length}</span> demande(s) sur <span className="font-medium">{loans.length}</span> au total
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoansList; 