import fs from 'node:fs';
import { resolve, relative, sep } from 'node:path';

/** Includes are expanded before Vite discovers assets in HTML (dev and build). */
export function htmlPartialsPlugin(partialsDirectory) {
  const directory = resolve(partialsDirectory);
  const isPartial = file => {
    const path = relative(directory, file);
    return path && !path.startsWith(`..${sep}`) && path.endsWith('.html');
  };
  function expand(html, stack = []) {
    return html.replace(/<!--\s*partial:([a-z0-9-]+)\s*-->/g, (_, name) => {
      if (stack.includes(name)) throw new Error(`Circular HTML partial: ${[...stack, name].join(' -> ')}`);
      const file = resolve(directory, `${name}.html`);
      if (!fs.existsSync(file)) throw new Error(`Missing HTML partial: ${name}`);
      return expand(fs.readFileSync(file, 'utf8'), [...stack, name]);
    });
  }
  return {
    name: 'memoriarte-html-partials',
    buildStart() {
      for (const name of fs.readdirSync(directory)) {
        if (name.endsWith('.html')) this.addWatchFile(resolve(directory, name));
      }
    },
    configureServer(server) {
      server.watcher.add(directory);
      const reload = file => {
        if (isPartial(file)) server.ws.send({ type: 'full-reload', path: '*' });
      };
      server.watcher.on('change', reload);
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
      server.httpServer?.once('close', () => {
        server.watcher.off('change', reload);
        server.watcher.off('add', reload);
        server.watcher.off('unlink', reload);
      });
    },
    transformIndexHtml: { order: 'pre', handler: html => expand(html) },
  };
}
