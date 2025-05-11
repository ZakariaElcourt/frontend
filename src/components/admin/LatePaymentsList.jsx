import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { FiAlertTriangle, FiMail, FiPhone, FiCheckCircle, FiClock, FiArrowLeft } from 'react-icons/fi';

const LatePaymentsList = () => {
  const [latePayments, setLatePayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalAmount: 0,
    averageDaysLate: 0,
    maxDaysLate: 0,
    count: 0
  });

  // Récupérer le token d'authentification
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  // Fonction pour charger les données
  const fetchLatePayments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000' 
        ? '/api/admin' 
        : '/credit/api/admin';

      const response = await axios.get(`${baseUrl}/repayments/late`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (response.data.success) {
        const payments = response.data.data;
        setLatePayments(payments);
        
        // Calculer les statistiques
        if (payments.length > 0) {
          const totalAmount = payments.reduce((sum, item) => sum + parseFloat(item.amount), 0);
          const totalDaysLate = payments.reduce((sum, item) => sum + parseInt(item.days_late), 0);
          const maxDaysLate = Math.max(...payments.map(item => parseInt(item.days_late)));
          
          setStats({
            totalAmount,
            averageDaysLate: Math.round(totalDaysLate / payments.length),
            maxDaysLate,
            count: payments.length
          });
        }
      } else {
        throw new Error(response.data.message || 'Erreur lors de la récupération des paiements en retard');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des paiements en retard:', err);
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Charger les données au chargement du composant
  useEffect(() => {
    fetchLatePayments();
  }, [fetchLatePayments]);

  // Marquer un paiement comme payé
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
        // Mettre à jour l'état local en supprimant le paiement marqué comme payé
        setLatePayments(prev => prev.filter(item => item.id !== paymentId));
        
        // Mettre à jour les statistiques
        setStats(prev => ({
          ...prev,
          count: prev.count - 1
        }));
        
        // Afficher une notification de succès
        alert('Paiement marqué comme payé avec succès');
      }
    } catch (error) {
      console.error('Erreur lors du marquage du paiement:', error);
      alert('Erreur lors du marquage du paiement comme payé');
    }
  };

  // Envoyer un rappel par email
  const sendEmailReminder = async (clientEmail, clientName, amount, dueDate) => {
    try {
      // Cette fonction simule l'envoi d'un email (à implémenter avec une API d'envoi d'emails)
      console.log(`Envoi d'un rappel par email à ${clientName} (${clientEmail}) pour le paiement de ${amount}€ dû le ${dueDate}`);
      alert(`Un rappel a été envoyé à ${clientEmail}`);
    } catch (error) {
      console.error('Erreur lors de l\'envoi du rappel:', error);
      alert('Erreur lors de l\'envoi du rappel par email');
    }
  };

  // Formater la monnaie
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  // Formater les dates
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

  // Afficher l'indicateur de chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  // Afficher le message d'erreur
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

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="p-6 border-b border-gray-200 bg-red-50">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center">
          <h1 className="text-2xl font-semibold text-gray-800 mb-4 md:mb-0 flex items-center">
            <FiAlertTriangle className="text-red-500 mr-2" />
            Paiements en retard
          </h1>
          <div className="flex space-x-3">
            <Link
              to="/admin/repayments"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiArrowLeft className="mr-2 h-4 w-4" />
              Retour aux remboursements
            </Link>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="p-6 bg-gray-50 border-b border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Nombre de retards</h3>
            <p className="mt-1 text-2xl font-semibold text-red-600">{stats.count}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Montant total</h3>
            <p className="mt-1 text-2xl font-semibold text-red-600">{formatCurrency(stats.totalAmount)}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Retard moyen</h3>
            <p className="mt-1 text-2xl font-semibold text-red-600">{stats.averageDaysLate} jours</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Retard maximum</h3>
            <p className="mt-1 text-2xl font-semibold text-red-600">{stats.maxDaysLate} jours</p>
          </div>
        </div>
      </div>

      {/* Liste des paiements en retard */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Client
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contact
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Montant
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Échéance
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Retard
              </th>
              <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {latePayments.length > 0 ? (
              latePayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      <Link 
                        to={`/admin/loans/${payment.loan_id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        {payment.client_name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500">
                      <div className="flex items-center">
                        <FiMail className="mr-1" />
                        <a href={`mailto:${payment.client_email}`} className="hover:text-blue-600">
                          {payment.client_email}
                        </a>
                      </div>
                      {payment.client_phone && (
                        <div className="flex items-center mt-1">
                          <FiPhone className="mr-1" />
                          <a href={`tel:${payment.client_phone}`} className="hover:text-blue-600">
                            {payment.client_phone}
                          </a>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(payment.due_date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      payment.days_late > 30 ? 'bg-red-100 text-red-800' : 
                      payment.days_late > 15 ? 'bg-orange-100 text-orange-800' : 
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {payment.days_late} jours
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => sendEmailReminder(
                        payment.client_email, 
                        payment.client_name, 
                        payment.amount, 
                        payment.due_date
                      )}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <FiMail className="h-5 w-5 inline mr-1" /> Rappel
                    </button>
                    <button
                      onClick={() => handleMarkAsPaid(payment.id)}
                      className="text-green-600 hover:text-green-900"
                    >
                      <FiCheckCircle className="h-5 w-5 inline mr-1" /> Marqué payé
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">
                  Aucun paiement en retard
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LatePaymentsList; 