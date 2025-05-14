import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  FiHome, 
  FiCreditCard, 
  FiUsers, 
  FiFileText, 
  FiLogOut,
  FiMenu,
  FiX,
  FiBell,
  FiList,
  FiDollarSign,
  FiMessageCircle,
  FiSend,
  FiMaximize2,
  FiMinimize2,
  FiArrowUp
} from 'react-icons/fi';
import '../client/chatbot.css';

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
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
  
  // Récupérer les informations de l'utilisateur admin
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  
  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };
  
  // Fonctions pour le chatbot
  const toggleChat = () => {
    setIsOpen(!isOpen);
    setIsMinimized(false);
  };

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

  // Configuration des headers avec le token d'authentification
  const config = {
    headers: { Authorization: `Bearer ${token}` }
  };

  // URL du backend
  const API_URL = 'http://localhost:5000';

  // Charger l'historique des conversations
  const loadChatHistory = async () => {
    if (!user || !token) return;
    
    try {
      const response = await axios.get(`${API_URL}/api/chatbot/history`, config);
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
  const [historyLoaded, setHistoryLoaded] = useState(false);
  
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

  // Envoyer un message au chatbot
  const sendMessage = async (e) => {
    e.preventDefault();
    
    if (!message.trim() || !user || !token) return;
    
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
      const response = await axios.post(`${API_URL}/api/chatbot/message`, 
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

  // Menu items for admin
  const menuItems = [
    { 
      name: 'Tableau de bord', 
      path: '/admin', 
      icon: <FiHome className="mr-3 h-5 w-5" /> 
    },
    { 
      name: 'Demandes de prêts', 
      path: '/admin/loans', 
      icon: <FiCreditCard className="mr-3 h-5 w-5" /> 
    },
    { 
      name: 'Types de prêts', 
      path: '/admin/loan-types', 
      icon: <FiList className="mr-3 h-5 w-5" /> 
    },
    {
      name: 'Remboursements',
      path: '/admin/repayments',
      icon: <FiDollarSign className="mr-3 h-5 w-5" />
    },
    { 
      name: 'Utilisateurs', 
      path: '/admin/users', 
      icon: <FiUsers className="mr-3 h-5 w-5" /> 
    },
    { 
      name: 'Documents', 
      path: '/admin/documents', 
      icon: <FiFileText className="mr-3 h-5 w-5" /> 
    }
  ];

  return (
    <div className="h-screen bg-gray-50 flex overflow-hidden">
      {/* Sidebar for mobile */}
      <div className={`fixed inset-0 z-40 flex md:hidden ${sidebarOpen ? "block" : "hidden"}`} role="dialog">
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={toggleSidebar}></div>
        
        <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button 
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={toggleSidebar}
            >
              <span className="sr-only">Fermer le menu</span>
              <FiX className="h-6 w-6 text-white" />
            </button>
          </div>
          
          {/* Mobile sidebar content */}
          <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
            <div className="flex-shrink-0 flex items-center px-4">
              <img className="h-8 w-auto" src="/logo192.png" alt="Logo" />
              <span className="ml-2 text-xl font-semibold text-gray-800">Panneau d'administration</span>
            </div>
            <nav className="mt-5 px-2 space-y-1">
              {menuItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`${
                    location.pathname === item.path
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  } group flex items-center px-2 py-2 text-base font-medium rounded-md`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
          
          {/* User profile on mobile */}
          <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
            <button 
              onClick={handleLogout}
              className="flex-shrink-0 group block text-red-600 hover:text-red-700 w-full"
            >
              <div className="flex items-center">
                <div>
                  <FiLogOut className="h-5 w-5" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium">Déconnexion</p>
                </div>
              </div>
            </button>
          </div>
        </div>
        
        <div className="flex-shrink-0 w-14"></div>
      </div>

      {/* Static sidebar for desktop */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64">
          <div className="flex flex-col h-0 flex-1 border-r border-gray-200 bg-white">
            <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
              <div className="flex items-center flex-shrink-0 px-4">
                <img className="h-8 w-auto" src="/logo192.png" alt="Logo" />
                <span className="ml-2 text-xl font-semibold text-gray-800">Admin Panel</span>
              </div>
              <nav className="mt-5 flex-1 px-2 bg-white space-y-1">
                {menuItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`${
                      location.pathname === item.path
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    } group flex items-center px-2 py-2 text-sm font-medium rounded-md`}
                  >
                    {item.icon}
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>
            
            {/* User profile on desktop */}
            <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
              <div className="flex-shrink-0 w-full group block">
                <div className="flex items-center">
                  <div>
                    <img
                      className="inline-block h-9 w-9 rounded-full"
                      src={user?.avatar || "https://ui-avatars.com/api/?name=Admin&background=0D8ABC&color=fff"}
                      alt=""
                    />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
                      {user?.first_name ? `${user.first_name} ${user.last_name}` : 'Administrateur'}
                    </p>
                    <p className="text-xs font-medium text-gray-500 group-hover:text-gray-700">
                      {user?.email || 'admin@example.com'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        {/* Top navbar */}
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
          <button
            className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 md:hidden"
            onClick={toggleSidebar}
          >
            <span className="sr-only">Ouvrir le menu</span>
            <FiMenu className="h-6 w-6" />
          </button>
          
          <div className="flex-1 px-4 flex justify-between">
            <div className="flex-1 flex items-center">
              <h1 className="text-lg font-semibold text-gray-800">
                {menuItems.find(item => location.pathname === item.path)?.name || 'Tableau de bord'}
              </h1>
            </div>
            <div className="ml-4 flex items-center md:ml-6">
              {/* Notification button */}
              <button className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                <span className="sr-only">Voir les notifications</span>
                <FiBell className="h-6 w-6" />
              </button>

              {/* Profile dropdown */}
              <div className="ml-3 relative">
                <div>
                  <button
                    className="max-w-xs bg-white flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                  >
                    <span className="sr-only">Ouvrir le menu utilisateur</span>
                    <img
                      className="h-8 w-8 rounded-full"
                      src={user?.avatar || "https://ui-avatars.com/api/?name=Admin&background=0D8ABC&color=fff"}
                      alt=""
                    />
                  </button>
                </div>
                
                {dropdownOpen && (
                  <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5">
                    <Link 
                      to="/admin/profile" 
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Profil
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <main className="flex-1 overflow-y-auto focus:outline-none">
          <Outlet />
        </main>
      </div>
      
      {/* Chatbot */}
      {user && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
          {/* Bouton pour ouvrir/fermer le chatbot */}
          <button
            className={`bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 transition-all ${
              chatHistory.length > 0 && !isOpen ? 'animate-pulse' : ''
            }`}
            onClick={toggleChat}
            aria-label={isOpen ? "Fermer le chat" : "Ouvrir le chat"}
          >
            <FiMessageCircle size={24} />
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
                  <FiMessageCircle size={18} />
                  <h3 className="font-medium">Assistant administrateur</h3>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={toggleMinimize}
                    className="p-1 hover:bg-blue-700 rounded transition-colors"
                    aria-label={isMinimized ? "Agrandir" : "Réduire"}
                  >
                    {isMinimized ? <FiMaximize2 size={16} /> : <FiMinimize2 size={16} />}
                  </button>
                  <button
                    onClick={toggleChat}
                    className="p-1 hover:bg-blue-700 rounded transition-colors"
                    aria-label="Fermer"
                  >
                    <FiX size={16} />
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
                        <FiArrowUp size={18} />
                      </button>
                    )}
                    
                    {chatHistory.length === 0 ? (
                      <div className="text-center py-6 flex flex-col items-center">
                        <FiMessageCircle size={48} className="text-blue-500 mb-3" />
                        <p className="font-medium text-gray-700">Bienvenue dans le chat administrateur!</p>
                        <p className="text-sm text-gray-500 mt-1 max-w-xs text-center">
                          En tant qu'administrateur, vous avez accès aux données complètes. Je peux vous aider avec:
                        </p>
                        <ul className="text-sm text-gray-600 mt-3 text-left space-y-2 w-full max-w-xs">
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Informations sur tous les prêts et échéances
                          </li>
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Statistiques et rapports du système
                          </li>
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Informations détaillées sur les utilisateurs
                          </li>
                          <li className="flex items-start">
                            <div className="bg-blue-100 rounded-full p-1 mr-2 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            Aide à la gestion du système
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
                                    {new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              </div>
                            )}
                            
                            {/* Réponse du chatbot */}
                            {chat.assistant && (
                              <div className="flex justify-start mb-1">
                                <div className="flex items-start">
                                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2 mt-1">
                                    <FiMessageCircle size={16} className="text-blue-600" />
                                  </div>
                                  <div className="flex flex-col">
                                    <div className="bg-white rounded-2xl rounded-tl-sm py-3 px-4 max-w-[85%] shadow-sm border border-gray-100">
                                      <div 
                                        dangerouslySetInnerHTML={{ __html: formatMessage(chat.assistant) }} 
                                        className="prose prose-sm max-w-none text-gray-700 text-sm"
                                      />
                                    </div>
                                    <span className="text-xs text-gray-500 mt-1 ml-1">
                                      {new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                                <FiMessageCircle size={16} className="text-blue-600" />
                              </div>
                              <div className="bg-white rounded-2xl rounded-tl-sm py-3 px-4 flex items-center space-x-2 shadow-sm border border-gray-100">
                                <div className="animate-spin h-4 w-4 border-2 border-blue-500 rounded-full border-t-transparent"></div>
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
                        <FiSend size={18} />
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

export default AdminLayout; 