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
      const matchesFilter = filter === 'all' || 
        (filter === 'approved' && doc.loan_status === 'approuvé') ||
        (filter === 'pending' && doc.loan_status === 'en_attente') ||
        (filter === 'rejected' && doc.loan_status === 'rejeté');
      
      return matchesSearch && matchesFilter;
    });

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-8">Gestion des Documents</h1>
      
      {/* Filtres et recherche */}
      <div className="flex flex-col md:flex-row justify-between mb-6 space-y-4 md:space-y-0">
        <div className="relative w-full md:w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <FiSearch className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex space-x-2">
          <div className="relative w-48">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiFilter className="h-5 w-5 text-gray-400" />
            </div>
            <select
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">Tous les prêts</option>
              <option value="approved">Prêts approuvés</option>
              <option value="pending">Prêts en attente</option>
              <option value="rejected">Prêts rejetés</option>
            </select>
          </div>
          
          <button
            onClick={fetchDocuments}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiRefreshCw className="mr-2 -ml-1 h-4 w-4" />
            Actualiser
          </button>
        </div>
      </div>

      {/* Affichage des résultats */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-gray-700">Chargement des documents...</span>
        </div>
      ) : error ? (
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <FiAlertTriangle className="h-5 w-5 text-red-400" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Erreur</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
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
        <div className="text-center py-12 bg-white shadow rounded-lg">
          <FiFile className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun document trouvé</h3>
          <p className="mt-1 text-sm text-gray-500">
            Aucun document ne correspond à vos critères de recherche.
          </p>
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Document
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type de prêt
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date d'ajout
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-blue-100 rounded-md">
                          <FiFile className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                            {doc.original_name || 'Sans nom'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {doc.document_type || 'Document'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FiUser className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm text-gray-900">{doc.client_name}</div>
                      </div>
                      <div className="text-xs text-gray-500">ID: {doc.user_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{doc.loan_type || 'Non spécifié'}</div>
                      <div className="text-xs text-gray-500">
                        <Link to={`/admin/loans/${doc.loan_id}`} className="text-blue-600 hover:text-blue-800 flex items-center mt-1">
                          <FiInfo className="mr-1 h-3.5 w-3.5" /> Détails du prêt
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FiCalendar className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm text-gray-900">{formatDate(doc.uploaded_at || doc.submitted_at)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => previewDocument(doc.id)}
                        className="text-blue-600 hover:text-blue-900 flex items-center"
                      >
                        <FiEye className="mr-1 h-4 w-4" /> Visualiser
                      </button>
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
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <FiExternalLink className="mr-1.5 h-4 w-4" />
                  Ouvrir
                </a>
                <Link
                  to={`/admin/loans/${selectedDocument.loan_id}`}
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <FiArrowRight className="mr-1.5 h-4 w-4" />
                  Voir le prêt
                </Link>
                <button
                  onClick={closePreview}
                  className="inline-flex items-center justify-center rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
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
                  <div className="text-center p-10 bg-white rounded shadow">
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
            <div className="px-6 py-3 bg-gray-50 text-right">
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