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
  FiChevronDown
} from 'react-icons/fi';
import { 
  MessageCircle, 
  Send, 
  X, 
  Minimize2, 
  Maximize2,
  Loader,
  Bot
} from 'lucide-react';

const ClientLayout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const navigate = useNavigate();

  // États du chatbot simplifiés
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Suggestions simples
  const suggestions = [
    "Voir mes prêts en cours",
    "Prochaines échéances", 
    "Statut de ma demande",
    "Types de prêts disponibles",
    "Comment faire une demande",
    "Mon historique de paiements"
  ];

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  const navItems = [
    { path: '/client', icon: <FiHome />, label: 'Tableau de bord', exact: true },
    { path: '/client/loan-request', icon: <FiFileText />, label: 'Nouvelle demande' },
    { path: '/client/loans', icon: <FiFolder />, label: 'Mes prêts' },
  ];

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const toggleProfile = () => setIsProfileOpen(!isProfileOpen);
  const toggleChat = () => {
    setIsOpen(!isOpen);
    setIsMinimized(false);
  };
  const toggleMinimize = () => setIsMinimized(!isMinimized);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Scroll automatique vers le bas
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  // Focus sur l'input quand le chat s'ouvre
  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  // Fonction pour formater les réponses du bot
  const formatBotResponse = (text) => {
    if (!text) return text;

    // Simple formatage basique
    const lines = text.split('\n');
    const formattedLines = [];

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      
      if (!trimmedLine) {
        formattedLines.push(<br key={`br-${index}`} />);
      }
      // Éléments de liste numérotés
      else if (/^\d+\.\s\*\*/.test(trimmedLine)) {
        const match = trimmedLine.match(/^(\d+)\.\s\*\*([^*]+)\*\*\s?:\s?(.+)/);
        if (match) {
          const [, number, title, details] = match;
          formattedLines.push(
            <div key={index} className="mb-2 p-2 bg-gray-50 rounded border-l-2 border-blue-400">
              <div className="text-sm">
                <span className="font-medium">{number}. {title}:</span>
                <span className="ml-2">{details}</span>
              </div>
            </div>
          );
        }
      }
      // Texte en gras (**text**)
      else if (trimmedLine.includes('**')) {
        const parts = trimmedLine.split(/(\*\*[^*]+\*\*)/);
        const formattedParts = parts.map((part, partIndex) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIndex}>
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        });
        formattedLines.push(
          <div key={index} className="text-sm mb-2">
            {formattedParts}
          </div>
        );
      }
      // Texte normal
      else {
        formattedLines.push(
          <div key={index} className="text-sm mb-2">
            {trimmedLine}
          </div>
        );
      }
    });

    return <div>{formattedLines}</div>;
  };

  // Envoyer un message (version simplifiée - session courante uniquement)
  const sendMessage = async (e, suggestionText = null) => {
    if (e) e.preventDefault();
    
    const messageToSend = suggestionText || message.trim();
    if (!messageToSend || isLoading) return;

    const messageId = Date.now().toString();
    const userMessage = {
      id: messageId,
      user: messageToSend,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/chatbot/message', 
        { message: messageToSend }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        const botMessage = {
          id: messageId + '-response',
          assistant: response.data.response,
          timestamp: new Date()
        };
        setChatHistory(prev => [...prev, botMessage]);
      }
    } catch (error) {
      console.error('Erreur chatbot:', error);
      const errorMessage = {
        id: messageId + '-error',
        assistant: "Désolé, j'ai rencontré un problème. Veuillez réessayer.",
        timestamp: new Date()
      };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Header */}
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
                <button
                  onClick={toggleProfile}
                  className="flex items-center max-w-xs text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 p-1.5"
                >
                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2">
                    <span className="text-blue-600 font-medium">
                      {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {user?.first_name} {user?.last_name}
                  </span>
                  <FiChevronDown className="ml-1 h-4 w-4 text-gray-500" />
                </button>
                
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
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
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
              <div className="flex items-center px-4">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-600 font-medium">
                      {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
                    </span>
                  </div>
                </div>
                <div className="ml-3">
                  <div className="text-base font-medium text-gray-800">{user?.first_name} {user?.last_name}</div>
                  <div className="text-sm font-medium text-gray-500">{user?.email}</div>
                </div>
              </div>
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
      
      {/* Chatbot sans historique */}
      {user && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
          {/* Bouton chatbot */}
          <button
            className="bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 transition-all"
            onClick={toggleChat}
          >
            {!isOpen ? <MessageCircle size={24} /> : <X size={24} />}
          </button>

          {/* Fenêtre chatbot */}
          {isOpen && (
            <div className={`bg-white rounded-lg shadow-xl flex flex-col overflow-hidden transition-all duration-300 mr-2 mb-2 border border-gray-200 ${
              isMinimized ? 'w-72 h-12' : 'w-96 sm:w-[400px] lg:w-[450px] h-[500px]'
            }`}>
              
              {/* En-tête */}
              <div className="bg-blue-600 text-white p-3 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <Bot size={18} />
                  <h3 className="font-medium">Assistant Credit</h3>
                </div>
                <div className="flex space-x-1">
                  <button onClick={toggleMinimize} className="p-1 hover:bg-blue-700 rounded">
                    {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                  </button>
                  <button onClick={toggleChat} className="p-1 hover:bg-blue-700 rounded">
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Corps du chat */}
              {!isMinimized && (
                <>
                  {/* Messages */}
                  <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
                    
                    {/* Message de bienvenue */}
                    {chatHistory.length === 0 && (
                      <div className="text-center py-6">
                        <div className="bg-blue-600 rounded-full p-4 mb-4 mx-auto w-16 h-16 flex items-center justify-center">
                          <Bot size={32} className="text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Assistant Crédit</h3>
                        <p className="text-gray-600 mb-6">
                          Bonjour {user?.first_name} ! Je suis là pour vous aider avec vos questions sur vos prêts et crédits.
                        </p>
                        
                        {/* Suggestions */}
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-gray-700">Questions fréquentes :</p>
                          {suggestions.map((suggestion, index) => (
                            <button
                              key={index}
                              onClick={() => sendMessage(null, suggestion)}
                              className="w-full text-left p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all text-sm text-gray-700"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Messages de la session courante uniquement */}
                    {chatHistory.map((chat) => (
                      <div key={chat.id} className="mb-6">
                        {/* Message utilisateur */}
                        {chat.user && (
                          <div className="flex justify-end mb-4">
                            <div className="bg-blue-600 text-white rounded-2xl rounded-tr-md py-3 px-4 max-w-[80%]">
                              <p className="text-sm">{chat.user}</p>
                            </div>
                          </div>
                        )}
                        
                        {/* Réponse assistant */}
                        {chat.assistant && (
                          <div className="flex justify-start">
                            <div className="flex items-start max-w-[85%]">
                              <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center mr-3 mt-1">
                                <Bot size={16} className="text-white" />
                              </div>
                              <div className="bg-white rounded-2xl rounded-tl-md py-4 px-4 shadow-sm border border-gray-100">
                                {formatBotResponse(chat.assistant)}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    
                    {/* Indicateur de chargement */}
                    {isLoading && (
                      <div className="flex justify-start mb-6">
                        <div className="flex items-start">
                          <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center mr-3">
                            <Bot size={16} className="text-white" />
                          </div>
                          <div className="bg-white rounded-2xl rounded-tl-md py-4 px-4 flex items-center space-x-3">
                            <Loader size={16} className="animate-spin text-blue-600" />
                            <span className="text-gray-600 text-sm">Je réfléchis...</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Zone de saisie */}
                  <div className="border-t border-gray-200 bg-white p-4">
                    <form onSubmit={sendMessage} className="flex items-center space-x-3">
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tapez votre message..."
                        className="flex-1 py-3 px-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        ref={inputRef}
                        disabled={isLoading}
                      />
                      <button
                        type="submit"
                        className={`p-3 rounded-xl transition-all ${
                          message.trim() && !isLoading
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                        disabled={!message.trim() || isLoading}
                      >
                        {isLoading ? <Loader size={18} className="animate-spin" /> : <Send size={18} />}
                      </button>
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