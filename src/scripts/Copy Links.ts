import { collect } from '../modules/IdentifierExtensions';
import { copyToClipboard } from '../modules/NavigatorExtensions';

(async () => {
  if (!/^https?:$/.test(location.protocol) && location.protocol !== 'file:')
    return;

  const urls = collect();
  if (urls.length > 0)
    await copyToClipboard(`Copy ${urls.length} URL(s):`, urls.join('\n'));
  else console.warn('URL not found.');
})();
