import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { format, isAfter, isBefore, startOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FiArrowLeft, FiClock, FiCheckCircle, FiXCircle, FiDownload, FiFilter, FiCalendar, FiList } from 'react-icons/fi';

const LoanDetail = () => {
  const { loanId } = useParams();
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Filters for payments
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentDateFilter, setPaymentDateFilter] = useState('all');
  const [paymentSortOrder, setPaymentSortOrder] = useState('asc');

  useEffect(() => {
    const fetchLoanDetails = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/client/loans/${loanId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json'
          }
        });

        if (response.data.success) {
          setLoan(response.data.data);
        } else {
          throw new Error(response.data.message || 'Erreur lors de la récupération des détails du prêt');
        }
      } catch (err) {
        console.error('Erreur lors de la récupération des détails du prêt:', err);
        setError(err.message || 'Une erreur est survenue');
      } finally {
        setLoading(false);
      }
    };

    fetchLoanDetails();
  }, [loanId]);

  const formatDate = (dateString) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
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

  // Filter payments based on selected filters
  const getFilteredPayments = () => {
    if (!loan || !loan.payments || !loan.payments.length) return [];
    
    let filtered = [...loan.payments];
    
    // Filter by status
    if (paymentStatusFilter !== 'all') {
      filtered = filtered.filter(payment => payment.statut === paymentStatusFilter);
    }
    
    // Filter by date
    const today = startOfDay(new Date());
    if (paymentDateFilter === 'upcoming') {
      filtered = filtered.filter(payment => 
        isAfter(new Date(payment.date_echeance), today)
      );
    } else if (paymentDateFilter === 'past') {
      filtered = filtered.filter(payment => 
        isBefore(new Date(payment.date_echeance), today)
      );
    }
    
    // Sort by date
    filtered.sort((a, b) => {
      const dateA = new Date(a.date_echeance);
      const dateB = new Date(b.date_echeance);
      return paymentSortOrder === 'asc' 
        ? dateA - dateB 
        : dateB - dateA;
    });
    
    return filtered;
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

  if (!loan) {
    return null;
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="px-4 py-5 sm:px-6 bg-gray-50 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Demande de prêt #{loan.id}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Demande soumise le {loan.submitted_at ? formatDate(loan.submitted_at) : 'Non disponible'}
          </p>
        </div>
        <Link to="/client/loans" className="text-blue-600 hover:text-blue-900 inline-flex items-center">
          <FiArrowLeft className="mr-1" /> Retour
        </Link>
      </div>

      {/* Navigation tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-4 px-6 font-medium text-sm border-b-2 ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FiList className="inline mr-2" /> Aperçu
          </button>
          {loan.documents && loan.documents.length > 0 && (
            <button
              onClick={() => setActiveTab('documents')}
              className={`py-4 px-6 font-medium text-sm border-b-2 ${
                activeTab === 'documents'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <FiDownload className="inline mr-2" /> Documents ({loan.documents.length})
            </button>
          )}
          {loan.status === 'approuvé' && loan.payments && loan.payments.length > 0 && (
            <button
              onClick={() => setActiveTab('payments')}
              className={`py-4 px-6 font-medium text-sm border-b-2 ${
                activeTab === 'payments'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <FiCalendar className="inline mr-2" /> Échéances ({loan.payments.length})
            </button>
          )}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="border-t border-gray-200">
          <dl>
            <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Type de prêt</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{loan.loan_type_name}</dd>
            </div>
            <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Montant</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{formatCurrency(loan.amount)}</dd>
            </div>
            <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Durée</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{loan.duration} mois</dd>
            </div>
            <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Taux d'intérêt annuel</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{(loan.annual_rate * 100).toFixed(2)}%</dd>
            </div>
            <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Date de soumission</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{formatDate(loan.submitted_at)}</dd>
            </div>
            <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Statut</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <StatusBadge status={loan.status} />
                {loan.status === 'rejeté' && loan.rejection_reason && (
                  <p className="mt-2 text-sm text-red-600">
                    Motif du refus: {loan.rejection_reason}
                  </p>
                )}
              </dd>
            </div>
            <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Revenu mensuel</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{formatCurrency(loan.monthly_income)}</dd>
            </div>
            <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Emploi actuel</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{loan.current_job}</dd>
            </div>
            {loan.notes && (
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Commentaire</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  <div className="p-3 bg-white rounded-md border border-gray-200">
                    {loan.notes}
                  </div>
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && loan.documents && loan.documents.length > 0 && (
        <div className="px-4 py-5 sm:px-6">
          <div className="mt-4 space-y-4">
            {loan.documents.map((doc, index) => (
              <div key={index} className="relative rounded-lg border border-gray-200 bg-white p-4 flex items-center space-x-3 hover:border-gray-400">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <a href={doc.file_path} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-600 hover:text-blue-500">
                    Document {index + 1}
                  </a>
                </div>
                <div className="flex-shrink-0">
                  <a href={doc.file_path} download className="inline-flex items-center p-1.5 border border-transparent rounded-full shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                    <FiDownload className="h-5 w-5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && loan.status === 'approuvé' && loan.payments && loan.payments.length > 0 && (
        <div className="px-4 py-5 sm:px-6">
          {/* Payment filters */}
          <div className="mb-6 bg-gray-50 p-4 rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
              <FiFilter className="mr-2" /> Filtres
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="statusFilter" className="block text-sm font-medium text-gray-700 mb-1">
                  Statut
                </label>
                <select
                  id="statusFilter"
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="payé">Payés</option>
                  <option value="en_attente">En attente</option>
                </select>
              </div>
              <div>
                <label htmlFor="dateFilter" className="block text-sm font-medium text-gray-700 mb-1">
                  Période
                </label>
                <select
                  id="dateFilter"
                  value={paymentDateFilter}
                  onChange={(e) => setPaymentDateFilter(e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                >
                  <option value="all">Toutes les échéances</option>
                  <option value="upcoming">Échéances à venir</option>
                  <option value="past">Échéances passées</option>
                </select>
              </div>
              <div>
                <label htmlFor="sortOrder" className="block text-sm font-medium text-gray-700 mb-1">
                  Tri
                </label>
                <select
                  id="sortOrder"
                  value={paymentSortOrder}
                  onChange={(e) => setPaymentSortOrder(e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                >
                  <option value="asc">Date (croissant)</option>
                  <option value="desc">Date (décroissant)</option>
                </select>
              </div>
            </div>
          </div>
          
          {/* Statistics summary */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 shadow-sm">
              <h4 className="text-sm font-medium text-blue-800">Total à payer</h4>
              <p className="text-2xl font-bold text-blue-900">
                {formatCurrency(loan.payments.reduce((sum, payment) => sum + parseFloat(payment.montant), 0))}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 shadow-sm">
              <h4 className="text-sm font-medium text-green-800">Déjà payé</h4>
              <p className="text-2xl font-bold text-green-900">
                {formatCurrency(loan.payments
                  .filter(p => p.statut === 'payé')
                  .reduce((sum, payment) => sum + parseFloat(payment.montant), 0))}
              </p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4 shadow-sm">
              <h4 className="text-sm font-medium text-yellow-800">Reste à payer</h4>
              <p className="text-2xl font-bold text-yellow-900">
                {formatCurrency(loan.payments
                  .filter(p => p.statut === 'en_attente')
                  .reduce((sum, payment) => sum + parseFloat(payment.montant), 0))}
              </p>
            </div>
          </div>
          
          {/* Payments table */}
          <div className="mt-4 flow-root">
            <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
              <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                <table className="min-w-full divide-y divide-gray-300">
                  <thead>
                    <tr>
                      <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-0">N°</th>
                      <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-gray-900">Date d'échéance</th>
                      <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-gray-900">Montant</th>
                      <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-gray-900">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {getFilteredPayments().map((payment, index) => (
                      <tr key={payment.id} className={payment.statut === 'payé' ? 'bg-green-50' : ''}>
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-0">{index + 1}</td>
                        <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500">{formatDate(payment.date_echeance)}</td>
                        <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500">{formatCurrency(payment.montant)}</td>
                        <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500">
                          {payment.statut === 'payé' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <FiCheckCircle className="mr-1" /> Payé
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              <FiClock className="mr-1" /> En attente
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Empty state if no payments match filters */}
                {getFilteredPayments().length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-sm text-gray-500">Aucune échéance ne correspond aux filtres sélectionnés.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoanDetail; 