import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiArrowLeft, 
  FiDownload, 
  FiCheckCircle,
  FiAlertTriangle,
  FiClock
} from 'react-icons/fi';

const ClientRepayments = () => {
  const { clientId } = useParams();
  const [clientData, setClientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Récupérer le token d'authentification
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  // Fonction pour charger les données
  const fetchClientRepayments = async () => {
    setLoading(true);
    setError(null);

    try {
      const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000' 
        ? '/api/admin' 
        : '/credit/api/admin';

      const response = await axios.get(`${baseUrl}/repayments/client/${clientId}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (response.data.success) {
        setClientData(response.data.data);
      } else {
        throw new Error(response.data.message || 'Erreur lors de la récupération des données du client');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des données du client:', err);
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  // Charger les données au chargement du composant
  useEffect(() => {
    if (clientId) {
      fetchClientRepayments();
    }
  }, [clientId, token]);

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
        // Rafraîchir les données après le paiement
        fetchClientRepayments();
        
        // Afficher une notification de succès
        alert('Paiement marqué comme payé avec succès');
      }
    } catch (error) {
      console.error('Erreur lors du marquage du paiement:', error);
      alert('Erreur lors du marquage du paiement comme payé');
    }
  };

  // Générer un rapport CSV
  const generateCSVReport = () => {
    if (!clientData || !clientData.payments || clientData.payments.length === 0) {
      alert('Aucune donnée à exporter');
      return;
    }
    
    // Entêtes du CSV
    const headers = ['ID', 'Prêt', 'Montant', 'Date d\'échéance', 'Date de paiement', 'Statut', 'Retard (jours)'];
    
    // Convertir les données en format CSV
    const csvData = clientData.payments.map(payment => [
      payment.id,
      payment.loan_id,
      payment.amount,
      payment.due_date,
      payment.payment_date || '-',
      payment.status,
      payment.days_late
    ]);

    // Ajouter les entêtes
    csvData.unshift(headers);
    
    // Convertir en chaîne CSV
    const csvString = csvData.map(row => row.join(',')).join('\n');
    
    // Créer un Blob et un lien de téléchargement
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const clientName = clientData.client ? 
      `${clientData.client.first_name || ''}_${clientData.client.last_name || ''}`.replace(/\s+/g, '_') : 
      `client_${clientId}`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', `remboursements_${clientName}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  // Obtenir la classe CSS en fonction du statut du paiement
  const getStatusClass = (status, daysLate) => {
    if (status === 'payé') {
      return 'bg-green-100 text-green-800';
    }
    if (daysLate > 0) {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-yellow-100 text-yellow-800';
  };

  // Obtenir l'icône en fonction du statut du paiement
  const getStatusIcon = (status, daysLate) => {
    if (status === 'payé') {
      return <FiCheckCircle className="mr-1" />;
    }
    if (daysLate > 0) {
      return <FiAlertTriangle className="mr-1" />;
    }
    return <FiClock className="mr-1" />;
  };

  // Afficher l'indicateur de chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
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

  // Si aucune donnée n'est disponible
  if (!clientData) {
    return (
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <FiAlertTriangle className="h-5 w-5 text-yellow-400" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-yellow-700">Aucune donnée disponible pour ce client</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center">
          <h1 className="text-2xl font-semibold text-gray-800 mb-4 md:mb-0 flex items-center">
            <FiUser className="mr-2" />
            Remboursements du client
          </h1>
          <div className="flex space-x-3">
            <Link
              to="/admin/repayments"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Link>
            <button
              onClick={generateCSVReport}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiDownload className="mr-2 h-4 w-4" />
              Exporter CSV
            </button>
          </div>
        </div>
      </div>

      {/* Informations du client */}
      {clientData.client && (
        <div className="p-6 bg-gray-50 border-b border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Informations du client</h3>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Nom :</strong> {clientData.client.first_name} {clientData.client.last_name}
              </p>
              {clientData.client.email && (
                <p className="text-sm text-gray-500 mb-1 flex items-center">
                  <FiMail className="mr-1" />
                  <a href={`mailto:${clientData.client.email}`} className="hover:text-blue-600">
                    {clientData.client.email}
                  </a>
                </p>
              )}
              {clientData.client.phone && (
                <p className="text-sm text-gray-500 mb-1 flex items-center">
                  <FiPhone className="mr-1" />
                  <a href={`tel:${clientData.client.phone}`} className="hover:text-blue-600">
                    {clientData.client.phone}
                  </a>
                </p>
              )}
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Résumé des prêts</h3>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Nombre de prêts actifs :</strong> {clientData.loans ? clientData.loans.length : 0}
              </p>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Montant total emprunté :</strong> {formatCurrency(clientData.summary.total_amount)}
              </p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Résumé des paiements</h3>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Déjà remboursé :</strong> {formatCurrency(clientData.summary.paid_amount)}
              </p>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Montant restant :</strong> {formatCurrency(clientData.summary.remaining_amount)}
              </p>
              <p className="text-sm text-gray-500 mb-1">
                <strong>Paiements en retard :</strong> {clientData.summary.late_payments}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Liste des prêts */}
      {clientData.loans && clientData.loans.length > 0 && (
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Prêts actifs</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Durée (mois)
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {clientData.loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {loan.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {loan.loan_type_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatCurrency(loan.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {loan.duration}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(loan.submitted_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link
                        to={`/admin/loans/${loan.id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Voir détails
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Liste des paiements */}
      <div className="p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Échéancier de remboursement</h2>
        
        {clientData.payments && clientData.payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Prêt
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Échéance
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
                {clientData.payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Link
                        to={`/admin/loans/${payment.loan_id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        {payment.loan_id}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(payment.due_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(payment.payment_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusClass(payment.status, payment.days_late)}`}>
                        {getStatusIcon(payment.status, payment.days_late)}
                        {payment.status === 'payé' 
                          ? 'Payé' 
                          : payment.days_late > 0 
                            ? `En retard (${payment.days_late} jours)` 
                            : 'En attente'
                        }
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {payment.status === 'en_attente' && (
                        <button
                          onClick={() => handleMarkAsPaid(payment.id)}
                          className="text-green-600 hover:text-green-900"
                        >
                          <FiCheckCircle className="h-5 w-5 inline mr-1" />
                          Marquer payé
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-md">
            <p className="text-sm text-yellow-700">
              Aucun paiement programmé pour ce client.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientRepayments; 