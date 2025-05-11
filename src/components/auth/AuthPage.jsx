import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiLogIn, FiUserPlus, FiRefreshCw, FiArrowRight } from 'react-icons/fi';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.pathname === '/login';
  const [isAnimating, setIsAnimating] = useState(false);

  const handleToggle = () => {
    setIsAnimating(true);
    setTimeout(() => {
      navigate(isLogin ? '/register' : '/login');
      setIsAnimating(false);
    }, 300);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="relative w-full max-w-md overflow-hidden">
        <div className={`bg-white p-8 rounded-xl shadow-2xl w-full transform transition-all duration-300 ${isAnimating ? 'scale-95 opacity-80' : 'scale-100'}`}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              {isLogin ? (
                <span className="flex items-center"><FiLogIn className="mr-2" /> Connexion</span>
              ) : (
                <span className="flex items-center"><FiUserPlus className="mr-2" /> Inscription</span>
              )}
            </h2>
            <button
              onClick={handleToggle}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-full hover:from-blue-600 hover:to-indigo-700 transform hover:scale-105 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-md"
            >
              <span>{isLogin ? "S'inscrire" : "Se connecter"}</span>
              <span className="animate-pulse">
                {isLogin ? <FiUserPlus /> : <FiLogIn />}
              </span>
            </button>
          </div>
          <div className={`transition-all duration-300 ${isAnimating ? 'opacity-0 transform translate-x-10' : 'opacity-100 transform translate-x-0'}`}>
            {isLogin ? <LoginForm /> : <RegisterForm />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthPage; 