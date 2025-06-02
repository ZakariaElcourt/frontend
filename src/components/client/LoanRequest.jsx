import React, { useState, useEffect } from 'react';
import { 
  FiDollarSign, 
  FiCalendar, 
  FiClipboard, 
  FiBriefcase,
  FiUpload,
  FiSend,
  FiAlertCircle,
  FiCheckCircle,
  FiPaperclip
} from 'react-icons/fi';

const LoanRequest = () => {
  // États du formulaire
  const [formData, setFormData] = useState({
    loanType: '',
    amount: '',
    duration: '',
    monthlyIncome: '',
    currentJob: '',
  });
  
  const [files, setFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // null, 'success', 'error'
  const [errors, setErrors] = useState({});
  const [loanTypes, setLoanTypes] = useState([]);
  const [loadingLoanTypes, setLoadingLoanTypes] = useState(true);

  // Récupérer le token d'authentification
  const token = localStorage.getItem('token');
  
  // Charger les types de prêts depuis l'API
  useEffect(() => {
    const fetchLoanTypes = async () => {
      setLoadingLoanTypes(true);
      
      try {
        // Utiliser l'en-tête Accept pour garantir une réponse JSON
        const response = await fetch('/api/loans/types', {
          headers: {
            'Accept': 'application/json'
          }
        });
        
        // Vérifier que la réponse est bien du JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error('Réponse non-JSON reçue:', await response.text());
          throw new Error('La réponse du serveur n\'est pas au format JSON');
        }
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Erreur de réponse API:', errorText);
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.data) {
          setLoanTypes(data.data);
        } else {
          throw new Error(data.message || 'Erreur lors de la récupération des types de prêt');
        }
      } catch (error) {
        console.error('Erreur:', error);
        setErrors(prev => ({ 
          ...prev, 
          general: `Impossible de charger les types de prêt: ${error.message}` 
        }));
      } finally {
        setLoadingLoanTypes(false);
      }
    };
    
    fetchLoanTypes();
  }, []);
  
  // Gestionnaire des changements des champs
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Effacer l'erreur de ce champ si elle existe
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: null
      });
    }
  };
  
  // Gestionnaire pour l'upload de fichiers
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    
    // Vérifier les types de fichiers
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const validFiles = selectedFiles.filter(file => allowedTypes.includes(file.type));
    
    if (validFiles.length !== selectedFiles.length) {
      setErrors({
        ...errors,
        files: 'Formats acceptés : PDF, JPG, PNG uniquement'
      });
    } else {
      setErrors({
        ...errors,
        files: null
      });
    }
    
    setFiles([...files, ...validFiles]);
  };
  
  // Suppression d'un fichier
  const removeFile = (indexToRemove) => {
    setFiles(files.filter((_, index) => index !== indexToRemove));
  };
  
  // Validation du formulaire
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.loanType) newErrors.loanType = 'Veuillez sélectionner un type de prêt';
    
    if (!formData.amount) {
      newErrors.amount = 'Veuillez indiquer un montant';
    } else {
      const amount = parseFloat(formData.amount);
      const selectedLoanType = loanTypes.find(type => type.id === parseInt(formData.loanType));
      
      if (isNaN(amount) || amount <= 0) {
        newErrors.amount = 'Le montant doit être positif';
      } else if (selectedLoanType) {
        if (amount < selectedLoanType.min_amount) {
          newErrors.amount = `Montant minimum: ${selectedLoanType.min_amount} DH`;
        } else if (amount > selectedLoanType.max_amount) {
          newErrors.amount = `Montant maximum: ${selectedLoanType.max_amount} DH`;
        }
      }
    }
    
    if (!formData.duration) {
      newErrors.duration = 'Veuillez indiquer une durée';
    } else {
      const duration = parseInt(formData.duration);
      if (isNaN(duration) || duration <= 0) {
        newErrors.duration = 'La durée doit être positive';
      } else if (duration > 360) { // 30 ans max
        newErrors.duration = 'La durée ne peut pas dépasser 360 mois (30 ans)';
      }
    }
    
    if (!formData.monthlyIncome) {
      newErrors.monthlyIncome = 'Veuillez indiquer votre revenu mensuel';
    } else {
      const income = parseFloat(formData.monthlyIncome);
      if (isNaN(income) || income <= 0) {
        newErrors.monthlyIncome = 'Le revenu doit être positif';
      } else if (selectedLoanType && selectedLoanType.min_income && income < selectedLoanType.min_income) {
        newErrors.monthlyIncome = `Revenu insuffisant. Minimum requis: ${selectedLoanType.min_income} DH`;
      }
    }
    
    if (!formData.currentJob) newErrors.currentJob = 'Veuillez indiquer votre emploi actuel';
    
    if (files.length === 0) newErrors.files = 'Veuillez joindre au moins un document justificatif';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    setSubmitStatus(null);
    
    try {
      // Préparer le formulaire pour l'envoi
      const formPayload = new FormData();
      Object.keys(formData).forEach(key => formPayload.append(key, formData[key]));
      
      // Ajouter les fichiers au formulaire
      files.forEach(file => formPayload.append('documents', file));
      
      // Envoyer la demande à l'API
      const response = await fetch('/api/loans/request', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
          // Ne pas ajouter 'Content-Type': 'multipart/form-data' - il sera automatiquement défini
        },
        body: formPayload
      });
      
      // Vérifier la réponse
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Réponse non-JSON reçue:', await response.text());
        throw new Error('La réponse du serveur n\'est pas au format JSON');
      }
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || `Erreur ${response.status}: ${response.statusText}`);
      }
      
      // Si succès
      setSubmitStatus('success');
      
      // Réinitialiser le formulaire après un délai
      setTimeout(() => {
        setFormData({
          loanType: '',
          amount: '',
          duration: '',
          monthlyIncome: '',
          currentJob: '',
        });
        setFiles([]);
        setSubmitStatus(null);
      }, 3000);
      
    } catch (error) {
      console.error('Erreur lors de la soumission:', error);
      setSubmitStatus('error');
      setErrors({
        ...errors,
        general: error.message || 'Erreur lors de la soumission de la demande'
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Calcul approximatif de la mensualité
  const calculateMonthlyPayment = () => {
    if (!formData.amount || !formData.duration || !formData.loanType) return null;
    
    const amount = parseFloat(formData.amount);
    const duration = parseInt(formData.duration);
    const selectedLoanType = loanTypes.find(type => type.id === parseInt(formData.loanType));
    
    if (isNaN(amount) || isNaN(duration) || duration <= 0 || amount <= 0 || !selectedLoanType) return null;
    
    // Utiliser le taux d'intérêt annuel du type de prêt sélectionné
    const annualRate = selectedLoanType.annual_rate;
    const monthlyRate = annualRate / 12;
    
    // Formule de calcul de mensualité: M = P * (r(1+r)^n) / ((1+r)^n - 1)
    const monthlyPayment = amount * (monthlyRate * Math.pow(1 + monthlyRate, duration)) / (Math.pow(1 + monthlyRate, duration) - 1);
    
    return isNaN(monthlyPayment) ? null : monthlyPayment.toFixed(2);
  };
  
  const monthlyPayment = calculateMonthlyPayment();
  
  // Fonction pour obtenir le type de prêt sélectionné
  const getSelectedLoanType = () => {
    if (!formData.loanType) return null;
    return loanTypes.find(type => type.id === parseInt(formData.loanType));
  };
  
  const selectedLoanType = getSelectedLoanType();
  
  // Afficher un indicateur de chargement pour les types de prêts
  if (loadingLoanTypes) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Nouvelle demande de prêt</h1>
        <p className="text-gray-600">
          Remplissez ce formulaire pour soumettre une demande de prêt. Nos conseillers examineront votre dossier dans les meilleurs délais.
        </p>
      </div>
      
      {/* Affichage des erreurs générales */}
      {errors.general && (
        <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
          <div className="flex items-center">
            <FiAlertCircle className="h-5 w-5 text-red-500 mr-3" />
            <p className="text-red-700">{errors.general}</p>
          </div>
        </div>
      )}
      
      {/* Affichage des statuts de soumission */}
      {submitStatus === 'success' && (
        <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded-md">
          <div className="flex items-center">
            <FiCheckCircle className="h-5 w-5 text-green-500 mr-3" />
            <p className="text-green-700">
              Votre demande a été envoyée avec succès ! Nous vous contacterons prochainement.
            </p>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6">
        {/* Type de prêt */}
        <div className="mb-6">
          <label htmlFor="loanType" className="block text-sm font-medium text-gray-700 mb-1">
            Type de prêt
          </label>
          <div className="relative">
            <select
              id="loanType"
              name="loanType"
              value={formData.loanType}
              onChange={handleChange}
              className={`block w-full pl-10 pr-4 py-2 border ${errors.loanType ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500`}
            >
              <option value="">Sélectionnez un type de prêt</option>
              {loanTypes.map(type => (
                <option key={type.id} value={type.id}>
                  {type.name} - Min: {type.min_amount} DH, Max: {type.max_amount} DH
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiClipboard className="h-5 w-5 text-gray-400" />
            </div>
          </div>
          {errors.loanType && <p className="mt-1 text-sm text-red-600">{errors.loanType}</p>}
        </div>
        
        {/* Documents nécessaires pour le type de prêt sélectionné */}
        {selectedLoanType && selectedLoanType.required_documents && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-sm font-medium text-blue-800 mb-2 flex items-center">
              <FiClipboard className="mr-2 h-4 w-4" />
              Documents nécessaires pour ce type de prêt
            </h3>
            <div className="text-sm text-blue-700">
              {selectedLoanType.required_documents.split(',').map((doc, index) => (
                <div key={index} className="flex items-center mb-1">
                  <span className="w-2 h-2 bg-blue-400 rounded-full mr-2 flex-shrink-0"></span>
                  <span>{doc.trim()}</span>
                </div>
              ))}
            </div>
            {selectedLoanType.min_income && (
              <div className="mt-3 p-2 bg-blue-100 rounded border-l-4 border-blue-400">
                <p className="text-xs text-blue-800 font-medium">
                  <FiDollarSign className="inline mr-1 h-3 w-3" />
                  Revenu minimum requis: {selectedLoanType.min_income} DH/mois
                </p>
              </div>
            )}
            <p className="mt-2 text-xs text-blue-600">
              Assurez-vous d'avoir tous ces documents avant de soumettre votre demande.
            </p>
          </div>
        )}
        
        {/* Rangée: Montant et Durée */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Montant */}
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
              Montant souhaité (DH)
            </label>
            <div className="relative">
              <input
                type="number"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Ex: 10000"
                className={`block w-full pl-10 pr-4 py-2 border ${errors.amount ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500`}
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiDollarSign className="h-5 w-5 text-gray-400" />
              </div>
            </div>
            {errors.amount && <p className="mt-1 text-sm text-red-600">{errors.amount}</p>}
          </div>
          
          {/* Durée */}
          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">
              Durée (en mois)
            </label>
            <div className="relative">
              <input
                type="number"
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="Ex: 36"
                className={`block w-full pl-10 pr-4 py-2 border ${errors.duration ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500`}
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiCalendar className="h-5 w-5 text-gray-400" />
              </div>
            </div>
            {errors.duration && <p className="mt-1 text-sm text-red-600">{errors.duration}</p>}
          </div>
        </div>
        
        {/* Revenus mensuels */}
        <div className="mb-6">
          <label htmlFor="monthlyIncome" className="block text-sm font-medium text-gray-700 mb-1">
            Revenus mensuels nets (DH)
          </label>
          <div className="relative">
            <input
              type="number"
              id="monthlyIncome"
              name="monthlyIncome"
              value={formData.monthlyIncome}
              onChange={handleChange}
              placeholder="Ex: 2500"
              className={`block w-full pl-10 pr-4 py-2 border ${errors.monthlyIncome ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500`}
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiDollarSign className="h-5 w-5 text-gray-400" />
            </div>
          </div>
          {errors.monthlyIncome && <p className="mt-1 text-sm text-red-600">{errors.monthlyIncome}</p>}
        </div>
        
        {/* Emploi actuel */}
        <div className="mb-6">
          <label htmlFor="currentJob" className="block text-sm font-medium text-gray-700 mb-1">
            Emploi actuel
          </label>
          <div className="relative">
            <input
              type="text"
              id="currentJob"
              name="currentJob"
              value={formData.currentJob}
              onChange={handleChange}
              placeholder="Ex: Ingénieur logiciel"
              className={`block w-full pl-10 pr-4 py-2 border ${errors.currentJob ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500`}
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiBriefcase className="h-5 w-5 text-gray-400" />
            </div>
          </div>
          {errors.currentJob && <p className="mt-1 text-sm text-red-600">{errors.currentJob}</p>}
        </div>
        
        {/* Upload de documents */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Documents justificatifs
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
            <div className="space-y-1 text-center">
              <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex text-sm text-gray-600">
                <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                  <span>Téléchargez des fichiers</span>
                  <input 
                    id="file-upload" 
                    name="file-upload" 
                    type="file" 
                    className="sr-only" 
                    multiple 
                    onChange={handleFileChange}
                  />
                </label>
                <p className="pl-1">ou glissez-déposez</p>
              </div>
              <p className="text-xs text-gray-500">
                PDF, PNG, JPG jusqu'à 10MB
              </p>
            </div>
          </div>
          {errors.files && <p className="mt-1 text-sm text-red-600">{errors.files}</p>}
          
          {/* Affichage des fichiers sélectionnés */}
          {files.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-sm font-medium text-gray-700">Fichiers sélectionnés:</p>
              <ul className="border rounded-md divide-y divide-gray-200">
                {files.map((file, index) => (
                  <li key={index} className="pl-3 pr-4 py-3 flex items-center justify-between text-sm">
                    <div className="w-0 flex-1 flex items-center">
                      <FiPaperclip className="flex-shrink-0 h-5 w-5 text-gray-400" />
                      <span className="ml-2 flex-1 w-0 truncate">{file.name}</span>
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="font-medium text-red-600 hover:text-red-500"
                      >
                        Supprimer
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        {/* Estimation de mensualité */}
        {monthlyPayment && (
          <div className="mb-6 p-4 bg-blue-50 rounded-md">
            <h3 className="text-lg font-medium text-blue-800 mb-2">Estimation de votre mensualité</h3>
            <p className="text-2xl font-bold text-blue-900">
              {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(monthlyPayment)}
              <span className="text-sm font-normal text-blue-700 ml-1">/ mois</span>
            </p>
            <p className="mt-1 text-sm text-blue-600">
              Cette estimation est fournie à titre indicatif et pourra varier en fonction de l'analyse de votre dossier.
            </p>
          </div>
        )}
        
        {/* Bouton de soumission */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Traitement en cours...
              </>
            ) : (
              <>
                <FiSend className="mr-2" />
                Soumettre ma demande
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default LoanRequest; 