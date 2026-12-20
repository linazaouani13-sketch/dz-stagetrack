import { useEffect, useState } from 'react';
import { apiGet } from '../api/client';
import Spinner from '../components/Spinner';

export default function Home() {
  const [status, setStatus] = useState('loading');
  const [apiStatus, setApiStatus] = useState('');
  const [showWakeupMessage, setShowWakeupMessage] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const wakeupTimer = setTimeout(() => {
      if (active) {
        setShowWakeupMessage(true);
      }
    }, 3000);

    async function checkHealth() {
      try {
        const data = await apiGet('/health');
        if (!active) return;
        setApiStatus(data?.status ?? 'unknown');
        setStatus('success');
      } catch {
        if (!active) return;
        setStatus('error');
      } finally {
        clearTimeout(wakeupTimer);
      }
    }

    checkHealth();

    return () => {
      active = false;
      clearTimeout(wakeupTimer);
    };
  }, [attempt]);

  function handleRetry() {
    setStatus('loading');
    setShowWakeupMessage(false);
    setAttempt((prev) => prev + 1);
  }

  return (
    <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        DZ-StageTrack
      </h1>
      <p className="mt-1 text-sm text-slate-500">Backend Connection Check</p>

      <div className="mt-6 flex min-h-24 flex-col items-center justify-center gap-3">
        {status === 'loading' && (
          <>
            <Spinner />
            <p className="text-sm font-medium text-slate-700">
              Connecting to the server...
            </p>
            {showWakeupMessage && (
              <p className="text-xs text-amber-700">
                The server may be waking up, this can take up to 30 seconds.
              </p>
            )}
          </>
        )}

        {status === 'success' && (
          <p className="rounded-lg bg-green-50 px-4 py-2 text-base font-semibold text-green-700">
            API status: {apiStatus}
          </p>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-3">
            <p className="rounded-lg bg-red-50 px-4 py-2 text-base font-semibold text-red-700">
              Cannot reach the API
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
