import { collect } from '../modules/IdentifierExtensions';
import { open } from '../modules/WindowExtensions';

(async () => {
  if (!/^https?:$/.test(location.protocol) && location.protocol !== 'file:')
    return;

  const urls = collect();
  if (urls.length > 0) await open(urls);
  else console.warn('URL not found.');
})();
