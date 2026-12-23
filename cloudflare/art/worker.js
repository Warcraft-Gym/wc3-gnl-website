// Runs only when no file in public/ matches: a file merged since the last deploy loads from the site itself.
// public/_headers does not reach this response, so it sets CORS itself: CSS masks load cross-origin.
const worker = {
  fetch(request) {
    const location = `https://warcraft-gym.com${new URL(request.url).pathname}`;
    return new Response(null, { status: 302, headers: { Location: location, "Access-Control-Allow-Origin": "*" } });
  },
};

export default worker;
