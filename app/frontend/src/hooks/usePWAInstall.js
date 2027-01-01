import { useEffect, useState } from 'react';

const MOBILE_UA_PATTERN =
  /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i;

function detectMobileViewport() {
  if (typeof window === 'undefined') {
    return false;
  }

  const nav = window.navigator;
  if (nav?.userAgentData?.mobile === true) {
    return true;
  }

  const userAgent = nav?.userAgent || '';
  if (MOBILE_UA_PATTERN.test(userAgent)) {
    return true;
  }

  // iPadOS Safari reports a macOS user agent with multi-touch support
  if (nav?.platform === 'MacIntel' && (nav?.maxTouchPoints || 0) > 1) {
    return true;
  }

  if (typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(max-width: 760px)').matches ||
      window.matchMedia('(hover: none) and (pointer: coarse)').matches
    ) {
      return true;
    }
  }

  return false;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isMobile, setIsMobile] = useState(() => detectMobileViewport());

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const standaloneMedia =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const narrowMedia =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(max-width: 760px)')
        : null;
    const coarsePointerMedia =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: none) and (pointer: coarse)')
        : null;

    const isStandalone = Boolean(
      standaloneMedia?.matches || window.navigator?.standalone === true,
    );
    setIsInstalled(isStandalone);

    const userAgent = (window.navigator?.userAgent || '').toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setIsMobile(detectMobileViewport());

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }

    function handleDisplayModeChange(event) {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    }

    function handleViewportChange() {
      setIsMobile(detectMobileViewport());
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneMedia?.addEventListener?.('change', handleDisplayModeChange);
    narrowMedia?.addEventListener?.('change', handleViewportChange);
    coarsePointerMedia?.addEventListener?.('change', handleViewportChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneMedia?.removeEventListener?.('change', handleDisplayModeChange);
      narrowMedia?.removeEventListener?.('change', handleViewportChange);
      coarsePointerMedia?.removeEventListener?.('change', handleViewportChange);
    };
  }, []);

  async function install() {
    if (!deferredPrompt) {
      return false;
    }
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isMobile,
    install,
  };
}
