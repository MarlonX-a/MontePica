import { useEffect, useRef, useState } from 'react';
import {
  getTablesApiError,
  issueTableQr,
} from '@/features/admin/api/tablesAdminApi';

function describeIssueError(error) {
  if (error.response?.status === 404)
    return 'El QR fijo de mesas todavía no está disponible.';
  const uncertain = !error.response || error.response.status >= 500;
  const recovery = uncertain
    ? ' Puede que el QR impreso ya no funcione; genera uno nuevo cuando vuelva la conexión.'
    : '';
  return `${getTablesApiError(error)}${recovery}`;
}

// The token is returned only once, so it lives in memory and is dropped when the table
// changes or the screen unmounts.
export default function useTableQr(tableId) {
  const [qr, setQr] = useState(null);
  const [error, setError] = useState('');
  const [issuing, setIssuing] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    request.current += 1;
    setQr(null);
    setError('');
    setIssuing(false);
    return () => {
      request.current += 1;
    };
  }, [tableId]);

  async function issue() {
    if (!tableId || issuing) return false;
    const current = ++request.current;
    setIssuing(true);
    setError('');
    setQr(null);
    try {
      const result = await issueTableQr(tableId);
      if (current !== request.current) return false;
      setQr({
        token: result.qrToken,
        code: result.tableCode,
        version: result.qrVersion,
      });
      return true;
    } catch (issueError) {
      if (current === request.current) setError(describeIssueError(issueError));
      return false;
    } finally {
      if (current === request.current) setIssuing(false);
    }
  }

  return { qr, error, issuing, issue };
}
