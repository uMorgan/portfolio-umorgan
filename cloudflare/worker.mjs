const portfolioPath = '/portifolio/';
const demoPath = '/demo/barbearia/';
const storefrontAsset = '/assets/loja/index.html';
const demoAsset = '/assets/loja/demo.html';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.umorgan.com.br') {
      url.hostname = 'umorgan.com.br';
      url.protocol = 'https:';
      return Response.redirect(url, 301);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    switch (url.pathname) {
      case '/portifolio':
      case '/portfolio':
      case '/portfolio/':
      case '/index.html':
      case '/portifolio/index.html':
        url.pathname = portfolioPath;
        return Response.redirect(url, 301);
      case '/demo/barbearia':
      case demoAsset:
        url.pathname = demoPath;
        return Response.redirect(url, 301);
      case storefrontAsset:
        url.pathname = '/';
        return Response.redirect(url, 301);
      case '/':
        url.pathname = storefrontAsset;
        break;
      case portfolioPath:
        url.pathname = '/index.html';
        break;
      case demoPath:
        url.pathname = demoAsset;
        break;
      default:
        if (url.pathname.startsWith(portfolioPath)) {
          url.pathname = url.pathname.slice(portfolioPath.length - 1);
        }
    }

    return env.ASSETS.fetch(new Request(url, request));
  },
};
