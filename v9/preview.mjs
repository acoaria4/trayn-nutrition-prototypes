import { fileURLToPath } from 'node:url';
import { createPreviewServer } from '../v6/scripts/serve.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const preview = createPreviewServer(root);
preview.prependListener('request', request => {
  request.url = request.url.replace(/^\/v9(?=\/|\?|$)/, '') || '/';
});
preview.listen(4189, '127.0.0.1', () => console.log('http://127.0.0.1:4189/v9/'));
