import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  FiFileText, 
  FiFolder, 
  FiPaperclip, 
  FiAlertTriangle,
  FiClock, 
  FiCheckCircle, 
  FiXCircle,
  FiArrowRight,
  FiBarChart2,
  FiCalendar,
  FiCreditCard,
  FiTrendingUp,
  FiActivity,
  FiAlertCircle,
  FiPlus,
  FiUser
} from 'react-icons/fi';

// Sample data for the charts - replace with actual data from API
const SAMPLE_MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'];

const Dashboard = () => {
  // États pour les données du dashboard
  const [totalAmount, setTotalAmount] = useState(0);
  const [nextPayment, setNextPayment] = useState(null);
  const [lastRequestStatus, setLastRequestStatus] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [loanHistory, setLoanHistory] = useState([]);
  const [upcomingPayments, setUpcomingPayments] = useState([]);
  
  // Nouvelles données pour les graphiques
  const [paymentHistory, setPaymentHistory] = useState(SAMPLE_MONTHS.map(month => ({
    month,
    amount: Math.floor(Math.random() * 500) + 100 // valeurs aléatoires pour la démo
  })));

  // Récupérer le token d'authentification
  const token = localStorage.getItem('token');
  
  // Récupérer l'utilisateur depuis localStorage
  useEffect(() => {
    const userString = localStorage.getItem('user');
    if (userString) {
      setUser(JSON.parse(userString));
    }
  }, []);

  // Charger les données réelles depuis l'API
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        if (!token) {
          throw new Error('Aucun token d\'authentification. Veuillez vous connecter.');
        }
        
        // Configuration headers par défaut
        const headers = {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        };
        
        // Chargement parallèle des données
        const [
          totalAmountResponse,
          paymentsResponse,
          lastRequestResponse,
          userRequestsResponse
        ] = await Promise.all([
          axios.get('/api/loans/total-amount', { headers }),
          axios.get('/api/loans/upcoming-payments', { headers }),
          axios.get('/api/loans/last-request-status', { headers }),
          axios.get('/api/loans/user-requests', { headers })
        ]);
        
        // Traitement des données: montant total
        if (totalAmountResponse.data.success) {
          setTotalAmount(totalAmountResponse.data.data?.totalAmount || 0);
        }
        
        // Traitement des données: prochaines échéances
        if (paymentsResponse.data.success) {
          const payments = paymentsResponse.data.data || [];
          setUpcomingPayments(payments);
          
          // Définir la prochaine échéance s'il y en a
          if (payments.length > 0) {
            setNextPayment({
              amount: payments[0].montant,
              date: payments[0].date_echeance
            });
            
            // Alerte pour prochaine échéance
            const paymentDate = new Date(payments[0].date_echeance);
            const today = new Date();
            const daysUntilPayment = Math.ceil((paymentDate - today) / (1000 * 60 * 60 * 24));
            
            if (daysUntilPayment <= 7) {
              setAlerts(current => [...current, {
                id: 'payment_due',
                type: 'warning',
                message: `Échéance proche: Votre prochaine échéance est dans ${daysUntilPayment} jour${daysUntilPayment > 1 ? 's' : ''}`
              }]);
            }
          }
        }
        
        // Traitement des données: dernière demande
        if (lastRequestResponse.data.success && lastRequestResponse.data.data) {
          setLastRequestStatus(lastRequestResponse.data.data.status);
        }
        
        // Traitement des données: historique des prêts
        if (userRequestsResponse.data.success) {
          const loans = userRequestsResponse.data.data || [];
          setLoanHistory(loans);
          
          // Calculer des statistiques sur les prêts
          const pendingLoans = loans.filter(loan => loan.status === 'en_attente').length;
          if (pendingLoans > 0) {
            setAlerts(current => {
              // Vérifier si une alerte avec cet ID existe déjà
              const alertExists = current.some(alert => alert.id === 'pending_loans');
              
              // Si l'alerte existe déjà, ne pas l'ajouter à nouveau
              if (alertExists) {
                return current;
              }
              
              // Sinon, ajouter la nouvelle alerte
              return [...current, {
                id: 'pending_loans',
                type: 'info',
                message: `Vous avez ${pendingLoans} demande${pendingLoans > 1 ? 's' : ''} de prêt en cours d'évaluation`
              }];
            });
          }
        }
        
      } catch (err) {
        console.error('Erreur lors du chargement des données du dashboard:', err);
        setError(`${err.message || 'Erreur de connexion au serveur'}. Vérifiez votre connexion Internet et authentification.`);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, [token]);

  // Fonctions d'affichage
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
  };
  
  const formatDateShort = (dateString) => {
    const options = { day: '2-digit', month: '2-digit', year: '2-digit' };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approuvé':
        return (
          <span className="flex items-center px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" />
            Approuvée
          </span>
        );
      case 'rejeté':
        return (
          <span className="flex items-center px-3 py-1 text-sm font-medium rounded-full bg-red-100 text-red-800">
            <FiXCircle className="mr-1" />
            Rejetée
          </span>
        );
      default:
        return (
          <span className="flex items-center px-3 py-1 text-sm font-medium rounded-full bg-yellow-100 text-yellow-800">
            <FiClock className="mr-1" />
            En attente
          </span>
        );
    }
  };
  
  // Calculer des statistiques
  const calculateStats = () => {
    if (!loanHistory || loanHistory.length === 0) return { 
      total: 0, 
      approved: 0, 
      pending: 0, 
      rejected: 0,
      averageAmount: 0 
    };
    
    const approved = loanHistory.filter(loan => loan.status === 'approuvé');
    const pending = loanHistory.filter(loan => loan.status === 'en_attente');
    const rejected = loanHistory.filter(loan => loan.status === 'rejeté');
    
    const approvedAmounts = approved.map(loan => Number(loan.amount));
    const totalApproved = approvedAmounts.reduce((sum, amount) => sum + amount, 0);
    const avgAmount = approved.length ? totalApproved / approved.length : 0;
    
    return {
      total: loanHistory.length,
      approved: approved.length,
      pending: pending.length,
      rejected: rejected.length,
      averageAmount: avgAmount
    };
  };
  
  const stats = calculateStats();

  // Afficher un indicateur de chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Afficher un message d'erreur s'il y a lieu
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
          <div className="flex items-center">
            <FiAlertTriangle className="h-5 w-5 text-red-400 mr-3" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* En-tête du tableau de bord avec salutation */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Bonjour{user ? `, ${user.first_name}` : ''} 👋
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Bienvenue sur votre tableau de bord. Voici un aperçu de votre situation financière.
        </p>
      </div>
      
      {/* Alertes */}
      {alerts.length > 0 && (
        <div className="mb-8 space-y-3">
          {alerts.map((alert) => (
            <div 
              key={alert.id} 
              className={`p-4 rounded-lg flex items-start ${
                alert.type === 'warning' 
                  ? 'bg-amber-50 border-l-4 border-amber-400' 
                  : alert.type === 'info'
                    ? 'bg-blue-50 border-l-4 border-blue-400'
                    : 'bg-red-50 border-l-4 border-red-400'
              }`}
            >
              <FiAlertTriangle 
                className={`flex-shrink-0 mr-3 h-5 w-5 ${
                  alert.type === 'warning' 
                    ? 'text-amber-400' 
                    : alert.type === 'info'
                      ? 'text-blue-400'
                      : 'text-red-400'
                }`} 
              />
              <div>
                <p className="text-sm font-medium text-gray-800">{alert.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions rapides */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Actions rapides</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to="/client/loan-request" 
            className="bg-white p-4 rounded-lg shadow-sm hover:shadow transition-shadow border border-gray-200 flex flex-col items-center justify-center">
            <div className="h-12 w-12 flex items-center justify-center bg-blue-100 text-blue-600 rounded-full mb-2">
              <FiPlus size={24} />
            </div>
            <span className="text-sm font-medium text-gray-900">Nouvelle demande</span>
          </Link>
          
          <Link to="/client/loans" 
            className="bg-white p-4 rounded-lg shadow-sm hover:shadow transition-shadow border border-gray-200 flex flex-col items-center justify-center">
            <div className="h-12 w-12 flex items-center justify-center bg-indigo-100 text-indigo-600 rounded-full mb-2">
              <FiFolder size={24} />
            </div>
            <span className="text-sm font-medium text-gray-900">Mes prêts</span>
          </Link>
          
          <Link to="/client/profile" 
            className="bg-white p-4 rounded-lg shadow-sm hover:shadow transition-shadow border border-gray-200 flex flex-col items-center justify-center">
            <div className="h-12 w-12 flex items-center justify-center bg-green-100 text-green-600 rounded-full mb-2">
              <FiUser size={24} />
            </div>
            <span className="text-sm font-medium text-gray-900">Mon profil</span>
          </Link>
          
          <Link to="/client/documents" 
            className="bg-white p-4 rounded-lg shadow-sm hover:shadow transition-shadow border border-gray-200 flex flex-col items-center justify-center">
            <div className="h-12 w-12 flex items-center justify-center bg-purple-100 text-purple-600 rounded-full mb-2">
              <FiPaperclip size={24} />
            </div>
            <span className="text-sm font-medium text-gray-900">Documents</span>
          </Link>
        </div>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 p-3 bg-blue-100 rounded-full">
                <FiCreditCard className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <dt className="text-sm font-medium text-gray-500">Montant total emprunté</dt>
                <dd className="mt-1 text-2xl font-semibold text-gray-900">{formatCurrency(totalAmount)}</dd>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 p-3 bg-amber-100 rounded-full">
                <FiCalendar className="h-6 w-6 text-amber-600" />
              </div>
              <div className="ml-4">
                <dt className="text-sm font-medium text-gray-500">Prochaine échéance</dt>
                {nextPayment ? (
                  <dd className="mt-1">
                    <div className="text-2xl font-semibold text-gray-900">{formatCurrency(nextPayment.amount)}</div>
                    <div className="text-xs text-gray-600">à payer le {formatDate(nextPayment.date)}</div>
                  </dd>
                ) : (
                  <dd className="mt-1 text-xl font-medium text-gray-400">Aucune échéance</dd>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 p-3 bg-green-100 rounded-full">
                <FiBarChart2 className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <dt className="text-sm font-medium text-gray-500">Moyenne par prêt</dt>
                <dd className="mt-1 text-2xl font-semibold text-gray-900">{formatCurrency(stats.averageAmount)}</dd>
              </div>
            </div>
          </div>
        </div>
        
        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 p-3 bg-indigo-100 rounded-full">
                <FiActivity className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="ml-4">
                <dt className="text-sm font-medium text-gray-500">Dernière demande</dt>
                <dd className="mt-1">
                  {lastRequestStatus ? (
                    getStatusBadge(lastRequestStatus)
                  ) : (
                    <span className="text-gray-400 font-medium">Aucune demande</span>
                  )}
                </dd>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tableau de bord principal - 2 colonnes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Colonne de gauche - 2/3 */}
        <div className="lg:col-span-2 space-y-8">
          {/* Graphique d'activité de paiements */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Activité récente</h3>
              <Link to="/client/loans" className="text-sm text-blue-600 hover:text-blue-800 flex items-center">
                Voir tout <FiArrowRight className="ml-1" />
              </Link>
            </div>
            
            {/* Graphique simplifié */}
            <div className="h-64 w-full">
              <div className="flex h-48 items-end space-x-2">
                {paymentHistory.map((item, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-blue-500 rounded-t-sm" 
                      style={{ 
                        height: `${Math.min(100, (item.amount / 500) * 100)}%`,
                        backgroundColor: i === paymentHistory.length - 1 ? '#3b82f6' : '#93c5fd'
                      }}
                    ></div>
                    <div className="text-xs mt-2 text-gray-600">{item.month}</div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <div className="text-xs text-gray-500">Paiements mensuels</div>
                <div className="text-xs text-gray-500 font-medium">
                  {formatCurrency(paymentHistory.reduce((sum, item) => sum + item.amount, 0))}
                </div>
              </div>
            </div>
          </div>
          
          {/* Prêts récents */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Vos prêts récents</h3>
              <Link to="/client/loans" className="text-sm text-blue-600 hover:text-blue-800 flex items-center">
                Tous les prêts <FiArrowRight className="ml-1" />
              </Link>
            </div>
            
            {loanHistory.length === 0 ? (
              <div className="text-center py-8">
                <div className="mx-auto h-12 w-12 text-gray-400">
                  <FiCreditCard className="h-full w-full" />
                </div>
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun prêt</h3>
                <p className="mt-1 text-sm text-gray-500">Vous n'avez pas encore de prêts.</p>
                <div className="mt-6">
                  <Link
                    to="/client/loan-request"
                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                  >
                    <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                    Nouvelle demande
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden">
                <ul className="divide-y divide-gray-200">
                  {loanHistory.slice(0, 3).map((loan) => (
                    <li key={loan.id} className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="mr-4">
                            <span className={`inline-flex items-center justify-center h-8 w-8 rounded-full ${
                              loan.status === 'approuvé' ? 'bg-green-100' :
                              loan.status === 'rejeté' ? 'bg-red-100' : 'bg-yellow-100'
                            }`}>
                              {loan.status === 'approuvé' ? (
                                <FiCheckCircle className="h-5 w-5 text-green-600" />
                              ) : loan.status === 'rejeté' ? (
                                <FiXCircle className="h-5 w-5 text-red-600" />
                              ) : (
                                <FiClock className="h-5 w-5 text-yellow-600" />
                              )}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{loan.loan_type_name}</p>
                            <p className="text-sm text-gray-500">{formatCurrency(loan.amount)} • {loan.duration} mois</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <p className="text-xs text-gray-500">{formatDateShort(loan.submitted_at)}</p>
                          <Link
                            to={`/client/loans/${loan.id}`}
                            className="mt-1 text-sm text-blue-600 hover:text-blue-800"
                          >
                            Détails
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        
        {/* Colonne de droite - 1/3 */}
        <div className="space-y-8">
          {/* Stats des prêts */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Résumé des prêts</h3>
            
            <div className="space-y-4">
              {/* Total des prêts */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Nombre de prêts</span>
                <span className="text-sm font-medium text-gray-900">{stats.total}</span>
              </div>
              
              {/* Statuts des prêts avec barre de progression */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-green-700">{stats.approved} approuvés</span>
                  <span className="text-yellow-700">{stats.pending} en attente</span>
                  <span className="text-red-700">{stats.rejected} rejetés</span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden flex">
                  {stats.total > 0 && (
                    <>
                      <div 
                        className="bg-green-500 h-full" 
                        style={{ width: `${(stats.approved / stats.total) * 100}%` }}
                      ></div>
                      <div 
                        className="bg-yellow-500 h-full" 
                        style={{ width: `${(stats.pending / stats.total) * 100}%` }}
                      ></div>
                      <div 
                        className="bg-red-500 h-full" 
                        style={{ width: `${(stats.rejected / stats.total) * 100}%` }}
                      ></div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Prochains paiements */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Prochains paiements</h3>
            
            {upcomingPayments.length === 0 ? (
              <div className="text-center py-6">
                <div className="mx-auto h-10 w-10 text-gray-400">
                  <FiCalendar className="h-full w-full" />
                </div>
                <p className="mt-1 text-sm text-gray-500">Aucun paiement à venir</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingPayments.slice(0, 3).map((payment, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded-lg border border-gray-100 hover:bg-gray-50">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{formatCurrency(payment.montant)}</p>
                      <p className="text-xs text-gray-500">{formatDate(payment.date_echeance)}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      new Date(payment.date_echeance) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {new Date(payment.date_echeance) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                        ? 'Proche' 
                        : 'À venir'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Conseils et astuces */}
          <div className="bg-blue-50 p-6 rounded-lg shadow-sm border border-blue-200">
            <h3 className="text-lg font-medium text-blue-900 mb-2">💡 Le saviez-vous?</h3>
            <p className="text-sm text-blue-800">
              Regrouper vos prêts existants en un seul crédit peut vous permettre de réduire
              vos mensualités et simplifier la gestion de votre budget.
            </p>
            <Link to="/client/loan-request" className="mt-3 inline-block text-sm text-blue-700 hover:text-blue-900 font-medium">
              En savoir plus →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 