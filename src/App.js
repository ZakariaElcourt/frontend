import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './components/auth/AuthPage';
import ForgotPasswordForm from './components/auth/ForgotPasswordForm';
import ClientLayout from './components/client/ClientLayout';
import ClientDashboard from './components/client/Dashboard';
import LoanRequest from './components/client/LoanRequest';
import MyLoans from './components/client/MyLoans';
import LoanDetail from './components/client/LoanDetail';
import ClientProfile from './components/client/ClientProfile';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminLoansList from './components/admin/LoansList';
import AdminLoanDetail from './components/admin/LoanDetail';
import UsersList from './components/admin/UsersList';
import UserForm from './components/admin/UserForm';
import LoanTypesManagement from './components/admin/LoanTypesManagement';
import RepaymentsList from './components/admin/RepaymentsList';
import LatePaymentsList from './components/admin/LatePaymentsList';
import ClientRepayments from './components/admin/ClientRepayments';
import DocumentsManagement from './components/admin/DocumentsManagement';
import AdminProfile from './components/admin/Profile';
import './index.css';

// Composant pour les routes protégées
const ProtectedRoute = ({ children, allowedRoles = null }) => {
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirection basée sur le rôle de l'utilisateur
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin" replace />;
      case 'client':
        return <Navigate to="/client" replace />;
      default:
        // Si le rôle n'est pas reconnu, déconnexion et redirection vers login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return <Navigate to="/login" replace />;
    }
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Routes d'authentification */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordForm />} />

        {/* Routes admin protégées */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="loans" element={<AdminLoansList />} />
          <Route path="loans/:loanId" element={<AdminLoanDetail />} />
          <Route path="loan-types" element={<LoanTypesManagement />} />
          <Route path="users" element={<UsersList />} />
          <Route path="users/:userId" element={<UserForm />} />
          <Route path="documents" element={<DocumentsManagement />} />
          <Route path="profile" element={<AdminProfile />} />
          
          {/* Nouvelles routes pour la gestion des remboursements */}
          <Route path="repayments" element={<RepaymentsList />} />
          <Route path="repayments/late" element={<LatePaymentsList />} />
          <Route path="repayments/client/:clientId" element={<ClientRepayments />} />
        </Route>

        {/* Routes client protégées */}
        <Route 
          path="/client" 
          element={
            <ProtectedRoute allowedRoles={['client']}>
              <ClientLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ClientDashboard />} />
          <Route path="loan-request" element={<LoanRequest />} />
          <Route path="loans" element={<MyLoans />} />
          <Route path="loans/:loanId" element={<LoanDetail />} />
          <Route path="documents" element={<div>Mes documents</div>} />
          <Route path="profile" element={<ClientProfile />} />
          <Route path="parametres" element={<div>Paramètres</div>} />
        </Route>

        {/* Route 404 */}
        <Route path="*" element={<div>Page non trouvée</div>} />
      </Routes>
    </Router>
  );
}

export default App;
