'use strict';
// Zdjęcia do pytań i odpowiedzi wgrywane z panelu organizatora.
// Plik trafia do <uploadsDir>/<skrót>.<rozszerzenie> – nazwa to skrót SHA-256 treści, więc ten sam
// obrazek wgrany dwa razy zajmuje jedno miejsce, a adres /uploads/… nigdy nie zmienia treści.
// Typ rozpoznajemy po pierwszych bajtach (nie po nagłówku od przeglądarki). SVG odrzucamy – może
// zawierać skrypty.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MAX_UPLOAD = 8 * 1024 * 1024;
const URL_PREFIX = '/uploads/';
const NAME_RE = /^[a-f0-9]{32}\.(png|jpg|gif|webp)$/;

function detectType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpg';
  const head = buf.toString('latin1', 0, 6);
  if (head === 'GIF87a' || head === 'GIF89a') return 'gif';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function createStore(dir) {
  let ready = false;
  function ensureDir() {
    if (!ready) { fs.mkdirSync(dir, { recursive: true }); ready = true; }
  }
  return {
    dir,
    // Zapisuje obrazek; zwraca { url } albo { error }.
    save(buf) {
      const ext = detectType(buf);
      if (!ext) return { error: 'BAD_TYPE' };
      ensureDir();
      const name = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32) + '.' + ext;
      const file = path.join(dir, name);
      if (!fs.existsSync(file)) {
        const tmp = file + '.' + process.pid + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
        fs.writeFileSync(tmp, buf);
        fs.renameSync(tmp, file);
      }
      return { url: URL_PREFIX + name, size: buf.length, type: ext };
    },
  };
}

module.exports = { MAX_UPLOAD, URL_PREFIX, NAME_RE, detectType, createStore };
