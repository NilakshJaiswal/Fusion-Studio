import { useEffect, useRef, useState, useCallback } from 'react';
import api from '@/services/api';

export const useGenerationPolling = ({ interval = 4000, timeout = 360000 } = {}) => {
  const [generation, setGeneration] = useState(null);
  const [polling, setPolling] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const timerRef = useRef(null);
  const startRef = useRef(null);
  const currentIdRef = useRef(null);

  const stop = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    setPolling(false);
  }, []);

  const poll = useCallback(async (id) => {
    try {
      const { data } = await api.get(`/generations/${id}/status`);
      const gen = data.generation;
      setGeneration(gen);

      if (['completed', 'failed', 'cancelled'].includes(gen.status)) {
        stop();
        return;
      }

      if (Date.now() - startRef.current > timeout) {
        setGeneration({ ...gen, status: 'failed', error: 'Timed out waiting for the result. Check your videos shortly — it may still finish.' });
        stop();
        return;
      }

      timerRef.current = setTimeout(() => poll(id), interval);
    } catch (err) {
      setGeneration({ status: 'failed', error: err.response?.data?.message || 'Lost connection while checking status.' });
      stop();
    }
  }, [interval, timeout, stop]);

  const start = useCallback((id, initial = null) => {
    startRef.current = Date.now();
    currentIdRef.current = id;
    if (initial) setGeneration(initial);
    setPolling(true);
    poll(id);
  }, [poll]);

  const reset = useCallback(() => {
    stop();
    setGeneration(null);
    currentIdRef.current = null;
  }, [stop]);

  const cancel = useCallback(async () => {
    const id = currentIdRef.current;
    if (!id || cancelling) return { ok: false, alreadyCancelling: true };

    setCancelling(true);
    try {
      const { data } = await api.post(`/generations/${id}/cancel`);
      stop();
      setGeneration(data.generation);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.response?.data?.message || 'Could not cancel the generation.' };
    } finally {
      setCancelling(false);
    }
  }, [stop, cancelling]);

  useEffect(() => () => stop(), [stop]);

  return { generation, polling, cancelling, start, reset, cancel };
};
