import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FiDownload, FiCalendar, FiDollarSign, FiUsers, FiCreditCard } from 'react-icons/fi';
import axios from 'axios';

const Reports = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });
  const [reportType, setReportType] = useState('loans');
  const [reportData, setReportData] = useState(null);

  // ... rest of the component code ...

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="md:flex md:items-center md:justify-between mb-8">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            {t('reports.title')}
          </h2>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <FiAlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="report_type" className="block text-sm font-medium text-gray-700">
                {t('reports.type')}
              </label>
              <select
                id="report_type"
                name="report_type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
              >
                <option value="loans">{t('reports.types.loans')}</option>
                <option value="users">{t('reports.types.users')}</option>
                <option value="payments">{t('reports.types.payments')}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">
                  {t('reports.startDate')}
                </label>
                <input
                  type="date"
                  name="start_date"
                  id="start_date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">
                  {t('reports.endDate')}
                </label>
                <input
                  type="date"
                  name="end_date"
                  id="end_date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={generateReport}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <FiDownload className="-ml-1 mr-2 h-5 w-5" />
              {t('reports.generate')}
            </button>
          </div>
        </div>
      </div>

      {reportData && (
        <div className="mt-8">
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                {t('reports.summary')}
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 p-3 bg-blue-100 rounded-full">
                        <FiCreditCard className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <dt className="text-sm font-medium text-gray-500">
                          {t('reports.totalLoans')}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold text-gray-900">
                          {reportData.total_loans}
                        </dd>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 p-3 bg-green-100 rounded-full">
                        <FiDollarSign className="h-6 w-6 text-green-600" />
                      </div>
                      <div className="ml-4">
                        <dt className="text-sm font-medium text-gray-500">
                          {t('reports.totalAmount')}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold text-gray-900">
                          {formatCurrency(reportData.total_amount)}
                        </dd>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 p-3 bg-yellow-100 rounded-full">
                        <FiUsers className="h-6 w-6 text-yellow-600" />
                      </div>
                      <div className="ml-4">
                        <dt className="text-sm font-medium text-gray-500">
                          {t('reports.totalUsers')}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold text-gray-900">
                          {reportData.total_users}
                        </dd>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 p-3 bg-purple-100 rounded-full">
                        <FiCalendar className="h-6 w-6 text-purple-600" />
                      </div>
                      <div className="ml-4">
                        <dt className="text-sm font-medium text-gray-500">
                          {t('reports.period')}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold text-gray-900">
                          {formatDate(dateRange.start)} - {formatDate(dateRange.end)}
                        </dd>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-lg font-medium text-gray-900 mb-4">
                  {t('reports.details')}
                </h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {reportData.columns.map((column) => (
                          <th
                            key={column}
                            scope="col"
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            {t(`reports.columns.${column}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.rows.map((row, index) => (
                        <tr key={index}>
                          {reportData.columns.map((column) => (
                            <td
                              key={column}
                              className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                            >
                              {formatCellValue(row[column], column)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports; 