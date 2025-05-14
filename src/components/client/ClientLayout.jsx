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
  FiSend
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
  ArrowUp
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
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);

  // Charger l'historique au montage du composant et lors de l'ouverture initiale du chat
  const [historyLoaded, setHistoryLoaded] = useState(false);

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

  // Charger l'historique des conversations
  const loadChatHistory = async () => {
    try {
      const response = await axios.get('/api/chatbot/history', config);
      if (response.data.success) {
        // Convertir l'historique au format d'affichage
        const formattedHistory = response.data.history.map(item => ({
          id: item.id || Math.random().toString(36).substring(2, 9),
          user: item.user,
          assistant: item.assistant,
          timestamp: new Date(item.timestamp)
        }));
        setChatHistory(formattedHistory);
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
    }, 100);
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

  // Formater des messages pour un meilleur affichage
  const formatMessage = (text) => {
    if (!text) return '';
    
    // Détection des URL et ajout des liens cliquables
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    let formattedText = text.replace(urlRegex, (url) => `<a href="${url}" target="_blank" class="text-blue-600 hover:underline">${url}</a>`);
    
    // Mise en forme du texte avec markdown léger
    // Gras
    formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Italique
    formattedText = formattedText.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Listes à puces
    formattedText = formattedText.replace(/^- (.+)$/gm, '<li>$1</li>');
    formattedText = formattedText.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
    
    // Listes numérotées
    formattedText = formattedText.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    formattedText = formattedText.replace(/(<li>.*<\/li>)/gs, '<ol>$1</ol>');
    
    // Paragraphes
    formattedText = formattedText.replace(/\n\n/g, '</p><p>');
    formattedText = `<p>${formattedText}</p>`;
    
    // Correction des doubles balises de listes
    formattedText = formattedText.replace(/<\/ul><ul>/g, '');
    formattedText = formattedText.replace(/<\/ol><ol>/g, '');
    
    return formattedText;
  };

  // Formater la date pour l'affichage
  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Envoyer un message au chatbot
  const sendMessage = async (e) => {
    e.preventDefault();
    
    if (!message.trim() || !user) return;
    
    // Créer un ID unique pour ce message
    const messageId = Math.random().toString(36).substring(2, 9);
    
    // Afficher immédiatement le message de l'utilisateur
    const userMessage = {
      id: messageId,
      user: message.trim(),
      timestamp: new Date()
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    setMessage('');
    scrollToBottom();
    
    // Indiquer que nous attendons une réponse
    setIsLoading(true);
    
    try {
      const response = await axios.post('/api/chatbot/message', 
        { message: message.trim() }, 
        config
      );
      
      if (response.data.success) {
        // Ajouter uniquement la réponse du bot à l'historique
        // Le message utilisateur a déjà été ajouté
        setChatHistory(prev => [
          ...prev,
          { 
            id: messageId + '-response',
            assistant: response.data.response,
            timestamp: new Date(),
            contextData: response.data.contextData
          }
        ]);
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      // Ajouter un message d'erreur à l'historique
      setChatHistory(prev => [
        ...prev, 
        {
          id: messageId + '-response',
          assistant: "Une erreur est survenue. Veuillez réessayer plus tard.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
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
                    className="flex-1 p-3 overflow-y-auto bg-gray-50"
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
                    
                    {chatHistory.length === 0 ? (
                      <div className="text-center py-6 flex flex-col items-center">
                        <Bot size={48} className="text-blue-500 mb-3" />
                        <p className="font-medium text-gray-700">Bienvenue dans le chat!</p>
                        <p className="text-sm text-gray-500 mt-1 max-w-xs text-center">
                          Je suis votre assistant personnel pour vos demandes de crédit. Je peux vous aider avec:
                        </p>
                        <ul className="text-sm text-gray-600 mt-3 text-left space-y-2 w-full max-w-xs">
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Des informations sur vos prêts actuels
                          </li>
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Des conseils pour vos demandes de prêt
                          </li>
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Des réponses à vos questions générales
                          </li>
                        </ul>
                      </div>
                    ) : (
                      <>
                        {chatHistory.map((chat) => (
                          <div key={chat.id} className="mb-5 animate-fadeIn">
                            {/* Message de l'utilisateur */}
                            {chat.user && (
                              <div className="flex justify-end mb-3">
                                <div className="flex flex-col items-end">
                                  <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm py-3 px-4 max-w-[85%] shadow-sm">
                                    <p className="text-sm">{chat.user}</p>
                                  </div>
                                  <span className="text-xs text-gray-500 mt-1 mr-1">
                                    {formatTime(chat.timestamp)}
                                  </span>
                                </div>
                              </div>
                            )}
                            
                            {/* Réponse du chatbot */}
                            {chat.assistant && (
                              <div className="flex justify-start mb-1">
                                <div className="flex items-start">
                                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2 mt-1">
                                    <Bot size={16} className="text-blue-600" />
                                  </div>
                                  <div className="flex flex-col">
                                    <div className="bg-white rounded-2xl rounded-tl-sm py-3 px-4 max-w-[85%] shadow-sm border border-gray-100">
                                      <div 
                                        dangerouslySetInnerHTML={{ __html: formatMessage(chat.assistant) }} 
                                        className="prose prose-sm max-w-none text-gray-700 text-sm"
                                      />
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
                        
                        {/* Indicateur de chargement */}
                        {isLoading && (
                          <div className="flex justify-start mb-3">
                            <div className="flex items-start">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2">
                                <Bot size={16} className="text-blue-600" />
                              </div>
                              <div className="bg-white rounded-2xl rounded-tl-sm py-3 px-4 flex items-center space-x-2 shadow-sm border border-gray-100">
                                <Loader size={14} className="animate-spin text-blue-600" />
                                <span className="text-gray-600 text-sm">En train de réfléchir...</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                    
                    {/* Référence pour le défilement automatique */}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Formulaire de saisie */}
                  <form onSubmit={sendMessage} className="border-t border-gray-200 p-3 bg-white">
                    <div className="flex rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all shadow-sm hover:shadow">
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Posez votre question..."
                        className="flex-1 p-3 outline-none text-sm"
                        ref={inputRef}
                        disabled={isLoading}
                      />
                      <button
                        type="submit"
                        className="bg-blue-600 text-white p-3 disabled:bg-blue-400 hover:bg-blue-700 transition-colors"
                        disabled={!message.trim() || isLoading}
                      >
                        <Send size={18} />
                      </button>
                    </div>
                  </form>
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