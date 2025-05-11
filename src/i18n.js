import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  fr: {
    translation: {
      // Logo et titre
      logo: 'Credit App',
      adminPanel: 'Panneau d\'administration',
      
      // Menu
      menu: {
        dashboard: 'Tableau de bord',
        loans: 'Prêts',
        loanTypes: 'Types de prêts',
        repayments: 'Remboursements',
        users: 'Utilisateurs',
        documents: 'Documents',
        settings: 'Paramètres'
      },

      // Messages d'authentification
      login: {
        title: 'Connexion',
        email: 'Email',
        password: 'Mot de passe',
        rememberMe: 'Se souvenir de moi',
        forgotPassword: 'Mot de passe oublié ?',
        loginButton: 'Se connecter',
        noAccount: 'Pas de compte ?',
        createAccount: 'Créer un compte',
        loading: 'Connexion en cours...',
        error: 'Erreur de connexion'
      },
      register: {
        title: 'Inscription',
        firstName: 'Prénom',
        lastName: 'Nom',
        email: 'Email',
        phone: 'Téléphone',
        password: 'Mot de passe',
        confirmPassword: 'Confirmer le mot de passe',
        registerButton: 'S\'inscrire',
        loading: 'Inscription en cours...',
        error: 'Erreur lors de l\'inscription'
      },
      forgotPassword: {
        title: 'Mot de passe oublié',
        email: 'Email',
        submitButton: 'Envoyer',
        backToLogin: 'Retour à la connexion',
        success: 'Un email de réinitialisation a été envoyé',
        error: 'Erreur lors de l\'envoi de l\'email'
      },
      profile: {
        title: 'Profil',
        changePassword: 'Changer le mot de passe',
        currentPassword: 'Mot de passe actuel',
        newPassword: 'Nouveau mot de passe',
        confirmPassword: 'Confirmer le nouveau mot de passe',
        saveButton: 'Enregistrer',
        cancelButton: 'Annuler',
        success: 'Profil mis à jour avec succès',
        error: 'Erreur lors de la mise à jour du profil'
      },
      // Messages de validation
      validation: {
        required: 'Ce champ est obligatoire',
        email: 'Veuillez entrer une adresse email valide',
        passwordMatch: 'Les mots de passe ne correspondent pas',
        passwordStrength: 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un caractère spécial'
      }
    }
  },
  en: {
    translation: {
      // Logo and title
      logo: 'Credit App',
      adminPanel: 'Admin Panel',
      
      // Menu
      menu: {
        dashboard: 'Dashboard',
        loans: 'Loans',
        loanTypes: 'Loan Types',
        repayments: 'Repayments',
        users: 'Users',
        documents: 'Documents',
        settings: 'Settings'
      },

      // Authentication messages
      login: {
        title: 'Login',
        email: 'Email',
        password: 'Password',
        rememberMe: 'Remember me',
        forgotPassword: 'Forgot password?',
        loginButton: 'Login',
        noAccount: 'No account?',
        createAccount: 'Create an account',
        loading: 'Logging in...',
        error: 'Login error'
      },
      register: {
        title: 'Register',
        firstName: 'First name',
        lastName: 'Last name',
        email: 'Email',
        phone: 'Phone',
        password: 'Password',
        confirmPassword: 'Confirm password',
        registerButton: 'Register',
        loading: 'Registering...',
        error: 'Registration error'
      },
      forgotPassword: {
        title: 'Forgot password',
        email: 'Email',
        submitButton: 'Submit',
        backToLogin: 'Back to login',
        success: 'A reset email has been sent',
        error: 'Error sending reset email'
      },
      profile: {
        title: 'Profile',
        changePassword: 'Change password',
        currentPassword: 'Current password',
        newPassword: 'New password',
        confirmPassword: 'Confirm new password',
        saveButton: 'Save',
        cancelButton: 'Cancel',
        success: 'Profile updated successfully',
        error: 'Error updating profile'
      },
      // Validation messages
      validation: {
        required: 'This field is required',
        email: 'Please enter a valid email address',
        passwordMatch: 'Passwords do not match',
        passwordStrength: 'Password must contain at least 8 characters, one uppercase letter and one special character'
      }
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'fr', // langue par défaut
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n; 