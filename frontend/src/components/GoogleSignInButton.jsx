import { useEffect, useRef, useState } from 'react';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gsiLoadPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Sign-In')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Sign-In'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

// Dynamic Google Identity Services button rendering nothing when VITE_GOOGLE_CLIENT_ID is unset.
export default function GoogleSignInButton({ onCredential, role = null }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const roleRef = useRef(role);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    let active = true;
    const container = containerRef.current;

    loadGoogleScript()
      .then(() => {
        if (!active || !container || !window.google?.accounts?.id) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: (response) => {
            if (response?.credential && onCredentialRef.current) {
              onCredentialRef.current(response.credential, roleRef.current);
            }
          },
        });

        const measuredWidth = container.offsetWidth || 360;
        const buttonWidth = Math.min(400, Math.max(200, measuredWidth));

        container.innerHTML = '';
        window.google.accounts.id.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: 'fr',
          width: buttonWidth,
        });
      })
      .catch(() => {
        if (active) {
          setUnavailable(true);
        }
      });

    return () => {
      active = false;
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [clientId]);

  if (!clientId) {
    return null;
  }

  if (unavailable) {
    return (
      <p className="text-center text-xs text-muted">
        Connexion Google indisponible.
      </p>
    );
  }

  return <div ref={containerRef} className="flex w-full justify-center" />;
}
