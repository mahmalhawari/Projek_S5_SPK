/**
 * Modul Definisi Rute dan Navigasi Terpadu LaptopRank IUQI
 * Mendukung sinkronisasi URL tanpa dependensi library eksternal.
 * Menghubungkan portal user dan admin dengan browser history (pushState & popstate).
 */

export const ROUTES = {
  // Portal Mahasiswa / User
  USER_HOME: '/user',
  USER_HOME_ROOT: '/',
  USER_CATALOG: '/user/catalog',
  USER_RECOMMENDATIONS: '/user/recommendations',
  USER_COMPARE: '/user/compare',
  USER_METHOD: '/user/method',

  // Panel Pengelola / Admin
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_ROOT: '/admin',
  ADMIN_CATALOG: '/admin/catalog',
  ADMIN_CRITERIA: '/admin/criteria',
  ADMIN_CALCULATION: '/admin/calculation',
  ADMIN_RANKING: '/admin/ranking',
  ADMIN_METHOD: '/admin/method',
  ADMIN_ABOUT: '/admin/about'
};

/**
 * Parsing path URL saat ini (mendukung pathname dan hash)
 */
export function parseCurrentRoute() {
  if (typeof window === 'undefined') {
    return { mode: 'user', tab: 'home', laptopId: null };
  }

  let path = window.location.pathname || '/';
  // Jika menggunakan hash routing (misal #/user/catalog)
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    path = window.location.hash.slice(1);
  }

  // Cek jika path menuju rute admin
  if (path.startsWith('/admin')) {
    if (path.includes('/catalog')) return { mode: 'admin', tab: 'catalog', laptopId: null };
    if (path.includes('/criteria')) return { mode: 'admin', tab: 'criteria', laptopId: null };
    if (path.includes('/calculation')) return { mode: 'admin', tab: 'calculation', laptopId: null };
    if (path.includes('/ranking')) return { mode: 'admin', tab: 'ranking', laptopId: null };
    if (path.includes('/method')) return { mode: 'admin', tab: 'method', laptopId: null };
    if (path.includes('/about')) return { mode: 'admin', tab: 'about', laptopId: null };
    return { mode: 'admin', tab: 'dashboard', laptopId: null };
  }

  // Rute User / Mahasiswa
  if (path.includes('/catalog')) return { mode: 'user', tab: 'catalog', laptopId: null };
  if (path.includes('/recommendations')) return { mode: 'user', tab: 'recommendations', laptopId: null };
  if (path.includes('/compare')) return { mode: 'user', tab: 'compare', laptopId: null };
  if (path.includes('/method')) return { mode: 'user', tab: 'method', laptopId: null };

  // Default: Beranda User Mahasiswa
  return { mode: 'user', tab: 'home', laptopId: null };
}

/**
 * Format route path berdasarkan mode dan tab
 */
export function formatRoutePath(mode, tab) {
  if (mode === 'admin') {
    switch (tab) {
      case 'catalog': return ROUTES.ADMIN_CATALOG;
      case 'criteria': return ROUTES.ADMIN_CRITERIA;
      case 'calculation': return ROUTES.ADMIN_CALCULATION;
      case 'ranking': return ROUTES.ADMIN_RANKING;
      case 'method': return ROUTES.ADMIN_METHOD;
      case 'about': return ROUTES.ADMIN_ABOUT;
      case 'dashboard':
      default:
        return ROUTES.ADMIN_DASHBOARD;
    }
  }

  // Mode User
  switch (tab) {
    case 'catalog': return ROUTES.USER_CATALOG;
    case 'recommendations': return ROUTES.USER_RECOMMENDATIONS;
    case 'compare': return ROUTES.USER_COMPARE;
    case 'method': return ROUTES.USER_METHOD;
    case 'home':
    default:
      return ROUTES.USER_HOME;
  }
}

/**
 * Update URL di browser tanpa reload (pushState)
 */
export function updateBrowserUrl(path) {
  if (typeof window !== 'undefined' && window.history && window.history.pushState) {
    try {
      window.history.pushState(null, '', path);
    } catch (e) {
      // Fallback jika file:// protocol tidak mengizinkan pushState
      window.location.hash = '#' + path;
    }
  }
}
