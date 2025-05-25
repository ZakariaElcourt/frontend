import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  FiHome, 
  FiUser, 
  FiFileText, 
  FiFolder, 
  FiLogOut,
  FiMenu,
  FiX,
  FiChevronDown,
  FiMessageCircle,
  FiSend,
  FiCopy,
  FiThumbsUp,
  FiThumbsDown,
  FiRefreshCw
} from 'react-icons/fi';
import { 
  MessageCircle, 
  Send, 
  X, 
  Maximize2, 
  Minimize2, 
  ChevronDown,
  Loader,
  Bot,
  ArrowUp,
  Sparkles,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RotateCcw
} from 'lucide-react';
import './chatbot.css';

const ClientLayout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const navigate = useNavigate();

  // États pour le chatbot
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [typingMessageId, setTypingMessageId] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);

  // Charger l'historique au montage du composant et lors de l'ouverture initiale du chat
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Suggestions de questions pour démarrer la conversation
  const suggestions = [
    "Quels sont mes prêts en cours ?",
    "Quel est le statut de ma dernière demande ?",
    "Quand est ma prochaine échéance de paiement ?",
    "Calculer mes échéances de remboursement",
    "Historique de mes paiements",
    "Comment faire une nouvelle demande de prêt ?",
    "Quels documents dois-je fournir ?",
    "Aide avec les taux d'intérêt",
    "Mon score de crédit et solvabilité",
    "Montant total de mes dettes",
    "Paiements en retard",
    "Types de prêts disponibles"
  ];

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleProfile = () => {
    setIsProfileOpen(!isProfileOpen);
  };

  const handleLogout = () => {
    // Supprimer les informations d'authentification
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Rediriger vers la page de connexion
    navigate('/login');
  };

  // Récupérer les informations de l'utilisateur du localStorage
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  const token = localStorage.getItem('token');

  const navItems = [
    { path: '/client', icon: <FiHome />, label: 'Tableau de bord', exact: true },
    { path: '/client/loan-request', icon: <FiFileText />, label: 'Nouvelle demande' },
    { path: '/client/loans', icon: <FiFolder />, label: 'Mes prêts' },
  ];

  // Fonctions pour le chatbot
  // Configuration des headers avec le token d'authentification
  const config = {
    headers: { Authorization: `Bearer ${token}` }
  };

  // URL de l'API - adaptée selon l'environnement
  const getApiUrl = () => {
    if (window.location.hostname === 'localhost' && window.location.port === '3000') {
      return 'http://localhost:5000/api/chatbot';
    } else {
      return '/credit/api/chatbot';
    }
  };

  // Charger l'historique des conversations
  const loadChatHistory = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/history`, config);
      if (response.data.success) {
        // Convertir l'historique au format d'affichage
        const formattedHistory = response.data.history.map(item => ({
          id: item.id || Math.random().toString(36).substring(2, 9),
          user: item.user,
          assistant: item.assistant,
          timestamp: new Date(item.timestamp),
          isComplete: true
        }));
        setChatHistory(formattedHistory);
        setShowSuggestions(formattedHistory.length === 0);
        scrollToBottom();
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
    }
  };

  // Charger l'historique au montage du composant et lors de l'ouverture initiale du chat
  useEffect(() => {
    if (isOpen && user && !historyLoaded) {
      loadChatHistory();
      setHistoryLoaded(true);
    }
    
    // Réinitialiser le flag lorsque le chat est fermé
    if (!isOpen) {
      setHistoryLoaded(false);
    }
  }, [isOpen, user, historyLoaded]);

  // Faire défiler jusqu'au dernier message
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  // Scroll vers le haut
  const scrollToTop = () => {
    chatContainerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Détecter le défilement pour afficher ou masquer le bouton de retour en haut
  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop } = chatContainerRef.current;
      setShowScrollTop(scrollTop > 300);
    }
  };

  // Mettre le focus sur l'input quand le chat est ouvert
  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  // Ouvrir/fermer le chatbot
  const toggleChat = () => {
    setIsOpen(!isOpen);
    setIsMinimized(false);
  };

  // Minimiser/maximiser le chatbot
  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  // Effet de frappe amélioré
  const typewriterEffect = (text, messageId, speed = 15) => {
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setChatHistory(prev => 
          prev.map(chat => 
            chat.id === messageId 
              ? { ...chat, assistant: text.substring(0, index + 1), isComplete: false }
              : chat
          )
        );
        index++;
        scrollToBottom();
      } else {
        setChatHistory(prev => 
          prev.map(chat => 
            chat.id === messageId 
              ? { ...chat, isComplete: true }
              : chat
          )
        );
        setTypingMessageId(null);
        clearInterval(interval);
      }
    }, speed);
    
    return interval;
  };

  // Formatage avancé des messages (style ChatGPT)
  const formatMessage = (text) => {
    if (!text) return '';
    
    let formattedText = text;
    
    // Blocs de code
    formattedText = formattedText.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 rounded-lg p-3 my-2 overflow-x-auto text-sm"><code>$1</code></pre>');
    
    // Code inline
    formattedText = formattedText.replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono">$1</code>');
    
    // Gras
    formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
    
    // Italique  
    formattedText = formattedText.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
    
    // Liens
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    formattedText = formattedText.replace(urlRegex, '<a href="$1" target="_blank" class="text-blue-600 hover:text-blue-800 underline">$1</a>');
    
    // Listes à puces
    formattedText = formattedText.replace(/^• (.+)$/gm, '<li class="ml-4">$1</li>');
    formattedText = formattedText.replace(/^- (.+)$/gm, '<li class="ml-4">$1</li>');
    
    // Titres
    formattedText = formattedText.replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>');
    formattedText = formattedText.replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-4 mb-2">$1</h2>');
    formattedText = formattedText.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>');
    
    // Sauts de ligne
    formattedText = formattedText.replace(/\n\n/g, '</p><p class="mb-2">');
    formattedText = formattedText.replace(/\n/g, '<br>');
    
    // Envelopper dans un paragraphe si nécessaire
    if (!formattedText.includes('<p>') && !formattedText.includes('<pre>')) {
      formattedText = `<p class="mb-2">${formattedText}</p>`;
    }
    
    // Regrouper les listes
    formattedText = formattedText.replace(/(<li.*?<\/li>)/gs, '<ul class="list-disc ml-6 mb-2">$1</ul>');
    formattedText = formattedText.replace(/<\/ul><ul class="list-disc ml-6 mb-2">/g, '');
    
    return formattedText;
  };

  // Formater la date pour l'affichage
  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Copier le texte dans le presse-papiers
  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      // Vous pouvez ajouter une notification ici
    } catch (err) {
      console.error('Erreur lors de la copie:', err);
    }
  };

  // Régénérer une réponse
  const regenerateResponse = async (messageId, userMessage) => {
    setIsLoading(true);
    
    try {
      const response = await axios.post(`${getApiUrl()}/message`, 
        { message: userMessage, regenerate: true }, 
        config
      );
      
      if (response.data.success) {
        const newResponseId = messageId + '-regenerated-' + Date.now();
        setTypingMessageId(newResponseId);
        
        // Remplacer l'ancienne réponse
        setChatHistory(prev => 
          prev.map(chat => 
            chat.id === messageId 
              ? { ...chat, id: newResponseId, assistant: '', isComplete: false }
              : chat
          )
        );
        
        // Effet de frappe pour la nouvelle réponse
        const botMessage = response.data.message || response.data.response;
        typewriterEffect(botMessage, newResponseId);
      }
    } catch (error) {
      console.error('Erreur lors de la régénération:', error);
      // En cas d'erreur, remettre l'ancienne réponse et afficher un message d'erreur
      setChatHistory(prev => 
        prev.map(chat => 
          chat.id === messageId 
            ? { ...chat, assistant: 'Erreur lors de la régénération. Veuillez réessayer.', isComplete: true }
            : chat
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Envoyer un message au chatbot
  const sendMessage = async (e, quickMessage = null) => {
    if (e) e.preventDefault();
    
    const messageToSend = quickMessage || message.trim();
    if (!messageToSend || !user) return;
    
    // Masquer les suggestions après le premier message
    setShowSuggestions(false);
    
    // Créer un ID unique pour ce message
    const messageId = Math.random().toString(36).substring(2, 9);
    
    // Afficher immédiatement le message de l'utilisateur
    const userMessage = {
      id: messageId,
      user: messageToSend,
      timestamp: new Date(),
      isComplete: true
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    setMessage('');
    scrollToBottom();
    
    // Ajouter la réponse vide avec effet de frappe
    const responseId = messageId + '-response';
    const botResponse = {
      id: responseId,
      assistant: '',
      timestamp: new Date(),
      isComplete: false
    };
    
    setChatHistory(prev => [...prev, botResponse]);
    setIsLoading(true);
    setTypingMessageId(responseId);
    
    try {
      console.log('Envoi du message au chatbot:', messageToSend);
      console.log('URL API utilisée:', `${getApiUrl()}/message`);
      
      const response = await axios.post(`${getApiUrl()}/message`, 
        { message: messageToSend }, 
        config
      );
      
      console.log('Réponse reçue du chatbot:', response.data);
      
      if (response.data.success) {
        // Commencer l'effet de frappe avec la réponse
        const botMessage = response.data.message || response.data.response;
        typewriterEffect(botMessage, responseId);
        
        // Log des données contextuelles pour debug
        if (response.data.contextData) {
          console.log('Données contextuelles reçues:', response.data.contextData);
          if (response.data.contextData.loans) {
            console.log('Prêts de l\'utilisateur:', response.data.contextData.loans);
          }
          if (response.data.contextData.payments) {
            console.log('Paiements de l\'utilisateur:', response.data.contextData.payments);
          }
        }
      } else {
        typewriterEffect("Je n'ai pas pu traiter votre demande. Veuillez réessayer.", responseId);
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      
      let errorMessage = "Je rencontre des difficultés techniques. ";
      
      if (error.response) {
        console.error('Erreur de réponse:', error.response.status, error.response.data);
        
        switch (error.response.status) {
          case 401:
            errorMessage = "Votre session a expiré. Veuillez vous reconnecter pour continuer.";
            // Rediriger vers la page de connexion après 3 secondes
            setTimeout(() => {
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              navigate('/login');
            }, 3000);
            break;
          case 403:
            errorMessage = "Vous n'avez pas les permissions nécessaires pour accéder à cette fonctionnalité.";
            break;
          case 404:
            errorMessage = "Service temporairement indisponible. Nos équipes travaillent à résoudre le problème.";
            break;
          case 500:
            errorMessage = "Erreur serveur temporaire. Veuillez réessayer dans quelques instants.";
            break;
          default:
            errorMessage = "Une erreur inattendue s'est produite. Veuillez réessayer.";
        }
      } else if (error.request) {
        console.error('Erreur de requête:', error.request);
        errorMessage = "Impossible de se connecter au serveur. Vérifiez votre connexion internet.";
      } else {
        console.error('Erreur de configuration:', error.message);
        errorMessage = "Erreur de configuration. Veuillez actualiser la page.";
      }
      
      // Afficher le message d'erreur avec l'effet de frappe
      typewriterEffect(errorMessage, responseId);
    } finally {
      setIsLoading(false);
    }
  };

  // Gestionnaire pour les suggestions rapides
  const handleSuggestionClick = (suggestion) => {
    sendMessage(null, suggestion);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Header avec navbar */}
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Logo */}
            <div className="flex items-center flex-shrink-0">
              <span className="text-xl font-bold text-blue-600">CreditApp</span>
            </div>
            
            {/* Navigation Desktop */}
            <div className="hidden md:flex md:items-center md:space-x-4">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  className={({ isActive }) =>
                    `flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                      isActive 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'text-gray-700 hover:bg-gray-100'
                    }`
                  }
                >
                  <span className="mr-1.5">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
            
            {/* Menu utilisateur */}
            <div className="hidden md:flex md:items-center">
              <div className="ml-3 relative">
                <div>
                  <button
                    onClick={toggleProfile}
                    className="flex items-center max-w-xs text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 p-1.5"
                  >
                    <span className="sr-only">Ouvrir le menu utilisateur</span>
                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2">
                      <span className="text-blue-600 font-medium">
                        {user ? user.first_name.charAt(0) + user.last_name.charAt(0) : 'U'}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {user ? `${user.first_name} ${user.last_name}` : 'Utilisateur'}
                    </span>
                    <FiChevronDown className="ml-1 h-4 w-4 text-gray-500" />
                  </button>
                </div>
                
                {/* Dropdown menu */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-50">
                    <NavLink
                      to="/client/profile"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <div className="flex items-center">
                        <FiUser className="mr-2" />
                        Mon profil
                      </div>
                    </NavLink>
                    <div className="border-t border-gray-100 my-1"></div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left block px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      <div className="flex items-center">
                        <FiLogOut className="mr-2" />
                        Déconnexion
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Bouton hamburger (mobile) */}
            <div className="flex items-center md:hidden">
              <button
                onClick={toggleMenu}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              >
                <span className="sr-only">Ouvrir le menu</span>
                {isMenuOpen ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Menu mobile */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center px-4 py-2 text-base font-medium ${
                      isActive 
                        ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-500' 
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }`
                  }
                >
                  <span className="mr-3">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="pt-4 pb-3 border-t border-gray-200">
              {user && (
                <div className="flex items-center px-4">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-blue-600 font-medium">
                        {user.first_name.charAt(0)}{user.last_name.charAt(0)}
                      </span>
                    </div>
                  </div>
                  <div className="ml-3">
                    <div className="text-base font-medium text-gray-800">{user.first_name} {user.last_name}</div>
                    <div className="text-sm font-medium text-gray-500">{user.email}</div>
                  </div>
                </div>
              )}
              <div className="mt-3 space-y-1">
                <NavLink
                  to="/client/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                >
                  <FiUser className="mr-3 h-5 w-5 text-gray-500" />
                  Mon profil
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center px-4 py-2 text-base font-medium text-red-600 hover:bg-gray-100"
                >
                  <FiLogOut className="mr-3 h-5 w-5 text-red-500" />
                  Déconnexion
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Contenu principal */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white shadow-inner mt-auto">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            © {new Date().getFullYear()} CreditApp. Tous droits réservés.
          </p>
        </div>
      </footer>
      
      {/* Chatbot */}
      {user && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
          {/* Bouton pour ouvrir/fermer le chatbot */}
          <button
            className={`bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 transition-all flex items-center justify-center ${
              chatHistory.length > 0 && !isOpen ? 'animate-pulse' : ''
            }`}
            onClick={toggleChat}
            aria-label={isOpen ? "Fermer le chat" : "Ouvrir le chat"}
          >
            {!isOpen ? (
              <MessageCircle size={24} />
            ) : (
              <X size={24} />
            )}
          </button>

          {/* Fenêtre du chatbot */}
          {isOpen && (
            <div 
              className={`bg-white rounded-lg shadow-xl flex flex-col overflow-hidden transition-all duration-300 mr-2 mb-2 border border-gray-200 animate-slideIn
                ${isMinimized 
                  ? 'w-72 h-12' 
                  : 'w-80 sm:w-96 h-[440px] sm:h-[500px]'
                }`}
            >
              {/* En-tête du chatbot */}
              <div className="bg-blue-600 text-white p-3 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <Bot size={18} />
                  <h3 className="font-medium">Assistant Credit Expert</h3>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={toggleMinimize}
                    className="p-1 hover:bg-blue-700 rounded transition-colors"
                    aria-label={isMinimized ? "Agrandir" : "Réduire"}
                  >
                    {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                  </button>
                  <button
                    onClick={toggleChat}
                    className="p-1 hover:bg-blue-700 rounded transition-colors"
                    aria-label="Fermer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Corps du chatbot (caché si minimisé) */}
              {!isMinimized && (
                <>
                  {/* Historique des conversations */}
                  <div 
                    className="flex-1 p-4 overflow-y-auto bg-gray-50"
                    ref={chatContainerRef}
                    onScroll={handleScroll}
                  >
                    {/* Bouton de défilement vers le haut */}
                    {showScrollTop && (
                      <button
                        onClick={scrollToTop}
                        className="fixed z-10 right-6 top-24 bg-blue-500 text-white rounded-full p-2 shadow-md hover:bg-blue-600 transition-all"
                        aria-label="Retour en haut"
                      >
                        <ArrowUp size={18} />
                      </button>
                    )}
                    
                    {/* Message de bienvenue et suggestions */}
                    {chatHistory.length === 0 && (
                      <div className="text-center py-8 flex flex-col items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-full p-4 mb-4">
                          <Sparkles size={32} className="text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Assistant Credit Expert</h3>
                        <p className="text-gray-600 mb-6 max-w-xs text-center">
                          Votre assistant personnel pour tous vos besoins de crédit. Je peux vous renseigner sur vos prêts, échéances, statuts et bien plus !
                        </p>
                        
                        {/* Suggestions de démarrage */}
                        {showSuggestions && (
                          <div className="w-full max-w-sm space-y-2">
                            <p className="text-sm font-medium text-gray-700 mb-3">Questions suggérées :</p>
                            {suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="w-full text-left p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 text-sm text-gray-700 hover:text-blue-700"
                              >
                                <div className="flex items-center">
                                  <MessageCircle size={14} className="mr-2 text-blue-500" />
                                  {suggestion}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Messages de conversation */}
                    {chatHistory.length > 0 && (
                      <>
                        {chatHistory.map((chat, index) => (
                          <div key={chat.id} className="mb-6">
                            {/* Message de l'utilisateur */}
                            {chat.user && (
                              <div className="flex justify-end mb-4">
                                <div className="flex flex-col items-end max-w-[80%]">
                                  <div className="bg-blue-600 text-white rounded-2xl rounded-tr-md py-3 px-4 shadow-sm">
                                    <p className="text-sm leading-relaxed">{chat.user}</p>
                                  </div>
                                  <span className="text-xs text-gray-500 mt-1 mr-1">
                                    {formatTime(chat.timestamp)}
                                  </span>
                                </div>
                              </div>
                            )}
                            
                            {/* Réponse du chatbot */}
                            {chat.assistant && (
                              <div className="flex justify-start">
                                <div className="flex items-start max-w-[85%]">
                                  <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                                    <Bot size={16} className="text-white" />
                                  </div>
                                  <div className="flex flex-col w-full">
                                    <div className="bg-white rounded-2xl rounded-tl-md py-4 px-4 shadow-sm border border-gray-100">
                                      <div 
                                        dangerouslySetInnerHTML={{ __html: formatMessage(chat.assistant) }} 
                                        className="prose prose-sm max-w-none text-gray-800 leading-relaxed"
                                      />
                                      
                                      {/* Boutons d'action */}
                                      {chat.isComplete && (
                                        <div className="flex items-center mt-3 pt-3 border-t border-gray-100 space-x-2">
                                          <button
                                            onClick={() => copyToClipboard(chat.assistant)}
                                            className="flex items-center px-2 py-1 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                                            title="Copier"
                                          >
                                            <Copy size={12} className="mr-1" />
                                            Copier
                                          </button>
                                          
                                          <button
                                            onClick={() => regenerateResponse(chat.id, chat.user)}
                                            className="flex items-center px-2 py-1 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                                            title="Régénérer"
                                            disabled={isLoading}
                                          >
                                            <RotateCcw size={12} className="mr-1" />
                                            Régénérer
                                          </button>
                                          
                                          <div className="flex space-x-1">
                                            <button
                                              className="p-1 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                                              title="Bonne réponse"
                                            >
                                              <ThumbsUp size={12} />
                                            </button>
                                            <button
                                              className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                              title="Mauvaise réponse"
                                            >
                                              <ThumbsDown size={12} />
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                      
                                      {/* Indicateur de frappe */}
                                      {!chat.isComplete && typingMessageId === chat.id && (
                                        <div className="flex items-center mt-2">
                                          <div className="flex space-x-1">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    
                                    <span className="text-xs text-gray-500 mt-1 ml-1">
                                      {formatTime(chat.timestamp)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        
                        {/* Indicateur de chargement global */}
                        {isLoading && !typingMessageId && (
                          <div className="flex justify-start mb-6">
                            <div className="flex items-start">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center mr-3">
                                <Bot size={16} className="text-white" />
                              </div>
                              <div className="bg-white rounded-2xl rounded-tl-md py-4 px-4 flex items-center space-x-3 shadow-sm border border-gray-100">
                                <Loader size={16} className="animate-spin text-blue-600" />
                                <span className="text-gray-600 text-sm">Je réfléchis à votre question...</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                    
                    {/* Référence pour le défilement automatique */}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Formulaire de saisie amélioré */}
                  <div className="border-t border-gray-200 bg-white">
                    <form onSubmit={sendMessage} className="p-4">
                      <div className="flex items-end space-x-3">
                        <div className="flex-1">
                          <div className="relative">
                            <input
                              type="text"
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                              placeholder="Tapez votre message..."
                              className="w-full py-3 px-4 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none text-sm transition-all"
                              ref={inputRef}
                              disabled={isLoading}
                            />
                            
                            {/* Compteur de caractères */}
                            {message.length > 0 && (
                              <div className="absolute right-3 bottom-2 text-xs text-gray-400">
                                {message.length}/500
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <button
                          type="submit"
                          className={`p-3 rounded-xl transition-all duration-200 ${
                            message.trim() && !isLoading
                              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                          disabled={!message.trim() || isLoading}
                        >
                          {isLoading ? (
                            <Loader size={18} className="animate-spin" />
                          ) : (
                            <Send size={18} />
                          )}
                        </button>
                      </div>
                      
                      {/* Suggestions rapides en bas */}
                      {showSuggestions && chatHistory.length === 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {suggestions.slice(0, 3).map((suggestion, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => handleSuggestionClick(suggestion)}
                              className="px-3 py-1.5 text-xs bg-gray-100 text-gray-600 rounded-full hover:bg-blue-100 hover:text-blue-700 transition-colors"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                      
                      <div className="text-xs text-gray-500 mt-2 text-center">
                        Assistant alimenté par l'IA • Peut faire des erreurs
                      </div>
                    </form>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ClientLayout; 