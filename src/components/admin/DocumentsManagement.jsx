import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { FiDownload, FiFile, FiSearch, FiUser, FiCalendar, FiFilter, FiAlertTriangle, FiRefreshCw, FiEye, FiX, FiExternalLink, FiArrowRight, FiInfo } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const DocumentsManagement = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filterStats, setFilterStats] = useState({
    all: 0,
    pending: 0,
    rejected: 0,
    approved: 0
  });

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    let allDocuments = [];

    try {
      // Étape 1: Récupérer tous les prêts
      const loansResponse = await axios.get('/api/admin/loans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!loansResponse.data.success) {
        throw new Error('Échec de la récupération des prêts');
      }

      const loans = loansResponse.data.data;

      // Étape 2: Pour chaque prêt, récupérer ses détails qui incluent les documents
      for (const loan of loans) {
        try {
          const loanDetailsResponse = await axios.get(`/api/admin/loans/${loan.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (loanDetailsResponse.data.success && loanDetailsResponse.data.data.documents) {
            const loanData = loanDetailsResponse.data.data;
            
            // Ajouter les informations du prêt à chaque document
            const docsWithLoanInfo = loanData.documents.map(doc => ({
              ...doc,
              loan_id: loanData.id,
              client_name: loanData.client_name || 'Inconnu',
              user_id: loanData.user_id,
              loan_status: loanData.status,
              loan_type: loanData.loan_type,
              submitted_at: loanData.submitted_at
            }));
            
            allDocuments = [...allDocuments, ...docsWithLoanInfo];
          }
        } catch (detailError) {
          console.warn(`Erreur lors de la récupération des détails du prêt ${loan.id}:`, detailError);
          // Continuer avec les autres prêts même si celui-ci échoue
        }
      }

      // Mettre à jour l'état avec tous les documents collectés
      setDocuments(allDocuments);
      
      // Calculer les statistiques pour les filtres
      const stats = {
        all: allDocuments.filter(doc => doc.loan_status !== 'approuvé').length,
        pending: allDocuments.filter(doc => doc.loan_status === 'en_attente').length,
        rejected: allDocuments.filter(doc => doc.loan_status === 'rejeté').length,
        approved: allDocuments.filter(doc => doc.loan_status === 'approuvé').length
      };
      setFilterStats(stats);
      
      console.log(`${allDocuments.length} documents récupérés au total`);
      
    } catch (err) {
      console.error('Erreur lors de la récupération des documents:', err);
      setError('Impossible de récupérer les documents. Veuillez réessayer plus tard.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    // Nettoyer l'URL de prévisualisation lorsque le modal est fermé
    if (!previewMode && previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
  }, [previewMode, previewUrl]);

  const downloadDocument = (documentId) => {
    window.open(`/api/loans/documents/${documentId}/download`, '_blank');
  };

  const previewDocument = async (documentId) => {
    try {
      // Récupération du document avec un blob pour l'afficher directement
      const response = await axios.get(`/api/loans/documents/${documentId}/download`, {
        responseType: 'blob',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Créer une URL d'objet pour le blob
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = URL.createObjectURL(blob);
      
      // Trouver les infos du document sélectionné
      const doc = documents.find(d => d.id === documentId);
      
      // Mettre à jour l'état pour ouvrir la prévisualisation
      setSelectedDocument(doc);
      setPreviewUrl(url);
      setPreviewMode(true);
    } catch (error) {
      console.error('Erreur lors de la prévisualisation du document:', error);
      alert('Impossible de prévisualiser ce document.');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Non disponible';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const closePreview = () => {
    setPreviewMode(false);
    setSelectedDocument(null);
  };

  const isImageFile = (mimeType) => {
    return mimeType && mimeType.startsWith('image/');
  };

  const isPdfFile = (mimeType) => {
    return mimeType === 'application/pdf';
  };

  const getStatusBadge = (status) => {
    if (!status) return null;
    
    let color, text;
    
    switch(status) {
      case 'en_attente':
        color = 'bg-yellow-100 text-yellow-800 border-yellow-300';
        text = 'En attente';
        break;
      case 'approuvé':
        color = 'bg-green-100 text-green-800 border-green-300';
        text = 'Approuvé';
        break;
      case 'rejeté':
        color = 'bg-red-100 text-red-800 border-red-300';
        text = 'Rejeté';
        break;
      default:
        color = 'bg-gray-100 text-gray-800 border-gray-300';
        text = status;
    }
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${color}`}>
        {text}
      </span>
    );
  };

  const filteredDocuments = documents
    .filter(doc => {
      // Filtrer par terme de recherche
      const searchFields = [
        doc.original_name?.toLowerCase() || '',
        doc.client_name?.toLowerCase() || '',
        doc.document_type?.toLowerCase() || '',
        doc.loan_type?.toLowerCase() || ''
      ];
      const matchesSearch = searchTerm === '' || searchFields.some(field => field.includes(searchTerm.toLowerCase()));
      
      // Filtrer par statut du prêt
      let matchesStatusFilter;
      if (filter === 'all') {
        matchesStatusFilter = doc.loan_status !== 'approuvé';
      } else if (filter === 'approved') {
        matchesStatusFilter = doc.loan_status === 'approuvé';
      } else if (filter === 'pending') {
        matchesStatusFilter = doc.loan_status === 'en_attente';
      } else if (filter === 'rejected') {
        matchesStatusFilter = doc.loan_status === 'rejeté';
      }

      // Filtrer par type de document
      const matchesDocumentType = documentTypeFilter === 'all' || doc.document_type === documentTypeFilter;

      // Filtrer par date
      let matchesDateFilter = true;
      if (dateFilter !== 'all') {
        const docDate = new Date(doc.uploaded_at || doc.submitted_at);
        const now = new Date();
        const daysDiff = Math.floor((now - docDate) / (1000 * 60 * 60 * 24));

        switch (dateFilter) {
          case 'today':
            matchesDateFilter = daysDiff === 0;
            break;
          case 'week':
            matchesDateFilter = daysDiff <= 7;
            break;
          case 'month':
            matchesDateFilter = daysDiff <= 30;
            break;
          case 'old':
            matchesDateFilter = daysDiff > 30;
            break;
          default:
            matchesDateFilter = true;
        }
      }
      
      return matchesSearch && matchesStatusFilter && matchesDocumentType && matchesDateFilter;
    })
    .sort((a, b) => {
      const dateA = new Date(a.uploaded_at || a.submitted_at);
      const dateB = new Date(b.uploaded_at || b.submitted_at);

      switch (sortBy) {
        case 'date_asc':
          return dateA - dateB;
        case 'date_desc':
          return dateB - dateA;
        case 'name_asc':
          return (a.original_name || '').localeCompare(b.original_name || '');
        case 'name_desc':
          return (b.original_name || '').localeCompare(a.original_name || '');
        case 'client_asc':
          return (a.client_name || '').localeCompare(b.client_name || '');
        case 'client_desc':
          return (b.client_name || '').localeCompare(a.client_name || '');
        default:
          return dateB - dateA;
      }
    });

  // Obtenir les types de documents uniques pour le filtre
  const documentTypes = [...new Set(documents.map(doc => doc.document_type).filter(Boolean))];

  const resetFilters = () => {
    setSearchTerm('');
    setFilter('all');
    setDocumentTypeFilter('all');
    setDateFilter('all');
    setSortBy('date_desc');
  };

  return (
    <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Gestion des Documents</h1>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {filteredDocuments.length} document{filteredDocuments.length !== 1 ? 's' : ''} trouvé{filteredDocuments.length !== 1 ? 's' : ''}
          </span>
          <button
            onClick={fetchDocuments}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-150"
          >
            <FiRefreshCw className="mr-2 h-4 w-4" />
            Actualiser
          </button>
        </div>
      </div>
      
      {/* Filtres principaux */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6 border border-gray-200">
        <div className="space-y-6">
          {/* Barre de recherche et filtres rapides */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0 lg:space-x-6">
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors duration-150"
                placeholder="Rechercher par nom, client, type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
            <div className="flex items-center space-x-3">
            <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  showAdvancedFilters 
                  ? 'bg-blue-100 text-blue-800 border border-blue-300' 
                    : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                }`}
              >
                <FiFilter className="mr-2 h-4 w-4" />
                Filtres avancés
            </button>
            
            <button
                onClick={resetFilters}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-150"
              >
                Réinitialiser
            </button>
            </div>
          </div>

          {/* Filtres de statut */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-700 flex items-center mr-4">Statut :</span>
            {[
              { key: 'all', label: 'Documents actifs', color: 'blue', count: filterStats.all },
              { key: 'pending', label: 'En attente', color: 'yellow', count: filterStats.pending },
              { key: 'rejected', label: 'Rejetés', color: 'red', count: filterStats.rejected },
              { key: 'approved', label: 'Archivés', color: 'green', count: filterStats.approved }
            ].map(({ key, label, color, count }) => (
            <button
                key={key}
                onClick={() => setFilter(key)}
                className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  filter === key 
                    ? `bg-${color}-100 text-${color}-800 border border-${color}-300` 
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
                {label}
                {count > 0 && (
                <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                    filter === key ? `bg-${color}-200` : 'bg-gray-200'
                }`}>
                    {count}
                </span>
              )}
            </button>
            ))}
          </div>

          {/* Filtres avancés */}
          {showAdvancedFilters && (
            <div className="border-t border-gray-200 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-2">
                    Type de document
                  </label>
                  <select
                    id="documentType"
                    value={documentTypeFilter}
                    onChange={(e) => setDocumentTypeFilter(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="all">Tous les types</option>
                    {documentTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dateFilter" className="block text-sm font-medium text-gray-700 mb-2">
                    Période d'ajout
                  </label>
                  <select
                    id="dateFilter"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="all">Toutes les dates</option>
                    <option value="today">Aujourd'hui</option>
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="old">Plus de 30 jours</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sortBy" className="block text-sm font-medium text-gray-700 mb-2">
                    Trier par
                  </label>
                  <select
                    id="sortBy"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="date_desc">Date (plus récent)</option>
                    <option value="date_asc">Date (plus ancien)</option>
                    <option value="name_asc">Nom (A-Z)</option>
                    <option value="name_desc">Nom (Z-A)</option>
                    <option value="client_asc">Client (A-Z)</option>
                    <option value="client_desc">Client (Z-A)</option>
                  </select>
                </div>
              </div>
          </div>
          )}
        </div>
      </div>
      
      {/* Message explicatif sur le filtre actif */}
      {filter && (
        <div className="mb-6 bg-blue-50 rounded-lg shadow-sm p-4 border border-blue-100">
          <div className="flex">
            <div className="flex-shrink-0">
              <FiInfo className="h-5 w-5 text-blue-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-700 font-medium">
                {filter === 'all' && "Affichage des documents actifs (prêts en cours et rejetés). Les documents des prêts approuvés sont archivés."}
                {filter === 'approved' && "Affichage des documents archivés associés aux prêts approuvés."}
                {filter === 'pending' && "Affichage uniquement des documents associés aux prêts en attente."}
                {filter === 'rejected' && "Affichage uniquement des documents associés aux prêts rejetés."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Affichage des résultats */}
      {loading ? (
        <div className="flex justify-center items-center h-64 bg-white rounded-lg shadow-sm p-6">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <span className="ml-4 text-gray-700 font-medium">Chargement des documents...</span>
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-6 shadow-sm border border-red-100">
          <div className="flex">
            <div className="flex-shrink-0">
              <FiAlertTriangle className="h-6 w-6 text-red-500" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Erreur</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  className="inline-flex items-center px-3.5 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-150"
                  onClick={fetchDocuments}
                >
                  <FiRefreshCw className="-ml-0.5 mr-2 h-4 w-4" aria-hidden="true" />
                  Réessayer
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="text-center py-16 bg-white shadow-sm rounded-lg border border-gray-100">
          <FiFile className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-3 text-base font-medium text-gray-900">Aucun document trouvé</h3>
          <p className="mt-2 text-sm text-gray-500">
            Aucun document ne correspond à vos critères de recherche.
          </p>
        </div>
      ) : (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Document
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type de prêt
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date d'ajout
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-blue-100 rounded-md">
                          <FiFile className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                            {doc.original_name || 'Sans nom'}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5 flex items-center">
                            <span className="mr-2">{doc.document_type || 'Document'}</span>
                            {getStatusBadge(doc.loan_status)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
                          <FiUser className="h-4 w-4" />
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{doc.client_name}</div>
                          <div className="text-xs text-gray-500 mt-0.5">ID: {doc.user_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="text-sm font-medium text-gray-900 mb-1">{doc.loan_type || 'Non spécifié'}</div>
                        <Link 
                          to={`/admin/loans/${doc.loan_id}`} 
                          className="text-xs text-blue-600 hover:text-blue-800 flex items-center transition-colors duration-150 w-max"
                        >
                          <FiInfo className="mr-1 h-3.5 w-3.5" /> Détails du prêt
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-500">
                          <FiCalendar className="h-4 w-4" />
                        </div>
                        <div className="ml-3 text-sm text-gray-900">{formatDate(doc.uploaded_at || doc.submitted_at)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                      <button
                        onClick={() => previewDocument(doc.id)}
                          className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-blue-600 bg-white hover:bg-blue-50 transition-colors duration-150"
                      >
                          <FiEye className="mr-1.5 h-4 w-4" /> Visualiser
                        </button>
                        <button
                          onClick={() => downloadDocument(doc.id)}
                          className="inline-flex items-center text-gray-500 hover:text-gray-700 transition-colors duration-150"
                        >
                          <FiDownload className="h-4 w-4" />
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de prévisualisation du document */}
      {previewMode && selectedDocument && (
        <div className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900 truncate max-w-2xl">
                {selectedDocument.original_name}
              </h3>
              <div className="flex items-center space-x-3">
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-3.5 py-1.5 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-150"
                >
                  <FiExternalLink className="mr-1.5 h-4 w-4" />
                  Ouvrir
                </a>
                <Link
                  to={`/admin/loans/${selectedDocument.loan_id}`}
                  className="inline-flex items-center px-3.5 py-1.5 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-150"
                >
                  <FiArrowRight className="mr-1.5 h-4 w-4" />
                  Voir le prêt
                </Link>
                <button
                  onClick={closePreview}
                  className="inline-flex items-center justify-center rounded-md text-gray-400 hover:text-gray-500 focus:outline-none transition-colors duration-150"
                >
                  <span className="sr-only">Fermer</span>
                  <FiX className="h-6 w-6" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-2 bg-gray-100">
              <div className="h-full flex items-center justify-center">
                {isImageFile(selectedDocument.mime_type) ? (
                  <img 
                    src={previewUrl} 
                    alt={selectedDocument.original_name} 
                    className="max-w-full max-h-full object-contain"
                  />
                ) : isPdfFile(selectedDocument.mime_type) ? (
                  <iframe 
                    src={`${previewUrl}#view=FitH`} 
                    title={selectedDocument.original_name}
                    className="w-full h-full border-none"
                  />
                ) : (
                  <div className="text-center p-10 bg-white rounded-lg shadow-sm">
                    <FiFile className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-lg text-gray-900 font-medium mb-2">
                      Aperçu non disponible
                    </p>
                    <p className="text-gray-600 mb-4">
                      Ce type de fichier ne peut pas être prévisualisé directement.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 text-right rounded-b-lg">
              <div className="text-sm text-gray-500">
                Document lié au prêt #{selectedDocument.loan_id} • Client: {selectedDocument.client_name}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsManagement; 