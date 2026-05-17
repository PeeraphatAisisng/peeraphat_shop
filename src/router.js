function matchPath(pattern, pathname) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);

  if (patternParts.length !== pathParts.length) {
    if (pattern.endsWith('*') && pathParts.length >= patternParts.length - 1) {
      return { params: {} };
    }
    return null;
  }

  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const part = patternParts[i];
    const value = pathParts[i];
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(value);
    else if (part !== value) return null;
  }
  return { params };
}

export function createRouter(routes) {
  function resolve(pathname) {
    const normalized = pathname.replace(/\/$/, '') || '/';
    for (const route of routes) {
      const matched = matchPath(route.path, normalized);
      if (matched) return { ...route, params: matched.params };
    }
    return routes.find(r => r.path === '/404') ?? routes[0];
  }

  async function render(ctx) {
    const pathname = window.location.pathname;
    const route = resolve(pathname);
    document.body.dataset.route = route.name ?? 'home';
    await route.handler(route.params, ctx);
    ctx.onRouteChange?.(route, pathname);
  }

  function navigate(path, { replace = false } = {}) {
    const target = path.startsWith('/') ? path : `/${path}`;
    if (replace) history.replaceState({}, '', target);
    else history.pushState({}, '', target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return render(ctx);
  }

  const ctx = { navigate, render: () => render(ctx), onRouteChange: null };

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-link]');
    if (!link || link.target === '_blank') return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto:')) return;
    event.preventDefault();
    navigate(href);
  });

  window.addEventListener('popstate', () => render(ctx));

  return {
    navigate,
    render: () => render(ctx),
    set onRouteChange(fn) {
      ctx.onRouteChange = fn;
    },
  };
}
