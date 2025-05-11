import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import ReactApexChart from 'react-apexcharts';
import { 
  FiUsers, 
  FiAlertTriangle, 
  FiFileText, 
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiBarChart2,
  FiPieChart,
  FiArrowUp,
  FiArrowDown,
  FiEye,
  FiCalendar,
  FiCreditCard,
  FiDollarSign,
  FiRefreshCw,
  FiAlertCircle,
  FiBell,
  FiInfo,
  FiPlus,
  FiArrowRight
} from 'react-icons/fi';

// Configuration de l'API
const API_CONFIG = {
  baseURL: window.location.hostname === 'localhost' && window.location.port === '3000' 
    ? '/api/admin' 
    : '/credit/api/admin',
  timeout: 10000,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
};

// Cache pour les données
const dataCache = {
  lastFetch: null,
  data: null,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes en millisecondes
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  
  // États pour les données
  const [loanStats, setLoanStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0
  });
  const [loanTypes, setLoanTypes] = useState([]);
  const [monthlyAmounts, setMonthlyAmounts] = useState([]);
  const [recentLoans, setRecentLoans] = useState([]);
  const [filteredRecentLoans, setFilteredRecentLoans] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Créer l'instance axios une seule fois
  const api = useMemo(() => {
    const instance = axios.create(API_CONFIG);
    
    // Intercepteur pour ajouter le token
    instance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Intercepteur pour gérer les erreurs
    instance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          localStorage.removeItem('token');
          navigate('/login');
        }
        return Promise.reject(error);
      }
    );

    return instance;
  }, [navigate]);

  // Fonction pour charger les données
  const fetchDashboardData = useCallback(async (forceRefresh = false) => {
    // Vérifier si les données en cache sont encore valides
    const now = Date.now();
    if (!forceRefresh && dataCache.lastFetch && (now - dataCache.lastFetch < dataCache.CACHE_DURATION)) {
      const cachedData = dataCache.data;
      if (cachedData) {
        setLoanStats(cachedData.stats);
        setLoanTypes(cachedData.types);
        setMonthlyAmounts(cachedData.monthly);
        setRecentLoans(cachedData.recentLoans);
        setFilteredRecentLoans(cachedData.recentLoans);
        setAlerts(cachedData.alerts);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Chargement parallèle des données
      const [
        statsResponse,
        typesResponse,
        monthlyResponse,
        recentLoansResponse,
        alertsResponse
      ] = await Promise.all([
        api.get('/loans/stats'),
        api.get('/loans/types'),
        api.get('/loans/monthly'),
        api.get('/loans'),
        api.get('/alerts')
      ]);
      
      // Traitement des données
      const newData = {
        stats: statsResponse.data.success ? statsResponse.data.data : loanStats,
        types: typesResponse.data.success ? typesResponse.data.data : [],
        monthly: monthlyResponse.data.success ? monthlyResponse.data.data : [],
        recentLoans: [],
        alerts: alertsResponse.data.success ? alertsResponse.data.data : []
      };

      if (recentLoansResponse.data.success) {
        const loans = recentLoansResponse.data.data || [];
        const sortedLoans = loans.sort((a, b) => {
          const dateA = new Date(a.created_at || a.date);
          const dateB = new Date(b.created_at || b.date);
          return dateB - dateA;
        });
        newData.recentLoans = sortedLoans.slice(0, 5);
      }

      // Mettre à jour le cache
      dataCache.lastFetch = now;
      dataCache.data = newData;

      // Mettre à jour les états
      setLoanStats(newData.stats);
      setLoanTypes(newData.types);
      setMonthlyAmounts(newData.monthly);
      setRecentLoans(newData.recentLoans);
      setFilteredRecentLoans(newData.recentLoans);
      setAlerts(newData.alerts);
      
      setRetryCount(0);
      
    } catch (err) {
      console.error('Erreur lors du chargement des données du dashboard:', err);
      
      if (err.response) {
        switch (err.response.status) {
          case 401:
            setError('Session expirée. Veuillez vous reconnecter.');
            break;
          case 403:
            setError('Vous n\'avez pas les permissions nécessaires.');
            break;
          case 404:
            setError('Les données demandées n\'ont pas été trouvées.');
            break;
          case 500:
            setError('Erreur serveur. Veuillez réessayer plus tard.');
            break;
          default:
            setError('Une erreur est survenue lors du chargement des données.');
        }
      } else if (err.request) {
        setError('Impossible de se connecter au serveur. Vérifiez votre connexion internet.');
      } else {
        setError('Une erreur inattendue est survenue.');
      }

      if (retryCount < 3) {
        setRetryCount(prev => prev + 1);
        setTimeout(() => fetchDashboardData(true), 5000);
      }
    } finally {
      setLoading(false);
    }
  }, [api, navigate, retryCount]);

  // Charger les données au montage du composant
  useEffect(() => {
    fetchDashboardData();
  }, []); // Suppression de la dépendance à fetchDashboardData

  // Fonction pour actualiser les données
  const handleRefresh = useCallback(() => {
    setRetryCount(0);
    fetchDashboardData(true);
  }, [fetchDashboardData]);

  // Fonctions d'affichage
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    
    try {
      const options = { year: 'numeric', month: 'short', day: 'numeric' };
      return new Date(dateString).toLocaleDateString('fr-FR', options);
    } catch (error) {
      console.error('Erreur lors du formatage de la date:', error, dateString);
      return dateString; // Retourner la chaîne d'origine en cas d'erreur
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approuvé':
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <FiCheckCircle className="mr-1" />
            Approuvé
          </span>
        );
      case 'rejeté':
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <FiXCircle className="mr-1" />
            Rejeté
          </span>
        );
      default:
        return (
          <span className="flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <FiClock className="mr-1" />
            En attente
          </span>
        );
    }
  };

  // Options des graphiques
  const loanStatusChartOptions = {
    chart: {
      type: 'pie',
      background: 'transparent',
      toolbar: { show: false }
    },
    labels: ['Approuvés', 'En attente', 'Rejetés'],
    colors: ['#10B981', '#FBBF24', '#EF4444'],
    legend: {
      position: 'bottom'
    },
    dataLabels: {
      enabled: true,
      formatter: function(val, opts) {
        return opts.w.globals.labels[opts.seriesIndex] + ': ' + Math.round(val) + '%';
      }
    },
    plotOptions: {
      pie: {
        expandOnClick: true,
        offsetX: 0,
        offsetY: 0,
        customScale: 1,
        dataLabels: {
          offset: 0
        }
      }
    },
    stroke: {
      width: 2,
      colors: ['#fff']
    }
  };

  const loanStatusSeries = [
    Math.max(1, loanStats.approved || 0),
    Math.max(1, loanStats.pending || 0),
    Math.max(1, loanStats.rejected || 0)
  ];

  // Vérifier si loanTypes est défini et a des éléments
  const loanTypeCategories = loanTypes && loanTypes.length > 0 
    ? loanTypes.map(item => item.type || 'Type inconnu') 
    : ['Aucun type'];
  
  const loanTypeCounts = loanTypes && loanTypes.length > 0 
    ? loanTypes.map(item => item.count || 0) 
    : [0];
  
  const loanTypeColors = loanTypes && loanTypes.length > 0 
    ? loanTypes.map(item => item.color || '#008FFB') 
    : ['#008FFB'];

  const loanTypeChartOptions = {
    chart: {
      type: 'bar',
      background: 'transparent',
      toolbar: { show: false },
      stacked: false
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        dataLabels: {
          position: 'top'
        }
      }
    },
    xaxis: {
      categories: loanTypeCategories
    },
    colors: loanTypeColors,
    dataLabels: {
      enabled: true,
      formatter: function(val) {
        return val;
      },
      offsetX: 20,
      style: {
        colors: ['#333']
      }
    }
  };

  const loanTypeSeries = [{
    name: 'Nombre de prêts',
    data: loanTypeCounts
  }];
  
  // Vérifier si monthlyAmounts est défini et a des éléments
  const monthlyLabels = monthlyAmounts && monthlyAmounts.length > 0 
    ? monthlyAmounts.map(item => item.month || 'Mois') 
    : ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  const monthlyValues = monthlyAmounts && monthlyAmounts.length > 0 
    ? monthlyAmounts.map(item => item.amount || 0) 
    : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  const monthlyAmountChartOptions = {
    chart: {
      type: 'area',
      background: 'transparent',
      sparkline: { enabled: false },
      toolbar: { show: false }
    },
    stroke: {
      curve: 'smooth',
      width: 3
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.7,
        opacityTo: 0.3,
        stops: [0, 90, 100],
        colorStops: [
          {
            offset: 0,
            color: '#3B82F6',
            opacity: 0.4
          },
          {
            offset: 100,
            color: '#3B82F6',
            opacity: 0.1
          }
        ]
      }
    },
    grid: {
      padding: {
        left: 0,
        right: 0
      }
    },
    xaxis: {
      categories: monthlyLabels
    },
    yaxis: {
      labels: {
        formatter: function(val) {
          return formatCurrency(val).replace('€', '') + '€';
        }
      }
    },
    dataLabels: {
      enabled: false
    },
    tooltip: {
      y: {
        formatter: function(val) {
          return formatCurrency(val);
        }
      }
    },
    colors: ['#3B82F6']
  };

  const monthlyAmountSeries = [{
    name: "Montant total",
    data: monthlyValues
  }];

  // Afficher un indicateur de chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Afficher un message d'erreur s'il y a lieu
  if (error && !loanStats.total) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
          <div className="flex items-center">
            <FiAlertTriangle className="h-5 w-5 text-red-400 mr-3" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* En-tête du tableau de bord avec titre et date */}
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableau de bord administrateur
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {new Date().toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button 
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            onClick={handleRefresh}
            disabled={loading}
          >
            <FiRefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
          <Link to="/admin/loans/new" className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
            <FiPlus className="h-4 w-4 mr-2" />
            Nouveau prêt
          </Link>
        </div>
      </div>

      {/* Cartes statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-800">
              <FiCreditCard className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total des prêts</p>
              <p className="text-2xl font-semibold text-gray-900">{loanStats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-800">
              <FiCheckCircle className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Prêts approuvés</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loanStats.approved}
                <span className="text-sm text-green-600 ml-2">
                  {loanStats.total > 0 ? Math.round((loanStats.approved / loanStats.total) * 100) : 0}%
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-800">
              <FiClock className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">En attente</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loanStats.pending}
                <span className="text-sm text-yellow-600 ml-2">
                  {loanStats.total > 0 ? Math.round((loanStats.pending / loanStats.total) * 100) : 0}%
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100 text-red-800">
              <FiXCircle className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Prêts rejetés</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loanStats.rejected}
                <span className="text-sm text-red-600 ml-2">
                  {loanStats.total > 0 ? Math.round((loanStats.rejected / loanStats.total) * 100) : 0}%
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Contenu principal: Graphiques et tableaux en disposition grille */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Colonne gauche - Occupe 2/3 sur grand écran */}
        <div className="lg:col-span-2 space-y-8">
          {/* Graphique du montant des prêts mensuels */}
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <FiBarChart2 className="mr-2" />
                Montant des prêts approuvés par mois
              </h3>
              <div className="text-xs text-gray-500 bg-gray-100 rounded-md px-2 py-1">
                Derniers 12 mois
              </div>
            </div>
            <div className="h-80">
              <ReactApexChart 
                options={monthlyAmountChartOptions} 
                series={monthlyAmountSeries} 
                type="area" 
                height="100%" 
              />
            </div>
          </div>

          {/* Tableau des demandes récentes */}
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <FiFileText className="mr-2" />
                Demandes de prêt récentes
              </h3>
              <Link to="/admin/loans" className="text-sm text-blue-600 hover:text-blue-800 flex items-center">
                Voir toutes les demandes
                <FiArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Client
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Montant
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {console.log('Rendu du tableau - filteredRecentLoans:', filteredRecentLoans)}
                  {filteredRecentLoans && filteredRecentLoans.length > 0 ? filteredRecentLoans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">
                          {loan.user?.name || loan.client_name || 'Client inconnu'}
                        </div>
                        {loan.user?.email && (
                          <div className="text-sm text-gray-500">{loan.user.email}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500">{loan.loan_type || loan.type || 'Type inconnu'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatCurrency(loan.amount || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(loan.created_at || loan.date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(loan.status || 'en_attente')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link to={`/admin/loans/${loan.id}`} className="text-blue-600 hover:text-blue-900">
                          <FiEye className="h-5 w-5 inline" />
                        </Link>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">
                        Aucune demande de prêt récente
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Colonne droite - Occupe 1/3 sur grand écran */}
        <div className="space-y-8">
          {/* Graphique répartition des statuts de prêt */}
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <FiPieChart className="mr-2" />
                Statut des prêts
              </h3>
            </div>
            <div className="h-96">
              <ReactApexChart 
                options={loanStatusChartOptions} 
                series={loanStatusSeries} 
                type="pie" 
                height="100%" 
              />
            </div>
          </div>

          {/* Graphique répartition des types de prêt */}
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <FiBarChart2 className="mr-2" />
                Types de prêts
              </h3>
            </div>
            <div className="h-72">
              <ReactApexChart 
                options={loanTypeChartOptions} 
                series={loanTypeSeries} 
                type="bar" 
                height="100%" 
              />
            </div>
          </div>

          {/* Alertes système */}
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <FiBell className="mr-2" />
                Alertes système
              </h3>
              <Link to="/admin/alerts" className="text-sm text-blue-600 hover:text-blue-800">
                Toutes les alertes
              </Link>
            </div>
            <div className="space-y-3">
              {alerts && alerts.length > 0 ? alerts.map((alert, index) => (
                <div 
                  key={alert.id || index} 
                  className={`p-3 rounded-lg flex items-start ${
                    alert.type === 'error' 
                      ? 'bg-red-50 border-l-4 border-red-500' 
                      : alert.type === 'warning'
                        ? 'bg-yellow-50 border-l-4 border-yellow-500'
                        : 'bg-blue-50 border-l-4 border-blue-500'
                  }`}
                >
                  <span 
                    className={`h-5 w-5 flex-shrink-0 mr-3 ${
                      alert.type === 'error' 
                        ? 'text-red-500' 
                        : alert.type === 'warning'
                          ? 'text-yellow-500'
                          : 'text-blue-500'
                    }`}
                  >
                    {alert.type === 'error' 
                      ? <FiAlertCircle className="h-5 w-5" /> 
                      : alert.type === 'warning'
                        ? <FiAlertTriangle className="h-5 w-5" />
                        : <FiInfo className="h-5 w-5" />
                    }
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{alert.message}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{alert.date ? new Date(alert.date).toLocaleString('fr-FR') : new Date().toLocaleString('fr-FR')}</div>
                  </div>
                </div>
              )) : (
                <div className="text-center py-4 text-gray-500">
                  Aucune alerte système
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pied de page avec informations supplémentaires */}
      <div className="border-t border-gray-200 pt-4 mt-4">
        <div className="text-center text-sm text-gray-500">
          Dernière mise à jour: {new Date().toLocaleTimeString('fr-FR')}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard; 