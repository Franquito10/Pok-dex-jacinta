// Vercel publica únicamente los archivos de la aplicación. Las dos cachés
// se renuevan por separado para no volver a descargar el catálogo al cambiar la interfaz.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

mkdirSync('public', { recursive: true });
function publish(entries) {
  const hash = createHash('sha256');
  for (const entry of entries) {
    cpSync(entry, 'public/' + entry, { recursive: true });
    const files = statSync(entry).isDirectory()
      ? readdirSync(entry)
          .sort()
          .map((item) => entry + '/' + item)
      : [entry];
    for (const file of files) hash.update(file).update(readFileSync(file));
  }
  return hash.digest('hex').slice(0, 16);
}

const shell = publish(['index.html', 'data.json', 'manifest.webmanifest', 'src', 'assets', 'vendor']);
const media = publish(['hd', 'sp', 'cry']);
const worker = readFileSync('sw.js', 'utf8').replace('__SHELL_REV__', shell).replace('__MEDIA_REV__', media);
writeFileSync('public/sw.js', worker);
