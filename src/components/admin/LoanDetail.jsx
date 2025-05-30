import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiCalendar, 
  FiDollarSign, 
  FiClock,
  FiFileText,
  FiCheckCircle,
  FiXCircle,
  FiArrowLeft,
  FiEdit,
  FiDownload,
  FiSend,
  FiMessageSquare,
  FiInfo
} from 'react-icons/fi';

const LoanDetail = () => {
  const { loanId } = useParams();
  const navigate = useNavigate();
  
  // États
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [statusChange, setStatusChange] = useState({
    status: '',
    notes: ''
  });
  const [comment, setComment] = useState({
    text: '',
    type: 'internal' // Type par défaut: interne (visible uniquement par les administrateurs)
  });
  
  // Récupérer le token admin
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  
  // Fonction pour charger les données du prêt
  const fetchLoanDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.get(`/api/admin/loans/${loanId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setLoan(response.data.data);
        setStatusChange({
          status: response.data.data.status,
          notes: response.data.data.notes || ''
        });
      }
      
    } catch (err) {
      console.error('Erreur lors du chargement des détails du prêt:', err);
      setError(err.response?.data?.message || err.message || 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  }, [loanId, token]);
  
  // Charger les données au chargement du composant
  useEffect(() => {
    fetchLoanDetails();
  }, [fetchLoanDetails]);
  
  // Fonction pour gérer le changement de statut
  const handleStatusChange = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.put(`/api/admin/loans/${loanId}/status`, statusChange, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        // Envoyer un email de notification
        try {
          await axios.post(`/api/admin/loans/${loanId}/notify-status`, {
            status: statusChange.status,
            notes: statusChange.notes
          }, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
        } catch (emailError) {
          console.error('Erreur lors de l\'envoi de l\'email:', emailError);
          // Ne pas bloquer le processus si l'email échoue
        }

        setShowStatusModal(false);
        fetchLoanDetails(); // Recharger les données
      }
      
    } catch (err) {
      console.error('Erreur lors de la mise à jour du statut:', err);
      alert(err.response?.data?.message || 'Erreur lors de la mise à jour du statut');
    }
  };
  
  // Fonction pour ajouter un commentaire (à implémenter côté serveur)
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Cette API doit être implémentée côté serveur
      const response = await axios.post(`/api/admin/loans/${loanId}/comments`, comment, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setShowCommentModal(false);
        setComment({ text: '', type: 'internal' });
        fetchLoanDetails(); // Recharger les données
      }
      
    } catch (err) {
      console.error('Erreur lors de l\'ajout du commentaire:', err);
      alert(err.response?.data?.message || 'Erreur lors de l\'ajout du commentaire');
    }
  };
  
  // Fonction pour télécharger un document
  const downloadDocument = async (documentId, filename) => {
    try {
      const response = await axios.get(`/api/loans/documents/${documentId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` },
        responseType: 'blob' // Important pour le téléchargement de fichiers
      });

      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename); // Nom du fichier
      document.body.appendChild(link);
      link.click();
      
      // Nettoyer
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur lors du téléchargement:', error);
      alert('Erreur lors du téléchargement du document');
    }
  };
  
  // Fonction pour afficher le statut avec icône
  const getStatusBadge = (status) => {
    switch (status) {
      case 'approuvé':
        return (
          <span className="flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-2" />
            Approuvé
          </span>
        );
      case 'rejeté':
        return (
          <span className="flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
            <FiXCircle className="mr-2" />
            Rejeté
          </span>
        );
      default:
        return (
          <span className="flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
            <FiClock className="mr-2" />
            En attente
          </span>
        );
    }
  };
  
  // Fonction pour formater les montants
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };
  
  // Fonction pour formater les dates
  const formatDate = (dateString) => {
    if (!dateString) return 'Non disponible';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
        <p className="ml-3 text-gray-700">Chargement des détails...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <FiXCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Erreur lors du chargement</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <div className="-mx-2 -my-1.5 flex">
                  <button
                    onClick={fetchLoanDetails}
                    className="mx-2 my-1.5 rounded-md bg-red-50 px-2 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:ring-offset-red-50"
                  >
                    Réessayer
                  </button>
                  <button
                    onClick={() => navigate('/admin/loans')}
                    className="mx-2 my-1.5 rounded-md bg-red-50 px-2 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:ring-offset-red-50"
                  >
                    Retour à la liste
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  if (!loan) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <p className="text-gray-500">Aucune information disponible pour ce prêt.</p>
          <button
            onClick={() => navigate('/admin/loans')}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiArrowLeft className="mr-2" />
            Retour à la liste
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <button
            onClick={() => navigate('/admin/loans')}
            className="mb-4 flex items-center text-sm text-blue-600 hover:text-blue-800"
          >
            <FiArrowLeft className="mr-1" />
            Retour à la liste
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">
            Demande de prêt #{loan.id}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Demande soumise le {loan.submitted_at ? formatDate(loan.submitted_at) : 'Non disponible'}
          </p>
        </div>
        
        <div className="flex mt-4 md:mt-0 space-x-3">
          <button
            onClick={() => setShowStatusModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiEdit className="mr-2 -ml-1 h-5 w-5" />
            Modifier le statut
          </button>
          <button
            onClick={() => setShowCommentModal(true)}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiMessageSquare className="mr-2 -ml-1 h-5 w-5" />
            Ajouter un commentaire
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Informations principales */}
        <div className="md:col-span-2">
          {/* Statut et détails du prêt */}
          <div className="bg-white shadow rounded-lg overflow-hidden mb-6">
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Détails du prêt</h2>
              <div>{getStatusBadge(loan.status)}</div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Type de prêt</h3>
                  <p className="mt-1 text-sm text-gray-900">{loan.loan_type}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Montant</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatCurrency(loan.amount)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Durée</h3>
                  <p className="mt-1 text-sm text-gray-900">{loan.duration} mois</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Taux d'intérêt</h3>
                  <p className="mt-1 text-sm text-gray-900">{loan.interest_rate ? `${(Number(loan.interest_rate) * 100).toFixed(2)}%` : 'Non spécifié'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Mensualité</h3>
                  <p className="mt-1 text-sm text-gray-900">{loan.monthly_payment ? formatCurrency(loan.monthly_payment) : 'Non calculée'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Dernière mise à jour</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(loan.last_update)}</p>
                </div>
              </div>
              
              {loan.notes && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-500">Notes sur la demande</h3>
                  <div className="mt-1 p-3 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-900">{loan.notes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Échéances de paiement */}
          {loan.status === 'approuvé' && loan.payments && loan.payments.length > 0 && (
            <div className="bg-white shadow rounded-lg overflow-hidden mb-6">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-medium text-gray-900">Échéances de paiement</h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        N°
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date d'échéance
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Montant
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Statut
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date de paiement
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {loan.payments.map((payment, index) => (
                      <tr key={payment.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {index + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(payment.due_date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {payment.status === 'payé' ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              Payé
                            </span>
                          ) : payment.status === 'en_retard' ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                              En retard
                            </span>
                          ) : (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                              En attente
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {payment.payment_date ? formatDate(payment.payment_date) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        
        {/* Informations client et actions rapides */}
        <div className="md:col-span-1">
          {/* Informations client */}
          <div className="bg-white shadow rounded-lg overflow-hidden mb-6">
            <div className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-medium text-gray-900">Informations client</h2>
            </div>
            
            <div className="p-6">
              <div className="flex items-center mb-6">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <FiUser className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">{loan.client_name}</h3>
                  <p className="text-sm text-gray-500">ID: {loan.user_id}</p>
                </div>
              </div>
              
              <div className="mt-6 space-y-4">
                <div className="flex items-center">
                  <FiMail className="h-5 w-5 text-gray-400 mr-2" />
                  <a href={`mailto:${loan.client_email}`} className="text-sm text-blue-600 hover:text-blue-800">
                    {loan.client_email}
                  </a>
                </div>
                
                {loan.client_phone && (
                  <div className="flex items-center">
                    <FiPhone className="h-5 w-5 text-gray-400 mr-2" />
                    <a href={`tel:${loan.client_phone}`} className="text-sm text-blue-600 hover:text-blue-800">
                      {loan.client_phone}
                    </a>
                  </div>
                )}
              </div>
              
              <div className="mt-6 border-t border-gray-200 pt-4">
                <button
                  onClick={() => navigate(`/admin/users/${loan.user_id}`)}
                  className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <FiUser className="mr-2 -ml-1 h-5 w-5" />
                  Voir profil complet
                </button>
              </div>
            </div>
          </div>
          
          {/* Résumé financier */}
          {loan.status === 'approuvé' && (
            <div className="bg-white shadow rounded-lg overflow-hidden mb-6">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-medium text-gray-900">Résumé financier</h2>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-600">Montant emprunté</span>
                    <span className="text-sm font-medium text-gray-900">{formatCurrency(loan.amount)}</span>
                  </div>
                  
                  {loan.monthly_payment && loan.duration && (
                    <>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-600">Total à rembourser</span>
                        <span className="text-sm font-medium text-gray-900">
                          {formatCurrency(loan.monthly_payment * loan.duration)}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-600">Intérêts totaux</span>
                        <span className="text-sm font-medium text-red-600">
                          {formatCurrency((loan.monthly_payment * loan.duration) - loan.amount)}
                        </span>
                      </div>
                    </>
                  )}
                  
                  {loan.payments && (
                    <>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-600">Paiements effectués</span>
                        <span className="text-sm font-medium text-green-600">
                          {loan.payments.filter(p => p.status === 'payé').length} / {loan.payments.length}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-gray-600">Montant remboursé</span>
                        <span className="text-sm font-medium text-green-600">
                          {formatCurrency(
                            loan.payments
                              .filter(p => p.status === 'payé')
                              .reduce((total, p) => total + parseFloat(p.amount), 0)
                          )}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Indicateurs de performance */}
      {loan.status === 'approuvé' && loan.payments && loan.payments.length > 0 && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FiCheckCircle className="h-6 w-6 text-green-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Taux de ponctualité
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {Math.round((loan.payments.filter(p => p.status === 'payé').length / loan.payments.length) * 100)}%
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FiClock className="h-6 w-6 text-yellow-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Paiements en retard
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {loan.payments.filter(p => p.status === 'en_retard').length}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FiDollarSign className="h-6 w-6 text-blue-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Progression
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {Math.round((loan.payments.filter(p => p.status === 'payé').length / loan.payments.length) * 100)}%
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FiCalendar className="h-6 w-6 text-purple-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Prochaine échéance
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {(() => {
                        const nextPayment = loan.payments.find(p => p.status === 'en_attente');
                        if (nextPayment) {
                          const daysUntil = Math.ceil((new Date(nextPayment.due_date) - new Date()) / (1000 * 60 * 60 * 24));
                          return daysUntil > 0 ? `${daysUntil}j` : 'Échue';
                        }
                        return 'Terminé';
                      })()}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal pour changer le statut */}
      {showStatusModal && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleStatusChange}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
                      <FiEdit className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900">
                        Modifier le statut de la demande
                      </h3>
                      <div className="mt-4 space-y-4">
                        <div>
                          <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                            Statut
                          </label>
                          <select
                            id="status"
                            name="status"
                            value={statusChange.status}
                            onChange={(e) => setStatusChange({ ...statusChange, status: e.target.value })}
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                          >
                            <option value="en_attente">En attente</option>
                            <option value="approuvé">Approuvé</option>
                            <option value="rejeté">Rejeté</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                            Notes (visible par les administrateurs seulement)
                          </label>
                          <textarea
                            id="notes"
                            name="notes"
                            rows="4"
                            value={statusChange.notes}
                            onChange={(e) => setStatusChange({ ...statusChange, notes: e.target.value })}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            placeholder="Ajoutez des notes concernant ce changement de statut..."
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStatusModal(false)}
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
      
      {/* Modal pour ajouter un commentaire */}
      {showCommentModal && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleCommentSubmit}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
                      <FiMessageSquare className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900">
                        Ajouter un commentaire
                      </h3>
                      <div className="mt-4 space-y-4">
                        <div>
                          <label htmlFor="comment-text" className="block text-sm font-medium text-gray-700">
                            Commentaire
                          </label>
                          <textarea
                            id="comment-text"
                            name="text"
                            rows="4"
                            value={comment.text}
                            onChange={(e) => setComment({ ...comment, text: e.target.value })}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            placeholder="Saisissez votre commentaire..."
                            required
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Ajouter
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCommentModal(false)}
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

export default LoanDetail; 