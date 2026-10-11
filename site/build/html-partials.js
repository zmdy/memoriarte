import fs from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { renderFaq } from './faq.js';

/** Includes are expanded before Vite discovers assets in HTML (dev and build). */
export function htmlPartialsPlugin(partialsDirectory) {
  const directory = resolve(partialsDirectory);
  const faqData = resolve(directory, '../data/faq.json');
  const isPartial = file => {
    const path = relative(directory, file);
    return path && !path.startsWith(`..${sep}`) && path.endsWith('.html');
  };
  // <!-- faq:grupo --> vira a seção de perguntas frequentes do grupo (src/data/faq.json)
  const expandFaq = html => html.replace(/<!--\s*faq:([a-z0-9-]+)\s*-->/g, (_, grupo) => renderFaq(grupo, faqData));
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
      this.addWatchFile(faqData);
      for (const name of fs.readdirSync(directory)) {
        if (name.endsWith('.html')) this.addWatchFile(resolve(directory, name));
      }
    },
    configureServer(server) {
      server.watcher.add(directory);
      const reload = file => {
        if (isPartial(file) || file === faqData) server.ws.send({ type: 'full-reload', path: '*' });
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
    transformIndexHtml: { order: 'pre', handler: html => expandFaq(expand(html)) },
  };
}
