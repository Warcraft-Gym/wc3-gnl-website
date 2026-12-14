import { getMapPool } from "@/lib/api/gnl";

/** The newest season's map pool with each map's picture, for the rulebook's
 *  "Season map pool" block. Read from the GNL app, so it changes with the
 *  season and never needs editing. Renders nothing when the app cannot answer. */
export async function SeasonMapPool() {
  const maps = await getMapPool();
  if (!maps.length) return null;
  return (
    <ul className="my-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {maps.map((map) => (
        <li key={map.name} className="flex items-center gap-3 border border-line bg-bg-deep p-2">
          {/* Decorative: the name sits next to it. A dead url draws an empty frame, as on the ladder badges */}
          <span
            aria-hidden
            className="size-14 shrink-0 bg-cover bg-center"
            style={map.image ? { backgroundImage: `url(${JSON.stringify(map.image)})` } : undefined}
          />
          <span className="text-fg">{map.name}</span>
          {map.shortname ? <span className="ml-auto text-xs text-faint">{map.shortname}</span> : null}
        </li>
      ))}
    </ul>
  );
}
