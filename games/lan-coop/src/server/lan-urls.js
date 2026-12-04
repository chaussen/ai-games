// Task T20. Contract: docs/SPEC.md section 11.

/** `interfaces` has the shape of os.networkInterfaces(). */
export function lanUrls(interfaces, port) {
  const urls = [];
  for (const list of Object.values(interfaces || {})) {
    if (!list) continue;
    for (const entry of list) {
      if (!entry || entry.internal !== false) continue;
      if (entry.family !== 'IPv4' && entry.family !== 4) continue;
      urls.push(`http://${entry.address}:${port}/`);
    }
  }
  return urls;
}
