/* Essai « téléphone du patient, sans serveur » : hors de l'appli KINÉ, patients fictifs.
   Ce fichier sert aux deux pages (kine-essai.html sur le Mac, lecteur.html sur le téléphone) :
   1. QR : fabrique un QR code (mode octets, correction L ou M, versions 1 à 40). Écrit pour l'essai, d'après la norme
      ISO 18004 et la méthode publique de Project Nayuki ; aucune bibliothèque, aucun appel réseau.
   2. Codec : le lien d'aller (après le « # ») et le code de retour (« KINE1.… »), compressés et chiffrés quand
      le navigateur le permet. */
/* course-regle:debut — une seule règle (F5) : du code pur, sans DOM, à copier à l'identique dans telephone/commun.js ; le contrôle compare l'empreinte. */
const CourseRegle = (() => {
  const ROUGE_PP = ['lou', 'sai'], ORANGE_PP = ['fui', 'dos', 'nuit'];
  const ent = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const jours = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  /* 2.7, lot R3A : e.ep, les étapes [de, à, nom] d'un programme où un rouge recule d'une étape (le retour au lancer) : le début de l'étape d'avant */
  const etapeAvant = (ep, n) => { const i = ep.findIndex(x => Array.isArray(x) && n >= x[0] && n <= x[1]); return i > 0 && ent(ep[i - 1][0], 1, 40) ? ep[i - 1][0] : i === 0 && ent(ep[0][0], 1, 40) ? ep[0][0] : Math.max(1, n - 1); };
  /* le feu d'une sortie (CG4, CG6, §9.3) ; s = {f, p, l, pq, pp}, r = {vert, rouge, z} ; null : pas aujourd'hui, ou en attente du lendemain */
  function feu(s, r){ s = s || {}; r = r || {}; if (s.f === 'n') return null;
    const v = r.z ? 0 : ent(r.vert, 0, 10) ? r.vert : 2, ro = r.z ? 0 : ent(r.rouge, 0, 10) ? r.rouge : 5, p = ent(s.p, 0, 10) ? s.p : null, pp = Array.isArray(s.pp) ? s.pp : [];
    if ((p != null && p > ro) || (s.f === 'p' && s.pq === 'd') || s.l === 'p' || s.l === 'o' || pp.some(x => ROUGE_PP.includes(x))) return 'r';
    if (s.l == null) return null;
    if ((p != null && p > v) || s.f === 'p' || pp.some(x => ORANGE_PP.includes(x))) return 'o';
    return 'v'; }
  /* la suite (CG5, R6, R8, CG15) ; e = {n, plafond, nb, verts, rr}, h = les sorties d'avant (les plus anciennes d'abord, avec leur feu), s = la sortie
     avec son feu ; rend {n, raison, pause?, repos?, saut?, k?} ; e.rg (2.7) : au rouge, 0 rester, 1 redescendre d'une séance (d'office), 2 de deux ;
     e.ep (2.7, lot R3A) : au rouge, le début de l'étape d'avant */
  function suite(e, h, s){ e = e || {}; s = s || {}; const nb = ent(e.nb, 1, 40) ? e.nb : 40, pl = Math.min(ent(e.plafond, 1, 40) ? e.plafond : nb, nb), n = ent(s.n, 1, 40) ? s.n : ent(e.n, 1, 40) ? e.n : 1;
    const notees = (h || []).filter(x => x && x.f !== 'n' && x.feu), pp = Array.isArray(s.pp) ? s.pp : [];
    if (!s.feu) return {n, raison:s.f === 'n' ? 'pas' : 'attente'};
    if (s.feu === 'r') { const avis = pp.some(x => ROUGE_PP.includes(x)), deux = notees.length > 0 && notees[notees.length - 1].feu === 'r';
      return Object.assign({n:Array.isArray(e.ep) ? etapeAvant(e.ep, n) : Math.max(1, n - (ent(e.rg, 0, 2) ? e.rg : 1)), raison:avis ? 'avis' : deux ? 'deux' : 'rouge'}, avis || deux ? {pause:1} : {}, ent(e.rr, 1, 7) ? {repos:e.rr} : {}); }
    if (s.feu === 'o') return {n, raison:'orange'};
    let k = 1; for (let i = notees.length - 1; i >= 0 && notees[i].feu === 'v' && notees[i].n === n; i--) k++;
    const vt = ent(e.verts, 1, 3) ? e.verts : 1; if (k < vt) return {n, raison:'verts', k};
    if (n + 1 > pl) return {n, raison:'plafond'};
    const o = {n:n + 1, raison:'vert'}; if (s.p === 0 && ent(s.rpe, 0, 3) && n + 2 <= pl) o.saut = n + 2; return o; }
  /* R9 : une semaine sans sortie notée, on reprend deux séances plus bas */
  function reprise(n, dernier, jour){ return dernier && jour && jours(dernier, jour) >= 7 ? Math.max(1, n - 2) : n; }
  /* deux téléphones, ou une sortie modifiée (le lendemain répondu) : une sortie par date et par séance ; la plus complète, puis la plus récente, gagne */
  function reunir(a, b){ const m = new Map(), cle = x => x.date + '|' + x.n, rang = x => [x.l != null ? 1 : 0, Number(x.h) || 0];
    (a || []).concat(b || []).forEach(x => { if (!x || !x.date) return; const y = m.get(cle(x)), rx = rang(x), ry = y && rang(y); if (!y || rx[0] > ry[0] || (rx[0] === ry[0] && rx[1] > ry[1])) m.set(cle(x), x); });
    return [...m.values()].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : (Number(x.h) || 0) - (Number(y.h) || 0))); }
  return {feu, suite, reprise, reunir, jours};
})();
/* course-regle:fin */
/* Version 7 (2.2-test6, lot 3 B de la 2.2) : la règle de la course guidée, ci-dessus, recopiée de l’appli mot pour mot (même empreinte) ; QR et Codec inchangés. */
/* Version 6 (2.1, lot 1 de la commande v11, R10) : le numéro de version commun aux fichiers de la page ; index.html le compare au sien au chargement
   (juste après un dépôt, l'hébergeur peut servir un fichier neuf et un ancien). QR et Codec, ci-dessous, n'ont pas changé. */
/* Version 9 (2.3, T14) : seul le numéro change ; QR, Codec et la règle de la course sont inchangés. */
var VERSION_COMMUN = 12;
var QR = (function () {
  'use strict';
  var ECC = {
    L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
  };
  var NB = {
    L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
  };
  var FMT = {L: 1, M: 0};
  function rawModules(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  function dataCodewords(v, l) { return Math.floor(rawModules(v) / 8) - ECC[l][v] * NB[l][v]; }
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function rsDiv(deg) { var r = [], i, j; for (i = 0; i < deg; i++) r.push(0); r[deg - 1] = 1; var root = 1;
    for (i = 0; i < deg; i++) { for (j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function rsRem(data, div) { var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
  function utf8(s) { var e = unescape(encodeURIComponent(String(s))), o = []; for (var i = 0; i < e.length; i++) o.push(e.charCodeAt(i)); return o; }
  function capacite(v, l) { return Math.floor((dataCodewords(v, l) * 8 - 4 - (v < 10 ? 8 : 16)) / 8); }

  function codewords(texte, l) {
    var bytes = utf8(texte), v = 1;
    while (v <= 40 && bytes.length > capacite(v, l)) v++;
    if (v > 40) throw new Error('Texte trop long pour un QR code (' + bytes.length + ' octets)');
    var bits = [], put = function (val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    var cap = dataCodewords(v, l) * 8;
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [], i, j;
    for (i = 0; i < bits.length; i += 8) { var o = 0; for (j = 0; j < 8; j++) o = (o << 1) | bits[i + j]; data.push(o); }
    var nb = NB[l][v], bl = ECC[l][v], raw = Math.floor(rawModules(v) / 8), ncourt = nb - raw % nb, lcourt = Math.floor(raw / nb);
    var blocs = [], div = rsDiv(bl), k = 0;
    for (i = 0; i < nb; i++) { var dat = data.slice(k, k + lcourt - bl + (i < ncourt ? 0 : 1)); k += dat.length; var ecc = rsRem(dat, div); if (i < ncourt) dat.push(0); blocs.push(dat.concat(ecc)); }
    var out = [];
    for (i = 0; i < blocs[0].length; i++) blocs.forEach(function (b, n) { if (i !== lcourt - bl || n >= ncourt) out.push(b[i]); });
    return {v: v, data: data, tout: out};
  }

  function matrice(texte, l) {
    l = l === 'L' ? 'L' : 'M';
    var cw = codewords(texte, l), v = cw.v, n = v * 4 + 17, m = [], fn = [], x, y, i, j;
    for (y = 0; y < n; y++) { m.push([]); fn.push([]); for (x = 0; x < n; x++) { m[y].push(false); fn[y].push(false); } }
    var set = function (x, y, d) { m[y][x] = !!d; fn[y][x] = true; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    var repere = function (cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4); } };
    repere(3, 3); repere(n - 4, 3); repere(3, n - 4);
    var pos = [];
    if (v > 1) { var na = Math.floor(v / 7) + 2, pas = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; pos = [6]; for (var p = n - 7; pos.length < na; p -= pas) pos.splice(1, 0, p); }
    pos.forEach(function (ax, a) { pos.forEach(function (ay, b) { var der = pos.length - 1;
      if ((a === 0 && b === 0) || (a === 0 && b === der) || (a === der && b === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    var format = function (masque) { var d = (FMT[l] << 3) | masque, rem = d, i; for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bits = ((d << 10) | rem) ^ 0x5412, bit = function (i) { return ((bits >>> i) & 1) !== 0; };
      for (i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true); };
    format(0);
    if (v >= 7) { var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); var vb = (v << 12) | rem;
      for (i = 0; i < 18; i++) { var bt = ((vb >>> i) & 1) !== 0, a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, bt); set(b, a, bt); } }
    var k = 0, tout = cw.tout;
    for (var droite = n - 1; droite >= 1; droite -= 2) { if (droite === 6) droite = 5;
      for (var vert = 0; vert < n; vert++) for (j = 0; j < 2; j++) { x = droite - j; var haut = ((droite + 1) & 2) === 0; y = haut ? n - 1 - vert : vert;
        if (!fn[y][x] && k < tout.length * 8) { m[y][x] = ((tout[k >>> 3] >>> (7 - (k & 7))) & 1) !== 0; k++; } } }
    var MASQUES = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x, y) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    var appliquer = function (q) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!fn[y][x] && MASQUES[q](x, y)) m[y][x] = !m[y][x]; };
    var penalite = function () { var s = 0, x, y, noir = 0, lignes = [];
      for (y = 0; y < n; y++) { var a = '', b = ''; for (x = 0; x < n; x++) { a += m[y][x] ? '1' : '0'; b += m[x][y] ? '1' : '0'; if (m[y][x]) noir++; } lignes.push(a, b); }
      lignes.forEach(function (t) { var r = t.match(/0{5,}|1{5,}/g); if (r) r.forEach(function (u) { s += u.length - 2; });
        var c = t.split('10111010000').length - 1 + t.split('00001011101').length - 1; s += c * 40; });
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) s += 3; }
      s += Math.floor(Math.abs(noir * 20 - n * n * 10) / (n * n)) * 10; return s; };
    var meilleur = 0, min = Infinity;
    for (var q = 0; q < 8; q++) { appliquer(q); format(q); var pe = penalite(); if (pe < min) { min = pe; meilleur = q; } appliquer(q); }
    appliquer(meilleur); format(meilleur);
    return {version: v, taille: n, m: m, niveau: l, octets: utf8(texte).length};
  }

  /* un dessin SVG net à toute taille : une marge blanche de 4 cases, comme la norme le demande */
  function svg(texte, l, attrs) { var q = matrice(texte, l), n = q.taille, d = '', x, y, marge = 4;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (q.m[y][x]) { var x0 = x; while (x + 1 < n && q.m[y][x + 1]) x++; d += 'M' + (x0 + marge) + ' ' + (y + marge) + 'h' + (x - x0 + 1) + 'v1h-' + (x - x0 + 1) + 'z'; }
    var c = n + 2 * marge;
    return {q: q, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + c + ' ' + c + '" shape-rendering="crispEdges" ' + (attrs || '') + '><rect width="' + c + '" height="' + c + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>'}; }

  return {matrice: matrice, svg: svg, codewords: codewords, capacite: capacite, utf8: utf8, _rs: function (d, n) { return rsRem(d, rsDiv(n)); }, _dc: dataCodewords};
})();

var Codec = (function () {
  'use strict';
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function b64u(u8) { var s = '', i; for (i = 0; i < u8.length; i += 3) { var a = u8[i], b = u8[i + 1], c = u8[i + 2], n = (a << 16) | ((b || 0) << 8) | (c || 0);
      s += ABC[n >>> 18] + ABC[(n >>> 12) & 63] + (i + 1 < u8.length ? ABC[(n >>> 6) & 63] : '') + (i + 2 < u8.length ? ABC[n & 63] : ''); } return s; }
  function unb64u(s) { s = String(s).replace(/[^A-Za-z0-9_-]/g, ''); var o = [], i; for (i = 0; i < s.length; i += 4) { var v = [0, 1, 2, 3].map(function (k) { var c = s[i + k]; return c === undefined ? -1 : ABC.indexOf(c); });
      var n = (v[0] << 18) | ((v[1] < 0 ? 0 : v[1]) << 12) | ((v[2] < 0 ? 0 : v[2]) << 6) | (v[3] < 0 ? 0 : v[3]); o.push(n >>> 16); if (v[2] >= 0) o.push((n >>> 8) & 255); if (v[3] >= 0) o.push(n & 255); } return new Uint8Array(o); }
  function versOctets(s) { return new Uint8Array(QR.utf8(s)); }
  function versTexte(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return decodeURIComponent(escape(s)); }
  function flux(u8, T) { return new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function peutCompresser() { try { return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function' && !!new CompressionStream('deflate-raw'); } catch (e) { return false; } }
  function peutChiffrer() { try { return !!(window.crypto && crypto.subtle && crypto.getRandomValues); } catch (e) { return false; } }
  function alea(n) { var u = new Uint8Array(n); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(u); else for (var i = 0; i < n; i++) u[i] = Math.floor(Math.random() * 256); return u; }
  function cle(k) { return crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt']); }

  /* l'aller : ce qui suit le « # ». « z » compressé, « j » tel quel (ancien téléphone). */
  function aller(objet, simple) { var u8 = versOctets(JSON.stringify(objet));
    if (simple || !peutCompresser()) return Promise.resolve('j' + b64u(u8));
    return flux(u8, CompressionStream).then(function (z) { return 'z' + b64u(z); }); }
  function lireAller(h) { h = String(h || '').replace(/^#/, ''); if (!h) return Promise.resolve(null);
    var mode = h[0], u8 = unb64u(h.slice(1));
    if (mode === 'j') return Promise.resolve(JSON.parse(versTexte(u8)));
    if (mode === 'z') { if (!peutCompresser()) return Promise.reject(new Error('ancien')); return flux(u8, DecompressionStream).then(function (b) { return JSON.parse(versTexte(b)); }); }
    return Promise.reject(new Error('lien')); }

  /* le retour : « KINE1.<envoi>.<mode><données> ». « c » chiffré (AES-GCM, la clé venue par l'aller), « p » en clair ; version 3 (1.29-test6) : « d »,
     compressé puis chiffré, quand le billet le permet (z : il vient d'une appli qui sait le lire) et que le navigateur sait compresser ; sinon « c ». */
  function retour(id, k, objet, z) { var u8 = versOctets(JSON.stringify(objet));
    if (!k || !peutChiffrer()) return Promise.resolve({code: 'KINE1.' + id + '.p' + b64u(u8) + '.FIN', chiffre: false});
    var iv = alea(12), d = !!z && peutCompresser();
    return (d ? flux(u8, CompressionStream) : Promise.resolve(u8)).then(function (v) { return cle(k).then(function (c) { return crypto.subtle.encrypt({name: 'AES-GCM', iv: iv}, c, v); }); }).then(function (b) { var c = new Uint8Array(b), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12);
      return {code: 'KINE1.' + id + '.' + (d ? 'd' : 'c') + b64u(o) + '.FIN', chiffre: true}; }); }
  var MOTIF = /KINE1\.([A-Za-z0-9]{4,12})\.([acpd])([A-Za-z0-9_-]{8,})/;
  /* avec « .FIN », le code supporte d'être coupé par un mail (retours à la ligne, espaces, « > » d'une citation, « = » de fin de ligne) */
  var MOTIF_FIN = /KINE1\.([A-Za-z0-9]{4,12})\.([acpd])([A-Za-z0-9_\-\s>=]{8,}?)\.FIN/;
  function trouverRetour(texte) { texte = String(texte || ''); var m = MOTIF_FIN.exec(texte);
    if (m) { var d = m[3].replace(/[\s>=]/g, ''); return {id: m[1], mode: m[2], donnees: d, code: 'KINE1.' + m[1] + '.' + m[2] + d + '.FIN'}; }
    m = MOTIF.exec(texte); return m ? {id: m[1], mode: m[2], donnees: m[3], code: m[0]} : null; }
  /* tous les codes d'un texte, sans doublon : plusieurs mails collés d'un coup */
  function trouverTous(texte) { var l = [], vus = {}, r, reste = String(texte || ''), i;
    while ((r = trouverRetour(reste))) { if (!vus[r.code]) { vus[r.code] = 1; l.push(r); } i = reste.indexOf('KINE1.' + r.id + '.'); reste = reste.slice(i + 6); if (l.length > 200) break; }
    return l; }
  function lireRetour(r, k) { var u8 = unb64u(r.donnees);
    if (r.mode === 'p') return Promise.resolve(JSON.parse(versTexte(u8)));
    if (r.mode === 'a' || !k || !peutChiffrer()) return Promise.reject(new Error('cle'));
    return cle(k).then(function (c) { return crypto.subtle.decrypt({name: 'AES-GCM', iv: u8.slice(0, 12)}, c, u8.slice(12)); }).then(function (b) { var v = new Uint8Array(b);
      if (r.mode !== 'd') return JSON.parse(versTexte(v)); if (!peutCompresser()) throw new Error('ancien'); return flux(v, DecompressionStream).then(function (x) { return JSON.parse(versTexte(x)); }); }); }

  /* 3.7, lot 8 (l37qr) : le lien des nouveaux clients et son retour (mode « a »). Le lien porte la clé publique du cabinet (« a » + 65 octets), son mail et, s'il y en a un, son
     numéro WhatsApp. Le retour est chiffré pour cette clé (ECDH P-256, HKDF, AES-GCM) : seule la clé privée, gardée dans KINÉ, l'ouvre. Jamais en clair : sans chiffrement, une erreur. */
  var ARV = {name: 'ECDH', namedCurve: 'P-256'}, ARV_MAX = 200000;
  function lireLienArrivee(h) { var p = String(h || '').replace(/^#/, '').split('.'), m = ''; if (!/^aB[A-Za-z0-9_-]{86}$/.test(p[0]) || !/^[A-Za-z0-9_-]{4,280}$/.test(p[1] || '')) return null;
    try { m = versTexte(unb64u(p[1])); } catch (e) { return null; } if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(m)) return null;
    return {pub: p[0].slice(1), mel: m, tel: p.length === 3 && /^[1-9]\d{9,14}$/.test(p[2]) ? p[2] : ''}; }
  function lienArrivee(pub, mel, tel) { return 'a' + pub + '.' + b64u(versOctets(mel)) + (tel ? '.' + tel : ''); }
  function paireArrivee() { var S = crypto.subtle; return S.generateKey(ARV, true, ['deriveBits']).then(function (k) { return Promise.all([S.exportKey('raw', k.publicKey), S.exportKey('jwk', k.privateKey)]); })
    .then(function (r) { return {pub: b64u(new Uint8Array(r[0])), priv: {kty: r[1].kty, crv: r[1].crv, x: r[1].x, y: r[1].y, d: r[1].d}}; }); }
  function cleArrivee(priv, pub, sel, usage) { var S = crypto.subtle; return S.deriveBits({name: 'ECDH', public: pub}, priv, 256).then(function (b) { return S.importKey('raw', b, 'HKDF', false, ['deriveKey']); })
    .then(function (k) { return S.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: sel, info: versOctets('kine-arrivee-1')}, k, {name: 'AES-GCM', length: 256}, false, [usage]); }); }
  function arrivee(pub, id, objet) { if (!peutChiffrer()) return Promise.reject(new Error('chiffre'));
    var S = crypto.subtle, u8 = versOctets(JSON.stringify(objet)), n = 0;
    return (peutCompresser() ? flux(u8, CompressionStream).catch(function () { return u8; }) : Promise.resolve(u8)).then(function (v) { return S.importKey('raw', unb64u(pub), ARV, false, []).then(function (P) {
      /* WhatsApp met en italique ce qui est entre deux tirets bas : un code où un tiret bas ouvre un mot se refait, avec un autre tirage */
      return (function un() { var iv = alea(12); return S.generateKey(ARV, true, ['deriveBits']).then(function (J) { return S.exportKey('raw', J.publicKey).then(function (r) { var moi = new Uint8Array(r);
        return cleArrivee(J.privateKey, P, moi, 'encrypt').then(function (k) { return S.encrypt({name: 'AES-GCM', iv: iv}, k, v); }).then(function (b) { var c = new Uint8Array(b), t = new Uint8Array(77 + c.length); t.set(moi); t.set(iv, 65); t.set(c, 77);
          var code = 'KINE1.' + id + '.a' + b64u(t) + '.FIN'; return ++n < 60 && /-_|__/.test(code) ? un() : code; }); }); }); })(); }); }); }
  function gonfler(u8) { var l = new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).body.getReader(), m = [], n = 0;
    return (function un() { return l.read().then(function (r) { if (r.done) { var o = new Uint8Array(n), i = 0; m.forEach(function (x) { o.set(x, i); i += x.length; }); return o; }
      n += r.value.length; if (n > ARV_MAX) { l.cancel().catch(function () {}); throw new Error('trop long'); } m.push(r.value); return un(); }); })(); }
  function lireArrivee(r, priv) { var u = unb64u(r.donnees), S; if (!peutChiffrer() || u.length < 94 || u.length > ARV_MAX) return Promise.reject(new Error('lien')); S = crypto.subtle; var moi = u.slice(0, 65);
    return Promise.all([S.importKey('jwk', priv, ARV, false, ['deriveBits']), S.importKey('raw', moi, ARV, false, [])]).then(function (k) { return cleArrivee(k[0], k[1], moi, 'decrypt'); })
      .then(function (k) { return S.decrypt({name: 'AES-GCM', iv: u.slice(65, 77)}, k, u.slice(77)); }).then(function (b) { var v = new Uint8Array(b);
        if (v[0] === 123) { try { return JSON.parse(versTexte(v)); } catch (e) { /* compressé */ } } return gonfler(v).then(function (x) { return JSON.parse(versTexte(x)); }); }); }

  return {b64u: b64u, unb64u: unb64u, aller: aller, lireAller: lireAller, retour: retour, trouverRetour: trouverRetour, trouverTous: trouverTous, lireRetour: lireRetour,
    alea: alea, peutCompresser: peutCompresser, peutChiffrer: peutChiffrer,
    lireLienArrivee: lireLienArrivee, lienArrivee: lienArrivee, paireArrivee: paireArrivee, arrivee: arrivee, lireArrivee: lireArrivee};
})();
/* ===== 2.7, lot R2 (l27r2) : AME-207, le métronome et ses bips. Un moteur seul, sans écran : la page du patient (index.html) le montre ; la page du
   praticien pourra le reprendre pour AME-211 (le heel raise au métronome dans la réévaluation). Le son se fait par Web Audio, sans fichier ni réseau ;
   rien ne joue sans un toucher : lancer() est appelé par une touche. L'horloge est celle de la page (performance.now) : le repère visuel bat même son
   coupé ; avec le son, chaque bip est posé un peu à l'avance sur l'horloge audio (pas de dérive quand la page est occupée). Écran verrouillé : non traité
   (Safari coupe le son ; la partie « dans la poche » attend un essai sur un vrai iPhone) ; la page cachée arrête le métronome.
   L27R2Metro.lancer(cle, bpm, {son, accent}) · arreter() · son(v) · etat() → {on, cle, bpm, son, n} · ecouter(fn(n)) : fn est appelé à chaque battement. ===== */
var L27R2Metro = (function () {
  var ac = null, on = false, cle = '', bpm = 60, avecSon = true, accent = 0, t0 = 0, n = 0, iv = null, fns = [], AVANCE = 0.15;
  function maint() { return (window.performance && performance.now ? performance.now() : Date.now()) / 1000; }
  function audio() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!ac || ac.state === 'closed') ac = new C();
      if (ac.state === 'suspended' && ac.resume) { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); } return ac; } catch (e) { return null; } }
  function bip(dans, fort) { var a = ac; if (!a) return; try { var t = a.currentTime + Math.max(0, dans), o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = fort ? 1480 : 1040; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fort ? 0.4 : 0.3, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.07); } catch (e) {} }
  function battre(k) { if (!on && k !== -1) return;   /* -1 : arrêté (la page cachée) */ for (var i = 0; i < fns.length; i++) { try { fns[i](k); } catch (e) {} } }
  function tour() { if (!on) return; var m = maint(), p = 60 / bpm, tb = t0 + n * p;
    if (m - tb > 0.25) { n = Math.ceil((m - t0) / p); tb = t0 + n * p; }   /* la page a été retenue : on reprend au battement suivant, sans rafale */
    while (tb < m + AVANCE) { var k = n, fort = accent > 1 && k % accent === 0; if (avecSon) bip(tb - m, fort);
      setTimeout(function (k2) { return function () { battre(k2); }; }(k), Math.max(0, (tb - m) * 1000)); n++; tb = t0 + n * p; } }
  function borne(v) { v = Math.round(+v); return isFinite(v) ? Math.max(20, Math.min(240, v)) : 60; }
  function lancer(c, b, o) { o = o || {}; arreter(); cle = String(c || ''); bpm = borne(b); avecSon = o.son !== false; accent = Math.max(0, Math.round(+o.accent || 0));
    if (avecSon) audio(); on = true; t0 = maint() + 0.08; n = 0; tour(); iv = setInterval(tour, 25); }
  function arreter() { on = false; if (iv) clearInterval(iv); iv = null; cle = ''; n = 0; }
  function son(v) { if (v == null) return avecSon; avecSon = !!v; if (avecSon) audio(); return avecSon; }
  function etat() { return {on: on, cle: cle, bpm: bpm, son: avecSon, n: n}; }
  function ecouter(f) { if (typeof f === 'function' && fns.indexOf(f) < 0) fns.push(f); }
  try { document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && on) { arreter(); battre(-1); } }); } catch (e) {}
  return {lancer: lancer, arreter: arreter, son: son, etat: etat, ecouter: ecouter, borne: borne};
})();
/* ===== fin du lot R2 de la 2.7 (commun.js) ===== */

/* ===== 3.5.1-test1, lot GL (l351gl) : glisser le doigt sur une échelle de 0 à 10 (retour d'Antoine du 17/12). Sur les deux pages.
   Le doigt posé puis glissé de côté : la note suit le doigt, le remplissage avec elle ; le doigt levé, la note est choisie comme d'un toucher.
   Un toucher simple ne change pas. Un geste vertical rend la main au défilement et remet l'échelle comme avant. Rien d'écrit en plus. ===== */
(function () {
  var SEL = '.ech, .l35tl-onze, .l35tl-dix, .reva, .sp2-ech', g = null, taire = 0;
  function boutons(c) { return Array.prototype.filter.call(c.children, function (b) { return b.tagName === 'BUTTON' && !b.disabled; }); }
  function sous(c, x, y) { var l = boutons(c), m = null, dm = 1e9; l.forEach(function (b) { var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dd = Math.abs(cx - x) + 3 * Math.abs(cy - y); if (dd < dm) { dm = dd; m = b; } }); return m; }
  function montrer(b) { if (!g || g.b === b) return; g.b = b; g.l.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); try { if (navigator.vibrate) navigator.vibrate(4); } catch (e) {} }
  function remettre() { if (!g) return; g.l.forEach(function (x, i) { if (g.av[i] == null) x.removeAttribute('aria-pressed'); else x.setAttribute('aria-pressed', g.av[i]); }); g.c.classList.remove('l351gl-glisse'); }
  document.addEventListener('pointerdown', function (ev) { var b = ev.target.closest && ev.target.closest('button'), c = b && b.parentElement; if (!c || !c.matches || !c.matches(SEL) || b.disabled || ev.button > 0) { g = null; return; }
    var l = boutons(c); g = {c: c, l: l, av: l.map(function (x) { return x.getAttribute('aria-pressed'); }), x: ev.clientX, y: ev.clientY, b: null, on: false, id: ev.pointerId}; }, true);
  document.addEventListener('pointermove', function (ev) { if (!g || ev.pointerId !== g.id) return; var dx = ev.clientX - g.x, dy = ev.clientY - g.y;
    if (!g.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } if (Math.abs(dx) < 8) return; g.on = true; g.c.classList.add('l351gl-glisse'); }
    ev.preventDefault(); montrer(sous(g.c, ev.clientX, ev.clientY)); }, {capture: true, passive: false});
  document.addEventListener('pointerup', function (ev) { if (!g || ev.pointerId !== g.id) return; var x = g; g = null; if (!x.on) return; var b = x.b; g = x; remettre(); g = null;
    taire = Date.now() + 450; if (b && x.av[x.l.indexOf(b)] !== 'true') b.click(); }, true);   /* la note déjà choisie reste choisie (un toucher l’ôterait) */
  document.addEventListener('pointercancel', function () { if (g && g.on) remettre(); g = null; }, true);
  document.addEventListener('click', function (ev) { if (taire && Date.now() < taire && ev.isTrusted) { taire = 0; ev.stopPropagation(); ev.preventDefault(); } }, true);
})();
/* ===== fin du lot GL de la 3.5.1 (commun.js) ===== */
