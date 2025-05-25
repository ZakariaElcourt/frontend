import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FiClock, FiCheckCircle, FiXCircle, FiEye, FiFilter, FiChevronDown, FiChevronUp, FiSliders } from 'react-icons/fi';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

const MyLoans = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [amountMinFilter, setAmountMinFilter] = useState('');
  const [amountMaxFilter, setAmountMaxFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [loanTypeFilter, setLoanTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Filter UI state
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [loanTypes, setLoanTypes] = useState([]);
  
  // Reset all filters
  const resetFilters = () => {
    setStatusFilter('all');
    setAmountMinFilter('');
    setAmountMaxFilter('');
    setDateFilter('all');
    setLoanTypeFilter('all');
    setSortBy('date');
    setSortOrder('desc');
  };

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/loans/user-requests', {
          headers: { 
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json'
          }
        });
        
        if (response.data.success) {
          setLoans(response.data.data);
          
          // Extract unique loan types
          const uniqueTypes = [...new Set(response.data.data.map(loan => loan.loan_type_id))];
          const types = uniqueTypes.map(typeId => {
            const loan = response.data.data.find(l => l.loan_type_id === typeId);
            return {
              id: typeId,
              name: loan ? loan.loan_type_name : `Type ${typeId}`
            };
          });
          setLoanTypes(types);
        } else {
          throw new Error(response.data.message || 'Erreur lors de la récupération des prêts');
        }
      } catch (err) {
        console.error('Erreur lors de la récupération des prêts:', err);
        setError(err.message || 'Une erreur est survenue');
      } finally {
        setLoading(false);
      }
    };

    fetchLoans();
  }, []);

  // Apply filters and sorting
  const getFilteredLoans = () => {
    let filtered = [...loans];
    
    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(loan => loan.status === statusFilter);
    }
    
    // Amount filter (min)
    if (amountMinFilter !== '') {
      const minAmount = parseFloat(amountMinFilter);
      filtered = filtered.filter(loan => loan.amount >= minAmount);
    }
    
    // Amount filter (max)
    if (amountMaxFilter !== '') {
      const maxAmount = parseFloat(amountMaxFilter);
      filtered = filtered.filter(loan => loan.amount <= maxAmount);
    }
    
    // Loan type filter
    if (loanTypeFilter !== 'all') {
      filtered = filtered.filter(loan => loan.loan_type_id === parseInt(loanTypeFilter));
    }
    
    // Date filter
    const currentDate = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(currentDate.getMonth() - 1);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(currentDate.getMonth() - 3);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(currentDate.getMonth() - 6);
    
    switch (dateFilter) {
      case 'last_month':
        filtered = filtered.filter(loan => {
          const submissionDate = parseISO(loan.submitted_at);
          return submissionDate >= oneMonthAgo;
        });
        break;
      case 'last_3_months':
        filtered = filtered.filter(loan => {
          const submissionDate = parseISO(loan.submitted_at);
          return submissionDate >= threeMonthsAgo;
        });
        break;
      case 'last_6_months':
        filtered = filtered.filter(loan => {
          const submissionDate = parseISO(loan.submitted_at);
          return submissionDate >= sixMonthsAgo;
        });
        break;
      default:
        // 'all' - no filter
        break;
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'amount':
          return sortOrder === 'asc' 
            ? a.amount - b.amount 
            : b.amount - a.amount;
        case 'duration':
          return sortOrder === 'asc' 
            ? a.duration - b.duration 
            : b.duration - a.duration;
        case 'date':
        default:
          const dateA = new Date(a.submitted_at).getTime();
          const dateB = new Date(b.submitted_at).getTime();
          return sortOrder === 'asc' 
            ? dateA - dateB 
            : dateB - dateA;
      }
    });
    
    return filtered;
  };

  const formatDate = (dateString) => {
    return format(new Date(dateString), 'dd MMM yyyy', { locale: fr });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(amount);
  };

  const StatusBadge = ({ status }) => {
    switch (status) {
      case 'en_attente':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <FiClock className="mr-1" /> En attente
          </span>
        );
      case 'approuvé':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" /> Approuvé
          </span>
        );
      case 'rejeté':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <FiXCircle className="mr-1" /> Rejeté
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  };
  
  // Calculate loan statistics
  const calculateStats = () => {
    const totalLoans = loans.length;
    const pendingLoans = loans.filter(loan => loan.status === 'en_attente').length;
    const approvedLoans = loans.filter(loan => loan.status === 'approuvé').length;
    const rejectedLoans = loans.filter(loan => loan.status === 'rejeté').length;
    
    const totalAmount = loans
      .filter(loan => loan.status === 'approuvé')
      .reduce((sum, loan) => sum + parseFloat(loan.amount), 0);
    
    return {
      totalLoans,
      pendingLoans,
      approvedLoans,
      rejectedLoans,
      totalAmount
    };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <FiXCircle className="h-5 w-5 text-red-400" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">
              {error}
            </p>
          </div>
        </div>
      </div>
    );
  }
  
  const filteredLoans = getFilteredLoans();
  const stats = calculateStats();

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-4 py-5 sm:px-6 bg-gray-50">
        <h2 className="text-lg font-medium text-gray-900">📂 Mes prêts</h2>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">
          Historique de vos demandes de prêts et leur statut
        </p>
      </div>
      
      {/* Statistics */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <h3 className="text-xs font-medium text-blue-800">Nombre total</h3>
            <p className="text-xl font-bold text-blue-900">{stats.totalLoans}</p>
          </div>
          <div className="p-3 bg-yellow-50 rounded-lg">
            <h3 className="text-xs font-medium text-yellow-800">En attente</h3>
            <p className="text-xl font-bold text-yellow-900">{stats.pendingLoans}</p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg">
            <h3 className="text-xs font-medium text-green-800">Approuvés</h3>
            <p className="text-xl font-bold text-green-900">{stats.approvedLoans}</p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg">
            <h3 className="text-xs font-medium text-red-800">Rejetés</h3>
            <p className="text-xl font-bold text-red-900">{stats.rejectedLoans}</p>
          </div>
        </div>
      </div>
      
      {/* Filter toggle button */}
      <div className="px-4 py-3 border-b border-gray-200">
        <button
          onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <FiSliders className="mr-2 h-4 w-4 text-gray-500" />
          Filtres avancés
          {isFilterPanelOpen ? (
            <FiChevronUp className="ml-1 h-4 w-4" />
          ) : (
            <FiChevronDown className="ml-1 h-4 w-4" />
          )}
        </button>
        
        {/* Quick status filter pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => setStatusFilter('all')}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              statusFilter === 'all' 
                ? 'bg-blue-100 text-blue-800' 
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            Tous
          </button>
          <button
            onClick={() => setStatusFilter('en_attente')}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              statusFilter === 'en_attente' 
                ? 'bg-yellow-100 text-yellow-800' 
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            <FiClock className="mr-1" /> En attente
          </button>
          <button
            onClick={() => setStatusFilter('approuvé')}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              statusFilter === 'approuvé' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            <FiCheckCircle className="mr-1" /> Approuvés
          </button>
          <button
            onClick={() => setStatusFilter('rejeté')}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              statusFilter === 'rejeté' 
                ? 'bg-red-100 text-red-800' 
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            <FiXCircle className="mr-1" /> Rejetés
          </button>
        </div>
      </div>
      
      {/* Advanced filters */}
      {isFilterPanelOpen && (
        <div className="px-4 py-4 border-b border-gray-200 bg-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Amount Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Montant
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="number"
                    placeholder="Min"
                    value={amountMinFilter}
                    onChange={(e) => setAmountMinFilter(e.target.value)}
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <input
                    type="number"
                    placeholder="Max"
                    value={amountMaxFilter}
                    onChange={(e) => setAmountMaxFilter(e.target.value)}
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
                  />
                </div>
              </div>
            </div>
            
            {/* Date Range */}
            <div>
              <label htmlFor="dateFilter" className="block text-sm font-medium text-gray-700 mb-1">
                Période
              </label>
              <select
                id="dateFilter"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
              >
                <option value="all">Toute période</option>
                <option value="last_month">Dernier mois</option>
                <option value="last_3_months">3 derniers mois</option>
                <option value="last_6_months">6 derniers mois</option>
              </select>
            </div>
            
            {/* Loan Type */}
            <div>
              <label htmlFor="loanTypeFilter" className="block text-sm font-medium text-gray-700 mb-1">
                Type de prêt
              </label>
              <select
                id="loanTypeFilter"
                value={loanTypeFilter}
                onChange={(e) => setLoanTypeFilter(e.target.value)}
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
              >
                <option value="all">Tous les types</option>
                {loanTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>
          </div>
          
          {/* Sort options */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sortBy" className="block text-sm font-medium text-gray-700 mb-1">
                Trier par
              </label>
              <select
                id="sortBy"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
              >
                <option value="date">Date de soumission</option>
                <option value="amount">Montant</option>
                <option value="duration">Durée</option>
              </select>
            </div>
            <div>
              <label htmlFor="sortOrder" className="block text-sm font-medium text-gray-700 mb-1">
                Ordre
              </label>
              <select
                id="sortOrder"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
              >
                <option value="desc">Décroissant</option>
                <option value="asc">Croissant</option>
              </select>
            </div>
          </div>
          
          {/* Actions */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={resetFilters}
              className="ml-3 inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      )}

      {filteredLoans.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune demande de prêt</h3>
          <p className="mt-1 text-sm text-gray-500">
            {loans.length > 0 
              ? 'Aucune demande ne correspond à vos critères de recherche.' 
              : 'Vous n\'avez pas encore de demandes enregistrées.'}
          </p>
          <div className="mt-6">
            {loans.length > 0 ? (
              <button
                onClick={resetFilters}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Effacer les filtres
              </button>
            ) : (
              <Link
                to="/client/loan-request"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Faire une demande
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Filtered loans count */}
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs text-gray-500">
            {filteredLoans.length} résultats
            {loans.length !== filteredLoans.length && ` sur ${loans.length} demandes`}
          </div>
          
          {/* Vue desktop */}
          <div className="hidden sm:block">
            <div className="align-middle min-w-full">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type de prêt
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Montant
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Durée
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date de soumission
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID / Statut
                    </th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredLoans.map((loan) => (
                    <tr key={loan.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {loan.loan_type_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatCurrency(loan.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {loan.duration} mois
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(loan.submitted_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">#{loan.id}</span>
                          <StatusBadge status={loan.status} />
                        </div>
                        {loan.notes && (
                          <div className="mt-1 text-xs text-gray-500 max-w-xs truncate">
                            {loan.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link
                          to={`/client/loans/${loan.id}`}
                          className="text-blue-600 hover:text-blue-900 inline-flex items-center"
                        >
                          <FiEye className="mr-1" /> Voir les détails
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vue mobile */}
          <div className="sm:hidden">
            <ul className="divide-y divide-gray-200">
              {filteredLoans.map((loan) => (
                <li key={loan.id} className="px-4 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{loan.loan_type_name}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatCurrency(loan.amount)} • {loan.duration} mois
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Soumis le {formatDate(loan.submitted_at)}
                      </p>
                      <div className="mt-2 flex items-center">
                        <span className="text-xs font-medium text-gray-400 mr-1">#{loan.id}</span>
                        <StatusBadge status={loan.status} />
                        {loan.notes && (
                          <span className="ml-2 text-xs text-gray-500 max-w-xs truncate">
                            {loan.notes}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/client/loans/${loan.id}`}
                      className="ml-4 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <FiEye className="mr-1" /> Détails
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default MyLoans; 