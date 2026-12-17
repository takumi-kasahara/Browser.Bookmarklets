import { createAnchorElement } from '../modules/DocumentExtensions';
import { copyToClipboard } from '../modules/NavigatorExtensions';

(async () => {
  if (!/^https?:$/.test(location.protocol) || location.protocol === 'file:')
    return;

  const url = location.href;
  const text =
    document.getSelection?.()?.toString().trim() || document.title.trim();
  await copyToClipboard(
    `Copy link:`,
    new ClipboardItem({
      'text/plain': new Blob([`[${text}](${url})`]),
      'text/html': new Blob([createAnchorElement(url, text)]),
    }),
  );
})();
