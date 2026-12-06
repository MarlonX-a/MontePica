import { useEffect, useState } from 'react';
import { getMyPoints } from '@/features/client/api/rewardsApi';

export default function useMyPoints() {
  const [availablePoints, setAvailablePoints] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const controller = new AbortController();
    getMyPoints(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        const points = Number(data?.availablePoints);
        if (Number.isFinite(points)) {
          setAvailablePoints(points);
          setStatus('ready');
        } else {
          setStatus('error');
        }
      },
      () => {
        if (!controller.signal.aborted) setStatus('error');
      },
    );
    return () => controller.abort();
  }, []);

  return { availablePoints, status };
}
