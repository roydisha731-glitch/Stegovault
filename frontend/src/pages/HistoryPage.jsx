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
    let isMounted = true;
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);
        const [summaryData, logsData] = await Promise.all([
          apiService.getAuditSummary(),
          apiService.getAuditLogs(page * limit, limit)
        ]);

        if (isMounted) {
          setSummary(summaryData);
          setLogs(logsData.items || []);
          setTotalPages(Math.max(1, Math.ceil((logsData.total || 0) / limit)));
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load audit history.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, [page]);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    // Ensure ISO-8601 strings without timezone offset are treated as authoritative UTC
    const utcString = typeof dateString === 'string' && !dateString.endsWith('Z') && !dateString.includes('+') && !dateString.includes('-', 10)
      ? `${dateString}Z`
      : dateString;
    const date = new Date(utcString);
    if (isNaN(date.getTime())) {
      const fallback = new Date(dateString);
      return isNaN(fallback.getTime()) ? dateString : fallback.toLocaleString();
    }
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'ENCODE': return 'text-[#F5F3E8] font-bold';
      case 'DECODE': return 'text-[#D4A83F] font-bold';
      case 'ANALYZE': return 'text-[#E0B84F] font-bold';
      case 'LOGIN': return 'text-[#3E9B6B] font-bold';
      case 'REGISTER': return 'text-[#D4A83F] font-bold';
      case 'LOGOUT': return 'text-[#D7D8C9]';
      default: return 'text-[#D7D8C9]';
    }
  };

  if (loading && !logs.length) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#D4A83F]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3E8] flex items-center gap-2 break-words">
          <Activity className="h-6 w-6 sm:h-8 sm:w-8 text-[#D4A83F] shrink-0" />
          <span>Operation History</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#D7D8C9]">
          Secure audit trail of your StegoVault activity.
        </p>
      </div>

      {error && (
        <div className="bg-rose-950/40 border border-rose-500/40 text-rose-200 p-4 rounded-2xl flex items-center gap-3 font-mono text-xs">
          <XCircle className="h-5 w-5 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="glass-card border border-[#3D5228] rounded-2xl p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-[#F5F3E8] mb-2">{summary.total_operations}</span>
            <span className="text-xs font-medium text-[#A8AD9B] uppercase tracking-wider">Total Actions</span>
          </div>
          <div className="glass-card border border-[#3D5228] rounded-2xl p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-[#D4A83F] mb-2">{summary.successful_operations}</span>
            <span className="text-xs font-medium text-[#A8AD9B] uppercase tracking-wider">Successful</span>
          </div>
          <div className="glass-card border border-rose-400/40 rounded-2xl p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-rose-400 mb-2">{summary.failed_operations}</span>
            <span className="text-xs font-medium text-rose-300 uppercase tracking-wider">Failed</span>
          </div>
          <div className="glass-card border border-[#3D5228] rounded-2xl p-6 flex flex-col justify-center items-center text-center">
            <span className="text-3xl font-bold text-[#F5F3E8] mb-2">{summary.images_analyzed}</span>
            <span className="text-xs font-medium text-[#A8AD9B] uppercase tracking-wider">Analyzed</span>
          </div>
        </div>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden shadow-xl border border-[#3D5228]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#F5F3E8]">
            <thead className="text-xs uppercase bg-[#102010] text-[#D7D8C9] font-bold border-b border-[#3D5228]">
              <tr>
                <th className="px-6 py-4 font-bold">Timestamp</th>
                <th className="px-6 py-4 font-bold">Action</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D5228]/50">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#192B19]/60 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-[#F5F3E8] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#D4A83F]" />
                    {formatDate(log.timestamp)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium font-mono text-xs">
                    <span className={getActionColor(log.action)}>{log.action}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {log.status === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-md text-xs font-medium bg-[#192B19] text-[#D4A83F] border border-[#3D5228]">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Success
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-md text-xs font-medium bg-rose-900/60 text-rose-200 border border-rose-500/40">
                        <XCircle className="h-3.5 w-3.5" />
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-[#D7D8C9] font-mono max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : '-'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-[#A8AD9B]">
                    No activity logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-[#102010] border-t border-[#3D5228] flex items-center justify-between">
            <button 
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-4 py-2 text-sm font-medium text-[#F5F3E8] btn-glass rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            <span className="text-sm font-mono text-[#D7D8C9]">
              Page {page + 1} of {totalPages}
            </span>
            <button 
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-4 py-2 text-sm font-medium text-[#F5F3E8] btn-glass rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
