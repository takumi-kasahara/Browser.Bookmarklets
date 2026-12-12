import { collect } from '../modules/IdentifierExtensions';
import { open } from '../modules/WindowExtensions';

(async () => {
  const urls = collect();
  if (urls.length > 0) await open(urls);
  else console.warn('URL not found.');
})();
