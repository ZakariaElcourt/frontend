import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiUserPlus, FiPhone, FiEye, FiEyeOff, FiAlertCircle, FiX } from 'react-icons/fi';

function RegisterForm() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const toggleTermsModal = (e) => {
    if (e) e.preventDefault();
    setShowTermsModal(!showTermsModal);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation du mot de passe côté client
    const password = formData.password;
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
    if (!passwordRegex.test(password)) {
      setError('Le mot de passe doit contenir au moins 8 caractères, une majuscule et un caractère spécial.');
      return;
    }
    
    if (!acceptTerms) {
      setError('Vous devez accepter les conditions d\'utilisation');
      return;
    }
    
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        // Gestion spécifique des différents types d'erreurs
        if (data.code === 'EMAIL_EXISTS' || 
            data.message?.toLowerCase().includes('email') && 
            data.message?.toLowerCase().includes('existe') || 
            data.message?.toLowerCase().includes('déjà utilisé')) {
          throw new Error('Cet email est déjà utilisé. Veuillez vous connecter ou utiliser une autre adresse email.');
        }
        throw new Error(data.message || 'Erreur lors de l\'inscription');
      }

      // Enregistrer le token dans localStorage
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Redirection basée sur le rôle
      switch (data.user.role) {
        case 'admin':
          navigate('/admin');
          break;
        case 'client':
        default:
          navigate('/client');
          break;
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Vérification d'email préventive
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailError, setEmailError] = useState('');
  
  const checkEmailExists = async (email) => {
    if (!email || !email.includes('@') || email.length < 5) return;
    
    try {
      setEmailChecking(true);
      
      const response = await fetch(`http://localhost:5000/api/auth/check-email?email=${encodeURIComponent(email)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (data.exists) {
        setEmailError('Cet email est déjà utilisé. Veuillez vous connecter ou utiliser une autre adresse.');
      } else {
        setEmailError('');
      }
    } catch (error) {
      console.error('Erreur lors de la vérification de l\'email:', error);
    } finally {
      setEmailChecking(false);
    }
  };
  
  // Mise à jour du handler de changement pour les emails
  const handleEmailChange = (e) => {
    const email = e.target.value;
    setFormData({
      ...formData,
      email: email
    });
    
    // Vérifier l'email après un délai
    const timeoutId = setTimeout(() => {
      if (email && email.includes('@') && email.length >= 5) {
        checkEmailExists(email);
      }
    }, 500);
    
    return () => clearTimeout(timeoutId);
  };

  // Modal des conditions d'utilisation
  const TermsModal = () => {
    if (!showTermsModal) return null;
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-4xl max-h-[90vh] overflow-hidden flex flex-col w-full">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
            <h2 className="text-xl font-semibold text-gray-800">Conditions Générales d'Utilisation</h2>
            <button 
              onClick={toggleTermsModal} 
              className="text-gray-500 hover:text-gray-700 focus:outline-none"
            >
              <FiX className="w-6 h-6" />
            </button>
          </div>
          
          <div className="overflow-y-auto p-6">
            <div className="prose prose-green max-w-none">
              <p className="text-gray-600 mb-6">
                Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')}
              </p>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">1. Introduction</h3>
                <p className="mb-4">
                  Bienvenue sur notre plateforme de demande de crédit en ligne. Les présentes conditions générales d'utilisation régissent l'accès et l'utilisation de notre service, y compris notre site web, nos applications mobiles et tous les services associés (collectivement désignés comme le "Service").
                </p>
                <p>
                  En vous inscrivant, en accédant ou en utilisant notre Service, vous acceptez d'être lié par ces conditions. Si vous n'acceptez pas ces conditions, veuillez ne pas utiliser notre Service.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">2. Définitions</h3>
                <ul className="list-disc pl-5 mb-4 space-y-2">
                  <li><strong>"Nous", "Notre", "Nos"</strong> désignent la société de crédit opérant ce Service.</li>
                  <li><strong>"Vous", "Votre", "Vos"</strong> désignent toute personne accédant ou utilisant le Service.</li>
                  <li><strong>"Contenu"</strong> désigne toutes les informations, données, textes, images et autres matériaux soumis via le Service.</li>
                  <li><strong>"Compte"</strong> désigne votre inscription et vos informations personnelles sur notre Service.</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">3. Inscription et Compte</h3>
                <p className="mb-4">
                  Pour utiliser notre Service, vous devez créer un compte en fournissant des informations exactes, complètes et à jour. Vous êtes responsable de la confidentialité de votre mot de passe et de toutes les activités qui se produisent sous votre compte.
                </p>
                <p className="mb-4">
                  Vous acceptez de nous informer immédiatement de toute utilisation non autorisée de votre compte ou de toute autre violation de sécurité. Nous ne serons pas responsables des pertes résultant de l'accès non autorisé à votre compte si vous n'avez pas protégé adéquatement vos informations d'identification.
                </p>
                <p>
                  Vous devez être âgé d'au moins 18 ans et avoir la capacité juridique de conclure un contrat pour utiliser notre Service.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">4. Service de Demande de Crédit</h3>
                <p className="mb-4">
                  Notre Service vous permet de soumettre des demandes de crédit, de suivre le statut de vos demandes, de gérer vos prêts existants et d'accéder à des informations relatives à votre solvabilité.
                </p>
                <p className="mb-4">
                  <strong>4.1 Demandes de crédit</strong><br/>
                  Lorsque vous soumettez une demande de crédit, vous déclarez que toutes les informations fournies sont exactes, complètes et à jour. Toute information fausse ou trompeuse peut entraîner le rejet de votre demande et/ou la résiliation de votre compte.
                </p>
                <p className="mb-4">
                  <strong>4.2 Évaluation de crédit</strong><br/>
                  Nous utilisons diverses sources d'information pour évaluer votre demande de crédit, y compris les informations que vous nous fournissez, les bases de données de crédit, et d'autres sources pertinentes. En utilisant notre Service, vous consentez à ce que nous effectuions ces vérifications.
                </p>
                <p>
                  <strong>4.3 Décisions de crédit</strong><br/>
                  Les décisions concernant l'approbation ou le rejet des demandes de crédit sont prises à notre entière discrétion. Nous nous réservons le droit de rejeter toute demande de crédit sans avoir à fournir de justification.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">5. Protection des Données Personnelles</h3>
                <p className="mb-4">
                  La protection de vos données personnelles est primordiale pour nous. Nous collectons, utilisons et partageons vos informations conformément à notre Politique de Confidentialité, que vous acceptez en utilisant notre Service.
                </p>
                <p>
                  En utilisant notre Service, vous consentez à la collecte, au traitement et au stockage de vos données personnelles comme décrit dans notre Politique de Confidentialité.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">6. Utilisation Acceptable</h3>
                <p className="mb-4">
                  Vous acceptez de ne pas utiliser notre Service pour :
                </p>
                <ul className="list-disc pl-5 mb-4 space-y-2">
                  <li>Violer des lois ou réglementations applicables</li>
                  <li>Usurper l'identité d'une autre personne ou entité</li>
                  <li>Fournir des informations fausses ou trompeuses</li>
                  <li>Tenter d'accéder sans autorisation à des parties du Service qui vous sont restreintes</li>
                  <li>Interférer avec ou perturber l'intégrité ou les performances du Service</li>
                  <li>Transmettre des virus, chevaux de Troie, ou tout autre code malveillant</li>
                  <li>Utiliser le Service d'une manière qui pourrait nous nuire ou nuire à d'autres utilisateurs</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">7. Propriété Intellectuelle</h3>
                <p>
                  Le Service et son contenu original sont notre propriété et sont protégés par les lois sur la propriété intellectuelle.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">8. Limitation de Responsabilité</h3>
                <p>
                  Dans toute la mesure permise par la loi applicable, nous ne serons pas responsables des dommages indirects résultant de votre utilisation du Service.
                </p>
              </section>
              
              <section className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">9. Loi Applicable</h3>
                <p>
                  Ces conditions sont régies et interprétées conformément aux lois françaises.
                </p>
              </section>
            </div>
          </div>
          
          <div className="p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0">
            <div className="flex justify-between items-center">
              <button 
                onClick={toggleTermsModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-500"
              >
                Fermer
              </button>
              <button 
                onClick={() => {
                  setAcceptTerms(true);
                  toggleTermsModal();
                }}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                J'accepte les conditions
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
          <div className="flex items-center">
            <FiAlertCircle className="text-red-500 mr-2" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <label htmlFor="first_name" className="block text-gray-700 font-medium mb-2 flex items-center">
            <FiUser className="mr-2 text-green-500" /> Prénom
          </label>
          <div className="relative">
            <input
              id="first_name"
              name="first_name"
              type="text"
              value={formData.first_name}
              onChange={handleChange}
              placeholder="Votre prénom"
              className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
              required
            />
            <FiUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          </div>
        </div>
        
        <div className="relative">
          <label htmlFor="last_name" className="block text-gray-700 font-medium mb-2 flex items-center">
            <FiUser className="mr-2 text-green-500" /> Nom
          </label>
          <div className="relative">
            <input
              id="last_name"
              name="last_name"
              type="text"
              value={formData.last_name}
              onChange={handleChange}
              placeholder="Votre nom"
              className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
              required
            />
            <FiUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          </div>
        </div>
      </div>
      
      <div className="relative">
        <label htmlFor="email" className="block text-gray-700 font-medium mb-2 flex items-center">
          <FiMail className="mr-2 text-green-500" /> Email
        </label>
        <div className="relative">
          <input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={(e) => {
              handleChange(e);
              handleEmailChange(e);
            }}
            placeholder="Votre email"
            className={`w-full pl-10 pr-3 py-2.5 border ${emailError ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:ring-2 ${emailError ? 'focus:ring-red-500 focus:border-red-500' : 'focus:ring-green-500 focus:border-green-500'} transition-all`}
            required
          />
          <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          {emailChecking && (
            <svg className="animate-spin h-5 w-5 absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
        </div>
        {emailError && (
          <p className="text-red-600 text-sm mt-1 flex items-center">
            <FiAlertCircle className="mr-1" /> {emailError}
          </p>
        )}
      </div>
      
      <div className="relative">
        <label htmlFor="phone" className="block text-gray-700 font-medium mb-2 flex items-center">
          <FiPhone className="mr-2 text-green-500" /> Numéro de téléphone
        </label>
        <div className="relative">
          <input
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Votre numéro de téléphone"
            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
          />
          <FiPhone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>
      </div>
      
      <div className="relative">
        <label htmlFor="password" className="block text-gray-700 font-medium mb-2 flex items-center">
          <FiLock className="mr-2 text-green-500" /> Mot de passe
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={handleChange}
            placeholder="Votre mot de passe"
            className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
            required
          />
          <FiLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <button 
            type="button" 
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
          >
            {showPassword ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>
      </div>
      
      <div className="flex items-center mt-2">
        <input 
          type="checkbox" 
          id="terms" 
          checked={acceptTerms}
          onChange={() => setAcceptTerms(!acceptTerms)}
          className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500" 
        />
        <label htmlFor="terms" className="ml-2 text-sm text-gray-600">
          J'accepte les <button type="button" onClick={toggleTermsModal} className="text-green-600 hover:text-green-800 font-medium">conditions d'utilisation</button>
        </label>
      </div>
      
      <button
        type="submit"
        disabled={isLoading || !acceptTerms}
        className={`w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-2.5 px-4 rounded-lg flex items-center justify-center transition-all duration-300 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 shadow-md mt-2 ${(isLoading || !acceptTerms) ? 'opacity-70 cursor-not-allowed' : ''}`}
      >
        {isLoading ? (
          <span className="flex items-center">
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Inscription en cours...
          </span>
        ) : (
          <span className="flex items-center">
            <FiUserPlus className="mr-2" /> S'inscrire
          </span>
        )}
      </button>
      
      <p className="text-center text-gray-600 mt-4">
        Déjà un compte ?{' '}
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="font-medium text-green-600 hover:text-green-800 focus:outline-none"
        >
          Se connecter
        </button>
      </p>

      {/* Modal des conditions d'utilisation */}
      <TermsModal />
    </form>
  );
}

export default RegisterForm; 