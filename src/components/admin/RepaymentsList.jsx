import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  FiSearch, 
  FiFilter, 
  FiDownload, 
  FiCheckCircle, 
  FiXCircle, 
  FiClock, 
  FiAlertTriangle,
  FiUser,
  FiDollarSign,
  FiCalendar,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const RepaymentsList = () => {
  // État local
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filteredRepayments, setFilteredRepayments] = useState([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showClientRepayments, setShowClientRepayments] = useState(false);

  // Filtres
  const [filters, setFilters] = useState({
    status: '',
    clientName: '',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: ''
  });

  // État pour le tri
  const [sortBy, setSortBy] = useState('due_date');
  const [sortDirection, setSortDirection] = useState('asc');

  // Récupérer le token d'authentification
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  // Fonction pour charger les données
  const fetchRepayments = async () => {
    setLoading(true);
    setError(null);

    try {
      const baseUrl = window.location.hostname === 'localhost' && window.location.port === '3000' 
        ? '/api/admin' 
        : '/credit/api/admin';

      const response = await axios.get(`${baseUrl}/repayments`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (response.data.success) {
        setRepayments(response.data.data);
        setFilteredRepayments(response.data.data);
      } else {
        throw new Error(response.data.message || 'Erreur lors de la récupération des remboursements');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des remboursements:', err);
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  // Charger les données au chargement du composant
  useEffect(() => {
    fetchRepayments();
  }, [token]);

  // Fonction pour grouper les remboursements par client
  const groupRepaymentsByClient = (repayments) => {
    // Créer un objet pour stocker les remboursements les plus proches pour chaque client
    const clientsMap = {};
    const currentDate = new Date();
    
    // Pour chaque remboursement, vérifier s'il est plus proche de la date actuelle que celui déjà enregistré
    repayments.forEach(repayment => {
      const clientId = repayment.user_id;
      const dueDate = new Date(repayment.due_date);
      
      // Si c'est le premier remboursement pour ce client ou si c'est un remboursement plus proche
      if (!clientsMap[clientId] || 
          Math.abs(dueDate - currentDate) < Math.abs(new Date(clientsMap[clientId].due_date) - currentDate)) {
        clientsMap[clientId] = repayment;
      }
    });
    
    // Convertir l'objet en tableau
    return Object.values(clientsMap);
  };

  // Appliquer les filtres lorsqu'ils changent
  useEffect(() => {
    if (showClientRepayments && selectedClient) {
      // Si on affiche les remboursements d'un client spécifique
      const clientRepayments = repayments.filter(repayment => 
        repayment.user_id === selectedClient.user_id
      );
      setFilteredRepayments(clientRepayments);
    } else {
      // Sinon, appliquer les filtres normaux et grouper par client
      let result = [...repayments];

      // Filtrer par statut
      if (filters.status) {
        result = result.filter(repayment => repayment.status === filters.status);
      }

      // Filtrer par nom du client
      if (filters.clientName) {
        const query = filters.clientName.toLowerCase();
        result = result.filter(repayment => 
          repayment.client_name.toLowerCase().includes(query)
        );
      }

      // Filtrer par date d'échéance - début
      if (filters.startDate) {
        const startDate = new Date(filters.startDate);
        result = result.filter(repayment => {
          const dueDate = new Date(repayment.due_date);
          return dueDate >= startDate;
        });
      }

      // Filtrer par date d'échéance - fin
      if (filters.endDate) {
        const endDate = new Date(filters.endDate);
        result = result.filter(repayment => {
          const dueDate = new Date(repayment.due_date);
          return dueDate <= endDate;
        });
      }

      // Filtrer par montant - minimum
      if (filters.minAmount) {
        const minAmount = parseFloat(filters.minAmount);
        result = result.filter(repayment => parseFloat(repayment.amount) >= minAmount);
      }

      // Filtrer par montant - maximum
      if (filters.maxAmount) {
        const maxAmount = parseFloat(filters.maxAmount);
        result = result.filter(repayment => parseFloat(repayment.amount) <= maxAmount);
      }

      // Trier les résultats
      result.sort((a, b) => {
        let comparison = 0;
        
        if (sortBy === 'due_date') {
          comparison = new Date(a.due_date) - new Date(b.due_date);
        } else if (sortBy === 'amount') {
          comparison = parseFloat(a.amount) - parseFloat(b.amount);
        } else if (sortBy === 'client_name') {
          comparison = a.client_name.localeCompare(b.client_name);
        } else if (sortBy === 'loan_type') {
          comparison = a.loan_type.localeCompare(b.loan_type);
        }
        
        return sortDirection === 'asc' ? comparison : -comparison;
      });

      // Grouper par client (uniquement si on n'affiche pas les remboursements d'un client spécifique)
      const groupedResult = groupRepaymentsByClient(result);
      setFilteredRepayments(groupedResult);
    }
  }, [filters, sortBy, sortDirection, repayments, selectedClient, showClientRepayments]);

  // Gérer le changement des filtres
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Réinitialiser les filtres
  const resetFilters = () => {
    setFilters({
      status: '',
      clientName: '',
      startDate: '',
      endDate: '',
      minAmount: '',
      maxAmount: ''
    });
  };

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
        // Mettre à jour l'état local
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
        
        // Afficher une notification de succès
        alert('Paiement marqué comme payé avec succès');
      }
    } catch (error) {
      console.error('Erreur lors du marquage du paiement:', error);
      alert('Erreur lors du marquage du paiement comme payé');
    }
  };

  // Générer un rapport PDF des remboursements
  const generatePDFReport = () => {
    // Fonction de formatage spéciale pour PDF
    const formatCurrencyForPdf = (amount) => {
      const number = Number(amount);
      const str = number.toString();
      const parts = [];
      for (let i = str.length; i > 0; i -= 3) {
        const start = Math.max(0, i - 3);
        parts.unshift(str.slice(start, i));
      }
      return parts.join(',') + ' DH';
    };
    
    // Créer une nouvelle instance PDF
    const doc = new jsPDF('landscape', 'mm', 'a4');
    
    // Configuration des couleurs
    const primaryColor = [41, 128, 185];
    const secondaryColor = [52, 73, 94];
    
    // En-tête du document
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, 297, 30, 'F');
    
    // Logo/Titre
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('BANK AWB', 20, 18);
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text('Rapport des Remboursements', 20, 25);
    
    // Date et heure d'exportation
    const currentDate = new Date();
    const dateStr = currentDate.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    doc.setFontSize(10);
    doc.text(`Généré le ${dateStr}`, 200, 18);
    
    // Statistiques résumées
    const totalRepayments = filteredRepayments.length;
    const totalAmount = filteredRepayments.reduce((sum, repayment) => sum + Number(repayment.amount), 0);
    const paidRepayments = filteredRepayments.filter(repayment => repayment.status === 'payé').length;
    const pendingRepayments = filteredRepayments.filter(repayment => repayment.status === 'en_attente').length;
    
    // Boîte de résumé
    doc.setFillColor(248, 249, 250);
    doc.rect(20, 40, 257, 25, 'F');
    
    doc.setTextColor(...secondaryColor);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('RÉSUMÉ EXÉCUTIF', 25, 48);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total: ${totalRepayments}`, 25, 55);
    doc.text(`Montant: ${formatCurrencyForPdf(totalAmount)}`, 70, 55);
    doc.text(`Payés: ${paidRepayments}`, 140, 55);
    doc.text(`En attente: ${pendingRepayments}`, 180, 55);
    
    // Tableau simple pour commencer
    const tableHeaders = ['ID', 'Client', 'Type', 'Montant', 'Échéance', 'Statut'];
    const tableRows = filteredRepayments.map(repayment => [
      repayment.id.toString(),
      repayment.client_name,
      repayment.loan_type,
      formatCurrencyForPdf(repayment.amount),
      repayment.due_date ? new Date(repayment.due_date).toLocaleDateString('fr-FR') : 'N/A',
      repayment.status
    ]);
    
    autoTable(doc, {
      head: [tableHeaders],
      body: tableRows,
      startY: 75,
      styles: { 
        fontSize: 9, 
        cellPadding: 3,
        lineWidth: 0.1,
        lineColor: [200, 200, 200]
      },
      headStyles: { 
        fillColor: primaryColor, 
        textColor: [255, 255, 255], 
        fontStyle: 'bold',
        fontSize: 10
      },
      alternateRowStyles: { fillColor: [248, 249, 250] },
      columnStyles: {
        0: { cellWidth: 15, halign: 'center' }, // ID
        1: { cellWidth: 50 }, // Client
        2: { cellWidth: 45 }, // Type
        3: { cellWidth: 35, halign: 'right' }, // Montant
        4: { cellWidth: 30, halign: 'center' }, // Échéance
        5: { cellWidth: 25, halign: 'center' } // Statut
      },
      didParseCell: function(data) {
        // Colorer les statuts
        if (data.column.index === 5) { // Colonne Statut
          const status = data.cell.raw;
          if (status === 'payé') {
            data.cell.styles.fillColor = [212, 237, 218];
            data.cell.styles.textColor = [21, 87, 36];
          } else if (status === 'en_attente') {
            data.cell.styles.fillColor = [255, 243, 205];
            data.cell.styles.textColor = [133, 77, 14];
          }
        }
      },
      margin: { left: 20, right: 20 }
    });
    
    // Pied de page
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      
      // Ligne de séparation
      doc.setDrawColor(...primaryColor);
      doc.setLineWidth(0.5);
      doc.line(20, 190, 277, 190);
      
      // Informations de pied de page
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text('Bank AWB - Système de Gestion des Remboursements', 20, 195);
      doc.text(`Page ${i} sur ${pageCount}`, 240, 195);
      
      // Note de confidentialité
      doc.setFontSize(7);
      doc.text('Document confidentiel - Usage interne uniquement', 20, 200);
    }
    
    // Télécharger le PDF
    const fileName = `rapport_remboursements_${currentDate.toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
  };

  // Formater la monnaie
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD'
    }).format(amount);
  };

  // Formater les dates
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

  // Obtenir le badge de statut
  const getStatusBadge = (status) => {
    switch (status) {
      case 'payé':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" />
            Payé
          </span>
        );
      case 'en_attente':
        const today = new Date();
        const dueDate = new Date(status.due_date);
        
        if (dueDate < today) {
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

  // Afficher tous les remboursements d'un client
  const handleShowClientRepayments = (client) => {
    setSelectedClient(client);
    setShowClientRepayments(true);
  };

  // Revenir à la vue par défaut
  const handleBackToAll = () => {
    setSelectedClient(null);
    setShowClientRepayments(false);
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

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      {/* Petit débogage temporaire */}
      {repayments.length === 0 && (
        <div className="p-4 bg-yellow-50 border-b border-yellow-200 text-yellow-800">
          <h3 className="font-bold">Aucun remboursement trouvé</h3>
          <p>Vérifications à faire:</p>
          <ul className="list-disc pl-5 mt-2">
            <li>Assurez-vous qu'il y a au moins un prêt avec le statut "approuvé" dans la base de données</li>
            <li>Vérifiez que des échéances de paiement ont été créées pour ce prêt</li>
            <li>Vérifiez les logs du serveur pour plus de détails</li>
          </ul>
          <button 
            onClick={fetchRepayments}
            className="mt-3 bg-blue-600 hover:bg-blue-700 text-white py-1 px-3 rounded text-sm"
          >
            Rafraîchir les données
          </button>
        </div>
      )}
      
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center">
          <h1 className="text-2xl font-semibold text-gray-800 mb-4 md:mb-0">
            {showClientRepayments && selectedClient 
              ? `Remboursements de ${selectedClient.client_name}` 
              : 'Gestion des remboursements'}
          </h1>
          <div className="flex space-x-3">
            {showClientRepayments && (
              <button
                onClick={handleBackToAll}
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
              >
                Retour à la liste
              </button>
            )}
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiFilter className="mr-2 h-4 w-4" />
              Filtres
              {filterOpen ? (
                <FiChevronUp className="ml-1 h-4 w-4" />
              ) : (
                <FiChevronDown className="ml-1 h-4 w-4" />
              )}
            </button>
            <button
              onClick={generatePDFReport}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
            >
              <FiDownload className="mr-2 h-4 w-4" />
              Exporter PDF
            </button>
          </div>
        </div>
      </div>

      {/* Panneau de filtres */}
      {filterOpen && (
        <div className="p-6 bg-gray-50 border-b border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <option value="payé">Payé</option>
                <option value="en_attente">En attente</option>
              </select>
            </div>

            <div>
              <label htmlFor="clientName" className="block text-sm font-medium text-gray-700">
                Client
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiUser className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  name="clientName"
                  id="clientName"
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                  placeholder="Nom du client"
                  value={filters.clientName}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                  Date début
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiCalendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    name="startDate"
                    id="startDate"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    value={filters.startDate}
                    onChange={handleFilterChange}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                  Date fin
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiCalendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    name="endDate"
                    id="endDate"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    value={filters.endDate}
                    onChange={handleFilterChange}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="minAmount" className="block text-sm font-medium text-gray-700">
                  Montant min
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiDollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    name="minAmount"
                    id="minAmount"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    placeholder="0"
                    value={filters.minAmount}
                    onChange={handleFilterChange}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="maxAmount" className="block text-sm font-medium text-gray-700">
                  Montant max
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiDollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    name="maxAmount"
                    id="maxAmount"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    placeholder="10000"
                    value={filters.maxAmount}
                    onChange={handleFilterChange}
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-3 flex justify-end">
              <button
                onClick={resetFilters}
                className="ml-3 inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table des remboursements */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => {
                  setSortBy('client_name');
                  setSortDirection(sortBy === 'client_name' && sortDirection === 'asc' ? 'desc' : 'asc');
                }}
              >
                Client
                {sortBy === 'client_name' && (
                  sortDirection === 'asc' ? <FiChevronUp className="inline ml-1" /> : <FiChevronDown className="inline ml-1" />
                )}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => {
                  setSortBy('loan_type');
                  setSortDirection(sortBy === 'loan_type' && sortDirection === 'asc' ? 'desc' : 'asc');
                }}
              >
                Type de prêt
                {sortBy === 'loan_type' && (
                  sortDirection === 'asc' ? <FiChevronUp className="inline ml-1" /> : <FiChevronDown className="inline ml-1" />
                )}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => {
                  setSortBy('amount');
                  setSortDirection(sortBy === 'amount' && sortDirection === 'asc' ? 'desc' : 'asc');
                }}
              >
                Montant
                {sortBy === 'amount' && (
                  sortDirection === 'asc' ? <FiChevronUp className="inline ml-1" /> : <FiChevronDown className="inline ml-1" />
                )}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => {
                  setSortBy('due_date');
                  setSortDirection(sortBy === 'due_date' && sortDirection === 'asc' ? 'desc' : 'asc');
                }}
              >
                Échéance
                {sortBy === 'due_date' && (
                  sortDirection === 'asc' ? <FiChevronUp className="inline ml-1" /> : <FiChevronDown className="inline ml-1" />
                )}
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
            {filteredRepayments.length > 0 ? (
              filteredRepayments.map((repayment) => (
                <tr key={repayment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      <Link 
                        to={`/admin/repayments/client/${repayment.user_id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        {repayment.client_name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{repayment.loan_type}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatCurrency(repayment.amount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(repayment.due_date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(repayment.payment_date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(repayment.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {!showClientRepayments && (
                      <button
                        onClick={() => handleShowClientRepayments(repayment)}
                        className="text-indigo-600 hover:text-indigo-900 mr-3"
                      >
                        Suivi
                      </button>
                    )}
                    {repayment.status === 'en_attente' && (
                      <button
                        onClick={() => handleMarkAsPaid(repayment.id)}
                        className="text-green-600 hover:text-green-900 mr-3"
                      >
                        <FiCheckCircle className="h-5 w-5 inline" /> Marquer payé
                      </button>
                    )}
                    <Link 
                      to={`/admin/loans/${repayment.loan_id}`}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Voir prêt
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">
                  Aucun remboursement trouvé
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination et stats */}
      <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
        <div className="flex-1 flex justify-between sm:hidden">
          <button className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
            Précédent
          </button>
          <button className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
            Suivant
          </button>
        </div>
        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-700">
              Affichage de <span className="font-medium">{filteredRepayments.length}</span>{' '}
              remboursements sur <span className="font-medium">{repayments.length}</span>
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-700">
              Total: <span className="font-medium">
                {formatCurrency(
                  filteredRepayments.reduce((sum, item) => sum + parseFloat(item.amount), 0)
                )}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RepaymentsList; 