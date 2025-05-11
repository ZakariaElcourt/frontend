import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  FiArrowLeft, 
  FiCheckCircle, 
  FiXCircle, 
  FiClock, 
  FiAlertTriangle,
  FiUser,
  FiCalendar,
  FiCreditCard,
  FiDollarSign,
  FiBarChart2,
  FiChevronDown,
  FiChevronUp,
  FiDownload
} from 'react-icons/fi';

const ClientRepaymentDetails = () => {
  const { clientId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [client, setClient] = useState(null);
  const [repayments, setRepayments] = useState([]);
  const [clientLoans, setClientLoans] = useState([]);
  const [stats, setStats] = useState({
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0,
    nextPayment: null
  });

  // Token d'authentification
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  // Fetch client data and repayments
  useEffect(() => {
    const fetchClientData = async () => {
      setLoading(true);
      try {
        const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000' 
          ? '/api/admin' 
          : '/credit/api/admin';

        // Fetch repayments
        const repaymentsResponse = await axios.get(`${baseUrl}/repayments/client/${clientId}`, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        });

        if (repaymentsResponse.data.success) {
          const data = repaymentsResponse.data.data;
          setRepayments(data);
          
          // Set client info from first repayment
          if (data.length > 0) {
            setClient({
              name: data[0].client_name,
              id: data[0].user_id
            });
            
            // Calculate stats
            const total = data.reduce((sum, item) => sum + parseFloat(item.amount), 0);
            const paid = data.filter(item => item.status === 'payé')
                            .reduce((sum, item) => sum + parseFloat(item.amount), 0);
            const pending = total - paid;
            
            // Find next payment
            const pendingPayments = data.filter(item => item.status === 'en_attente')
                                      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
            const nextPayment = pendingPayments.length > 0 ? pendingPayments[0] : null;
            
            setStats({
              totalAmount: total,
              paidAmount: paid,
              pendingAmount: pending,
              nextPayment
            });
            
            // Group repayments by loan
            const loanIds = [...new Set(data.map(item => item.loan_id))];
            const loans = loanIds.map(id => {
              const loanRepayments = data.filter(item => item.loan_id === id);
              return {
                id,
                type: loanRepayments[0].loan_type,
                repayments: loanRepayments,
                totalAmount: loanRepayments.reduce((sum, item) => sum + parseFloat(item.amount), 0),
                paidAmount: loanRepayments.filter(item => item.status === 'payé')
                                         .reduce((sum, item) => sum + parseFloat(item.amount), 0)
              };
            });
            setClientLoans(loans);
          }
        }
      } catch (err) {
        console.error('Erreur lors du chargement des données du client:', err);
        setError(err.message || 'Une erreur est survenue');
      } finally {
        setLoading(false);
      }
    };

    fetchClientData();
  }, [clientId, token]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

  // Get status badge
  const getStatusBadge = (status, dueDate) => {
    const today = new Date();
    const paymentDate = new Date(dueDate);
    const isLate = paymentDate < today && status === 'en_attente';

    switch (status) {
      case 'payé':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" />
            Payé
          </span>
        );
      case 'en_attente':
        if (isLate) {
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
              <FiAlertTriangle className="mr-1" />
              En retard
            </span>
          );
        }
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <FiClock className="mr-1" />
            En attente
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

  // Generate payment calendar
  const generatePaymentCalendar = (repayments) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const sortedRepayments = [...repayments].sort((a, b) => 
      new Date(a.due_date) - new Date(b.due_date)
    );
    
    return (
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {sortedRepayments.map(repayment => {
          const dueDate = new Date(repayment.due_date);
          dueDate.setHours(0, 0, 0, 0);
          
          const isPast = dueDate < today;
          const isPaid = repayment.status === 'payé';
          
          let bgColor = 'bg-white';
          if (isPaid) bgColor = 'bg-green-50';
          else if (isPast) bgColor = 'bg-red-50';
          else if (dueDate.getTime() === today.getTime()) bgColor = 'bg-yellow-50';
          
          return (
            <div key={repayment.id} className={`${bgColor} p-4 rounded-lg border shadow-sm`}>
              <div className="flex justify-between items-start mb-3">
                <div className="text-sm font-medium text-gray-900">{formatDate(repayment.due_date)}</div>
                {getStatusBadge(repayment.status, repayment.due_date)}
              </div>
              <div className="text-lg font-semibold">{formatCurrency(repayment.amount)}</div>
              {isPaid && (
                <div className="mt-2 text-xs text-gray-500">
                  Payé le {formatDate(repayment.payment_date)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const handleMarkAsPaid = async (paymentId) => {
    try {
      const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000' 
        ? '/api/admin' 
        : '/credit/api/admin';
      
      const response = await axios.put(`${baseUrl}/repayments/${paymentId}/pay`, 
        { payment_date: new Date().toISOString().split('T')[0] },
        {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        }
      );

      if (response.data.success) {
        // Update local state
        setRepayments(prev => prev.map(item => {
          if (item.id === paymentId) {
            return {
              ...item,
              status: 'payé',
              payment_date: new Date().toISOString().split('T')[0]
            };
          }
          return item;
        }));
        
        // Show success message
        alert('Paiement marqué comme payé avec succès');
      }
    } catch (error) {
      console.error('Erreur lors du marquage du paiement:', error);
      alert('Erreur lors du marquage du paiement comme payé');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <FiAlertTriangle className="h-5 w-5 text-red-400" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // No client or repayments
  if (!client || repayments.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center mb-6">
          <button 
            onClick={() => navigate('/admin/repayments')}
            className="mr-4 flex items-center text-gray-600 hover:text-blue-600"
          >
            <FiArrowLeft className="h-5 w-5 mr-1" />
            Retour
          </button>
          <h1 className="text-xl font-semibold text-gray-900">
            Aucune donnée disponible
          </h1>
        </div>
        <p className="text-gray-600">
          Aucun remboursement trouvé pour ce client ou client introuvable.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button 
                onClick={() => navigate('/admin/repayments')}
                className="mr-4 flex items-center text-gray-600 hover:text-blue-600"
              >
                <FiArrowLeft className="h-5 w-5 mr-1" />
                Retour
              </button>
              <h1 className="text-xl font-semibold text-gray-900">
                Suivi des remboursements
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-lg font-medium text-gray-700">
                {client.name}
              </span>
              <Link
                to={`/admin/users/${client.id}`}
                className="text-blue-600 hover:text-blue-800 flex items-center"
              >
                <FiUser className="mr-1" />
                Profil
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                <FiCreditCard className="h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total</p>
                <h2 className="text-xl font-semibold text-gray-900">{formatCurrency(stats.totalAmount)}</h2>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                <FiCheckCircle className="h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Déjà payé</p>
                <h2 className="text-xl font-semibold text-gray-900">{formatCurrency(stats.paidAmount)}</h2>
                <p className="text-xs text-gray-500">
                  {Math.round((stats.paidAmount / stats.totalAmount) * 100)}% du total
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                <FiClock className="h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Restant à payer</p>
                <h2 className="text-xl font-semibold text-gray-900">{formatCurrency(stats.pendingAmount)}</h2>
                <p className="text-xs text-gray-500">
                  {Math.round((stats.pendingAmount / stats.totalAmount) * 100)}% du total
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
                <FiCalendar className="h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Prochaine échéance</p>
                {stats.nextPayment ? (
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {formatCurrency(stats.nextPayment.amount)}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {formatDate(stats.nextPayment.due_date)}
                    </p>
                  </div>
                ) : (
                  <h2 className="text-base font-medium text-gray-400">Aucune</h2>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Payment Schedule */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Calendrier des remboursements</h2>
          </div>
          <div className="p-6">
            {generatePaymentCalendar(repayments)}
          </div>
        </div>
        
        {/* Detailed repayments table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-900">Liste détaillée des remboursements</h2>
            <button
              onClick={() => {
                // Generate CSV for this client
                const headers = ['ID', 'Montant', 'Date d\'échéance', 'Date de paiement', 'Statut', 'Type de prêt'];
                const csvData = repayments.map(item => [
                  item.id,
                  item.amount,
                  item.due_date,
                  item.payment_date || '-',
                  item.status,
                  item.loan_type
                ]);
                csvData.unshift(headers);
                const csvString = csvData.map(row => row.join(',')).join('\n');
                const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', `remboursements_${client.name.replace(/\s+/g, '_')}.csv`);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiDownload className="mr-2 h-4 w-4" />
              Exporter
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Échéance
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type de prêt
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date de paiement
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {repayments.map((repayment) => (
                  <tr key={repayment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(repayment.due_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{repayment.loan_type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(repayment.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(repayment.payment_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(repayment.status, repayment.due_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {repayment.status === 'en_attente' && (
                        <button
                          onClick={() => handleMarkAsPaid(repayment.id)}
                          className="text-green-600 hover:text-green-900"
                        >
                          <FiCheckCircle className="h-5 w-5 inline mr-1" /> Marquer payé
                        </button>
                      )}
                      {repayment.status !== 'en_attente' && (
                        <Link 
                          to={`/admin/loans/${repayment.loan_id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Voir prêt
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientRepaymentDetails; 