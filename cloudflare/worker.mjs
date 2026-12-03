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

    if (url.pathname === '/') {
      url.pathname = '/index.html';
    }

    return env.ASSETS.fetch(new Request(url, request));
  },
};
