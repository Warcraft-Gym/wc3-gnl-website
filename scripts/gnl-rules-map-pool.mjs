// One-off: swaps the typed map list under "Map pool" in the rulebook for the
// "Season map pool" block, which draws the newest season's maps with pictures.
// Run only once the site with that block is deployed:
// node --env-file=.env.local scripts/gnl-rules-map-pool.mjs
const { NEXT_PUBLIC_SANITY_PROJECT_ID: project, NEXT_PUBLIC_SANITY_DATASET: dataset, SANITY_API_WRITE_TOKEN: token } = process.env;
if (!project || !dataset || !token) throw new Error("Missing Sanity env; run with --env-file=.env.local");
const api = `https://${project}.api.sanity.io/v2024-01-01/data`;
const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

const query = encodeURIComponent('*[_id=="gnlRules"][0]{_rev, body}');
const { result: doc } = await (await fetch(`${api}/query/${dataset}?query=${query}`, { headers })).json();
const at = doc.body.findIndex((b) => b.style === "h2" && b.children?.map((c) => c.text).join("") === "Map pool");
if (at < 0) throw new Error('No "Map pool" heading in the rulebook');
const next = doc.body.findIndex((b, i) => i > at && b.style?.startsWith("h"));
const list = doc.body.slice(at + 1, next < 0 ? undefined : next);
if (list.some((b) => b._type === "gnlMapPool")) throw new Error("The map pool block is already there");

const res = await fetch(`${api}/mutate/${dataset}`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    mutations: [{
      patch: {
        id: "gnlRules",
        ifRevisionID: doc._rev,
        unset: list.map((b) => `body[_key=="${b._key}"]`),
        insert: { after: `body[_key=="${doc.body[at]._key}"]`, items: [{ _type: "gnlMapPool", _key: Math.random().toString(36).slice(2, 12) }] },
      },
    }],
  }),
});
console.log(`Replacing ${list.length} lines:`, res.status, await res.text());
