import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { format, isAfter, isBefore, startOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FiArrowLeft, FiClock, FiCheckCircle, FiXCircle, FiFilter, FiCalendar, FiList, FiMessageSquare, FiPaperclip, FiEye, FiX, FiExternalLink, FiFile } from 'react-icons/fi';

const LoanDetail = () => {
  const { loanId } = useParams();
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [documentError, setDocumentError] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  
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

  useEffect(() => {
    // Nettoyer l'URL de prévisualisation lorsque le modal est fermé
    if (!previewMode && previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
  }, [previewMode, previewUrl]);

  const previewDocument = async (documentId, document) => {
    try {
      // Récupération du document avec un blob pour l'afficher directement
      const response = await axios.get(`/api/client/documents/${documentId}/download`, {
        responseType: 'blob',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      
      // Créer une URL d'objet pour le blob
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = URL.createObjectURL(blob);
      
      // Mettre à jour l'état pour ouvrir la prévisualisation
      setSelectedDocument(document);
      setPreviewUrl(url);
      setPreviewMode(true);
    } catch (error) {
      console.error('Erreur lors de la prévisualisation du document:', error);
      setDocumentError('Impossible de prévisualiser ce document.');
    }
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

  const formatDate = (dateString) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const formatDateTime = (dateString) => {
    return format(new Date(dateString), 'dd MMMM yyyy à HH:mm', { locale: fr });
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

  // Filter comments based on selected filters
  const getFilteredComments = () => {
    if (!loan || !loan.comments || !loan.comments.length) return [];
    
    let filtered = [...loan.comments];
    
    // Sort by date (newest first)
    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at);
      const dateB = new Date(b.created_at);
      return dateB - dateA;
    });
    
    return filtered;
  };

  // Get comment type badge
  const CommentTypeBadge = ({ type }) => {
    switch (type) {
      case 'client':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Client
          </span>
        );
      case 'internal':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            Interne
          </span>
        );
      case 'employee':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
            Employé
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {type}
          </span>
        );
    }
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
    <>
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
                <FiPaperclip className="inline mr-2" /> Documents ({loan.documents.length})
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
            {loan.comments && loan.comments.length > 0 && (
              <button
                onClick={() => setActiveTab('comments')}
                className={`py-4 px-6 font-medium text-sm border-b-2 ${
                  activeTab === 'comments'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FiMessageSquare className="inline mr-2" /> Commentaires ({loan.comments.length})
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
        {activeTab === 'documents' && (
          <div className="px-4 py-5 sm:px-6">
            {documentError ? (
              <div className="bg-red-50 border-l-4 border-red-400 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <FiXCircle className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700">{documentError}</p>
                  </div>
                </div>
              </div>
            ) : !loan.documents || loan.documents.length === 0 ? (
              <div className="text-center py-8">
                <FiPaperclip className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun document</h3>
                <p className="mt-1 text-sm text-gray-500">Aucun document n'a été téléchargé pour ce prêt.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {loan.documents.map((doc) => (
                  <div key={doc.id} className="bg-white shadow rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {doc.document_type}
                        </h4>
                        <p className="mt-1 text-sm text-gray-500">
                          {doc.original_name}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Ajouté le {formatDate(doc.uploaded_at || doc.created_at)}
                        </p>
                      </div>
                      <div className="ml-4 flex-shrink-0">
                        <button
                          onClick={() => previewDocument(doc.id, doc)}
                          className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <FiEye className="mr-1.5 h-4 w-4" />
                          Visualiser
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Comments Tab */}
        {activeTab === 'comments' && loan.comments && (
          <div className="px-4 py-5 sm:px-6">
            {/* Comments list */}
            <div className="mt-4 space-y-4">
              {getFilteredComments().map((comment) => (
                <div key={comment.id} className="relative rounded-lg border border-gray-200 bg-white p-4 hover:border-gray-400">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center">
                      <div className="font-medium text-gray-900 mr-2">
                        {comment.first_name} {comment.last_name}
                      </div>
                      <CommentTypeBadge type={comment.comment_type} />
                    </div>
                    <div className="text-sm text-gray-500">
                      {formatDateTime(comment.created_at)}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                    {comment.comment_text}
                  </div>
                </div>
              ))}

              {/* Empty state if no comments */}
              {loan.comments.length === 0 && (
                <div className="text-center py-8">
                  <FiMessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun commentaire</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Aucun commentaire n'a été ajouté à cette demande de prêt.
                  </p>
                </div>
              )}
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
                Document du prêt #{loan.id} • Type: {selectedDocument.document_type}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LoanDetail;