import { useState, useEffect } from 'react';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';
import { apiService } from '../services/api';

export default function HistoryPage() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const [summaryData, logsData] = await Promise.all([
          apiService.getAuditSummary(),
          apiService.getAuditLogs(page * limit, limit)
        ]);
        
        setSummary(summaryData);
        setLogs(logsData.items);
        setTotalPages(Math.ceil(logsData.total / limit));
      } catch (err) {
        setError('Failed to load audit history.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [page]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'ENCODE': return 'text-blue-400';
      case 'DECODE': return 'text-purple-400';
      case 'ANALYZE': return 'text-yellow-400';
      case 'LOGIN': return 'text-green-400';
      case 'REGISTER': return 'text-indigo-400';
      case 'LOGOUT': return 'text-gray-400';
      default: return 'text-gray-400';
    }
  };

  if (loading && !logs.length) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
          <Activity className="h-8 w-8 text-green-500" />
          Operation History
        </h1>
        <p className="text-gray-400">
          Secure audit trail of your StegoVault activity.
        </p>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded-lg flex items-center gap-3">
          <XCircle className="h-5 w-5 text-red-400" />
          <p>{error}</p>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-white mb-2">{summary.total_operations}</span>
            <span className="text-sm font-medium text-gray-400 uppercase tracking-wider">Total Actions</span>
          </div>
          <div className="bg-gray-800 border border-green-900/50 rounded-lg p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-green-400 mb-2">{summary.successful_operations}</span>
            <span className="text-sm font-medium text-green-500 uppercase tracking-wider">Successful</span>
          </div>
          <div className="bg-gray-800 border border-red-900/50 rounded-lg p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-red-400 mb-2">{summary.failed_operations}</span>
            <span className="text-sm font-medium text-red-500 uppercase tracking-wider">Failed</span>
          </div>
          <div className="bg-gray-800 border border-yellow-900/50 rounded-lg p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-yellow-400 mb-2">{summary.images_analyzed}</span>
            <span className="text-sm font-medium text-yellow-500 uppercase tracking-wider">Analyzed</span>
          </div>
        </div>
      )}

      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="text-xs uppercase bg-gray-900 text-gray-400">
              <tr>
                <th className="px-6 py-4 font-medium">Timestamp</th>
                <th className="px-6 py-4 font-medium">Action</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-750 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-gray-400 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {formatDate(log.timestamp)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">
                    <span className={getActionColor(log.action)}>{log.action}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {log.status === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1.5 py-1 px-2 rounded-md text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Success
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 py-1 px-2 rounded-md text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                        <XCircle className="h-3.5 w-3.5" />
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-400 font-mono max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : '-'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                    No activity logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-900 border-t border-gray-700 flex items-center justify-between">
            <button 
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-400">
              Page {page + 1} of {totalPages}
            </span>
            <button 
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
