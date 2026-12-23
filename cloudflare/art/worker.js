// Runs only when no file in public/ matches: a file merged since the last deploy loads from the site itself.
const worker = {
  fetch(request) {
    return Response.redirect(`https://warcraft-gym.com${new URL(request.url).pathname}`, 302);
  },
};

export default worker;
