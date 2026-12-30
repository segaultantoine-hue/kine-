/* KINÉ · praticien, version 3 (2.7, lot B : ERG-235 toute la réévaluation se remplit ici, « + Ajouter » ; ERG-236 un test noté se replie ; DES-320 le bloc « Chronomètre » ;
   ERG-237 la dictée de la page, en un toucher : tout en bas, « 2.7, lot B ») ; version 2 (2.5, lot H, RET-632 : la réévaluation rapide, plus bas) ; version 1 (2.3.3, lot F, RET-557, piste B « l'examen d'abord »). Le script de praticien.html.
   Le billet (après le « # », lu par Codec.lireAller de commun.js) :
     {v:1, id, k, e, z:1, mel?, t:'x', pv:1, pa:{i:'J. E.', a:25}, rg:'genou D', bl:'Bilan initial', h:'14:02',
      T:[{n, c:'GD'|'A'|'N', u:'' ou une unité, g:groupe}], A:[{n, x:1 (une seule valeur), u:'°'|'cm'|'', r:'140' (valeur attendue)}]}
   Le retour (Codec.retour, chiffré avec la clé k du billet, « KINE1.<envoi>.… .FIN ») :
     {e, t:'x', pv:1, d:'2026-11-23', h:<ms>, T:[[i, {G:'pos', D:'neg'}, {G:'12'}]], A:[[i, {g, d, v}, {g:1}]] (le second objet : mesuré au téléphone),
      n:'la note', c:[secondes, …] (les chronos libres)}
   Rien n'est envoyé à un serveur. La saisie en cours est gardée sur ce téléphone (localStorage, « kine-praticien ») pour survivre à un rechargement,
   jusqu'à « Effacer de ce téléphone », qui vide tout. */
(function () {
'use strict';
var VERSION_PRATICIEN = 3, CLE = 'kine-praticien', MAX_T = 80, MAX_A = 40;
var app = document.getElementById('app');
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
var txt = function (v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n || 80) : ''; };
var auj = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
var mmss = function (s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
var pl = function (n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); };
/* 2.6, lot E1, RET-715 et DES-297 point 4 : la marque de l'appli (MARQUE : trois barres qui montent, tournées de 22°, aux gris --mk1 à --mk3), à la place des trois barres égales */
var LOGO = '<svg class="l26e1-mk" viewBox="-12 0 80 62" aria-hidden="true"><rect class="mk1" x="6" y="0" width="8" height="21" rx="2" transform="rotate(22 6 0)"/><rect class="mk2" x="22" y="0" width="8" height="30" rx="2" transform="rotate(22 22 0)"/><rect class="mk3" x="37" y="0" width="8" height="38" rx="2" transform="rotate(22 37 0)"/></svg>';
var L26E1_CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
/* ERG-206 point 6 : l'examen prend la barre du bas de la réévaluation : le compte, « Renvoyer au Mac », sur les trois onglets */
function l26e1Compte(c) { return (c.tc + c.a) + ' sur ' + (c.tot + B.A.length) + ' notés'; }
function l26e1Pied() { var c = comptes(), rien = !c.t && !c.a && !c.c && !c.n && !c.z;
  return '<footer class="rpied" id="l26e1-pied"><p><b id="l26e1-p1">' + esc(l26e1Compte(c)) + '</b><span>Rien ne part avant « Renvoyer au Mac »</span></p><button class="btn" id="pr-renvoyer" data-a="renvoyer"' + (rien ? ' disabled' : '') + '>Renvoyer au Mac</button></footer>'; }
var COCHE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>';
var TEL = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="2" width="10" height="16" rx="2"/><path d="M8 15h4"/></svg>';
var MICRO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';

var B = null;        /* le billet, contrôlé champ par champ */
var S = null;        /* la saisie : {r:{i:{G,D}}, v:{i:{G,D}}, a:{i:{g,d,v,mg,md,mv}}, n:'', c:[s]} */
var V = {ecran: 1, feuille: null, inc: null, chr: {t0: 0, cible: 'libre', minuteur: 0}, code: null, msg: '', efface: 0, tmp: {}, ouvre: null, vient: null};   /* tmp, ouvre, vient : la réévaluation rapide (2.5, lot H) */

/* --- le billet --- */
function lireBillet(o) {
  if (!o || typeof o !== 'object' || o.t !== 'x' || typeof o.id !== 'string' || !/^[A-Za-z0-9]{4,12}$/.test(o.id)) return null;
  var pa = o.pa && typeof o.pa === 'object' ? o.pa : {}, age = Number(pa.a);
  var b = {id: o.id, k: typeof o.k === 'string' ? o.k.slice(0, 64) : '', e: txt(o.e, 24), z: o.z ? 1 : 0, mel: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(o.mel || '')) ? String(o.mel) : '',
    ini: txt(pa.i, 12), age: Number.isInteger(age) && age >= 0 && age < 130 ? age : null, rg: txt(o.rg, 40), bl: txt(o.bl, 40), h: /^\d\d:\d\d$/.test(String(o.h || '')) ? o.h : '', T: [], A: []};
  (Array.isArray(o.T) ? o.T : []).slice(0, MAX_T).forEach(function (x) { if (!x || typeof x !== 'object' || !txt(x.n)) return; b.T.push({n: txt(x.n), c: x.c === 'A' || x.c === 'N' ? x.c : 'GD', u: txt(x.u, 8), g: txt(x.g, 60)}); });
  (Array.isArray(o.A) ? o.A : []).slice(0, MAX_A).forEach(function (x) { if (!x || typeof x !== 'object' || !txt(x.n)) return; b.A.push({n: txt(x.n), x: x.x ? 1 : 0, u: txt(x.u, 8), r: txt(String(x.r == null ? '' : x.r), 16)}); });
  if (o.m === 'r') lireLignesR(o, b);   /* 2.5, lot H : la réévaluation rapide */
  return b;
}
var cotesT = function (t) { return t.c === 'GD' ? ['G', 'D'] : [t.c]; };
var cotesA = function (a) { return a.x ? ['v'] : ['g', 'd']; };
var libCote = function (c) { return c === 'G' || c === 'g' ? 'gauche' : c === 'D' || c === 'd' ? 'droite' : ''; };

/* --- la saisie gardée sur ce téléphone, jusqu'à « Effacer » --- */
function saisieVide() { return {r: {}, v: {}, a: {}, n: '', c: [], z: {}}; }
function relire() { if (B.m === 'r') return relireR(); try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === B.id && o.s && typeof o.s === 'object') { var s = saisieVide(); ['r', 'v', 'a', 'z'].forEach(function (k) { if (o.s[k] && typeof o.s[k] === 'object') s[k] = o.s[k]; }); s.n = typeof o.s.n === 'string' ? o.s.n : ''; s.c = Array.isArray(o.s.c) ? o.s.c.filter(function (x) { return Number.isFinite(x); }) : []; return s; } } catch (z) { /* rien de gardé */ } return saisieVide(); }
function garder() { V.code = null; try { localStorage.setItem(CLE, JSON.stringify({id: B.id, s: S})); } catch (z) { /* stockage refusé : la saisie vit le temps de la page */ } }
var propre = function (v) { return txt(String(v == null ? '' : v), 12); };

/* --- les comptes --- */
function comptes() { var t = 0, tc = 0, tot = 0, a = 0;
  B.T.forEach(function (x, i) { var n = 0; cotesT(x).forEach(function (c) { tot++; if ((S.r[i] || {})[c] || propre((S.v[i] || {})[c])) { n++; tc++; } }); if (n) t++; });
  B.A.forEach(function (x, i) { if (cotesA(x).some(function (c) { return propre((S.a[i] || {})[c]); })) a++; });
  return {t: t, tc: tc, tot: tot, a: a, c: S.c.length, n: S.n.trim() ? 1 : 0, z: Object.keys(S.z || {}).length}; }

/* --- les écrans --- */
function tete() { return '<div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span>' + (B.ini ? '<span class="pt" id="pr-qui">' + esc(B.ini) + (B.age != null ? ', ' + B.age + ' ans' : '') + '</span>' : '') + '</div>'; }
function onglets() { var c = comptes(), l = [[1, 'Tests', c.tc + ' / ' + c.tot], [2, 'Amplitudes', pl(c.a, 'notée') + (c.c ? ' · ' + pl(c.c, 'chrono') : '')], [3, 'Note et envoi', c.n ? '1 note' : 'pas de note']];
  return '<div class="onglets" role="tablist">' + l.map(function (x) { return '<button role="tab" id="pr-on-' + x[0] + '" data-a="ecran" data-v="' + x[0] + '" aria-selected="' + (V.ecran === x[0]) + '">' + x[1] + '<small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>'; }
function pmBtn(i, c, v, on) { var s = v === 'pos' ? '+' : '−'; return '<button class="' + (v === 'pos' ? 'p' : 'm') + '" data-a="res" data-i="' + i + '" data-c="' + c + '" data-v="' + v + '" aria-pressed="' + on + '" aria-label="' + esc(B.T[i].n + (libCote(c) ? ', ' + libCote(c) : '') + ' : ' + (v === 'pos' ? 'positif' : 'négatif')) + '">' + s + '</button>'; }
function ligneTest(x, i) { var r = S.r[i] || {}, v = S.v[i] || {}, cs = cotesT(x), sec = x.u === 's';
  if (l27bNote(i) && V.l27bT !== i) return l27bPlie(x, i);   /* 2.7, lot B, ERG-236 */
  var h = '<div class="tr" id="pr-t-' + i + '"><div class="tl"><span class="tn">' + esc(x.n) + '</span>' + cs.map(function (c) { return '<span class="pm">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + pmBtn(i, c, 'pos', r[c] === 'pos') + pmBtn(i, c, 'neg', r[c] === 'neg') + '</span>'; }).join('') + '</div>';
  if (x.u) h += '<div class="tv">' + cs.map(function (c) { return '<label>' + (cs.length > 1 ? c : 'Valeur') + '<input class="nb" inputmode="decimal" data-s="v" data-i="' + i + '" data-c="' + c + '" value="' + esc(propre(v[c])) + '" aria-label="' + esc(x.n + ', valeur' + (libCote(c) ? ' ' + libCote(c) : '')) + '">' + (x.u === 'val' ? '' : esc(x.u)) + '</label>'; }).join('')
    + (sec ? '<button data-a="chrono-test" data-i="' + i + '">Chronométrer</button>' : '') + '</div>';
  return h + '</div>'; }
function compteTxt(c) { return c.tc + ' sur ' + c.tot + ' notés · touche + ou −' + (B.T.some(function (x) { return x.c === 'GD'; }) ? ', à gauche et à droite' : '') + ' ; un test noté se replie, un toucher le rouvre.'; }
function recHtml(c) { return '<div><b>' + c.t + '</b>' + (c.t > 1 ? 'tests' : 'test') + '</div><div><b>' + c.a + '</b>' + (c.a > 1 ? 'amplitudes' : 'amplitude') + '</div><div><b>' + c.c + '</b>' + (c.c > 1 ? 'chronos' : 'chrono') + '</div><div><b>' + c.n + '</b>note</div>' + (c.z ? '<div id="l25j-rec-z"><b>' + c.z + '</b>' + (c.z > 1 ? 'zones' : 'zone') + '</div>' : ''); }
/* une valeur tapée : les comptes suivent sans redessiner l'écran (le clavier reste ouvert, la touche visée ensuite reste sous le doigt) */
function majComptes() { if (B.m === 'r') { majPiedR(); return; } var c = comptes(), o = app.querySelector('.onglets'), p = document.getElementById('pr-compte'), r = document.getElementById('pr-rec'), b = document.getElementById('pr-renvoyer');
  if (o) o.outerHTML = onglets(); if (p) p.textContent = compteTxt(c); var l26e1p = document.getElementById('l26e1-p1'); if (l26e1p) l26e1p.textContent = l26e1Compte(c); if (r) r.innerHTML = recHtml(c); if (b) b.disabled = !c.t && !c.a && !c.c && !c.n && !c.z; }
function ecranTests() { var c = comptes(), h = '', g0 = null;
  if (!B.T.length) return '<h1>Tests</h1><p class="petit" id="pr-sans-tests">Aucun test dans cet examen : passe aux amplitudes ou à la note.</p><button class="btn sec" data-a="ecran" data-v="2">Amplitudes et chrono ›</button>';
  B.T.forEach(function (x, i) { if (x.g !== g0) { g0 = x.g; if (x.g) h += '<div class="gt">' + esc(x.g) + '</div>'; } h += ligneTest(x, i); });
  return '<h1>Tests</h1><div class="carte tsts">' + h + '</div><p class="petit" id="pr-compte">' + esc(compteTxt(c)) + '</p>'
    + '<button class="btn sec" data-a="ecran" data-v="2">Amplitudes et chrono ›</button>'; }
function ligneAmpl(x, i) { var a = S.a[i] || {}, cs = cotesA(x), u = x.u === 'niv' ? '' : x.u, mesurable = x.u === '°';
  return '<div class="am" id="pr-a-' + i + '"><b>' + esc(x.n) + '</b>' + (x.r ? '<span class="ref">attendu ' + esc(x.r) + (u === '°' ? '°' : u ? ' ' + esc(u) : '') + '</span>' : '')
    + '<div class="cg">' + cs.map(function (c) { return '<label>' + (c === 'v' ? 'Valeur' : c.toUpperCase()) + '<input class="nb" inputmode="' + (x.u === 'niv' ? 'text' : 'decimal') + '" data-s="a" data-i="' + i + '" data-c="' + c + '" value="' + esc(propre(a[c])) + '" aria-label="' + esc(x.n + (libCote(c) ? ', ' + libCote(c) : '')) + '"><i>' + esc(u) + '</i>' + (a['m' + c] ? '<small>mesuré</small>' : '') + '</label>'; }).join('') + '</div>'
    + (mesurable ? '<button class="mes" data-a="inc" data-i="' + i + '">' + TEL + '<span>' + (cs.some(function (c) { return a['m' + c]; }) ? 'Refaire la mesure' : 'Mesurer avec le téléphone') + '</span></button>' : '') + '</div>'; }
function cibles() { var l = [['libre', 'Libre']]; B.T.forEach(function (x, i) { if (x.u === 's') cotesT(x).forEach(function (c) { l.push(['t' + i + ':' + c, x.n + (libCote(c) ? ' · ' + c : '')]); }); }); return l; }
function ecranAmpl() { var ch = V.chr, va = !!ch.t0, l = cibles(); if (!l.some(function (x) { return x[0] === ch.cible; })) ch.cible = 'libre';
  var s = va ? (Date.now() - ch.t0) / 1000 : 0;
  return '<h1>Amplitudes</h1>' + (B.A.length ? '<div class="carte">' + B.A.map(ligneAmpl).join('') + '</div>' : '<p class="petit" id="pr-sans-ampl">Aucune amplitude dans cet examen.</p>')
    + '<h2 id="l27b-chr">Chronomètre</h2><div class="carte chr"><button class="anneau' + (va ? ' va' : '') + '" id="pr-chrono" data-a="chrono" aria-label="' + (va ? 'Arrêter le chrono' : 'Lancer le chrono') + '"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="fd"/><circle cx="60" cy="60" r="52" class="pl" id="pr-chrono-arc" style="stroke-dashoffset:' + (326.7 * (1 - (s % 60) / 60)).toFixed(1) + '"/></svg><span><b id="pr-chrono-t">' + mmss(s) + '</b><small>' + (va ? '■ Arrêter' : '▶ Lancer') + '</small></span></button>'
    + '<div class="chd"><b id="l27b-chr-s">' + (l.length < 2 ? 'Temps libre' : va ? 'Le temps s’écrit à l’arrêt.' : 'Où écrire le temps ?') + '</b>' + (l.length > 1 ? '<div class="cibles" id="pr-cibles">' + l.map(function (x) { return '<button data-a="cible" data-v="' + esc(x[0]) + '" aria-pressed="' + (ch.cible === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '<p class="petit" id="l27b-chr-l">Le temps mesuré part au Mac avec la note.</p>')
    + (S.c.length ? '<ul class="tps" id="pr-temps">' + S.c.map(function (t, i) { return '<li><span>Chrono ' + (i + 1) + ' · <b>' + mmss(t) + '</b></span><button data-a="chrono-oter" data-i="' + i + '" aria-label="Retirer le chrono ' + (i + 1) + '">Retirer</button></li>'; }).join('') + '</ul>' : '') + '</div></div>'
    + '<button class="btn sec" data-a="ecran" data-v="3">Note et envoi ›</button>'; }
function ecranNote() { var c = comptes(), rien = !c.t && !c.a && !c.c && !c.n && !c.z;
  return '<h1>Note</h1><div class="carte mic">' + l27bMicro('pr-note', 'Dicter la note') + '<p class="mt" id="l27b-mt">' + l27bMicTxt('pr-note') + '</p>' + l27bGarde()
    + '<textarea id="pr-note" data-s="n" rows="4" maxlength="4000" placeholder="La note s’écrit ici." aria-label="Note de l’examen">' + esc(S.n) + '</textarea><p class="petit" id="l27b-dic-l">' + (l27bSR() ? 'La dictée est celle du navigateur : la voix peut passer par son service de reconnaissance. Le texte s’écrit ici, à corriger au besoin.' : 'La dictée est celle ' + (l25jIci() === 'ce téléphone' ? 'du téléphone' : 'de l’iPad') + ' : le texte s’écrit ici, rien d’autre ne part.') + '</p></div>'
    + '<h2>Ce qui part au Mac</h2><div class="carte rec' + (c.z ? ' l25j-5' : '') + '" id="pr-rec">' + recHtml(c) + '</div>'
    + '<p class="rien">Le Mac range tout dans l’examen de ' + esc(B.ini || 'ce dossier') + ', à relire avant de valider.</p>'
    + '<button class="btn rouge" id="pr-effacer" data-a="effacer">' + (V.efface ? 'Toucher encore pour tout effacer' : 'Effacer de ' + l25jIci()) + '</button>'; }

/* --- les feuilles --- */
function feuilleInc() { var d = V.inc, x = B.A[d.i], cs = cotesA(x), ang = d.ang == null ? null : Math.round(d.ang), arc = ang == null ? 100 : 100 - Math.min(180, ang) / 180 * 100;
  var h = '<h1>Inclinomètre</h1><p class="gros"><b>' + esc(x.n) + '</b>. Pose le téléphone sur le segment, au départ du mouvement : <b>Zéro</b>. Puis va au bout du mouvement.</p>';
  if (cs.length > 1) h += '<div class="cibles" id="pr-inc-cote">' + cs.map(function (c) { return '<button data-a="inc-cote" data-v="' + c + '" aria-pressed="' + (d.c === c) + '">' + (c === 'g' ? 'Gauche' : 'Droite') + '</button>'; }).join('') + '</div>';
  if (d.etat === 'refuse' || d.etat === 'absent') h += '<p class="err" id="pr-inc-repli" role="status">' + (d.etat === 'refuse' ? 'Le capteur de mouvement est refusé sur ce téléphone.' : 'Ce téléphone ne donne pas son inclinaison.') + '</p><p class="gros">Écris la valeur au pouce :</p>'
    + '<div class="cg"><label>' + (d.c === 'v' ? 'Valeur' : d.c.toUpperCase()) + '<input class="nb" id="pr-inc-main" inputmode="decimal" data-s="a" data-i="' + d.i + '" data-c="' + d.c + '" value="' + esc(propre((S.a[d.i] || {})[d.c])) + '" aria-label="' + esc(x.n + ', valeur au pouce') + '"><i>°</i></label></div><button class="btn" data-a="inc-fermer">Terminé</button>';
  else h += '<svg class="jauge" viewBox="0 0 220 130" aria-hidden="true"><path class="fd" d="M20 115a90 90 0 0 1 180 0" fill="none" stroke-width="10" stroke-linecap="round"/><path class="arc" id="pr-inc-arc" d="M20 115a90 90 0 0 1 180 0" fill="none" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + arc.toFixed(1) + '"/><g class="aig" id="pr-inc-aig" style="transform:rotate(' + (ang || 0) + 'deg)"><path d="M110 115L28 115" stroke-width="4" stroke-linecap="round"/></g><circle class="axe" cx="110" cy="115" r="8"/></svg>'
    + '<div class="ang"><b id="pr-inc-ang">' + (ang == null ? '—' : ang + '°') + '</b><span id="pr-inc-etat">' + (d.etat === 'attente' ? 'en attente du capteur…' : esc(x.n.toLowerCase()) + (libCote(d.c) ? ' · ' + d.c.toUpperCase() : '')) + '</span></div>'
    + '<button class="btn okb" id="pr-inc-garder" data-a="inc-garder"' + (ang == null ? ' disabled' : '') + '>' + COCHE + '<span id="pr-inc-garder-t">Garder ' + (ang == null ? '' : ang + '°') + '</span></button>'
    + '<div class="duo"><button class="btn sec" data-a="inc-zero"' + (ang == null ? ' disabled' : '') + ' id="pr-inc-zero">Zéro</button><button class="btn sec" data-a="inc-fermer">Annuler</button></div>';
  return h; }
function feuilleRetour() { var r = V.code, h = '<div class="l26e1-ft"><button class="l26e1-ret" data-a="fermer" aria-label="Retour">' + L26E1_CHEV + '</button>' + (B.m === 'r' ? '<h1>Prêt à renvoyer</h1></div>' + relectureR() : '<h1>Renvoyer au Mac</h1></div>');
  if (!r) return h + '<p class="gros" id="pr-prep">Préparation du code…</p>';
  if (r.err) return h + '<p class="err" id="pr-code-err">' + esc(r.err) + '</p>';
  h += '<p class="gros">Au Mac, dans KINÉ : <b>Copier le code</b> ici puis ⌘V là-bas (presse-papiers partagé), ou montre ce QR code à la caméra du Mac (« Retours du téléphone »).</p>';
  h += r.qr ? '<div class="qr" id="pr-qr">' + r.qr + '</div>' : '<p class="petit" id="pr-qr-long">Trop long pour un QR code : copie le code.</p>';
  h += '<button class="btn" id="pr-copier" data-a="copier">' + (V.msg === 'copie' ? COCHE + 'Code copié' : 'Copier le code') + '</button>';
  var plus = []; if (navigator.share) plus.push('<button class="btn sec" id="pr-partager" data-a="partager">Partager (AirDrop…)</button>'); if (B.mel) plus.push('<a class="btn sec" id="pr-mail" href="mailto:' + encodeURIComponent(B.mel) + '?subject=' + encodeURIComponent('Retour KINÉ · ' + (B.m === 'r' ? 'réévaluation' : 'examen')) + '&body=' + encodeURIComponent(r.code) + '">Mail à moi-même</a>');
  if (plus.length) h += '<div class="' + (plus.length > 1 ? 'duo' : '') + '">' + plus.join('') + '</div>';
  h += '<textarea class="code" id="pr-code" readonly aria-label="Le code à coller dans KINÉ">' + esc(r.code) + '</textarea>';
  h += '<p class="petit">' + (r.chiffre ? 'Code chiffré, sans nom : seul ton Mac sait le lire.' : 'Ce téléphone ne chiffre pas : le code part en clair, sans nom.') + ' Une fois rangé au Mac, efface ce téléphone.</p>';
  h += '<button class="btn rouge" data-a="effacer">' + (V.efface ? 'Toucher encore pour tout effacer' : 'Effacer de ' + l25jIci()) + '</button>';
  return h; }

function rendre(garde) { if (!B) return; if (B.m === 'r') { rendreR(garde); return; } app.className = 'rmode'; var y = window.scrollY, f = V.feuille === 'inc' ? feuilleInc() : V.feuille === 'retour' ? feuilleRetour() : '', f25 = l25jClasse(), pay = f25 === 'pay', dl = f25 !== 'tel' && V.l25jVue === 'dl';
  app.innerHTML = tete() + '<p class="petit" id="pr-sous">' + esc([B.bl, B.rg, B.h ? 'reçu du Mac à ' + B.h.replace(':', ' h ') : ''].filter(Boolean).join(' · ')) + '</p>' + (f25 !== 'tel' ? l25jVues() : '') + (pay || dl ? '' : onglets())
    + (dl ? l25jDouleurs() : pay ? l25jColonnes() : '<section id="pr-ecran" data-ecran="' + V.ecran + '">' + (V.ecran === 1 ? ecranTests() : V.ecran === 2 ? ecranAmpl() : ecranNote()) + '</section>') + l26e1Pied()
    + (f ? '<div class="voile" data-a="' + (V.feuille === 'inc' ? 'inc-fermer' : 'fermer') + '"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : '');
  if (garde) window.scrollTo(0, y); else window.scrollTo(0, 0); }

/* --- l'inclinomètre : l'angle entre la pesanteur au « Zéro » et la pesanteur maintenant (ne dépend pas du cap du téléphone) --- */
function pesanteur(ev) { var b = ev.beta * Math.PI / 180, g = ev.gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(g), -Math.sin(b), -Math.cos(b) * Math.cos(g)]; }
function surOrientation(ev) { var d = V.inc; if (!d || ev.beta == null || ev.gamma == null) return; var g = pesanteur(ev); d.g = g; if (!d.g0) d.g0 = g;
  var p = Math.max(-1, Math.min(1, g[0] * d.g0[0] + g[1] * d.g0[1] + g[2] * d.g0[2])), a0 = d.ang; d.ang = Math.acos(p) * 180 / Math.PI;
  if (d.etat !== 'actif' || a0 == null) { d.etat = 'actif'; rendre(true); return; }
  var ang = Math.round(d.ang), q = function (id) { return document.getElementById(id); };   /* à chaque lecture, sans tout redessiner */
  if (q('pr-inc-ang')) q('pr-inc-ang').textContent = ang + '°'; if (q('pr-inc-garder-t')) q('pr-inc-garder-t').textContent = 'Garder ' + ang + '°';
  if (q('pr-inc-aig')) q('pr-inc-aig').style.transform = 'rotate(' + ang + 'deg)'; if (q('pr-inc-arc')) q('pr-inc-arc').setAttribute('stroke-dashoffset', (100 - Math.min(180, ang) / 180 * 100).toFixed(1)); }
function incEcouter() { window.addEventListener('deviceorientation', surOrientation); var d = V.inc; setTimeout(function () { if (V.inc === d && d.etat === 'attente') { d.etat = 'absent'; rendre(true); } }, 1800); }
function incOuvrir(i) { var x = B.A[i]; if (!x) return; var cs = cotesA(x), a = S.a[i] || {}, c = cs.find(function (k) { return !propre(a[k]); }) || cs[0];
  V.inc = {i: i, c: c, g0: null, g: null, ang: null, etat: 'attente'}; V.feuille = 'inc';
  var DO = window.DeviceOrientationEvent;
  if (!DO) V.inc.etat = 'absent';
  else if (typeof DO.requestPermission === 'function') { var d = V.inc; try { DO.requestPermission().then(function (r) { if (V.inc !== d) return; if (r === 'granted') incEcouter(); else { d.etat = 'refuse'; rendre(true); } }, function () { if (V.inc === d) { d.etat = 'refuse'; rendre(true); } }); } catch (z) { d.etat = 'refuse'; } }   /* iOS : la permission se demande au toucher */
  else incEcouter();
  rendre(true); }
function incFermer() { window.removeEventListener('deviceorientation', surOrientation); V.inc = null; V.feuille = null; rendre(true); }

/* --- le chrono --- */
function chronoTic() { var ch = V.chr, t = document.getElementById('pr-chrono-t'), a = document.getElementById('pr-chrono-arc'); if (!ch.t0) return; var s = (Date.now() - ch.t0) / 1000;
  if (t) t.textContent = mmss(s); if (a) a.style.strokeDashoffset = (326.7 * (1 - (s % 60) / 60)).toFixed(1); }
function chrono() { var ch = V.chr;
  if (!ch.t0) { ch.t0 = Date.now(); clearInterval(ch.minuteur); ch.minuteur = setInterval(chronoTic, 200); rendre(true); return; }
  var s = Math.max(0, Math.round((Date.now() - ch.t0) / 1000)), m = /^t(\d+):([GDAN])$/.exec(ch.cible); ch.t0 = 0; clearInterval(ch.minuteur);
  if (m && B.T[Number(m[1])]) { var i = Number(m[1]); (S.v[i] = S.v[i] || {})[m[2]] = String(s); } else S.c = S.c.concat([s]).slice(-12);
  garder(); rendre(true); }

/* --- le retour --- */
function objetRetour() { if (B.m === 'r') return objetRetourR(); var o = {e: B.e, t: 'x', pv: VERSION_PRATICIEN, d: auj(), h: Date.now(), T: [], A: []};
  B.T.forEach(function (x, i) { var r = {}, v = {}, n = 0; cotesT(x).forEach(function (c) { var a = (S.r[i] || {})[c], b = propre((S.v[i] || {})[c]); if (a === 'pos' || a === 'neg') { r[c] = a; n++; } if (b) { v[c] = b; n++; } }); if (n) o.T.push([i, r, v]); });
  B.A.forEach(function (x, i) { var a = S.a[i] || {}, v = {}, m = {}, n = 0; cotesA(x).forEach(function (c) { var b = propre(a[c]); if (b) { v[c] = b; n++; if (a['m' + c]) m[c] = 1; } }); if (n) o.A.push([i, v, m]); });
  if (S.n.trim()) o.n = S.n.trim().slice(0, 4000); if (S.c.length) o.c = S.c.slice(0, 12);
  var z = l25jZonesRetour(); if (z.length) o.Z = z;   /* 2.5, lot J : les zones du schéma des douleurs, [code, type] */
  return o; }
function renvoyer() { V.feuille = 'retour'; V.msg = ''; if (V.code && !V.code.err) { rendre(true); return; } V.code = null; rendre(true);
  var fin = function (r) { var qr = null; try { qr = QR.svg(r.code, 'L', 'role="img" aria-label="QR code à montrer au Mac"').svg; } catch (z) { qr = null; } V.code = {code: r.code, chiffre: r.chiffre, qr: qr}; if (V.feuille === 'retour') rendre(true); };
  try { Codec.retour(B.id, B.k, objetRetour(), B.z).then(fin, function () { V.code = {err: 'Le code n’a pas pu être préparé sur ce téléphone.'}; if (V.feuille === 'retour') rendre(true); }); }
  catch (z) { V.code = {err: 'Le code n’a pas pu être préparé sur ce téléphone.'}; rendre(true); } }
function copier() { var r = V.code; if (!r || !r.code) return; var fait = function () { V.msg = 'copie'; rendre(true); }, main = function () { var t = document.getElementById('pr-code'); if (t) { t.focus(); t.select(); try { if (document.execCommand('copy')) fait(); } catch (z) { /* le code reste sélectionné */ } } };
  try { navigator.clipboard.writeText(r.code).then(fait, main); } catch (z) { main(); } }
function effacer() { if (V.efface && V.dic) { try { V.dic.rec.abort(); } catch (z0) { /* déjà arrêtée */ } V.dic = null; } if (!V.efface) { V.efface = 1; rendre(true); setTimeout(function () { if (V.efface === 1) { V.efface = 0; if (B) rendre(true); } }, 4000); return; }
  var quoi = B && B.m === 'r' ? 'de cette réévaluation : ni les initiales, ni les valeurs, ni la note' : 'de cet examen : ni les initiales, ni les tests, ni la note';
  V.efface = 2; clearInterval(V.chr.minuteur); window.removeEventListener('deviceorientation', surOrientation);
  try { localStorage.removeItem(CLE); } catch (z) { /* rien à retirer */ }
  B = null; S = null; V.code = null; V.inc = null; V.feuille = null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (z) { try { location.hash = ''; } catch (y) { /* le lien reste dans la barre */ } }
  app.className = ''; app.innerHTML = '<div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span></div><h1 id="pr-vide">Tout est effacé</h1><p>' + l25jMaj(l25jIci()) + ' ne garde plus rien ' + quoi + '.</p><p class="petit">Pour un autre examen : au Mac, dans le dossier, « ⋯ » puis « Sur mon téléphone ».</p>'; }

/* --- 2.5, lot H, RET-632 (audit 2.4.0, point 7 ; G2) : la réévaluation rapide. Le billet porte m:'r' et R, les lignes de la réévaluation du Mac, chacune avec
   ses valeurs d'avant (b : au bilan, d : dernière fois, j : sa date, a : le chiffre d'avant), sa sorte (y) et ses côtés (c). La douleur d'abord (l'ordre
   vient du Mac). Un appui par ligne : la carte se range dès le choix, l'écart s'écrit (vert mieux, rouge pire, gris pareil) ; un appui sur une ligne rangée
   la rouvre. Ce qui n'est pas touché reste comme avant. Le retour : {e, t:'x', pv:2, m:'r', d, h, R:[[i, valeur]], dec, n}. --- */
var SORTES_R = ['eva', 'num', 'pm', 'hyp', 'obj', 'mac', 'pat', 'mes', 'ech', 'txt'], MAX_R = 60;   /* 2.7, lot B, ERG-235 : mes (une mesure, kg, cm, s… à gauche et à droite), ech (une échelle à toucher), txt (des mots) */
var DEC_R = [['continue', 'On continue la phase'], ['suivante', 'On passe à la phase suivante'], ['reprendre', 'À reprendre au Mac, réévaluation complète']];
var decTxtR = function (o) { return o[0] === 'suivante' && B && B.phs ? 'On passe à ' + B.phs : o[1]; };   /* 3.5.2-test9, lot 12 : la phase suivante par son nom, quand le Mac l'envoie */
var HYP_R = [['inchangee', 'Elle tient', 'rien ne la contredit'], ['revue', 'À revoir', 'au Mac, réévaluation complète']];
var OBJ_R = [['atteint', 'Atteint'], ['partiel', 'En partie'], ['non', 'Non']];
function lireLignesR(o, b) { b.m = 'r'; b.bl = txt(o.bl, 80); b.ph = txt(o.ph, 60); b.phs = txt(o.phs, 60); b.ti = txt(o.ti, 40); b.sd = o.sd ? 1 : 0; b.R = [];   /* ti, sd : les points de « À faire » (titre, sans décision) */
  (Array.isArray(o.R) ? o.R : []).slice(0, MAX_R).forEach(function (x, i) { var l = l27bLigne(x, i); if (l) b.R.push(l); });
  l27bLireX(o, b);   /* 2.7, lot B, ERG-235 point 6 : ce qui peut s'ajouter */
  return b; }
function l27bLigne(x, i) { if (!x || typeof x !== 'object' || !txt(x.n) || SORTES_R.indexOf(x.y) < 0) return null;
    var c = ['G', 'D', 'A', 'N', 'GD', 'g', 'd', 'v', 'gd'].indexOf(x.c) >= 0 ? x.c : '', a = Number(x.a);
    return {i: i, ev: x.y === 'eva' && /^eva:/.test(String(x.k || '')) ? 1 : 0, y: x.y, n: txt(x.n), f: txt(x.f, 60), b: txt(String(x.b == null ? '' : x.b), 90), d: txt(String(x.d == null ? '' : x.d), 90), j: /^\d\d\/\d\d$/.test(String(x.j || '')) ? x.j : '',
      a: x.a != null && Number.isFinite(a) ? a : null, av: avR(x.av), c: c, u: txt(x.u, 12), s: x.s === 1 ? 1 : x.s === -1 ? -1 : 0, f2: txt(x.f2, 80),
      op: x.op === 'G' || x.op === 'D' ? x.op : '', inv: x.inv ? 1 : 0, ns: x.ns ? 1 : 0, o: l27bOptions(x.o)}; }
function avR(o) { var r = {}; if (o && typeof o === 'object') ['g', 'd', 'v'].forEach(function (k) { var v = Number(o[k]); if (o[k] != null && Number.isFinite(v)) r[k] = v; }); return r; }
var uniteR = function (x) { return x.u === '°' ? '°' : x.u ? ' ' + x.u : ''; };
var cotesR = function (x) { return x.y === 'pm' ? (x.c === 'GD' ? ['G', 'D'] : [x.c || 'A']) : x.c === 'gd' ? ['g', 'd'] : [x.c || 'v']; };
var aillR = function (x) { return x.y === 'mac' || x.y === 'pat'; };
function saisieVideR() { return {r: {}, dec: '', n: '', x: []}; }   /* x : les lignes ajoutées (2.7, lot B) */
function relireR() { try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === B.id && o.s && typeof o.s === 'object') { var s = saisieVideR(); if (o.s.r && typeof o.s.r === 'object') s.r = o.s.r; s.dec = typeof o.s.dec === 'string' ? o.s.dec : ''; s.n = typeof o.s.n === 'string' ? o.s.n : ''; s.x = Array.isArray(o.s.x) ? o.s.x.filter(function (j) { return Number.isInteger(j); }).slice(0, 40) : []; return s; } } catch (z) { /* rien de gardé */ } return saisieVideR(); }
/* une ligne est faite quand chacun de ses côtés a sa valeur */
function faiteR(k) { var x = B.R[k], v = S.r[k]; if (v == null || v === '') return false;
  if (v === 'mac') return true;   /* 2.7, lot B : la ligne laissée au Mac */
  if (x.y === 'pm' || x.y === 'num' || x.y === 'mes') return typeof v === 'object' && cotesR(x).every(function (c) { return v[c] != null && v[c] !== ''; });
  return true; }
function comptesR() { var m = 0, a = 0, q = {}; try { q = l33tSx(); } catch (z) { q = {}; } B.R.forEach(function (x, k) { if (faiteR(k)) { if (l27bLoin(x, S.r[k]) && !(q[k] && q[k].q === 'pas')) a++; else m++; } }); return {m: m, a: a, n: m + a, tot: B.R.length - l3528gCloses()}; }
var nf1 = function (v) { return String(Math.round(v * 10) / 10).replace('.', ','); };
function valTxtR(x, v) { var cs = cotesR(x);
  if (v === 'mac') return 'à faire au Mac'; if (x.y === 'mes' || x.y === 'ech' || x.y === 'txt') return l27bValTxt(x, v);   /* 2.7, lot B */
  if (x.y === 'eva') return v + ' sur 10';
  if (x.y === 'num') return cs.map(function (c) { return (cs.length > 1 ? c.toUpperCase() + ' ' : '') + nf1(v[c]) + uniteR(x); }).join(' · ');
  if (x.y === 'pm') return cs.map(function (c) { return (cs.length > 1 ? c + ' ' : '') + (v[c] === 'pos' ? '+' : '−'); }).join(' · ');
  if (x.y === 'hyp') return v === 'revue' ? 'à revoir' : 'elle tient';
  if (x.y === 'obj') return ({atteint: 'atteint', partiel: 'en partie', non: 'non'})[v] || '';
  return x.y === 'mac' ? 'à faire au Mac' : 'à envoyer au patient'; }
/* l'écart, tout de suite : [classe, texte] ; rien quand il n'y a pas d'avant comparable */
function ecartR(x, v) { var av = String(x.d || x.b || '').trim().charAt(0);
  if (v === 'mac' || x.y === 'ech' || x.y === 'txt') return null; if (x.y === 'mes') return l27bEcart(x, v);   /* 2.7, lot B */
  if (x.y === 'pm') { var cs = cotesR(x), w = cs.length === 1 ? v[cs[0]] : null; if (!w || (av !== '+' && av !== '−')) return null;
    return av === '+' ? (w === 'neg' ? ['mieux', 'était +'] : ['pareil', 'toujours +']) : (w === 'pos' ? ['pire', 'était −'] : ['pareil', 'toujours −']); }
  if (x.a == null) return null; var n = x.y === 'eva' ? v : x.y === 'num' && cotesR(x).length === 1 ? v[cotesR(x)[0]] : null; if (n == null || !Number.isFinite(n)) return null;
  var d = Math.round((n - x.a) * 10) / 10, u = x.y === 'num' ? uniteR(x) : '';
  if (!d) return ['pareil', '= pareil']; var t = (d > 0 ? '▲ ' : '▼ ') + nf1(Math.abs(d)) + u;
  return [!x.s || (x.ev && Math.abs(d) < 2) ? 'neutre' : (d > 0) === (x.s > 0) ? 'mieux' : 'pire', t]; }
function avantR(x) { var l = []; if (x === B.R[l3528gCo()]) return '';   /* le consentement se redemande à chaque fois */
  if (x.b && x.b !== '—') l.push('<span>au bilan <b>' + esc(x.b) + '</b></span>');
  l.push(x.d ? '<span>dernière fois <b>' + esc(x.d) + '</b>' + (x.j ? ' · ' + esc(x.j) : '') + '</span>' : '<span>jamais remesuré</span>');
  return '<div class="rav">' + l.join('') + '</div>'; }
function corpsR(x, k) { var v = S.r[k], cs = cotesR(x), h = '';
  if (x.y === 'mes' || x.y === 'ech' || x.y === 'txt') return l27bCorps(x, k);   /* 2.7, lot B, ERG-235 */
  if (x.y === 'eva') { for (var n = 0; n <= 10; n++) h += '<button class="' + (n === x.a ? 'avant' : '') + '" data-a="r-eva" data-k="' + k + '" data-v="' + n + '" aria-pressed="' + (v === n) + '" aria-label="' + esc(x.n + ' : ' + n + ' sur 10') + '">' + n + '</button>';
    return '<div class="reva">' + h + '</div><div class="rleg"><span>' + (x.s > 0 ? 'impossible' : 'aucune') + '</span>' + (x.a != null ? '<span><i></i>la dernière fois</span>' : '') + '<span>' + (x.s > 0 ? 'comme avant' : 'pire imaginable') + '</span></div>'; }
  if (x.y === 'num') { var t = V.tmp[k] || (V.tmp[k] = (function () { var o = {}; cs.forEach(function (c) { o[c] = v && typeof v === 'object' && v[c] != null ? v[c] : x.av[c] != null ? x.av[c] : x.a != null ? x.a : 0; }); return o; })());
    h = cs.map(function (c) { return '<div class="rnum' + (cs.length > 1 ? ' cote' : '') + '">' + (cs.length > 1 ? '<em>' + c.toUpperCase() + '</em>' : '') + '<button data-a="r-pas" data-k="' + k + '" data-c="' + c + '" data-v="-1" aria-label="' + esc(x.n + (cs.length > 1 ? ' ' + c.toUpperCase() : '') + ' : moins') + '">−</button><label class="rval"><input class="rnb" id="pr-r-' + k + '-' + c + '" inputmode="decimal" data-s="r" data-k="' + k + '" data-c="' + c + '" value="' + nf1(t[c]) + '" aria-label="' + esc(x.n + (cs.length > 1 ? ' ' + c.toUpperCase() : '') + ', la valeur') + '"><small>' + esc(uniteR(x)) + '</small></label><button data-a="r-pas" data-k="' + k + '" data-c="' + c + '" data-v="1" aria-label="' + esc(x.n + (cs.length > 1 ? ' ' + c.toUpperCase() : '') + ' : plus') + '">+</button></div>'; }).join('');
    return h + '<div class="rinc">' + (x.u === '°' ? '<button data-a="r-inc" data-k="' + k + '">' + TEL + 'Inclinomètre du téléphone</button>' : '') + '<button class="prim" data-a="r-ok" data-k="' + k + '">C’est noté</button></div>'; }
  if (x.y === 'pm') return cs.map(function (c) { var w = v && typeof v === 'object' ? v[c] : ''; return '<div class="rpm' + (cs.length > 1 ? ' cote' : '') + '">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + '<button class="p" data-a="r-pm" data-k="' + k + '" data-c="' + c + '" data-v="pos" aria-pressed="' + (w === 'pos') + '">+<small>positif, douleur connue</small></button><button class="m" data-a="r-pm" data-k="' + k + '" data-c="' + c + '" data-v="neg" aria-pressed="' + (w === 'neg') + '">−<small>négatif</small></button></div>'; }).join('');
  if (x.y === 'hyp') return '<div class="rpm">' + HYP_R.map(function (o) { return '<button data-a="r-choix" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '<small>' + o[2] + '</small></button>'; }).join('') + '</div>';
  if (x.y === 'obj') return '<div class="rpm r3">' + OBJ_R.map(function (o) { return '<button data-a="r-choix" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  return '<div class="rmac"><span>' + esc(x.y === 'pat' ? 'Un questionnaire : le patient le remplit sur son téléphone.' : x.f2 || 'Se mesure au Mac.') + '</span><button data-a="r-choix" data-k="' + k + '" data-v="1" aria-pressed="' + (v === 1) + '">' + (x.y === 'pat' ? 'À envoyer au patient' : 'À faire au Mac') + '</button></div>'; }
function resR(x, k) { var v = S.r[k], e = ecartR(x, v), loin = l27bLoin(x, v);
  return '<button class="rres" data-a="r-rouvrir" data-k="' + k + '" aria-label="' + esc(x.n + ' : ' + valTxtR(x, v) + '. Toucher pour changer') + '"><span class="' + (loin ? 'rail' : 'rok') + '" aria-hidden="true">' + (loin ? '↗' : '✓') + '</span><b>' + esc(x.n) + '</b><em>' + esc(valTxtR(x, v)) + '</em>' + (e ? '<i class="' + e[0] + '">' + esc(e[1]) + '</i>' : '') + '</button>'; }
function carteR(x, k) { var rangee = faiteR(k) && V.ouvre !== k;
  return '<section class="rc' + (rangee ? ' range' : '') + (V.vient === k ? ' vient' : '') + '" id="pr-r-' + k + '" data-y="' + x.y + '">' + (rangee ? resR(x, k) : '<h2>' + esc(x.n) + '</h2>' + avantR(x) + corpsR(x, k)) + '</section>'; }
/* ===== 3.5.2-test8, lot G (praticien) : la réévaluation du périnée s'ouvre vide ; sur « Non » au consentement, les lignes au toucher se ferment (sauf déjà
   notées, non testées ou laissées au Mac). Reconnue à sa ligne de consentement : un lien fait avant la test8 garde ses mots et ses lignes. ===== */
var L3528G_TV = ['Contractions rapides', 'Répétitions PERFECT', 'Force maintenue'];
function l3528gCo() { if (!B || B.m !== 'r' || B.rg !== 'périnée') return -1; for (var k = 0; k < B.R.length; k++) if (B.R[k].f === 'Consentement' && B.R[k].y === 'ech') return k; return -1; }
function l3528gFerme(x, k) { var c = l3528gCo(); return c >= 0 && S.r[c] === 'non' && (x.f === 'Testing' || L3528G_TV.indexOf(x.n) >= 0) && !faiteR(k) && !l33nSt('r' + k); }
function l3528gCloses() { return B.R.filter(l3528gFerme).length; }
/* ===== fin du lot G de la 3.5.2-test8 (praticien) ===== */
function piedR() { var c = comptesR(), reste = c.tot - c.n, rien = !c.n && !S.dec && !S.n.trim();
  return '<footer class="rpied" id="pr-pied"><p><b id="pr-p1">' + (c.n ? pl(c.m, 'mesurée') + (c.a ? ' · ' + c.a + ' pour plus tard' : '') : 'Rien de noté') + '</b><span id="pr-p2">' + (!c.n ? 'Ce que tu ne touches pas reste ' + (l3528gCo() < 0 ? 'comme avant.' : 'vide.') : reste ? reste + ' pas touchée' + (reste > 1 ? 's' : '') + (l3528gCo() < 0 ? ' : comme avant.' : reste > 1 ? ' : vides.' : ' : vide.') : 'Tout est passé en revue.') + '</span></p>'
    + '<button class="btn" id="pr-renvoyer" data-a="renvoyer"' + (rien ? ' disabled' : '') + '>Renvoyer au Mac</button></footer>'; }
function rendreR(garde) { var y = window.scrollY, c = comptesR(), f0 = null, h = '';
  B.R.forEach(function (x, k) { if (l3528gFerme(x, k)) return; if (x.f !== f0) { f0 = x.f; h += '<div class="gt rf">' + esc(x.f) + '</div>'; } h += carteR(x, k) + (k === l3528gCo() && S.r[k] === 'non' ? '<p class="petit" id="l3528g-non">Sans consentement au toucher : le testing, les contractions rapides, le PERFECT et la force maintenue sont fermés. Une valeur déjà notée reste affichée.</p>' : ''); });
  h += l27bPlusHtml();   /* 2.7, lot B, ERG-235 point 6 */
  if (!B.sd) h += '<div class="gt rf">Et maintenant</div><section class="rc rdec" id="pr-dec"><h2>On fait quoi ?</h2>' + (B.ph ? '<div class="rav"><span>' + esc(B.ph) + '</span></div>' : '')
    + '<div class="rchoix">' + DEC_R.map(function (o) { return '<button data-a="r-dec" data-v="' + o[0] + '" aria-pressed="' + (S.dec === o[0]) + '">' + esc(decTxtR(o)) + '</button>'; }).join('') + '</div>'
    + '<div class="rnote"><textarea id="pr-note" data-s="n" rows="2" maxlength="4000" placeholder="Une note, dictée ou tapée" aria-label="Note de la réévaluation">' + esc(S.n) + '</textarea>' + l27bMicro('pr-note', 'Dicter la note') + '</div>' + l27bGarde() + '</section>';
  h += '<p class="rien">Rien ne part d’ici avant « Renvoyer au Mac ».</p><button class="btn rouge" id="pr-effacer" data-a="effacer">' + (V.efface ? 'Toucher encore pour tout effacer' : 'Effacer de ce téléphone') + '</button>';
  var f = V.feuille === 'inc' ? feuilleIncR() : V.feuille === 'retour' ? feuilleRetour() : '';
  app.className = 'rmode';
  app.innerHTML = '<header class="rtete"><div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span>' + (B.ini ? '<span class="pt" id="pr-qui">' + esc(B.ini) + (B.age != null ? ', ' + B.age + ' ans' : '') + '</span>' : '') + '</div>'
    + '<h1>' + esc(B.ti || 'Réévaluation rapide') + '</h1><p class="petit" id="pr-sous">' + esc(B.bl || B.rg) + ' · <b id="pr-n">' + c.n + '</b> sur ' + c.tot + '</p><div class="rbarre"><i style="width:' + (c.tot ? Math.round(100 * c.n / c.tot) : 0) + '%"></i></div></header>'
    + '<section id="pr-ecran" data-ecran="r">' + h + '</section>' + piedR()
    + (f ? '<div class="voile" data-a="' + (V.feuille === 'inc' ? 'inc-fermer' : 'fermer') + '"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : '');
  V.vient = null; if (garde) window.scrollTo(0, y); else window.scrollTo(0, 0);
  if (V.l27bVers != null) { var l27bEl = document.getElementById('pr-r-' + V.l27bVers); V.l27bVers = null; if (l27bEl && l27bEl.scrollIntoView) l27bEl.scrollIntoView({block: 'center'}); } }
/* la note tapée : le pied suit sans redessiner (le clavier reste ouvert) */
function majPiedR() { var p = document.getElementById('pr-pied'); if (p) p.outerHTML = piedR(); }
/* un choix : la carte se range ; la suivante remonte sous le pouce */
function choisirR(k, v) { S.r[k] = v; V.ouvre = null; V.vient = k; delete V.tmp[k]; garder(); rendreR(true); }
function clicR(a, el) { var k = Number(el.dataset.k), x = B.R[k], c = el.dataset.c, v = el.dataset.v;
  if (a === 'r-eva') { if (x) choisirR(k, Number(v)); }
  else if (a === 'r-pm') { if (!x || cotesR(x).indexOf(c) < 0) return true; var o = Object.assign({}, S.r[k] && typeof S.r[k] === 'object' ? S.r[k] : {}); o[c] = o[c] === v ? '' : v; S.r[k] = o;
    if (faiteR(k)) choisirR(k, o); else { garder(); rendreR(true); } }
  else if (a === 'r-pas') { var t = V.tmp[k]; if (!x || !t || cotesR(x).indexOf(c) < 0) return true; if (x.y === 'mes') { l27bPas(x, k, c, Number(v)); return true; } t[c] = Math.round((t[c] + Number(v) * (x.u === 'cm' || x.u === 'kg' ? 0.5 : 1)) * 10) / 10; var out = document.getElementById('pr-r-' + k + '-' + c); if (out) out.value = nf1(t[c]); }
  else if (a === 'r-ok') { if (x && (x.y === 'mes' || x.y === 'txt')) l27bOk(x, k); else if (x && V.tmp[k]) choisirR(k, Object.assign({}, V.tmp[k])); }
  else if (a === 'l27b-plus') { V.l27bAj = V.l27bAj ? 0 : 1; V.l27bQ = ''; rendreR(true); if (V.l27bAj) { var l27bS = document.getElementById('l27b-aj'); if (l27bS && l27bS.scrollIntoView) l27bS.scrollIntoView({block: 'start'}); } }
  else if (a === 'l27b-ajouter') l27bAjouter(Number(el.dataset.j));
  else if (a === 'r-choix') { if (!x) return true; var w = x.y === 'mac' || x.y === 'pat' ? 1 : v; if (x.y === 'ech' && v !== 'mac' && !x.o.some(function (q) { return q[0] === v; })) return true; if (S.r[k] === w && V.ouvre === k) { delete S.r[k]; V.ouvre = null; garder(); rendreR(true); } else choisirR(k, w); }
  else if (a === 'r-rouvrir') { V.ouvre = k; rendreR(true); }
  else if (a === 'r-dec') { S.dec = S.dec === v ? '' : v; garder(); rendreR(true); }
  else if (a === 'r-inc') incOuvrirR(k);
  else if (a === 'inc-cote' && V.inc && V.inc.r) { if (cotesR(B.R[V.inc.i]).indexOf(v) >= 0) { V.inc.c = v; rendre(true); } }
  else if (a === 'inc-garder' && V.inc && V.inc.r) garderIncR();
  else return false;
  return true; }
/* l'inclinomètre d'une amplitude : le même que celui de l'examen ; « Garder » pose l'angle dans la carte, « C'est noté » le range */
function incOuvrirR(k) { var x = B.R[k]; if (!x || x.y !== 'num') return; var cs = cotesR(x);
  V.inc = {r: 1, i: k, c: cs[0], g0: null, g: null, ang: null, etat: 'attente'}; V.feuille = 'inc';
  var DO = window.DeviceOrientationEvent;
  if (!DO) V.inc.etat = 'absent';
  else if (typeof DO.requestPermission === 'function') { var d = V.inc; try { DO.requestPermission().then(function (r) { if (V.inc !== d) return; if (r === 'granted') incEcouter(); else { d.etat = 'refuse'; rendre(true); } }, function () { if (V.inc === d) { d.etat = 'refuse'; rendre(true); } }); } catch (z) { d.etat = 'refuse'; } }
  else incEcouter();
  rendre(true); }
function feuilleIncR() { var d = V.inc, x = B.R[d.i], cs = cotesR(x), ang = d.ang == null ? null : Math.round(d.ang), arc = ang == null ? 100 : 100 - Math.min(180, ang) / 180 * 100;
  var h = '<h1>Inclinomètre</h1><p class="gros"><b>' + esc(x.n) + '</b>. Pose le téléphone sur le segment, au départ du mouvement : <b>Zéro</b>. Puis va au bout du mouvement.</p>';
  if (cs.length > 1) h += '<div class="cibles" id="pr-inc-cote">' + cs.map(function (c) { return '<button data-a="inc-cote" data-v="' + c + '" aria-pressed="' + (d.c === c) + '">' + (c === 'g' ? 'Gauche' : 'Droite') + '</button>'; }).join('') + '</div>';
  if (d.etat === 'refuse' || d.etat === 'absent') return h + '<p class="err" id="pr-inc-repli" role="status">' + (d.etat === 'refuse' ? 'Le capteur de mouvement est refusé sur ce téléphone.' : 'Ce téléphone ne donne pas son inclinaison.') + '</p><p class="gros">Règle la valeur avec − et + sur la carte.</p><button class="btn" data-a="inc-fermer">Terminé</button>';
  return h + '<svg class="jauge" viewBox="0 0 220 130" aria-hidden="true"><path class="fd" d="M20 115a90 90 0 0 1 180 0" fill="none" stroke-width="10" stroke-linecap="round"/><path class="arc" id="pr-inc-arc" d="M20 115a90 90 0 0 1 180 0" fill="none" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + arc.toFixed(1) + '"/><g class="aig" id="pr-inc-aig" style="transform:rotate(' + (ang || 0) + 'deg)"><path d="M110 115L28 115" stroke-width="4" stroke-linecap="round"/></g><circle class="axe" cx="110" cy="115" r="8"/></svg>'
    + '<div class="ang"><b id="pr-inc-ang">' + (ang == null ? '—' : ang + '°') + '</b><span id="pr-inc-etat">' + (d.etat === 'attente' ? 'en attente du capteur…' : esc(x.n.toLowerCase()) + (cs.length > 1 ? ' · ' + d.c.toUpperCase() : '')) + '</span></div>'
    + '<button class="btn okb" id="pr-inc-garder" data-a="inc-garder"' + (ang == null ? ' disabled' : '') + '>' + COCHE + '<span id="pr-inc-garder-t">Garder ' + (ang == null ? '' : ang + '°') + '</span></button>'
    + '<div class="duo"><button class="btn sec" data-a="inc-zero"' + (ang == null ? ' disabled' : '') + ' id="pr-inc-zero">Zéro</button><button class="btn sec" data-a="inc-fermer">Annuler</button></div>'; }
function garderIncR() { var d = V.inc, x = d && B.R[d.i]; if (!x || d.ang == null) return; var t = V.tmp[d.i] = V.tmp[d.i] || {}; cotesR(x).forEach(function (c) { if (t[c] == null) t[c] = x.a != null ? x.a : 0; }); t[d.c] = Math.round(d.ang); incFermer(); }
function objetRetourR() { var o = {e: B.e, t: 'x', pv: VERSION_PRATICIEN, m: 'r', d: auj(), h: Date.now(), R: []};
  B.R.forEach(function (x, k) { if (!faiteR(k)) return; if (x.plus) (o.X = o.X || []).push([x.j, S.r[k]]); else o.R.push([x.i, S.r[k]]); });   /* 2.7, lot B : X, les lignes ajoutées */
  if (S.dec) o.dec = S.dec; if (S.n.trim()) o.n = S.n.trim().slice(0, 4000);
  return o; }
function relectureR() { var l = [];
  B.R.forEach(function (x, k) { if (!faiteR(k)) return; var e = ecartR(x, S.r[k]); l.push('<li><span>' + esc(x.n) + '</span><em>' + esc(valTxtR(x, S.r[k])) + '</em>' + (e ? '<i class="' + e[0] + '">' + esc(e[1]) + '</i>' : '') + '</li>'); });
  var dec = DEC_R.filter(function (o) { return o[0] === S.dec; })[0];
  if (!B.sd) l.push('<li><span>Décision</span><em>' + esc(dec ? dec[1] : 'pas de décision notée') + '</em></li>'); if (S.n.trim()) l.push('<li class="rln"><span>Note</span><em>' + esc(S.n.trim()) + '</em></li>');
  return '<ul class="rrel" id="pr-relecture">' + l.join('') + '</ul>'; }

/* ===== 2.5, lot J : la tablette (l'iPad du cabinet, réflexion du 24/11, point 1) =====
   La même page, les mêmes données, le même retour : sur un grand écran (au moins 700 × 600), tout en plus grand ; en paysage (au moins 1 000 de large),
   les trois écrans côte à côte, sans onglets : les tests à gauche (G et D en colonnes), les amplitudes, le chrono, la note et l'envoi à droite. Pas
   d'inclinomètre sur l'iPad (écarté le 24/11). Tourner l'iPad change la forme sans rien perdre (la saisie est gardée à chaque geste). */
var L25J_FORME = null;
function l25jForme() { var w = window.innerWidth || 0, h = window.innerHeight || 0; return w >= 700 && h >= 600 ? (w >= 1000 && w > h ? 'pay' : 'tab') : 'tel'; }
function l25jClasse() { var f = L25J_FORME = l25jForme(), r = document.documentElement.classList; r.toggle('l25j-tab', f !== 'tel'); r.toggle('l25j-pay', f === 'pay'); return f; }
function l25jIci() { return (L25J_FORME || l25jForme()) === 'tel' ? 'ce téléphone' : 'cet iPad'; }
function l25jMaj(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function l25jColonnes() { return '<section id="pr-ecran" data-ecran="tout" class="l25j-cols"><div class="l25j-g" id="l25j-g">' + ecranTests() + '</div><div class="l25j-d" id="l25j-d">' + ecranAmpl() + ecranNote() + '</div></section>'; }
/* le point 2 : le schéma des douleurs au doigt, sur l'iPad (« Examen » | « Douleurs ») : le dessin du corps de KINÉ (corps.js, écrit par
   outils/l25j_corps.py : mêmes zones, mêmes codes), le type de douleur choisi puis les zones touchées ; toucher encore une zone du même type la retire.
   Le retour : Z = [[code, type]], rangé au Mac dans les zones du bilan. corps.js n'est chargé qu'à la première ouverture (le téléphone ne le charge jamais). */
var L25J_CHARGE = 0;
function l25jVues() { var n = Object.keys(S.z || {}).length;
  return '<div class="l25j-vues" role="tablist" id="l25j-vues"><button role="tab" data-a="l25j-vue" data-v="ex" aria-selected="' + (V.l25jVue !== 'dl') + '">Examen</button><button role="tab" id="l25j-vue-dl" data-a="l25j-vue" data-v="dl" aria-selected="' + (V.l25jVue === 'dl') + '">Douleurs<small>' + (n ? pl(n, 'zone') : 'schéma') + '</small></button></div>'; }
function l25jCharger() { if (L25J_CHARGE) return; L25J_CHARGE = 1; var sc = document.createElement('script'); sc.src = 'corps.js';
  sc.onload = function () { L25J_CHARGE = window.CorpsTel ? 2 : 3; if (B) rendre(true); }; sc.onerror = function () { L25J_CHARGE = 3; if (B) rendre(true); }; document.head.appendChild(sc); }
var l25jC = function () { var C = window.CorpsTel; return C && Array.isArray(C.zones) && Array.isArray(C.types) ? C : null; };
function l25jNom(k) { var C = l25jC(), z = C && C.zones.filter(function (x) { return x[0] === k; })[0]; return z ? z[1] + ', ' + z[2] : k; }
function l25jCouleur(t) { var C = l25jC(), i = C ? C.types.map(function (x) { return x[0]; }).indexOf(t) : -1; return i >= 0 ? 'var(--t' + (i + 1) + ')' : 'var(--tq)'; }
function l25jSvg() { var C = l25jC(), z = S.z || {};
  var h = '<svg viewBox="0 0 1296 1216" class="l25j-corps" id="l25j-corps" role="img" aria-label="Schéma des douleurs, face et dos"><defs><mask id="l25j-m" maskUnits="userSpaceOnUse" x="0" y="0" width="1296" height="1216"><path d="' + C.masque + '" fill="#FFFFFF"/></mask></defs>'
    + '<g mask="url(#l25j-m)"><rect class="l25j-fond" width="1296" height="1216"/><image class="l25j-img" href="' + C.img + '" width="1296" height="1216" preserveAspectRatio="none"/>';
  C.zones.forEach(function (x) { var t = z[x[0]]; h += '<path d="' + x[3] + '" class="l25j-z' + (t != null ? ' note' : '') + '"' + (t != null ? ' style="fill:' + l25jCouleur(t) + '"' : '') + ' data-a="l25j-zone" data-v="' + esc(x[0]) + '"><title>' + esc(x[1] + ', ' + x[2]) + '</title></path>'; });
  h += '</g><path class="l25j-bord" d="' + C.masque + '"/><g class="l25j-lims">' + C.limites.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g>';
  return h + '<g class="l25j-lab" aria-hidden="true"><text x="390" y="1196" text-anchor="middle">Face</text><text x="250" y="1196" text-anchor="middle">D</text><text x="530" y="1196" text-anchor="middle">G</text><text x="902" y="1196" text-anchor="middle">Dos</text><text x="762" y="1196" text-anchor="middle">G</text><text x="1042" y="1196" text-anchor="middle">D</text></g></svg>'; }
function l25jDouleurs() { var C = l25jC();
  if (!C) { l25jCharger(); return '<section id="pr-ecran" data-ecran="dl"><h1>Douleurs</h1><p class="' + (L25J_CHARGE === 3 ? 'err' : 'petit') + '" id="l25j-attente">' + (L25J_CHARGE === 3 ? 'Le schéma n’a pas pu s’ouvrir : recharge la page.' : 'Ouverture du schéma…') + '</p></section>'; }
  var ty = V.l25jType || C.types[0][0], z = S.z || {}, l = Object.keys(z);
  var pal = C.types.map(function (x, i) { return '<button data-a="l25j-type" data-v="' + esc(x[0]) + '" aria-pressed="' + (ty === x[0]) + '"><i style="background:var(--t' + (i + 1) + ')"></i>' + esc(x[1]) + '</button>'; }).join('');
  var li = l.length ? '<ul class="l25j-liste" id="l25j-liste">' + l.map(function (k) { var t = C.types.filter(function (x) { return x[0] === z[k]; })[0]; return '<li><i style="background:' + l25jCouleur(z[k]) + '"></i><span>' + esc(l25jNom(k)) + '<small>' + esc(t ? t[1] : 'sans type') + '</small></span><button data-a="l25j-oter" data-v="' + esc(k) + '" aria-label="' + esc('Retirer ' + l25jNom(k)) + '">Retirer</button></li>'; }).join('') + '</ul>' : '<p class="petit" id="l25j-aucune">Aucune zone touchée.</p>';
  return '<section id="pr-ecran" data-ecran="dl" class="l25j-dl"><div class="l25j-sch">' + l25jSvg() + '</div><div class="l25j-pan"><h1>Douleurs</h1><p class="petit">Choisis le type, puis touche les zones ; toucher encore une zone la retire.</p>'
    + '<div class="l25j-types" id="l25j-types" role="group" aria-label="Type de douleur">' + pal + '</div><h2>' + (l.length ? pl(l.length, 'zone') + ' notée' + (l.length > 1 ? 's' : '') : 'Les zones') + '</h2>' + li
    + '<button class="btn sec" data-a="l25j-vue" data-v="ex">Retour à l’examen</button><p class="rien">Les zones partent au Mac avec « Renvoyer au Mac » ; il les range dans le schéma du bilan.</p></div></section>'; }
function l25jZonesRetour() { var z = S && S.z || {}; return Object.keys(z).slice(0, 94).map(function (k) { return [k, typeof z[k] === 'string' ? z[k] : '']; }); }
window.addEventListener('resize', function () { if (!B || L25J_FORME === null || l25jForme() === L25J_FORME) return; var a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return; rendre(true); });

/* ===== 2.7, lot B (l27b) : le téléphone du praticien =====
   ERG-236 (RET-751) : à l'examen, un test dont chaque côté a sa réponse se replie en une ligne (« ✓ Lachman · G + · D − ») ; un toucher le rouvre.
   ERG-235 (RET-742, RET-754) : toute la réévaluation se remplit ici. Trois sortes de lignes neuves dans le billet (pv 3) : « mes », une mesure dans son
   unité (kg, cm, s…) à gauche et à droite, la symétrie calculée dessous (op : le côté opéré ; inv : le plus court est le meilleur ; ns : sans symétrie),
   « ech », une échelle à toucher (o : [[valeur, libellé]]), « txt », des mots. « À faire au Mac » reste un bouton sous chacune : la ligne rend alors « mac ».
   Le billet porte X, ce qui peut s'ajouter (of : d'office, de la région et du bilan ; le reste par la recherche) ; S.x garde les lignes ajoutées, le
   retour les rend dans X : [[j, valeur]].
   ERG-237 (RET-753, choix B, décidé par Antoine le 28/11) : le micro lance la reconnaissance vocale du navigateur, un toucher l'arrête ; sans elle (ou
   refusée), le curseur va dans le champ, pour la dictée du clavier. C'est la seule exception à « rien ne part » : la voix peut passer par le service
   de dictée du navigateur ; la page elle-même n'appelle aucun serveur. */
var l27bNf = function (v) { return String(Math.round(v * 100) / 100).replace('.', ','); };
var l27bPlat = function (s) { s = String(s || ''); try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (z) { /* sans normalisation */ } return s.toLowerCase(); };
/* --- ERG-236 : le test replié --- */
function l27bNote(i) { var x = B.T[i], r = S.r[i] || {}, v = S.v[i] || {}; return !!x && cotesT(x).every(function (c) { return r[c] === 'pos' || r[c] === 'neg' || !!propre(v[c]); }); }
function l27bPlie(x, i) { var r = S.r[i] || {}, v = S.v[i] || {}, cs = cotesT(x), u = x.u && x.u !== 'val' ? ' ' + x.u : '';
  var t = cs.map(function (c) { var w = propre(v[c]); return [cs.length > 1 ? c : '', r[c] === 'pos' ? '+' : r[c] === 'neg' ? '−' : '', w ? w + u : ''].filter(Boolean).join(' '); }).join(' · ');
  return '<button class="tr l27b-plie" id="pr-t-' + i + '" data-a="l27b-rouvrir" data-i="' + i + '" aria-label="' + esc(x.n + ' : ' + t + '. Toucher pour corriger') + '"><span class="rok" aria-hidden="true">✓</span><b>' + esc(x.n) + '</b><em>' + esc(t) + '</em></button>'; }
/* --- ERG-235 : le billet --- */
function l27bOptions(o) { var l = []; (Array.isArray(o) ? o : []).slice(0, 6).forEach(function (q) { if (Array.isArray(q) && txt(String(q[0] == null ? '' : q[0]), 8) && txt(String(q[1] == null ? '' : q[1]), 8)) l.push([txt(String(q[0]), 8), txt(String(q[1]), 8)]); }); return l; }
function l27bLireX(o, b) { b.X = []; (Array.isArray(o.X) ? o.X : []).slice(0, 90).forEach(function (x, j) { var l = l27bLigne(x, j); if (!l || l.y === 'mac' || (l.y === 'ech' && !l.o.length)) return; l.j = j; l.of = x.of ? 1 : 0; l.tt = ['t', 'a', 'f', 'h', 's', 'i'].indexOf(x.tt) >= 0 ? x.tt : ''; b.X.push(l); }); b.nR = b.R.length; }
/* les lignes ajoutées reviennent après un rechargement : S.x, dans l'ordre */
function l27bPoser() { if (!B || B.m !== 'r') return; B.R = B.R.slice(0, B.nR); (S.x || []).forEach(function (j) { var c = (B.X || []).filter(function (x) { return x.j === j; })[0]; if (c && !B.R.some(function (x) { return x.plus && x.j === j; })) B.R.push(Object.assign({}, c, {f: 'Ajoutés', plus: 1})); }); }
function l27bAjouter(j) { var c = (B.X || []).filter(function (x) { return x.j === j; })[0]; S.x = Array.isArray(S.x) ? S.x : []; if (!c || S.x.indexOf(j) >= 0 || S.x.length >= 40) return;
  S.x.push(j); l27bPoser(); V.l27bAj = 0; V.l27bQ = ''; V.ouvre = null; V.l27bVers = B.R.length - 1; garder(); rendreR(true); }
var L27B_TYPE = {t: 'Test', a: 'Amplitude', f: 'Force', h: 'Test fonctionnel', s: 'Score', i: 'Inspection'};
function l27bFacon(x) { return x.y === 'pm' ? '+ / −' + (x.c === 'GD' ? ', G et D' : '') : x.y === 'num' ? (x.u === 'cm' ? 'en cm' : x.u === '°' ? 'en degrés' : 'un chiffre') + (x.c === 'gd' ? ', G et D' : '') : x.y === 'mes' ? 'en ' + (x.u || 'chiffres') + (x.c === 'gd' ? ', G et D' : '') : x.y === 'ech' ? x.o.map(function (q) { return q[1]; }).join(' · ') : x.y === 'txt' ? 'en mots' : x.y === 'pat' ? 'à envoyer au patient' : x.y === 'eva' ? 'de 0 à 10' : ''; }
function l27bListe() { var q = l27bPlat(V.l27bQ).trim(), pris = S.x || [], l = (B.X || []).filter(function (x) { return pris.indexOf(x.j) < 0 && (q ? l27bPlat(l352nMots(x.n)).indexOf(q) >= 0 : x.of); }), n = l.length; l = l.slice(0, q ? 12 : 24);
  if (!l.length) return '<p class="petit" id="l27b-rien">' + (q ? 'Rien à ce nom dans ce que le Mac a envoyé : ajoute-le au Mac.' : 'Tout ce que la région et le bilan proposent est déjà dans la liste : cherche un autre test.') + '</p>';
  return l.map(function (x) { return '<button class="l27b-c" data-a="l27b-ajouter" data-j="' + x.j + '"><span><b>' + esc(x.n) + '</b><small>' + esc([L27B_TYPE[x.tt] || '', l27bFacon(x)].filter(Boolean).join(' · ')) + '</small></span><i aria-hidden="true">+</i></button>'; }).join('')
    + (n > l.length ? '<p class="petit" id="l27b-suite">' + (n - l.length) + ' de plus : ' + (q ? 'précise le nom.' : 'cherche par le nom.') + '</p>' : ''); }
function l27bPlusHtml() { if (B.sd || !B.X || !B.X.length) return '';
  if (!V.l27bAj) return '<button class="btn sec l27b-plus" id="l27b-plus" data-a="l27b-plus">+ Ajouter un test ou une mesure</button>';
  return '<section class="rc l27b-aj" id="l27b-aj"><h2>Ajouter un test ou une mesure</h2><input class="l27b-q" id="l27b-q" data-s="l27b-q" type="search" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="Chercher un test, une mesure, un score" aria-label="Chercher un test, une mesure ou un score" value="' + esc(V.l27bQ || '') + '">'
    + '<p class="petit">' + (l27bPlat(V.l27bQ).trim() ? '' : 'De la région et du bilan, pas encore dans cette réévaluation :') + '</p><div class="l27b-liste" id="l27b-liste">' + l27bListe() + '</div><button class="lien" data-a="l27b-plus">Fermer</button></section>'; }
/* --- ERG-235 : les trois sortes neuves --- */
/* 3.5.2-test9, lot 12 : un test compté en erreurs se compare en nombre ; zéro est une valeur */
var l27bErr = function (x) { return x.y === 'mes' && /^erreurs?$/.test(x.u) && x.c === 'gd'; };
function l27bErrTxt(v) { if (!v || v.g == null || v.d == null || v.g === '' || v.d === '') return ''; var g = Number(v.g), d = Number(v.d); if (!Number.isFinite(g) || !Number.isFinite(d)) return ''; var n = Math.round(Math.abs(g - d) * 10) / 10; return !n ? 'autant des deux côtés' : nf1(n) + ' erreur' + (n > 1 ? 's' : '') + ' de plus à ' + (g > d ? 'G' : 'D'); }
var l27bLoin = function (x, v) { return aillR(x) || v === 'mac'; };
function l27bSym(x, v) { if (l27bErr(x) || x.y !== 'mes' || x.ns || x.c !== 'gd' || !v || typeof v !== 'object') return null; var g = Number(v.g), d = Number(v.d); if (v.g == null || v.d == null || !(g > 0) || !(d > 0)) return null; if (x.inv) { var t = g; g = d; d = t; }
  return Math.round((x.op === 'G' ? g / d : x.op === 'D' ? d / g : Math.min(g, d) / Math.max(g, d)) * 1000) / 10; }
function l27bSymHtml(x, v) { if (l27bErr(x)) { var et = l27bErrTxt(v), ea = l27bErrTxt(x.av); return (et ? '<b>' + et + '</b>' : 'Écart entre les deux côtés : <b>—</b>') + (ea ? ' · dernière fois ' + ea : ''); } var s = l27bSym(x, v); return 'Symétrie' + (x.op ? ' (' + x.op + ' sur ' + (x.op === 'G' ? 'D' : 'G') + ')' : '') + ' : <b>' + (s == null ? '—' : nf1(s) + ' %') + '</b>' + (x.a != null ? ' · dernière fois ' + nf1(x.a) + ' %' : ''); }
function l27bSymMaj(k) { var p = document.getElementById('l27b-sym-' + k); if (p && B.R[k] && V.tmp[k]) p.innerHTML = l27bSymHtml(B.R[k], V.tmp[k]); }
function l27bValTxt(x, v) { var cs = cotesR(x);
  if (x.y === 'mes') { if (!v || typeof v !== 'object') return ''; var s = l27bSym(x, v); return cs.map(function (c) { return (cs.length > 1 ? c.toUpperCase() + ' ' : '') + l27bNf(Number(v[c])); }).join(' · ') + uniteR(x) + (s != null ? ' · ' + nf1(s) + ' %' : l27bErr(x) && l27bErrTxt(v) ? ' · ' + l27bErrTxt(v) : ''); }
  if (x.y === 'ech') { var o = x.o.filter(function (q) { return q[0] === v; })[0]; return o ? o[1] : ''; }
  return typeof v === 'string' ? v : ''; }
function l27bEcart(x, v) { var s = l27bSym(x, v); if (s == null || x.a == null) return null; var d = Math.round((s - x.a) * 10) / 10; if (!d) return ['pareil', '= pareil']; return [d > 0 ? 'mieux' : 'pire', (d > 0 ? '▲ ' : '▼ ') + nf1(Math.abs(d)) + ' pts']; }
function l27bMac(x, k) { return '<div class="rmac l27b-mac"><span>Ou plus tard, au Mac.</span><button data-a="r-choix" data-k="' + k + '" data-v="mac" aria-pressed="' + (S.r[k] === 'mac') + '">À faire au Mac</button></div>'; }
function l27bCorps(x, k) { var v = S.r[k], cs = cotesR(x), h = '';
  if (x.y === 'mes') { var t = V.tmp[k] || (V.tmp[k] = (function () { var o = {}; cs.forEach(function (c) { o[c] = v && typeof v === 'object' && v[c] != null ? Number(v[c]) : null; }); return o; })());
    h = cs.map(function (c) { var lab = x.n + (cs.length > 1 ? ' ' + c.toUpperCase() : '');
      return '<div class="rnum' + (cs.length > 1 ? ' cote' : '') + '">' + (cs.length > 1 ? '<em>' + c.toUpperCase() + '</em>' : '') + '<button data-a="r-pas" data-k="' + k + '" data-c="' + c + '" data-v="-1" aria-label="' + esc(lab + ' : moins') + '">−</button><label class="rval"><input class="rnb" id="pr-r-' + k + '-' + c + '" inputmode="decimal" data-s="r" data-k="' + k + '" data-c="' + c + '" value="' + (t[c] == null ? '' : l27bNf(t[c])) + '" placeholder="' + (x.av[c] != null ? l27bNf(x.av[c]) : '—') + '" aria-label="' + esc(lab + ', la valeur') + '"><small>' + esc(uniteR(x)) + '</small></label><button data-a="r-pas" data-k="' + k + '" data-c="' + c + '" data-v="1" aria-label="' + esc(lab + ' : plus') + '">+</button></div>'; }).join('');
    return h + (x.c === 'gd' && !x.ns ? '<p class="l27b-sym" id="l27b-sym-' + k + '">' + l27bSymHtml(x, t) + '</p>' : '') + '<div class="rinc"><button class="prim" data-a="r-ok" data-k="' + k + '">C’est noté</button></div>' + l27bMac(x, k); }
  if (x.y === 'ech') return '<div class="rpm l27b-ech" style="grid-template-columns:repeat(' + Math.max(2, x.o.length) + ',1fr)">' + x.o.map(function (o) { return '<button data-a="r-choix" data-k="' + k + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (v === o[0]) + '" aria-label="' + esc(x.n + ' : ' + o[1]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' + l27bMac(x, k);
  var m = V.tmp[k] || (V.tmp[k] = {t: typeof v === 'string' && v !== 'mac' ? v : ''}), id = 'l27b-t-' + k;
  return '<div class="rnote l27b-txt"><textarea id="' + id + '" data-s="rt" data-k="' + k + '" rows="2" maxlength="200" placeholder="Ce que tu vois, en quelques mots" aria-label="' + esc(x.n) + '">' + esc(m.t || '') + '</textarea>' + l27bMicro(id, 'Dicter : ' + x.n) + '</div>' + l27bGarde()
    + '<div class="rinc"><button class="prim" data-a="r-ok" data-k="' + k + '">C’est noté</button></div>' + l27bMac(x, k); }
/* − et + d'une mesure : 0,5 kg, 0,1 s, 1 sinon ; la première touche part de la valeur de la dernière fois */
function l27bPas(x, k, c, sens) { var t = V.tmp[k], p = x.u === 'kg' ? 0.5 : x.u === 's' ? 0.1 : 1; t[c] = t[c] == null ? (x.av[c] != null ? x.av[c] : sens > 0 ? p : 0) : Math.max(0, Math.round((t[c] + sens * p) * 100) / 100);
  var out = document.getElementById('pr-r-' + k + '-' + c); if (out) out.value = l27bNf(t[c]); l27bSymMaj(k); }
/* « C'est noté » : une mesure veut un chiffre par côté, des mots veulent un mot ; sinon le curseur va au champ qui manque */
function l27bOk(x, k) { var t = V.tmp[k]; if (!t) return;
  if (x.y === 'mes') { var cs = cotesR(x), manque = cs.filter(function (c) { return t[c] == null || !(Number(t[c]) > 0 || (Number(t[c]) === 0 && l27bErr(x))) || !(Number(t[c]) < 10000); })[0];
    if (manque) { var z = document.getElementById('pr-r-' + k + '-' + manque); if (z) { z.focus(); z.classList.add('l27b-manque'); } return; }
    var o = {}; cs.forEach(function (c) { o[c] = Math.round(Number(t[c]) * 100) / 100; }); choisirR(k, o); return; }
  var s = txt(String(t.t || ''), 200); if (!s) { var a = document.getElementById('l27b-t-' + k); if (a) a.focus(); return; }
  l27bDicStop(); choisirR(k, s); }
/* --- ERG-237 : la dictée de la page --- */
function l27bSR() { if (V.l27bSans) return null; try { return window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (z) { return null; } }
function l27bMicro(id, lab) { var on = !!(V.dic && V.dic.id === id); return '<button class="micb' + (on ? ' l27b-ecoute' : '') + '" data-a="dicter" data-c="' + id + '" data-l="' + esc(lab) + '" aria-pressed="' + on + '" aria-label="' + esc(on ? 'Arrêter la dictée' : lab) + '">' + MICRO + '</button>'; }
function l27bMicTxt(id) { return V.dic && V.dic.id === id ? 'J’écoute… touche pour arrêter' : l27bSR() ? 'Touche pour dicter, touche pour arrêter' : 'Touche, puis le micro du clavier pour dicter'; }
function l27bGarde() { return l27bSR() ? '<p class="petit l27b-garde">Dicte sans nom : les initiales seulement.</p>' : ''; }
function l27bEcrire(id, t) { var el = document.getElementById(id); if (!el) return; t = String(t).slice(0, Number(el.getAttribute('maxlength')) || 4000); el.value = t;
  if (el.dataset.s === 'n') S.n = t; else if (el.dataset.s === 'rt') { var k = Number(el.dataset.k); (V.tmp[k] = V.tmp[k] || {}).t = t; } }
function l27bMicMaj() { Array.prototype.forEach.call(app.querySelectorAll('[data-a=dicter]'), function (b) { var on = !!(V.dic && V.dic.id === (b.dataset.c || 'pr-note')); b.classList.toggle('l27b-ecoute', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Arrêter la dictée' : b.dataset.l || 'Dicter'); });
  var m = document.getElementById('l27b-mt'); if (m) m.textContent = l27bMicTxt('pr-note'); }
function l27bClavier(id) { var t = document.getElementById(id); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (z) { /* sans curseur */ } } }
function l27bDicStop() { var d = V.dic; if (d) { try { d.rec.stop(); } catch (z) { /* déjà arrêtée */ } } }
function l27bDicter(el) { var id = el.dataset.c || 'pr-note', t = document.getElementById(id), SR = l27bSR(); if (!t) return;
  if (V.dic) { l27bDicStop(); return; }   /* le second toucher arrête l'écoute */
  if (!SR) { l27bClavier(id); return; }
  var rec; try { rec = new SR(); } catch (z) { V.l27bSans = 1; rendre(true); l27bClavier(id); return; }
  var d = V.dic = {rec: rec, id: id, base: String(t.value || '').replace(/\s+$/, ''), fin: '', err: ''};
  rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = function (ev) { if (V.dic !== d || !ev || !ev.results) return; var prov = '';
    for (var i = ev.resultIndex || 0; i < ev.results.length; i++) { var r = ev.results[i], s = r && r[0] ? String(r[0].transcript || '') : ''; if (r && r.isFinal) d.fin += s; else prov += s; }
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(); l27bEcrire(id, brPlein(id, d.base && neuf ? d.base + ' ' + neuf : d.base || neuf, Number(t.getAttribute('maxlength')) || 4000, rec)); };
  rec.onerror = function (ev) { if (V.dic === d) d.err = String((ev && ev.error) || 'erreur'); };
  rec.onend = function () { if (V.dic !== d) return; V.dic = null; garder(); majComptes();
    if (d.err && d.err !== 'no-speech' && d.err !== 'aborted') { V.l27bSans = 1; rendre(true); l27bClavier(id); }   /* refusée ou sans service : la dictée du clavier */
    else l27bMicMaj(); };
  try { rec.start(); } catch (z) { V.dic = null; V.l27bSans = 1; rendre(true); l27bClavier(id); return; }
  l27bMicMaj(); }
/* ===== fin du lot B de la 2.7 ===== */

/* --- les touches --- */
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-a]') : null; if (!el || !B) return; var a = el.dataset.a, i = Number(el.dataset.i), c = el.dataset.c, v = el.dataset.v;
  if (a !== 'effacer' && V.efface === 1) V.efface = 0;
  if (B.m === 'r' && clicR(a, el)) return;   /* 2.5, lot H : la réévaluation rapide */
  if (a === 'ecran') { V.ecran = Number(v) || 1; V.feuille = null; rendre(); }
  else if (a === 'res') { if (!B.T[i] || cotesT(B.T[i]).indexOf(c) < 0) return; var r = S.r[i] = S.r[i] || {}; r[c] = r[c] === v ? '' : v; V.l27bT = B.T[i].u || !l27bNote(i) ? i : null; garder(); rendre(true); var b = document.querySelector('#pr-t-' + i + ' button[data-c="' + c + '"][aria-pressed=true]'); if (b) b.classList.add('pop'); }
  else if (a === 'l27b-rouvrir') { if (B.T[i]) { V.l27bT = i; rendre(true); } }
  else if (a === 'chrono-test') { var cs = B.T[i] ? cotesT(B.T[i]) : [], libre = cs.find(function (k) { return !propre((S.v[i] || {})[k]); }) || cs[0]; if (!libre) return; V.chr.cible = 't' + i + ':' + libre; V.ecran = 2; rendre(); var z = document.getElementById('pr-chrono'); if (z && z.scrollIntoView) z.scrollIntoView({block: 'center'}); }
  else if (a === 'inc') incOuvrir(i);
  else if (a === 'inc-cote') { if (V.inc && cotesA(B.A[V.inc.i]).indexOf(v) >= 0) { V.inc.c = v; rendre(true); } }
  else if (a === 'inc-zero') { if (V.inc && V.inc.g) { V.inc.g0 = V.inc.g; V.inc.ang = 0; rendre(true); } }
  else if (a === 'inc-garder') { var d = V.inc; if (!d || d.ang == null) return; var o = S.a[d.i] = S.a[d.i] || {}; o[d.c] = String(Math.round(d.ang)); o['m' + d.c] = 1; garder(); incFermer(); }
  else if (a === 'inc-fermer') incFermer();
  else if (a === 'chrono') chrono();
  else if (a === 'cible') { V.chr.cible = v; rendre(true); }
  else if (a === 'chrono-oter') { S.c = S.c.filter(function (x, k) { return k !== i; }); garder(); rendre(true); }
  else if (a === 'dicter') l27bDicter(el);   /* 2.7, lot B, ERG-237 */
  else if (a === 'renvoyer') renvoyer();
  else if (a === 'copier') copier();
  else if (a === 'partager') { if (V.code && V.code.code) l35adPartager(V.code.code); }   /* lot AD : un fichier texte */
  else if (a === 'fermer') { V.feuille = null; V.msg = ''; rendre(true); }
  else if (a === 'effacer') effacer();
  else if (a === 'l25j-vue') { V.l25jVue = v === 'dl' ? 'dl' : 'ex'; V.feuille = null; rendre(); }
  else if (a === 'l25j-type') { V.l25jType = v; rendre(true); }
  else if (a === 'l25j-zone' || a === 'l25j-oter') { var C = l25jC(); if (!C || !C.zones.some(function (x) { return x[0] === v; })) return; S.z = S.z || {}; var ty = V.l25jType || C.types[0][0];
    if (a === 'l25j-oter' || S.z[v] === ty) delete S.z[v]; else S.z[v] = ty; garder(); rendre(true); }
});
/* une valeur tapée : gardée sans redessiner (le clavier reste ouvert) */
app.addEventListener('input', function (ev) { var t = ev.target; if (!B || !t || !t.dataset || !t.dataset.s) return; var k = t.dataset.s, i = Number(t.dataset.i), c = t.dataset.c;
  if (k === 'r' && B.m === 'r') { var kr = Number(t.dataset.k), xr = B.R[kr], z = Number(String(t.value).replace(/[−–]/g, '-').replace(',', '.')); if (xr && V.tmp[kr] && cotesR(xr).indexOf(c) >= 0 && String(t.value).trim() !== '' && Number.isFinite(z)) V.tmp[kr][c] = z; else if (xr && xr.y === 'mes' && V.tmp[kr] && cotesR(xr).indexOf(c) >= 0) V.tmp[kr][c] = null; if (xr && xr.y === 'mes') l27bSymMaj(kr); return; }
  if (k === 'rt' && B.m === 'r') { var kt = Number(t.dataset.k); if (B.R[kt] && B.R[kt].y === 'txt') (V.tmp[kt] = V.tmp[kt] || {}).t = String(t.value).slice(0, 200); return; }   /* 2.7, lot B : les mots d'une carte */
  if (k === 'l27b-q') { V.l27bQ = String(t.value).slice(0, 40); var l27bL = document.getElementById('l27b-liste'); if (l27bL) l27bL.innerHTML = l27bListe(); return; }   /* 2.5, lot H : la valeur tapée d'une carte */
  if (k === 'n') S.n = String(t.value).slice(0, 4000);
  else if (k === 'v' && B.T[i] && cotesT(B.T[i]).indexOf(c) >= 0) { (S.v[i] = S.v[i] || {})[c] = propre(t.value); V.l27bT = i; }
  else if (k === 'a' && B.A[i] && cotesA(B.A[i]).indexOf(c) >= 0) { var o = S.a[i] = S.a[i] || {}; o[c] = propre(t.value); if (o['m' + c]) { delete o['m' + c]; var m = t.parentElement && t.parentElement.querySelector('small'); if (m) m.remove(); } }
  else return;
  garder(); majComptes(); });

/* --- l'ouverture --- */
function dire(titre, texte) { app.className = ''; app.innerHTML = '<div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span></div><h1 id="pr-msg">' + esc(titre) + '</h1><p>' + esc(texte) + '</p>'; }
function ouvrir() { var h = location.hash;
  if (typeof Codec !== 'object' || typeof QR !== 'object') { dire('Page incomplète', 'Recharge la page : un de ses fichiers n’est pas arrivé.'); return; }
  if (!h || h === '#') { dire('Le téléphone du praticien', 'Cette page s’ouvre depuis KINÉ, au Mac : dans le dossier, « ⋯ » puis « Sur mon téléphone », et vise le QR code. Elle ne garde rien.'); return; }
  Codec.lireAller(h).then(function (o) { var b = lireBillet(o);
    if (!b) { dire('Ce lien n’est pas un examen', 'Reprends le QR code au Mac : dossier, « ⋯ », « Sur mon téléphone ».'); return; }
    if (Number(o.pv) > VERSION_PRATICIEN) { dire('Cette page doit être mise à jour', 'Le Mac envoie un examen plus récent que cette page : recharge-la, ou redépose le dossier telephone/ de KINÉ.'); return; }
    B = b; V.tmp = {}; V.ouvre = null; V.l27bT = null; V.l27bAj = 0; V.l27bQ = ''; S = relire(); l27bPoser(); V.ecran = 1; V.l25jVue = 'ex'; rendre(); },
  function (z) { dire(z && z.message === 'ancien' ? 'Téléphone trop ancien' : 'Lien illisible', z && z.message === 'ancien' ? 'Ce navigateur ne sait pas ouvrir ce lien : mets le téléphone à jour.' : 'Le lien est abîmé ou incomplet : reprends le QR code au Mac.'); }); }
/* ===== 2.7, lot G5 (RET-839) : « Renvoyer au Mac » copie le code d'office, pendant le toucher (iOS ne laisse écrire le presse-papiers que là) : le code se
   prépare en arrière-plan et le presse-papiers le reçoit dès qu'il est prêt (ClipboardItem avec une promesse) ; sinon, « Copier le code » reste, comme avant.
   Le bouton dit alors « Code copié » : au Mac, ⌘V (presse-papiers partagé). ===== */
function l27g5Copie() { V.msg = 'copie'; V.l27g5 = 1; if (V.feuille === 'retour') rendre(true); }
function l27g5Copier() { var r = V.code; if (!navigator.clipboard) return;
  if (r && r.code) { try { navigator.clipboard.writeText(r.code).then(l27g5Copie, function () {}); } catch (z) { /* « Copier le code » reste */ } return; }
  if (typeof ClipboardItem !== 'function' || !navigator.clipboard.write) return;
  var p = new Promise(function (ok, non) { var n = 0, t = setInterval(function () { var c = V.code; if (c && c.code) { clearInterval(t); ok(new Blob([c.code], {type: 'text/plain'})); } else if ((c && c.err) || ++n > 300 || V.feuille !== 'retour') { clearInterval(t); non(new Error('sans code')); } }, 40); });
  try { navigator.clipboard.write([new ClipboardItem({'text/plain': p})]).then(l27g5Copie, function () {}); } catch (z) { /* « Copier le code » reste */ } }
(function () { var o0 = renvoyer; renvoyer = function () { var r = o0.apply(this, arguments); l27g5Copier(); return r; }; })();
/* ===== fin du lot G5 de la 2.7 ===== */
/* ===== 2.7, lot R3C (l27r3c) : ATH-77 (AME-211), le heel raise de la réévaluation (une ligne « mes ») au métronome à 60 : « Lancer », « Son », le rond
   qui bat même son coupé ; « + 1 » par côté compte une montée dans la case (le kiné peut aussi taper le total). Le protocole de NOR-82 ne change pas ; le
   billet et le retour non plus. Le moteur est L27R2Metro (commun.js) ; sans lui, rien n'est montré. ===== */
function l27r3cHr(x) { return !!(x && x.y === 'mes' && /heel raise/i.test(String(x.n || '')) && window.L27R2Metro && L27R2Metro.lancer); }
(function () { var f0 = l27bCorps; l27bCorps = function (x, k) { var h = f0.apply(this, arguments); if (!l27r3cHr(x) || typeof h !== 'string') return h;
  try { var m = L27R2Metro.etat(), cle = 'l27r3c-r' + k, on = m.on && m.cle === cle, so = L27R2Metro.son(), cs = cotesR(x);
    var met = '<div class="l27r3c-m' + (on ? ' on' : '') + '" data-l27r3c-k="' + cle + '" role="group" aria-label="Métronome, 60 par minute"><span class="l27r3c-b" aria-hidden="true"></span><span class="l27r3c-t"><b>Métronome</b><small>60 par minute · une montée, une descente</small></span>'
      + '<button type="button" class="l27r3c-go" data-l27r3c="go" data-k="' + k + '" aria-pressed="' + on + '">' + (on ? 'Arrêter' : 'Lancer') + '</button><button type="button" class="l27r3c-so" data-l27r3c="son" role="switch" aria-checked="' + so + '" aria-label="Son du métronome">' + (so ? 'Son' : 'Son coupé') + '</button></div>'
      + '<div class="l27r3c-pl">' + cs.map(function (c) { return '<button type="button" data-l27r3c="plus" data-k="' + k + '" data-c="' + c + '" aria-label="' + esc(x.n + (cs.length > 1 ? ' ' + c.toUpperCase() : '') + ' : une montée de plus') + '">+ 1' + (cs.length > 1 ? ' <em>' + c.toUpperCase() + '</em>' : '') + '</button>'; }).join('') + '</div>';
    var i = h.indexOf('<div class="rinc">'); return i < 0 ? met + h : h.slice(0, i) + met + h.slice(i); } catch (z) { return h; } }; })();
function l27r3cMaj() { var m = L27R2Metro.etat(), so = L27R2Metro.son();
  [].forEach.call(document.querySelectorAll('.l27r3c-m'), function (r) { var on = m.on && m.cle === r.dataset.l27r3cK, g = r.querySelector('.l27r3c-go'), s = r.querySelector('.l27r3c-so');
    r.classList.toggle('on', on); if (g) { g.textContent = on ? 'Arrêter' : 'Lancer'; g.setAttribute('aria-pressed', String(on)); } if (s) { s.textContent = so ? 'Son' : 'Son coupé'; s.setAttribute('aria-checked', String(so)); }
    if (!on) { var b = r.querySelector('.l27r3c-b'); if (b) b.classList.remove('t'); } }); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l27r3c]') : null; if (!el || !B || !window.L27R2Metro) return; var a = el.dataset.l27r3c, k = Number(el.dataset.k);
  if (a === 'go') { var cle = 'l27r3c-r' + k, m = L27R2Metro.etat(); if (m.on && m.cle === cle) L27R2Metro.arreter(); else { L27R2Metro.lancer(cle, 60, {son: L27R2Metro.son()}); if (typeof eveil === 'function') eveil(); } l27r3cMaj(); }
  else if (a === 'son') { L27R2Metro.son(!L27R2Metro.son()); l27r3cMaj(); }
  else if (a === 'plus') { var t = V.tmp[k], c = el.dataset.c; if (!t || !B.R || !B.R[k]) return; t[c] = (t[c] == null || !isFinite(t[c]) ? 0 : Math.round(Number(t[c]))) + 1; var o = document.getElementById('pr-r-' + k + '-' + c); if (o) { o.value = l27bNf(t[c]); o.classList.remove('l27b-manque'); } l27bSymMaj(k); } });
if (window.L27R2Metro) L27R2Metro.ecouter(function (n) { var m = L27R2Metro.etat(), r = n >= 0 && m.on ? document.querySelector('.l27r3c-m[data-l27r3c-k="' + m.cle + '"]') : null, b = r && r.querySelector('.l27r3c-b'); if (n < 0) { l27r3cMaj(); return; } if (!b) return; b.classList.add('t'); setTimeout(function () { b.classList.remove('t'); }, 140); });
/* le métronome s'arrête quand sa ligne n'est plus à l'écran (notée, repliée, autre écran) */
(function () { var r0 = rendreR; rendreR = function () { var r = r0.apply(this, arguments); try { var m = L27R2Metro.etat(); if (m.on && /^l27r3c-r/.test(m.cle) && !document.querySelector('.l27r3c-m[data-l27r3c-k="' + m.cle + '"]')) L27R2Metro.arreter(); } catch (z) {} return r; }; })();
/* ===== fin du lot R3C de la 2.7 ===== */
/* ===== 2.8, lot T (l28t), praticien version 4 : RET-847, la séance du jour créée ici, au gymnase. Le billet (m « s », pv 4) porte, sous initiales :
   C, les exercices du patient (chacun tel que la page du patient le lira : n, d, s, r, kg, u, p, f, c, co, cq, inc, incr), X0 (ceux de la séance préparée
   du jour, cochés d'office) et g (ce que le lien du patient emporte : e, lv, cab, mel, go, at). Le praticien choisit les exercices et leur dose ; « Envoyer
   au patient » fait le lien de la page du patient (index.html, à côté de celle-ci), avec un envoi et une clé tirés ici (g.id, g.k), à envoyer par Mail ou
   à montrer en QR code ; « Renvoyer au Mac » rend {m:'s', X:[[c, s, r, kg]], g:{id, k}} : rangée, elle devient la séance préparée du jour, et l'envoi du
   patient est créé au Mac, pour que son retour s'y range. Rien ne passe par un serveur. ===== */
VERSION_PRATICIEN = 4;
var L28T_ABC = 'abcdefghjkmnpqrstuvwxyz23456789', L28T_MAX = 40;
function l28tLireS(o, b) { b.m = 's'; b.C = []; b.X0 = []; b.g = null;
  (Array.isArray(o.C) ? o.C : []).slice(0, L28T_MAX).forEach(function (x) { if (!x || typeof x !== 'object' || !txt(x.n, 300)) { b.C.push(null); return; } var y = {n: txt(x.n, 300), s: Math.max(1, Math.min(12, Math.round(Number(x.s)) || 3))};
    var r = Number(x.r), kg = Number(x.kg); if (Number.isFinite(r) && r >= 0 && r <= 9999) y.r = r; if (Number.isFinite(kg) && kg > 0 && kg <= 999) y.kg = kg; if (x.u === 's') y.u = 's';
    ['p', 'f'].forEach(function (k) { if (typeof x[k] === 'string' && /^[a-z0-9-]{1,120}$/.test(x[k])) y[k] = x[k]; }); if (txt(x.c, 300)) y.c = txt(x.c, 300);
    if (x.co === 1 || x.co === 'G' || x.co === 'D') y.co = x.co; else if (x.cq === 1) y.cq = 1;
    if (x.incr === 1) y.incr = 1; if (Number.isInteger(x.inc) && Math.abs(x.inc) <= 90) y.inc = x.inc; b.C.push(y); });
  (Array.isArray(o.X0) ? o.X0 : []).forEach(function (i) { if (Number.isInteger(i) && b.C[i] && b.X0.indexOf(i) < 0) b.X0.push(i); });
  var g = o.g && typeof o.g === 'object' ? o.g : {}; b.g = {e: /^[A-Za-z0-9-]{0,40}$/.test(String(g.e || '')) ? String(g.e || '') : '', lv: Number.isInteger(g.lv) && g.lv >= 1 && g.lv <= 99 ? g.lv : 6, cab: txt(g.cab, 200), mel: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(g.mel || '')) ? String(g.mel) : '',
    tel: /^[1-9]\d{9,14}$/.test(String(g.tel || '')) ? String(g.tel) : '',   /* 3.6.2, lot WA : le numéro WhatsApp du cabinet, pour le lien du patient */
    go: (Array.isArray(g.go) ? g.go : []).slice(0, 8).map(function (z) { return txt(z, 80); }).filter(Boolean), at: g.at === 1 ? 1 : 0};
  return b.C.some(Boolean) ? b : null; }
lireBillet = (function (f) { return function (o) { var b = f.apply(this, arguments); if (!b || !o || o.m !== 's') return b; return l28tLireS(o, b); }; })(lireBillet);
/* la saisie : x (les exercices choisis, dans l'ordre : {c, s, r, kg}), g (l'envoi du patient, tiré une fois) */
function l28tId() { var s = '', u = Codec.alea(8); for (var i = 0; i < 8; i++) s += L28T_ABC[u[i] % L28T_ABC.length]; return s; }
function l28tVide() { return {x: B.X0.map(function (c) { var y = B.C[c]; return {c: c, s: y.s, r: y.r != null ? y.r : null, kg: y.kg != null ? y.kg : null}; }), g: {id: l28tId(), k: Codec.b64u(Codec.alea(16))}}; }
relire = (function (f) { return function () { if (!B || B.m !== 's') return f.apply(this, arguments);
  try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === B.id && o.s && Array.isArray(o.s.x) && o.s.g && /^[a-z0-9]{8}$/.test(o.s.g.id) && /^[A-Za-z0-9_-]{16,64}$/.test(o.s.g.k)) {
    var x = o.s.x.filter(function (y) { return y && Number.isInteger(y.c) && B.C[y.c]; }).slice(0, L28T_MAX).map(function (y) { var n = function (v, a, b2) { if (v == null) return null; v = Number(v); return !Number.isFinite(v) || v < a || v > b2 ? null : v; };
      return {c: y.c, s: Math.max(1, Math.min(12, Math.round(Number(y.s)) || 1)), r: n(y.r, 0, 9999), kg: n(y.kg, 0, 999)}; }); return {x: x, g: o.s.g}; } } catch (z) { /* rien de gardé */ }
  return l28tVide(); }; })(relire);
var l28tNf = function (v) { return String(Math.round(v * 100) / 100).replace('.', ','); };
function l28tDose(y, c) { return y.s + ' × ' + (y.r != null ? l28tNf(y.r) : '…') + (c.u === 's' ? ' s' : '') + (y.kg ? ' · ' + l28tNf(y.kg) + ' kg' : ''); }
/* l'écran : la séance (chaque exercice, ses séries, ses répétitions ou secondes, sa charge, « Retirer »), « + Ajouter un exercice », la barre du bas */
function l28tCase(k, cle, lab, v, unite) { return '<label class="l28t-c"><span>' + lab + '</span><span class="l28t-stp"><button data-l28t="pas" data-k="' + k + '" data-c="' + cle + '" data-v="-1" aria-label="' + lab + ' : moins">−</button><input type="text" inputmode="decimal" data-l28t-in="' + cle + '" data-k="' + k + '" value="' + esc(v == null ? '' : l28tNf(v)) + '" aria-label="' + lab + (unite ? ' (' + unite + ')' : '') + '"><button data-l28t="pas" data-k="' + k + '" data-c="' + cle + '" data-v="1" aria-label="' + lab + ' : plus">+</button></span></label>'; }
function l28tListe() { var q = l27bPlat(V.l28tQ || '').trim(), pris = S.x.map(function (y) { return y.c; }), l = [];
  B.C.forEach(function (c, i) { if (c && pris.indexOf(i) < 0 && (!q || l27bPlat(c.n).indexOf(q) >= 0)) l.push(i); });
  if (!l.length) return '<p class="petit" id="l28t-rien">' + (q ? 'Rien à ce nom parmi les exercices du patient : ajoute-le au Mac.' : 'Tous les exercices du patient sont déjà dans la séance.') + '</p>';
  return l.map(function (i) { var c = B.C[i]; return '<button class="l27b-c" data-l28t="ajouter" data-c="' + i + '"><span><b>' + esc(c.n) + '</b><small>' + esc(l28tDose({s: c.s, r: c.r, kg: c.kg}, c)) + '</small></span><i aria-hidden="true">+</i></button>'; }).join(''); }
function l28tEcran() { var h = '<h1 id="l28t-titre">La séance du jour</h1>';
  if (!S.x.length) h += '<p class="petit" id="l28t-vide">Aucun exercice : ajoute-les ci-dessous.</p>';
  h += '<div id="l28t-liste">' + S.x.map(function (y, k) { var c = B.C[y.c];
    return '<div class="carte l28t-ex" id="l28t-ex-' + k + '"><div class="l28t-exh"><b>' + (k + 1) + '. ' + esc(c.n) + '</b><button class="l28t-oter" data-l28t="oter" data-k="' + k + '" aria-label="Retirer ' + esc(c.n) + '">Retirer</button></div>'
      + (c.c ? '<p class="petit l28t-cs">' + esc(c.c) + '</p>' : '') + '<div class="l28t-dz">' + l28tCase(k, 's', 'Séries', y.s, '') + l28tCase(k, 'r', c.u === 's' ? 'Secondes' : 'Répétitions', y.r, c.u === 's' ? 's' : '') + l28tCase(k, 'kg', 'Charge', y.kg, 'kg') + '</div>'
      + '<p class="petit l28t-d" id="l28t-d-' + k + '">' + esc(l28tDose(y, c)) + '</p></div>'; }).join('') + '</div>';
  h += '<button class="btn sec" id="l28t-plus" data-l28t="plus" aria-expanded="' + !!V.l28tAj + '">+ Ajouter un exercice</button>';
  if (V.l28tAj) h += '<div class="carte l28t-aj" id="l28t-aj"><input type="search" id="l28t-q" data-l28t-q="1" value="' + esc(V.l28tQ || '') + '" placeholder="Chercher un exercice du patient" aria-label="Chercher un exercice du patient"><div id="l28t-choix">' + l28tListe() + '</div></div>';
  return h; }
function l28tPied() { var n = S.x.length;
  return '<footer class="rpied l28t-pied" id="l28t-pied"><p><b id="l28t-n">' + pl(n, 'exercice') + '</b><span>Au patient, puis au Mac</span></p><button class="btn sec" id="l28t-patient" data-l28t="patient"' + (n ? '' : ' disabled') + '>Au patient</button><button class="btn" id="pr-renvoyer" data-a="renvoyer"' + (n ? '' : ' disabled') + '>Renvoyer au Mac</button></footer>'; }
/* « Au patient » : le lien de la page du patient, par Mail (l'adresse se choisit dans Mail : le lien n'en porte aucune) ou en QR code à lui montrer */
function l28tCorps() { return {nom: 'Votre séance d’aujourd’hui', lv: B.g.lv, d: auj(), ex: S.x.map(function (y) { var c = B.C[y.c], o = {n: c.n, d: l28tDose(y, c), s: y.s};
    if (y.r != null) o.r = y.r; if (y.kg) o.kg = y.kg; ['u', 'p', 'f', 'c', 'co', 'cq', 'inc', 'incr'].forEach(function (k) { if (c[k] != null) o[k] = c[k]; }); o.rp = 30; return o; })}; }
function l28tAdresse() { return location.href.split('#')[0].replace(/praticien\.html(\?.*)?$/, 'index.html'); }
function l28tLien() { var g = B.g, o = {v: 1, id: S.g.id, k: S.g.k, e: g.e, z: 1}; if (g.cab) o.cab = g.cab; if (g.mel) o.mel = g.mel; if (g.tel) o.tel = g.tel; o.t = 'g'; var c = l28tCorps(); Object.keys(c).forEach(function (k) { o[k] = c[k]; });
  if (g.go.length) o.go = g.go; if (g.at) o.at = 1; return Codec.aller(o).then(function (f) { return l28tAdresse() + '#' + f; }); }
function l28tFeuille() { var p = V.l28tP; if (!p) return '<p class="gros">Préparation du lien…</p>'; if (p.err) return '<p class="err" id="l28t-err">' + esc(p.err) + '</p>';
  var sujet = 'Votre séance d’aujourd’hui', corps = 'Bonjour,\r\n\r\nVoici votre séance d’aujourd’hui : ouvrez ce lien sur votre téléphone, cochez chaque série, puis renvoyez-la.\r\n\r\n' + p.url + '\r\n';
  return '<div class="l26e1-ft"><button class="l26e1-ret" data-a="fermer" aria-label="Retour">' + L26E1_CHEV + '</button><h1>Au patient</h1></div>'
    + '<a class="btn" id="l28t-mail" href="mailto:?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps) + '">Par Mail</a>'
    + '<p class="petit">Mail s’ouvre sans adresse : choisis celle du patient. Le lien ne porte ni son nom ni ses initiales.</p>'
    + (p.qr ? '<h2 id="l28t-qr-t">Ou à lui montrer</h2><div class="qr" id="l28t-qr">' + p.qr + '</div>' : '<p class="petit" id="l28t-qr-long">Trop long pour un QR code : envoie-le par Mail.</p>')
    + '<button class="btn sec" id="l28t-copier" data-l28t="copier">' + (V.l28tCopie ? COCHE + 'Lien copié' : 'Copier le lien') + '</button>'
    + '<p class="petit" id="l28t-ensuite"><b>Ensuite</b> : « Renvoyer au Mac ». Tant que le Mac n’a pas rangé cette séance, le retour du patient ne s’y range pas.</p>'; }
function l28tPatient() { V.feuille = 'l28t'; V.l28tP = null; V.l28tCopie = 0; l28tRendre(true);
  try { l28tLien().then(function (u) { var qr = null; try { qr = QR.svg(u, u.length > 500 ? 'L' : 'M', 'role="img" aria-label="QR code à montrer au patient"').svg; } catch (z) { qr = null; } V.l28tP = {url: u, qr: qr}; if (V.feuille === 'l28t') l28tRendre(true); },
    function () { V.l28tP = {err: 'Le lien n’a pas pu être préparé sur ce téléphone.'}; if (V.feuille === 'l28t') l28tRendre(true); }); }
  catch (z) { V.l28tP = {err: 'Le lien n’a pas pu être préparé sur ce téléphone.'}; l28tRendre(true); } }
function l28tRendre(garde) { var y = window.scrollY, f = V.feuille === 'retour' ? feuilleRetour() : V.feuille === 'l28t' ? l28tFeuille() : '';
  if (V.feuille === 'retour') f = f.replace(encodeURIComponent('Retour KINÉ · examen'), encodeURIComponent('Retour KINÉ · séance'));
  app.className = 'rmode l28t-m'; app.innerHTML = tete() + '<p class="petit" id="pr-sous">' + esc([B.bl, B.rg, B.h ? 'reçu du Mac à ' + B.h.replace(':', ' h ') : ''].filter(Boolean).join(' · ')) + '</p>'
    + '<section id="pr-ecran" data-ecran="s">' + l28tEcran() + '</section>' + l28tPied()
    + (f ? '<div class="voile" data-a="fermer"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : '');
  if (garde) window.scrollTo(0, y); else window.scrollTo(0, 0); }
rendre = (function (f) { return function (garde) { if (B && B.m === 's') { l28tRendre(garde); return; } return f.apply(this, arguments); }; })(rendre);
objetRetour = (function (f) { return function () { if (!B || B.m !== 's') return f.apply(this, arguments);
  return {e: B.e, t: 'x', pv: VERSION_PRATICIEN, m: 's', d: auj(), h: Date.now(), X: S.x.map(function (y) { return [y.c, y.s, y.r == null ? null : y.r, y.kg == null ? null : y.kg]; }), g: {id: S.g.id, k: S.g.k}}; }; })(objetRetour);
var L28T_PAS = {s: [1, 1, 12], r: [1, 0, 9999], kg: [2.5, 0, 999]};
function l28tPas(y, c, cle, v) { var p = L28T_PAS[cle], pas = cle === 'r' && c.u === 's' ? 5 : p[0], a = y[cle] == null ? (cle === 'kg' ? 0 : cle === 's' ? 1 : 0) : y[cle];
  var n = Math.round((a + v * pas) * 100) / 100; n = Math.max(p[1], Math.min(p[2], n)); y[cle] = cle === 'kg' && n === 0 ? null : n; }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l28t]') : null; if (!el || !B || B.m !== 's') return; var a = el.dataset.l28t, k = Number(el.dataset.k), y = S.x[k];
  if (a === 'pas') { if (!y) return; l28tPas(y, B.C[y.c], el.dataset.c, Number(el.dataset.v)); garder(); l28tRendre(true); }
  else if (a === 'oter') { if (!y) return; S.x.splice(k, 1); garder(); l28tRendre(true); }
  else if (a === 'plus') { V.l28tAj = V.l28tAj ? 0 : 1; V.l28tQ = ''; l28tRendre(true); if (V.l28tAj) { var q = document.getElementById('l28t-aj'); if (q && q.scrollIntoView) q.scrollIntoView({block: 'start'}); } }
  else if (a === 'ajouter') { var c = Number(el.dataset.c), C = B.C[c]; if (!C || S.x.some(function (z) { return z.c === c; }) || S.x.length >= L28T_MAX) return; S.x.push({c: c, s: C.s, r: C.r != null ? C.r : null, kg: C.kg != null ? C.kg : null}); V.l28tAj = 0; V.l28tQ = ''; garder(); l28tRendre(true); }
  else if (a === 'patient') { if (S.x.length) l28tPatient(); }
  else if (a === 'copier') { var p = V.l28tP; if (!p || !p.url) return; var fait = function () { V.l28tCopie = 1; l28tRendre(true); }; try { navigator.clipboard.writeText(p.url).then(fait, function () {}); } catch (z) { /* le lien reste dans le Mail */ } } });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !B || B.m !== 's' || !t.dataset) return;
  if (t.dataset.l28tQ) { V.l28tQ = String(t.value).slice(0, 40); var l = document.getElementById('l28t-choix'); if (l) l.innerHTML = l28tListe(); return; }
  var cle = t.dataset.l28tIn, y = S.x[Number(t.dataset.k)]; if (!cle || !y || !L28T_PAS[cle]) return; var s = String(t.value).trim().replace(',', '.'), n = Number(s), p = L28T_PAS[cle];
  if (s === '') y[cle] = cle === 's' ? y.s : null; else if (Number.isFinite(n) && n >= p[1] && n <= p[2]) y[cle] = cle === 's' ? Math.max(1, Math.round(n)) : Math.round(n * 100) / 100; else return;
  if (cle === 'kg' && y.kg === 0) y.kg = null; garder(); var d = document.getElementById('l28t-d-' + t.dataset.k); if (d) d.textContent = l28tDose(y, B.C[y.c]);
  var b = document.getElementById('l28t-n'); if (b) b.textContent = pl(S.x.length, 'exercice'); });
/* ===== fin du lot T de la 2.8 (praticien) ===== */
window.addEventListener('hashchange', function () { if (V.efface !== 2 || location.hash.length > 1) { V.efface = 0; ouvrir(); } });
try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (z) { /* sans copie hors connexion */ }
/* ===== 3.0, lot T (l30t) : le praticien au téléphone. V-16 un seul écran qui défile (Tests, puis Amplitudes et chrono, puis Note), un seul compteur
   (celui de la barre du bas), une seule phrase d'aide ; V-17 le test au dessin de « À faire » (G et D sur deux rangées, le sens écrit sur les touches) ;
   V-18 « Effacer de ce téléphone » dans le menu ⋯ du bandeau, et proposé après l'envoi (la feuille « Renvoyer au Mac ») ; le tutoiement (audit, page 1,
   point 17). La tablette (colonnes, schéma) et la réévaluation rapide ne changent pas. Rien ne change dans le billet ni dans le retour. ===== */
function l30tUnEcran() { return !!B && B.m !== 'r' && B.m !== 's' && l25jClasse() === 'tel' && V.l25jVue !== 'dl'; }
function l30tRpm(x, i) { var r = S.r[i] || {}, cs = cotesT(x);
  return cs.map(function (c) { var lib = function (v) { return esc(x.n + (libCote(c) ? ', ' + libCote(c) : '') + ' : ' + (v === 'pos' ? 'positif' : 'négatif')); };
    return '<div class="rpm' + (cs.length > 1 ? ' cote' : '') + ' l30t-rpm">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + '<button class="p" data-a="res" data-i="' + i + '" data-c="' + c + '" data-v="pos" aria-pressed="' + (r[c] === 'pos') + '" aria-label="' + lib('pos') + '">+<small>positif, douleur connue</small></button><button class="m" data-a="res" data-i="' + i + '" data-c="' + c + '" data-v="neg" aria-pressed="' + (r[c] === 'neg') + '" aria-label="' + lib('neg') + '">−<small>négatif</small></button></div>'; }).join(''); }
(function () { var l0 = ligneTest; ligneTest = function (x, i) { var h = l0.apply(this, arguments); if (!l30tUnEcran() || h.indexOf('<div class="tl">') < 0) return h;
  return h.replace(/<div class="tl">[\s\S]*?<\/div>/, '<div class="tl l30t-tl"><span class="tn">' + esc(x.n) + '</span></div>' + l30tRpm(x, i)); }; })();
(function () { var r0 = rendre; rendre = function (garde) { r0.apply(this, arguments); try { l30tPoser(garde); } catch (e) {} }; })();
function l30tPoser(garde) { if (!B) return; var q = function (s) { return app.querySelector(s); }, qa = function (s) { return [].slice.call(app.querySelectorAll(s)); };
  var hp = q('.hp'); if (hp && !q('#l30t-pts') && B.m !== 'r') { hp.insertAdjacentHTML('beforeend', '<button class="l30t-pts" id="l30t-pts" data-l30t="menu" aria-label="Plus" aria-haspopup="true" aria-expanded="' + !!V.l30tMenu + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>');
    if (V.l30tMenu) hp.insertAdjacentHTML('afterend', '<div class="l30t-menu" id="l30t-menu" role="menu"><button class="l30t-rouge" data-a="effacer" role="menuitem">' + (V.efface ? 'Toucher encore pour tout effacer' : 'Effacer de ' + l25jIci()) + '</button></div>'); }
  var ef = q('#pr-ecran #pr-effacer'); if (ef && B.m !== 'r') ef.classList.add('l30t-cache');   /* V-18 : plus sous la note (caché, ses repères gardés) ; la réévaluation rapide garde le sien */
  if (!l30tUnEcran() || V.feuille === 'inc') return;
  var sec = q('#pr-ecran'); if (!sec) return; var y = window.scrollY;
  if (sec.dataset.ecran !== 'tout') { sec.dataset.ecran = 'tout'; sec.innerHTML = ecranTests() + ecranAmpl().replace('<h1>Amplitudes</h1>', '<h2 class="l30t-h" id="l30t-ampl">Amplitudes</h2>') + ecranNote().replace('<h1>Note</h1>', '<h2 class="l30t-h" id="l30t-note">Note</h2>'); }
  var on = q('.onglets'); if (on) on.remove();
  qa('#pr-ecran [data-a=ecran]').forEach(function (x) { x.remove(); });
  ['#pr-compte', '#pr-ecran .rien', '#l27b-chr-l', '#pr-rec', '#pr-ecran #pr-effacer'].forEach(function (s) { qa(s).forEach(function (x) { if (s === '#pr-rec' && x.previousElementSibling && x.previousElementSibling.tagName === 'H2') x.previousElementSibling.classList.add('l30t-cache'); x.classList.add('l30t-cache'); }); });   /* cachés, leurs repères gardés */
  var dl = q('#l27b-dic-l'); if (dl) dl.classList.add('l30t-cache');
  var p2 = q('#l26e1-pied p span'); if (p2) p2.classList.add('l30t-cache');
  if (garde) window.scrollTo(0, y); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l30t]') : null; if (el && el.dataset.l30t === 'menu') { V.l30tMenu = !V.l30tMenu; rendre(true); return; }
  if (V.l30tMenu && !(ev.target.closest && (ev.target.closest('#l30t-menu') || ev.target.closest('#l30t-pts')))) { V.l30tMenu = false; var m = document.getElementById('l30t-menu'); if (m) m.remove(); } }, true);
/* ===== fin du lot T de la 3.0 (praticien) ===== */
/* ===== 3.3, lot T (l33t), praticien version 5 : le recueil par type de test (AME-330, 331, 335, 336, 342, 343, 344, 348, 349) ; la journée sur le téléphone
   (AME-345, J4 à J9). Le contrat des clés : KINE-code/chantier-3-3/CONTRAT-33.md, § 10 et 11.
   Le billet : une ligne de la réévaluation rapide (R, X) peut porter rc (« lax », « app », « sd », « saut »), qg et qn (la carte commune du KOOS), gj (« Garder
   la mesure d'avant ») ; une amplitude (clé « ampl:… » ou tt « a ») reçoit la douleur, un questionnaire (clé « score:… » ou tt « s ») ses trois boutons. À
   l'examen du bilan, un test T[i] peut porter rc ; toute amplitude reçoit la douleur. Le retour : un élément x de plus, au bout de la ligne (R : [i, v, x],
   X : [j, v, x], T : [i, res, val, x], A : [i, v, m, x]) ; v est null quand seul x est noté. Une page d'avant ignore ces clés ; un Mac d'avant ignore x.
   La saisie de chaque envoi est gardée sous sa clé (« kine-praticien:<envoi> ») : un brouillon par envoi. ===== */
VERSION_PRATICIEN = 5;
var L33T_RC = ['lax', 'app', 'sd', 'saut'];
var L33T_ARRET = [['dur', 'Arrêt dur'], ['mou', 'Arrêt mou']];
var L33T_APPUI = [['stable', 'Stable'], ['compense', 'Compense'], ['tientpas', 'Ne tient pas']];
var L33T_CONF = [['oui', 'Confiant'], ['non', 'Pas confiant']];
var L33T_SD = [['controle', 'Contrôlé'], ['peu', 'Compense un peu'], ['non', 'Ne contrôle pas']];
var L33T_SD_P = [['genou', 'Genou en dedans'], ['bassin', 'Bassin'], ['tronc', 'Tronc'], ['force', 'Manque de force'], ['douleur', 'Douleur']];
var L33T_OU = [['devant', 'Devant'], ['derriere', 'Derrière'], ['dedans', 'Dedans'], ['dehors', 'Dehors']];
var L33T_CH = {lax: 'a', app: 'eq', sd: 'q'};
var l33tLib = function (L, v) { var q = L.filter(function (z) { return z[0] === v; })[0]; return q ? q[1] : ''; };
var l33tNb = function (s) { var n = Number(String(s == null ? '' : s).trim().replace(',', '.')); return String(s == null ? '' : s).trim() !== '' && Number.isFinite(n) && n >= 1 && n <= 400 ? Math.round(n * 10) / 10 : null; };
var l33tDate = function (s) { return /^\d{4}-\d\d-\d\d$/.test(String(s || '')) ? String(s) : ''; };
var l33tJ7 = function () { var d = new Date(); d.setDate(d.getDate() + 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
var l33tDfr = function (s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s || '')); return m ? m[3] + '/' + m[2] : ''; };
function l33tSx() { if (!S) return {}; if (!S.x33 || typeof S.x33 !== 'object') S.x33 = {}; return S.x33; }
function l33tSa() { if (!S) return {}; if (!S.x33a || typeof S.x33a !== 'object') S.x33a = {}; return S.x33a; }
/* les côtés d'une ligne : ceux du test (G, D, A ou N) */
function l33tCotes(x) { return B && B.m === 'r' ? cotesR(x) : cotesT(x); }
/* le côté atteint, lu dans la région du billet (« genou D ») : AME-331 */
function l33tAtteint() { var m = /\s([GD])$/.exec(String(B && B.rg || '')); return m ? m[1] : ''; }

/* --- lire le billet --- */
(function () { var f0 = l27bLigne; l27bLigne = function (x, i) { var l = f0.apply(this, arguments); if (!l || !x) return l;
  try { var k = String(x.k || ''), ty = /^ampl:/.test(k) || x.tt === 'a' ? 'ampl' : /^score:/.test(k) || x.tt === 's' ? 'quest' : '';
    if (l.y === 'pm' && L33T_RC.indexOf(x.rc) >= 0) l.rc = x.rc; else if (ty === 'ampl' && l.y === 'num') l.rc = 'ampl'; else if (ty === 'quest' && l.y === 'pat') l.rc = 'quest';
    if (l.rc === 'quest' && typeof x.qg === 'string' && /^[A-Za-z0-9 ._-]{1,40}$/.test(x.qg)) { l.qg = x.qg; l.qn = txt(x.qn, 40) || x.qg; }
    if (x.gj === 1 && l.d) l.gj = 1; } catch (z) { /* la ligne d'avant */ }
  return l; }; })();
lireBillet = (function (f) { return function (o) { var b = f.apply(this, arguments); if (!b || !o || b.m) return b;
  try { var l = (Array.isArray(o.T) ? o.T : []).slice(0, MAX_T).filter(function (x) { return x && typeof x === 'object' && txt(x.n); }); b.T.forEach(function (x, i) { if (l[i] && L33T_RC.indexOf(l[i].rc) >= 0) x.rc = l[i].rc; }); } catch (z) { /* le billet d'avant */ }
  return b; }; })(lireBillet);
(function () { var f0 = relire; relire = function () { var s = f0.apply(this, arguments); try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && o && B && o.id === B.id && o.s) { if (o.s.x33 && typeof o.s.x33 === 'object') s.x33 = o.s.x33; if (o.s.x33a && typeof o.s.x33a === 'object') s.x33a = o.s.x33a; } } catch (z) { /* rien de gardé */ } return s; }; })();

/* --- ce qui est noté : fait, le texte, l'élément x du retour --- */
function l33tFait(rc, cs, o) { if (!o) return false;
  if (rc === 'saut') return o.g != null && o.d != null;
  if (L33T_CH[rc]) return cs.every(function (c) { return !!(o[c] && o[c][L33T_CH[rc]]); });
  return false; }
function l33tNCotes(rc, cs, o) { if (!o) return 0; if (rc === 'saut') return (o.g != null ? 1 : 0) + (o.d != null ? 1 : 0); return cs.filter(function (c) { return !!(o[c] && o[c][L33T_CH[rc]]); }).length; }
function l33tCoteTxt(rc, s) { if (!s) return '';
  if (rc === 'lax') return l33tLib(L33T_ARRET, s.a).toLowerCase();
  if (rc === 'app') return [l33tLib(L33T_APPUI, s.eq), l33tLib(L33T_CONF, s.conf).toLowerCase()].filter(Boolean).join(', ');
  var p = (Array.isArray(s.p) ? s.p : []).map(function (v) { return l33tLib(L33T_SD_P, v).toLowerCase(); }).filter(Boolean);
  return [l33tLib(L33T_SD, s.q), p.join(', ')].filter(Boolean).join(' · '); }
function l33tTexte(rc, cs, o) { if (!o) return '';
  if (rc === 'saut') return ['g', 'd'].filter(function (c) { return o[c] != null; }).map(function (c) { return c.toUpperCase() + ' ' + nf1(o[c]); }).join(' · ') + ' cm';
  return cs.filter(function (c) { return o[c]; }).map(function (c) { return (cs.length > 1 ? c + ' ' : '') + l33tCoteTxt(rc, o[c]); }).join(' · '); }
function l33tDlTxt(d) { if (!d || !d.dl) return ''; var ou = (Array.isArray(d.ou) ? d.ou : []).map(function (v) { return l33tLib(L33T_OU, v).toLowerCase(); }).filter(Boolean); return 'douleur' + (ou.length ? ' ' + ou.join(', ') : ''); }
/* l'élément x d'une ligne (contrat § 10) */
function l33tX(rc, cs, o) { if (!o || typeof o !== 'object') return null; var x = {};
  if (L33T_CH[rc]) cs.forEach(function (c) { var s = o[c], y = {}; if (!s) return; Object.keys(s).forEach(function (f) { if (f === 'p') { if (Array.isArray(s.p) && s.p.length) y.p = s.p.slice(0, 5); } else if (s[f]) y[f] = s[f]; }); if (Object.keys(y).length) x[c] = y; });
  else if (rc === 'saut') { if (o.g != null) x.g = o.g; if (o.d != null) x.d = o.d; }
  else if (rc === 'ampl') { if (o.dl) { x.dl = 1; if (Array.isArray(o.ou) && o.ou.length) x.ou = o.ou.slice(0, 4); } }
  else if (rc === 'quest') { if (o.q === 'pas') x.q = 'pas'; else if (o.q === 'date' && l33tDate(o.d)) { x.q = 'date'; x.d = o.d; } }
  if (o.ga) x.ga = 1;
  return Object.keys(x).length ? x : null; }

/* --- les touches du recueil (communes à l'examen et à la réévaluation rapide) --- */
function l33tLigne(f, L, k, c, cs, s, nom, em) { return '<div class="rpm l33t-r' + L.length + (cs.length > 1 ? ' l33t-c' : '') + '">' + (cs.length > 1 ? '<em>' + (em ? c : '') + '</em>' : '')
  + L.map(function (q) { return '<button type="button" data-l33t="r" data-k="' + k + '" data-c="' + c + '" data-f="' + f + '" data-v="' + q[0] + '" aria-pressed="' + (s[f] === q[0]) + '" aria-label="' + esc(nom + (cs.length > 1 ? ', ' + libCote(c) : '') + ' : ' + q[1]) + '">' + esc(q[1]) + '</button>'; }).join('') + '</div>'; }
function l33tRecueilH(rc, k, cs, o, nom) { o = o || {};
  if (rc === 'saut') return '<div class="l33t-saut">' + ['g', 'd'].map(function (c) { return '<label class="l33t-cm"><em>' + c.toUpperCase() + '</em><input class="nb" inputmode="decimal" data-l33t-in="s" data-k="' + k + '" data-c="' + c + '" value="' + (o[c] != null ? esc(nf1(o[c])) : '') + '" aria-label="' + esc(nom + ', ' + libCote(c) + ', en cm') + '"><i>cm</i></label>'; }).join('') + '</div>';
  return cs.map(function (c) { var s = o[c] || {};
    if (rc === 'lax') return l33tLigne('a', L33T_ARRET, k, c, cs, s, nom, 1);
    if (rc === 'app') return '<div class="l33t-cote">' + l33tLigne('eq', L33T_APPUI, k, c, cs, s, nom, 1) + l33tLigne('conf', L33T_CONF, k, c, cs, s, nom, 0) + '</div>';
    var p = Array.isArray(s.p) ? s.p : [];
    return '<div class="l33t-cote">' + l33tLigne('q', L33T_SD, k, c, cs, s, nom, 1) + '<div class="cibles l33t-p">' + L33T_SD_P.map(function (q) { return '<button type="button" data-l33t="p" data-k="' + k + '" data-c="' + c + '" data-v="' + q[0] + '" aria-pressed="' + (p.indexOf(q[0]) >= 0) + '" aria-label="' + esc(nom + (cs.length > 1 ? ', ' + libCote(c) : '') + ' : ' + q[1]) + '">' + esc(q[1]) + '</button>'; }).join('') + '</div></div>'; }).join(''); }
function l33tDouleurH(k, d, nom) { d = d || {}; var ou = Array.isArray(d.ou) ? d.ou : [];
  return '<div class="cibles l33t-dl" id="l33t-dl-' + k + '"><button type="button" class="l33t-dlb" data-l33t="dl" data-k="' + k + '" aria-pressed="' + !!d.dl + '" aria-label="' + esc(nom + ' : douloureuse') + '">Douleur</button>'
    + (d.dl ? L33T_OU.map(function (q) { return '<button type="button" data-l33t="ou" data-k="' + k + '" data-v="' + q[0] + '" aria-pressed="' + (ou.indexOf(q[0]) >= 0) + '" aria-label="' + esc(nom + ' : douleur ' + q[1].toLowerCase()) + '">' + esc(q[1]) + '</button>'; }).join('') : '<span class="petit">pas touchée : indolore</span>') + '</div>'; }

/* --- l'examen du bilan --- */
(function () { var f0 = l27bNote; l27bNote = function (i) { var x = B && B.T[i]; if (x && x.rc) return l33tFait(x.rc, cotesT(x), l33tSx()[i]); return f0.apply(this, arguments); }; })();
(function () { var f0 = l27bPlie; l27bPlie = function (x, i) { if (!x || !x.rc) return f0.apply(this, arguments); var t = l33tTexte(x.rc, cotesT(x), l33tSx()[i]);
  return '<button class="tr l27b-plie l33t-plie" id="pr-t-' + i + '" data-a="l27b-rouvrir" data-i="' + i + '" aria-label="' + esc(x.n + ' : ' + t + '. Toucher pour corriger') + '"><span class="rok" aria-hidden="true">✓</span><b>' + esc(x.n) + '</b><em>' + esc(t) + '</em></button>'; }; })();
(function () { var f0 = ligneTest; ligneTest = function (x, i) { if (!x || !x.rc) return f0.apply(this, arguments); if (l27bNote(i) && V.l27bT !== i) return l27bPlie(x, i);
  return '<div class="tr l33t-tr" id="pr-t-' + i + '" data-rc="' + x.rc + '"><div class="tl l33t-tl"><span class="tn">' + esc(x.n) + '</span></div>' + l33tRecueilH(x.rc, i, cotesT(x), l33tSx()[i], x.n) + '</div>'; }; })();
(function () { var f0 = ligneAmpl; ligneAmpl = function (x, i) { var h = f0.apply(this, arguments); if (typeof h !== 'string' || h.slice(-6) !== '</div>') return h; return h.slice(0, -6) + l33tDouleurH(i, l33tSa()[i], x.n) + '</div>'; }; })();
(function () { var f0 = comptes; comptes = function () { var c = f0.apply(this, arguments); if (!B || B.m) return c;
  try { var sx = l33tSx(), sa = l33tSa(); B.T.forEach(function (x, i) { if (!x.rc) return; var n = l33tNCotes(x.rc, cotesT(x), sx[i]); c.tc += n; if (n) c.t++; });
    B.A.forEach(function (x, i) { if (sa[i] && sa[i].dl && !cotesA(x).some(function (k) { return propre((S.a[i] || {})[k]); })) c.a++; }); } catch (z) { /* les comptes d'avant */ }
  return c; }; })();
objetRetour = (function (f) { return function () { var o = f.apply(this, arguments); if (!B || B.m || !o || !Array.isArray(o.T)) return o;
  try { var sx = l33tSx(), sa = l33tSa();
    B.T.forEach(function (x, i) { var xo = x.rc ? l33tX(x.rc, cotesT(x), sx[i]) : null; if (!xo) return; var row = o.T.filter(function (r) { return r[0] === i; })[0]; if (!row) { row = [i, {}, {}]; o.T.push(row); } row[3] = xo; });
    B.A.forEach(function (x, i) { var xo = l33tX('ampl', [], sa[i]); if (!xo) return; var row = o.A.filter(function (r) { return r[0] === i; })[0]; if (!row) { row = [i, {}, {}]; o.A.push(row); } row[3] = xo; });
    o.T.sort(function (a, b) { return a[0] - b[0]; }); o.A.sort(function (a, b) { return a[0] - b[0]; }); } catch (z) { /* le retour d'avant */ }
  return o; }; })(objetRetour);

/* --- la réévaluation rapide --- */
(function () { var f0 = relireR; relireR = function () { var s = f0.apply(this, arguments); try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && o && o.id === B.id && o.s && o.s.x33 && typeof o.s.x33 === 'object') s.x33 = o.s.x33; } catch (z) { /* rien de gardé */ } return s; }; })();
function l33tRc(x) { return x && x.rc && x.rc !== 'ampl' && x.rc !== 'quest' ? x.rc : ''; }
(function () { var f0 = faiteR; faiteR = function (k) { var x = B.R[k], o = l33tSx()[k]; if (x && o && (o.ga || (l33tRc(x) && l33tFait(x.rc, cotesR(x), o)) || (x.rc === 'quest' && l33tX('quest', [], o)))) return true; return f0.apply(this, arguments); }; })();
(function () { var f0 = valTxtR; valTxtR = function (x, v) { var k = B && B.R ? B.R.indexOf(x) : -1, o = k >= 0 ? l33tSx()[k] : null;
  if (o && o.ga) return 'gardé : ' + x.d + (x.j ? ' du ' + x.j : '');
  if (o && l33tRc(x)) return l33tTexte(x.rc, cotesR(x), o);
  if (o && x.rc === 'quest' && o.q === 'pas') return 'pas cette fois';
  if (o && x.rc === 'quest' && o.q === 'date') return 'à envoyer le ' + l33tDfr(o.d);
  var t = f0.apply(this, arguments); if (x.rc === 'quest' && v === 1) return 'à envoyer au patient';
  return x.rc === 'ampl' && o && o.dl ? t + ' · ' + l33tDlTxt(o) : t; }; })();
(function () { var f0 = ecartR; ecartR = function (x, v) { var k = B && B.R ? B.R.indexOf(x) : -1, o = k >= 0 ? l33tSx()[k] : null; if (l33tRc(x) || (o && (o.ga || o.q))) return null; return f0.apply(this, arguments); }; })();
function l33tGarde(x, k) { if (!x.gj) return ''; var o = l33tSx()[k] || {};
  return '<div class="l33t-ga"><button type="button" data-l33t="ga" data-k="' + k + '" aria-pressed="' + !!o.ga + '">Garder ' + esc(x.d) + (x.j ? ' du ' + esc(x.j) : '') + '</button><span class="petit">mesure de moins de 14 jours</span></div>'; }
function l33tQuest(x, k) { var o = l33tSx()[k] || {}, v = S.r[k], b = function (q, lib, sous, on) { return '<button type="button" data-l33t="q" data-k="' + k + '" data-v="' + q + '" aria-pressed="' + on + '">' + esc(lib) + (sous ? '<small>' + esc(sous) + '</small>' : '') + '</button>'; };
  return '<div class="rpm r3 l33t-q">' + b('envoi', 'Envoyer maintenant', 'depuis le Mac, au retour', v === 1 && !o.q) + b('pas', 'Pas cette fois', 'retiré de cette réévaluation', o.q === 'pas') + b('date', 'À une date', o.q === 'date' ? 'le ' + l33tDfr(o.d) : '', o.q === 'date') + '</div>'
    + (o.q === 'date' ? '<label class="l33t-date">Le <input type="date" data-l33t-in="qd" data-k="' + k + '" value="' + esc(l33tDate(o.d)) + '" aria-label="' + esc((x.qn || x.n) + ' : la date') + '"></label><div class="rinc"><button class="prim" type="button" data-l33t="ok" data-k="' + k + '">C’est noté</button></div>' : ''); }
/* AME-331 : une amplitude des deux côtés, le côté atteint connu et le côté sain déjà mesuré : le côté sain reprend sa dernière mesure, « Mesurer aussi le côté sain » le rouvre */
function l33tSain(x, k) { var a = l33tAtteint(); if (x.rc !== 'ampl' || x.c !== 'gd' || !a) return ''; var s = a === 'G' ? 'd' : 'g'; return x.av && x.av[s] != null && !(V.l33tSain || {})[k] ? s : ''; }
(function () { var f0 = corpsR; corpsR = function (x, k) { var rc = l33tRc(x);
  if (rc) return l33tGarde(x, k) + l33tRecueilH(rc, k, cotesR(x), l33tSx()[k], x.n) + (rc !== 'lax' ? '<div class="rinc"><button class="prim" type="button" data-l33t="ok" data-k="' + k + '">C’est noté</button></div>' : '');
  if (x.rc === 'quest') return l33tGarde(x, k) + l33tQuest(x, k);
  var h = f0.apply(this, arguments);
  if (x.rc === 'ampl' && typeof h === 'string') { var s = l33tSain(x, k);
    if (s) { var t = V.tmp[k] || {}, parts = h.split('<div class="rnum cote">'), j = -1; parts.forEach(function (p, n) { if (n && p.indexOf('<em>' + s.toUpperCase() + '</em>') === 0) j = n; });
      if (j > 0) { var fin = parts[j].indexOf('+</button></div>'); if (fin > 0) { parts[j] = parts[j].slice(fin + '+</button></div>'.length); h = parts.slice(0, j).join('<div class="rnum cote">') + '<p class="l33t-sain" id="l33t-sain-' + k + '"><span>Côté sain (' + s.toUpperCase() + ') : <b>' + esc(nf1(t[s] != null ? t[s] : x.av[s]) + uniteR(x)) + '</b>, repris de la dernière mesure</span><button type="button" data-l33t="sain" data-k="' + k + '">Mesurer aussi le côté sain</button></p>' + parts[j] + (j + 1 < parts.length ? '<div class="rnum cote">' + parts.slice(j + 1).join('<div class="rnum cote">') : ''); } } }
    var i = h.indexOf('<div class="rinc">'), dl = l33tDouleurH(k, l33tSx()[k], x.n); h = i < 0 ? h + dl : h.slice(0, i) + dl + h.slice(i); }
  return l33tGarde(x, k) + h; }; })();
/* le KOOS : une carte pour ses cinq lignes (qg), au nom de la carte (qn) */
(function () { var f0 = carteR; carteR = function (x, k) { if (x && x.qg) { for (var n = 0; n < k; n++) if (B.R[n] && B.R[n].qg === x.qg) return ''; }
  var h = f0.apply(this, arguments); if (x && x.qg && x.qn && typeof h === 'string') h = h.replace('<h2>' + esc(x.n) + '</h2>', '<h2>' + esc(x.qn) + '</h2>').replace('<b>' + esc(x.n) + '</b>', '<b>' + esc(x.qn) + '</b>'); return h; }; })();
objetRetourR = (function (f) { return function () { var o = f.apply(this, arguments); if (!o || !Array.isArray(o.R)) return o;
  try { var sx = l33tSx(); B.R.forEach(function (x, k) { var xo = l33tX(x.rc || '', cotesR(x), sx[k]); if (!xo) return; var id = x.plus ? x.j : x.i, l = x.plus ? (o.X = o.X || []) : o.R, row = l.filter(function (r) { return r[0] === id; })[0];
      if (!row) { row = [id, null]; l.push(row); } if (row[1] === undefined) row[1] = null; row[2] = xo; });
    o.R.forEach(function (r) { if (r[1] === undefined) r[1] = null; }); } catch (z) { /* le retour d'avant */ }
  return o; }; })(objetRetourR);
/* les lignes d'un même questionnaire (le KOOS) prennent le même choix */
function l33tGroupe(k) { var x = B.R[k]; if (!x || !x.qg) return [k]; var l = []; B.R.forEach(function (y, n) { if (y.qg === x.qg) l.push(n); }); return l; }

/* --- les touches --- */
function l33tClic(el) { var a = el.dataset.l33t, k = Number(el.dataset.k), c = el.dataset.c, f = el.dataset.f, v = el.dataset.v, r = B.m === 'r', sx = l33tSx();
  var x = r ? B.R[k] : a === 'dl' || a === 'ou' ? B.A[k] : B.T[k]; if (!x) return;
  if (a === 'r' || a === 'p') { var rc = r ? l33tRc(x) : x.rc; if (!rc || l33tCotes(x).indexOf(c) < 0) return; var o = sx[k] = sx[k] || {}, s = o[c] = o[c] || {};
    if (a === 'r') { var LS = (({lax: {a: L33T_ARRET}, app: {eq: L33T_APPUI, conf: L33T_CONF}, sd: {q: L33T_SD}})[rc] || {})[f]; if (!LS || !LS.some(function (q) { return q[0] === v; })) return; s[f] = s[f] === v ? '' : v; if (!s[f]) delete s[f]; }
    else if (rc !== 'sd' || !L33T_SD_P.some(function (q) { return q[0] === v; })) return;
    if (a === 'p') { var l = Array.isArray(s.p) ? s.p : []; s.p = l.indexOf(v) >= 0 ? l.filter(function (q) { return q !== v; }) : l.concat([v]); if (!s.p.length) delete s.p; }
    if (!Object.keys(s).length) delete o[c]; delete o.ga; if (!Object.keys(o).length) delete sx[k];
    var fini = rc === 'lax' && l33tFait(rc, l33tCotes(x), sx[k]);
    if (r) { if (fini) { V.ouvre = null; V.vient = k; } else V.ouvre = k; garder(); rendreR(true); }
    else { V.l27bT = fini ? null : k; garder(); rendre(true); }
    return; }
  if (a === 'dl' || a === 'ou') { var d = r ? (sx[k] = sx[k] || {}) : (l33tSa()[k] = l33tSa()[k] || {});
    if (a === 'dl') { d.dl = d.dl ? 0 : 1; if (!d.dl) { delete d.dl; delete d.ou; } }
    else if (L33T_OU.some(function (q) { return q[0] === v; })) { var ou = Array.isArray(d.ou) ? d.ou : []; d.ou = ou.indexOf(v) >= 0 ? ou.filter(function (q) { return q !== v; }) : ou.concat([v]); d.dl = 1; if (!d.ou.length) delete d.ou; }
    if (!Object.keys(d).length) { if (r) delete sx[k]; else delete l33tSa()[k]; }
    if (r) { if (faiteR(k)) V.ouvre = k; garder(); rendreR(true); } else { garder(); rendre(true); } return; }
  if (!r) return;
  if (a === 'ok') { if (faiteR(k)) { V.ouvre = null; V.vient = k; rendreR(true); } return; }
  if (a === 'sain') { V.l33tSain = V.l33tSain || {}; V.l33tSain[k] = 1; rendreR(true); return; }
  if (a === 'ga') { var o2 = sx[k] = sx[k] || {}; if (o2.ga) { delete o2.ga; if (!Object.keys(o2).length) delete sx[k]; garder(); rendreR(true); return; } o2.ga = 1; delete S.r[k]; delete V.tmp[k]; V.ouvre = null; V.vient = k; garder(); rendreR(true); return; }
  if (a === 'q') { var g = l33tGroupe(k), deja = v === 'envoi' ? S.r[k] === 1 && !(sx[k] || {}).q : (sx[k] || {}).q === v;
    g.forEach(function (n) { var o3 = sx[n] = sx[n] || {}; delete o3.q; delete o3.d; delete S.r[n];
      if (!deja) { if (v === 'envoi') S.r[n] = 1; else if (v === 'pas') o3.q = 'pas'; else if (v === 'date') { o3.q = 'date'; o3.d = l33tDate(o3.d) || l33tJ7(); } }
      if (!Object.keys(o3).length) delete sx[n]; });
    if (!deja && v === 'date') V.ouvre = k; else { V.ouvre = null; V.vient = k; } garder(); rendreR(true); } }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33t]') : null; if (!el || !B || (B.m && B.m !== 'r')) return; if (V.efface === 1) V.efface = 0; l33tClic(el); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l33tIn || !B) return; var k = Number(t.dataset.k), c = t.dataset.c, sx = l33tSx(), r = B.m === 'r', x = r ? B.R[k] : B.T[k];
  if (!x) return;
  if (t.dataset.l33tIn === 's' && (c === 'g' || c === 'd') && (r ? l33tRc(x) : x.rc) === 'saut') { var o = sx[k] = sx[k] || {}, n = l33tNb(t.value); if (n == null) delete o[c]; else o[c] = n; if (!Object.keys(o).length) delete sx[k]; if (!r) V.l27bT = k; }
  else if (t.dataset.l33tIn === 'qd' && r) { var d = l33tDate(t.value); if (!d) return; l33tGroupe(k).forEach(function (n) { var o2 = sx[n] = sx[n] || {}; o2.q = 'date'; o2.d = d; }); }
  else return;
  garder(); majComptes(); });
/* --- AME-345, J4 à J9 : la journée sur le téléphone. La liste « Ma journée » est gardée sous « kine-praticien-jour » : {L:[{id, o (le billet), j (son jour),
   r (l'heure du renvoi, 0 s'il n'est pas renvoyé)}]}. Un brouillon par envoi : celui du patient ouvert reste sous « kine-praticien » (comme avant), les
   autres attendent sous « kine-praticien:<envoi> » et reviennent à l'ouverture de leur patient. Le lien de la journée (format 2, du Mac) :
   {v:2, pv:5, j, X:{région:[lignes à ajouter]}, P:[billets]} ; un billet de réévaluation qui porte xr reçoit les lignes X de sa région à la suite des
   siennes (les indices du retour suivent cet ordre). Rien ne passe par un serveur ; pas de mail (tranché le 08/12). --- */
var L33T_JOUR = 'kine-praticien-jour', L33T_MAXJ = 150;
function l33tLire() { try { var o = JSON.parse(localStorage.getItem(L33T_JOUR) || 'null'); if (o && Array.isArray(o.L)) return {L: o.L.filter(function (e) { return e && typeof e.id === 'string' && /^[A-Za-z0-9]{4,12}$/.test(e.id) && e.o && typeof e.o === 'object'; })}; } catch (z) { /* rien de gardé */ } return {L: []}; }
function l33tEcrire(J) { try { if (J.L.length) localStorage.setItem(L33T_JOUR, JSON.stringify({L: J.L.slice(0, L33T_MAXJ)})); else localStorage.removeItem(L33T_JOUR); } catch (z) { /* stockage refusé */ } }
function l33tListe() { return l33tLire().L; }
var l33tCle = function (id) { return CLE + ':' + id; };
/* le brouillon d'un envoi : sous « kine-praticien » si c'est le patient ouvert, sinon sous sa propre clé */
function l33tBrouillon(id) { try { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === id) return CLE; } catch (z) { /* rien */ } return l33tCle(id); }
function l33tEchanger(id) { try { var cur = JSON.parse(localStorage.getItem(CLE) || 'null');
    if (cur && cur.id && cur.id !== id) { localStorage.setItem(l33tCle(cur.id), JSON.stringify(cur)); localStorage.removeItem(CLE); }
    var g = localStorage.getItem(l33tCle(id)); if (g != null) { if (!cur || cur.id !== id) localStorage.setItem(CLE, g); localStorage.removeItem(l33tCle(id)); } } catch (z) { /* stockage refusé */ } }
function l33tOter(id) { var J = l33tLire(); J.L = J.L.filter(function (e) { return e.id !== id; }); l33tEcrire(J); try { localStorage.removeItem(l33tCle(id)); var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === id) localStorage.removeItem(CLE); } catch (z) { /* rien */ } }
function l33tAjouter(o, j) { if (!o || typeof o.id !== 'string') return; var J = l33tLire(), e = J.L.filter(function (x) { return x.id === o.id; })[0];
  if (e) { e.o = o; if (j && j > (e.j || '')) e.j = j; } else J.L.push({id: o.id, o: o, j: j || auj(), r: 0}); l33tEcrire(J); }
/* J3, J6 : le lien de la journée ; recoller fusionne par envoi, ce qui est noté reste */
function l33tFusion(o) { try { l33tLendemain(); } catch (z) { /* la veille reste */ } var j = l33tDate(o.j) || auj(), X = o.X && typeof o.X === 'object' ? o.X : {}, n = 0;
  o.P.slice(0, L33T_MAXJ).forEach(function (b) { if (!b || typeof b !== 'object' || b.t !== 'x' || typeof b.id !== 'string') return; var c = JSON.parse(JSON.stringify(b));
    if (typeof c.xr === 'string' && Array.isArray(X[c.xr])) c.X = (Array.isArray(c.X) ? c.X : []).concat(X[c.xr]); delete c.xr; l33tAjouter(c, j); n++; });
  return n; }
/* l'état d'un patient de la liste, lu dans son brouillon sans l'ouvrir */
function l33tEtat(e) { var sv = {B: B, S: S, V: V.l33tO, cle: CLE, sans: V.l33tSans}, r = {n: 0, N: 0, note: 0, quoi: '', etat: 'afaire'};
  try { V.l33tSans = 1; var b = lireBillet(e.o); if (!b) return r; CLE = l33tBrouillon(e.id); B = b; S = relire(); l27bPoser();
    if (b.m === 'r') { var c = comptesR(); r.n = c.n; r.N = c.tot; r.note = c.n || (S.dec ? 1 : 0) || (S.n.trim() ? 1 : 0); r.quoi = b.ti || 'Réévaluation'; }
    else if (b.m === 's') { r.n = S.x.length; r.N = S.x.length; r.note = localStorage.getItem(CLE) != null && S.x.length ? 1 : 0; r.quoi = 'Séance du jour'; }
    else { var d = comptes(); r.n = d.tc + d.a; r.N = d.tot + b.A.length; r.note = d.t || d.a || d.c || d.n || d.z ? 1 : 0; r.quoi = b.bl || 'Examen du bilan'; }
  } catch (z) { /* l'état d'avant */ } finally { B = sv.B; S = sv.S; V.l33tO = sv.V; CLE = sv.cle; V.l33tSans = sv.sans; }
  r.etat = e.r && r.note ? 'renvoye' : !r.note ? 'afaire' : r.N && r.n >= r.N ? 'pret' : 'encours';
  return r; }
var l33tEtatTxt = function (s) { return s.etat === 'renvoye' ? 'Renvoyé' : s.etat === 'afaire' ? 'À faire' : s.etat === 'pret' ? 'Prêt' : s.n + ' sur ' + s.N; };
/* J8 : à l'ouverture, une journée d'un jour passé s'efface seule, sauf les patients notés et pas renvoyés */
function l33tLendemain() { var t = auj(); l33tListe().forEach(function (e) { if ((e.j || '') >= t || brA(e)) return; var s = l33tEtat(e); if (!s.note || s.etat === 'renvoye') l33tOter(e.id); }); }
/* J5 : la liste « Ma journée » */
function l33tRendreListe(msg) { B = null; S = null; V.feuille = null; V.code = null; V.inc = null; try { clearInterval(V.chr.minuteur); V.chr.t0 = 0; } catch (z) { /* rien */ }
  var L = l33tListe(), t = auj(), et = L.map(l33tEtat), vieux = L.filter(function (e) { return (e.j || '') < t; }).length, n = et.filter(function (s) { return s.note; }).length, j = L.map(function (e) { return e.j || ''; }).sort().pop() || t;
  var h = '<div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span></div><h1 id="l33t-titre">Ma journée</h1>'
    + '<p class="petit" id="l33t-sous">' + (L.length ? esc((j === t ? 'Aujourd’hui' : 'Le ' + l33tDfr(j)) + ' · ' + pl(L.length, 'patient')) : 'Rien sur ' + l25jIci() + '.') + '</p>'
    + (msg ? '<p class="l33t-msg" id="l33t-msg" role="status">' + esc(msg) + '</p>' : '')
    + (vieux ? '<p class="l33t-vieux" id="l33t-vieux" role="note">' + esc((vieux > 1 ? vieux + ' patients notés' : 'Un patient noté') + ' un jour passé, pas encore renvoyé' + (vieux > 1 ? 's' : '') + ' : renvoie au Mac, ou efface.') + '</p>' : '')
    + (L.length ? '<ul class="l33t-l" id="l33t-liste">' + L.map(function (e, i) { var o = e.o, pa = o.pa && typeof o.pa === 'object' ? o.pa : {}, s = et[i], age = Number(pa.a);
      return '<li><button type="button" class="l33t-pt" data-l33t-j="ouvrir" data-id="' + esc(e.id) + '"><span class="l33t-qui"><b>' + esc(txt(pa.i, 12) || 'Patient') + (Number.isInteger(age) ? ', ' + age + ' ans' : '') + '</b><small>' + esc([txt(o.rg, 40), s.quoi].filter(Boolean).join(' · ')) + ((e.j || '') < t ? ' · ' + esc(l33tDfr(e.j)) : '') + '</small></span>'
        + '<em class="l33t-e l33t-' + s.etat + '">' + esc(l33tEtatTxt(s)) + '</em></button></li>'; }).join('') + '</ul>'
      : '<p class="gros" id="l33t-rien">Au Mac, dans « La journée » : « Sur mon téléphone », puis « Copier la journée ». Ici : « Coller la journée ». Le lien collé dans la barre d’adresse marche aussi.</p>')
    + '<div class="l33t-bas">' + (L.length ? '<button class="btn" id="l33t-tout" data-l33t-j="tout"' + (n ? '' : ' disabled') + '>Tout renvoyer au Mac (' + n + ')</button>' : '')
    + '<button class="btn' + (L.length ? ' sec' : '') + '" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>'
    + (V.l33tColle ? '<div class="carte l33t-colle"><textarea id="l33t-colle" rows="3" placeholder="Colle ici le lien de la journée" aria-label="Le lien de la journée"></textarea><button class="btn sec" data-l33t-j="lire">Ouvrir ce lien</button></div>' : '')
    + (L.length ? '<button class="btn rouge" id="l33t-effacer" data-l33t-j="effacer">' + (V.l33tEff ? 'Toucher encore pour tout effacer' : 'Tout effacer de ' + l25jIci()) + '</button>' : '') + '</div>';
  var f = V.l33tTout ? l33tFeuilleTout() : '';
  app.className = 'l33t-jm'; app.innerHTML = h + (f ? '<div class="voile" data-l33t-j="fermer"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : ''); }
function l33tFeuilleTout() { var d = V.l33tTout;
  var h = '<div class="l26e1-ft"><button class="l26e1-ret" data-l33t-j="fermer" aria-label="Retour">' + L26E1_CHEV + '</button><h1>' + (d.qui ? 'Renvoyer ' + esc(d.qui) + ' au Mac' : 'Tout renvoyer au Mac') + '</h1></div>';
  if (!d.codes) return h + '<p class="gros" id="l33t-prep">Préparation des codes…</p>';
  if (d.err) return h + '<p class="err" id="l33t-err">' + esc(d.err) + '</p>';
  return h + '<p class="gros">Au Mac, dans KINÉ : ⌘V sur n’importe quel écran. Chaque code va dans son dossier.</p>'
    + '<button class="btn" id="l33t-copier" data-l33t-j="copier">' + (d.copie ? COCHE + pl(d.n, 'code') + ' copié' + (d.n > 1 ? 's' : '') : d.n > 1 ? 'Copier les ' + pl(d.n, 'code') : 'Copier le code') + '</button>'
    + (navigator.share ? '<button class="btn sec" id="l33t-partager" data-l33t-j="partager">Partager (AirDrop…)</button>' : '')   /* lot AD */
    + '<textarea class="code" id="l33t-codes" readonly aria-label="Les codes à coller dans KINÉ">' + esc(d.codes) + '</textarea>'
    + '<p class="petit">Codes chiffrés, sans nom. Le renvoi patient par patient reste dans chaque dossier.</p>'; }
/* J7 : « Tout renvoyer au Mac (n) » : les codes KINE1 des patients notés, d'un coup, copiés pendant le toucher (iOS) */
function l33tTout() { var sv = {B: B, S: S, V: V.l33tO, cle: CLE, sans: V.l33tSans}, l = [], J = l33tLire();
  J.L.forEach(function (e) { if (!l33tEtat(e).note) return;
    try { V.l33tSans = 1; var b = lireBillet(e.o); if (!b) return; CLE = l33tBrouillon(e.id); B = b; S = relire(); l27bPoser(); l.push(Codec.retour(b.id, b.k, objetRetour(), b.z).then(function (r) { return r.code; })); }
    catch (z) { /* ce patient reste à renvoyer seul */ } finally { B = sv.B; S = sv.S; V.l33tO = sv.V; CLE = sv.cle; V.l33tSans = sv.sans; } });
  var d = V.l33tTout = {n: l.length, codes: ''}, p = Promise.all(l).then(function (c) { d.codes = c.join('\n'); return d.codes; });
  var fini = function () { var J2 = l33tLire(), t = Date.now(); J2.L.forEach(function (e) { if (l33tEtat(e).note && !e.r) e.r = t; }); l33tEcrire(J2); };
  p.then(function () { fini(); if (V.l33tTout === d) l33tRendreListe(); }, function () { d.err = 'Les codes n’ont pas pu être préparés sur ce téléphone.'; if (V.l33tTout === d) l33tRendreListe(); });
  try { if (typeof ClipboardItem === 'function' && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({'text/plain': p.then(function (t) { return new Blob([t], {type: 'text/plain'}); })})]).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {});
    else if (navigator.clipboard) p.then(function (t) { return navigator.clipboard.writeText(t); }).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {}); } catch (z) { /* « Copier les codes » reste */ }
  l33tRendreListe(); }
/* J4 : « Coller la journée » : le presse-papiers lu d'un toucher ; refusé, une case où coller */
function l33tColler(t) { var m = /#([zj][A-Za-z0-9_-]{8,})/.exec(String(t || '')); if (!m) { V.l33tColle = 1; l33tRendreListe('Le presse-papiers ne contient pas de lien de KINÉ : copie la journée au Mac, ou colle le lien ci-dessous.'); return; }
  Codec.lireAller('#' + m[1]).then(function (o) { if (o && o.v === 2 && Array.isArray(o.P)) { var n = l33tFusion(o); V.l33tColle = 0; l33tRendreListe(n ? pl(n, 'patient') + ' sur ' + l25jIci() : 'Rien à ajouter dans ce lien.'); return; }
      if (o && o.t === 'x' && lireBillet(o)) { l33tAjouter(o, auj()); V.l33tColle = 0; l33tOuvrirId(o.id); return; }
      l33tRendreListe('Ce lien n’est pas une journée de KINÉ.'); },
    function () { l33tRendreListe('Le lien est abîmé ou incomplet : recopie la journée au Mac.'); }); }
function l33tOuvrirId(id) { var e = l33tListe().filter(function (x) { return x.id === id; })[0]; if (!e) return; var b = lireBillet(e.o);
  if (!b) { l33tRendreListe('Ce patient ne s’ouvre pas : recopie la journée au Mac.'); return; }
  if (Number(e.o.pv) > VERSION_PRATICIEN) { dire('Cette page doit être mise à jour', 'Le Mac envoie un examen plus récent que cette page : recharge-la, ou redépose le dossier telephone/ de KINÉ.'); return; }
  V.l33tDeListe = 1; V.l33tTout = null; V.l33tEff = 0; B = b; V.tmp = {}; V.ouvre = null; V.l27bT = null; V.l27bAj = 0; V.l27bQ = ''; V.feuille = null; V.code = null; V.msg = ''; V.efface = 0;
  S = relire(); l27bPoser(); V.ecran = 1; V.l25jVue = 'ex'; rendre(); window.scrollTo(0, 0); }
function l33tVersListe() { try { history.replaceState(null, '', location.pathname + location.search); } catch (z) { /* le lien reste */ } if (V.dic) { try { V.dic.rec.abort(); } catch (z) { /* déjà arrêtée */ } V.dic = null; }
  window.removeEventListener('deviceorientation', surOrientation); V.l33tO = null; l33tRendreListe(); }
/* le billet lu : le brouillon de cet envoi passe sous « kine-praticien » (l'ancien patient ouvert garde le sien sous sa clé) */
lireBillet = (function (f) { return function (o) { var b = f.apply(this, arguments); if (b && !V.l33tSans) { V.l33tO = o; l33tEchanger(b.id); } return b; }; })(lireBillet);
garder = (function (f) { return function () { var r = f.apply(this, arguments); try { if (B) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === B.id; })[0]; if (e && e.r) { e.r = 0; l33tEcrire(J); } } } catch (z) { /* rien */ } return r; }; })(garder);
/* après chaque dessin d'un patient : il entre dans la liste (J6) ; « ‹ Ma journée » en tête ; « Code copié » le marque renvoyé */
/* 3.5.2-test9, lot 12 : un billet de tests ouvert depuis la fiche d'un patient y revient ; ouvert depuis la liste, la liste */
function l33tDeFiche(L, id) { var g = L.filter(function (x) { return x.id === id; })[0], de = g && g.o ? g.o.de : ''; return de && V.l33tFiche === de && L.some(function (x) { return x.id === de && l35gEstJ(x); }) ? de : ''; }
function l33tApres() { if (!B || V.l33tSans) return; try { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === B.id; })[0];
    if (!e && V.l33tO && V.l33tO.id === B.id) { l33tAjouter(V.l33tO, auj()); J = l33tLire(); e = J.L.filter(function (x) { return x.id === B.id; })[0]; }
    if (e && V.feuille === 'retour' && V.msg === 'copie' && !e.r) { e.r = Date.now(); l33tEcrire(J); }
    var hp = app.querySelector('.hp'); if (hp && !hp.querySelector('.l33t-ret') && (J.L.length > 1 || V.l33tDeListe)) { var deF = l33tDeFiche(J.L, B.id); hp.insertAdjacentHTML('afterbegin', '<button class="l26e1-ret l33t-ret" id="l33t-ret" data-l33t-j="' + (deF ? 'ouvrir" data-id="' + esc(deF) + '" aria-label="Retour à la fiche' : 'liste" aria-label="Ma journée') + '">' + L26E1_CHEV + '</button>'); } } catch (z) { /* rien */ } }
rendre = (function (f) { return function () { var r = f.apply(this, arguments); l33tApres(); return r; }; })(rendre);
rendreR = (function (f) { return function () { var r = f.apply(this, arguments); l33tApres(); return r; }; })(rendreR);
l28tRendre = (function (f) { return function () { var r = f.apply(this, arguments); l33tApres(); return r; }; })(l28tRendre);
/* « Effacer de ce téléphone » d'un patient : il quitte aussi la liste ; les autres restent */
effacer = (function (f) { return function () { var id = V.efface && B ? B.id : ''; var r = f.apply(this, arguments);
  if (id && !B) { l33tOter(id); var n = l33tListe().length; if (n) app.insertAdjacentHTML('beforeend', '<button class="btn sec" id="l33t-vers" data-l33t-j="liste">‹ Ma journée (' + pl(n, 'patient') + ')</button>'); } return r; }; })(effacer);
/* J4, J8 : l'ouverture : la journée collée dans la barre d'adresse, la liste sans lien, l'effacement du lendemain */
ouvrir = (function (f) { return function () { var h = location.hash; try { l33tLendemain(); } catch (z) { /* rien */ }
  if (typeof Codec !== 'object' || typeof QR !== 'object') return f.apply(this, arguments);
  if (!h || h === '#') { if (l33tListe().length) { l33tRendreListe(); return; } var r = f.apply(this, arguments);
    var p = app.querySelector('#pr-msg + p'); if (p) p.textContent = 'Au Mac, dans « La journée » : « Sur mon téléphone », puis « Copier la journée complète » ; ici, « Coller la journée ». Pour un seul patient : dans son dossier, « ⋯ » puis « Sur mon téléphone », et vise le QR code.';
    app.insertAdjacentHTML('beforeend', '<button class="btn" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>' + (V.l33tColle ? '<div class="carte l33t-colle"><textarea id="l33t-colle" rows="3" placeholder="Colle ici le lien de la journée" aria-label="Le lien de la journée"></textarea><button class="btn sec" data-l33t-j="lire">Ouvrir ce lien</button></div>' : ''));
    return r; }
  var a = arguments, moi = this; Codec.lireAller(h).then(function (o) { if (o && o.v === 2 && Array.isArray(o.P)) { var n = l33tFusion(o); try { history.replaceState(null, '', location.pathname + location.search); } catch (z) { /* rien */ } l33tRendreListe(n ? pl(n, 'patient') + ' sur ' + l25jIci() : ''); } else f.apply(moi, a); }, function () { f.apply(moi, a); }); }; })(ouvrir);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33t-j]') : null; if (!el) return; var a = el.dataset.l33tJ;
  if (a !== 'effacer' && V.l33tEff) V.l33tEff = 0;
  if (a === 'liste') { l33tVersListe(); }
  else if (a === 'ouvrir') { V.l33tFiche = V.l35gFiche || ''; if (B) l33tVersListe(); l33tOuvrirId(el.dataset.id); }
  else if (a === 'tout') l33tTout();
  else if (a === 'fermer') { V.l33tTout = null; l33tRendreListe(); }
  else if (a === 'copier') { var d = V.l33tTout; if (!d || !d.codes) return; var ok = function () { d.copie = 1; l33tRendreListe(); }; try { navigator.clipboard.writeText(d.codes).then(ok, function () { var t = document.getElementById('l33t-codes'); if (t) { t.focus(); t.select(); } }); } catch (z) { /* le texte reste à sélectionner */ } }
  else if (a === 'coller') { var lu = function (t) { l33tColler(t); }, non = function () { V.l33tColle = 1; if (B) return; l33tRendreListe('Le presse-papiers n’est pas lisible ici : colle le lien ci-dessous.'); }; try { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(lu, non); else non(); } catch (z) { non(); } }
  else if (a === 'lire') { var t = document.getElementById('l33t-colle'); l33tColler(t ? t.value : ''); }
  else if (a === 'effacer') { if (!V.l33tEff) { V.l33tEff = 1; l33tRendreListe(); setTimeout(function () { if (V.l33tEff === 1 && !B) { V.l33tEff = 0; l33tRendreListe(); } }, 4000); return; }
    V.l33tEff = 0; l33tListe().forEach(function (e) { l33tOter(e.id); }); try { localStorage.removeItem(CLE); localStorage.removeItem('kine-praticien-renvois'); } catch (z) { /* rien */ } l33tRendreListe('Tout est effacé de ' + l25jIci() + '.'); } });
/* ===== fin du lot T de la 3.3 (praticien) ===== */
/* ===== 3.3-test2, lot N (l33n), praticien version 6 : RET-1040, « Non testé » et « Non pertinent ». Ses mots (09/12) : « Sur téléphone pouvoir noter non
   tester ou non pertinent pour un bilan ou réévaluer ou choses à faire […] je veut pas que ça reste tous le temps ». Chaque test ou mesure d'un examen, d'une
   réévaluation rapide ou d'une liste « À faire » porte deux touches discrètes, « Non testé » et « Non pertinent » (les mots de l'Examen du Mac : NP, « Non
   pertinent pour ce patient ») ; marqué, le point se replie en une ligne qui dit son statut, ne compte plus dans « pas touchée », et un toucher l'annule.
   La saisie : S.n33 = {'r<k>' | 't<i>' | 'a<i>' : 'nt' ou 'np'}, gardée avec le brouillon. Le billet : une ligne R peut porter st:'nt' (déjà marquée « Non
   testé » dans cette réévaluation, au Mac) : elle arrive repliée. Le retour : N = [['r', i, s], ['t', i, s], ['a', i, s]] (i : l'indice du billet, s : 'nt'
   ou 'np') ; la ligne marquée ne part plus dans R, T ni A. Un Mac d'avant ignore N ; un billet d'avant n'a pas st. VERSION_PRATICIEN reste 5 (les billets
   n'ont rien de plus qu'une page d'avant ne sache ignorer). Les lignes ajoutées au téléphone (« + Ajouter ») n'ont pas les deux touches. ===== */
var L33N_ST = {nt: 'Non testé', np: 'Non pertinent'};
var L33N_Y = ['pm', 'num', 'mes', 'ech', 'txt', 'mac'];
function l33nS() { if (!S) return {}; if (!S.n33 || typeof S.n33 !== 'object' || Array.isArray(S.n33)) S.n33 = {}; return S.n33; }
var l33nSt = function (c) { var s = l33nS()[c]; return L33N_ST[s] ? s : ''; };
function l33nPropre(o) { var r = {}; if (o && typeof o === 'object') Object.keys(o).forEach(function (c) { if (/^[rta]\d{1,3}$/.test(c) && L33N_ST[o[c]]) r[c] = o[c]; }); return r; }
/* le billet : st sur une ligne de la réévaluation */
(function () { var f0 = l27bLigne; l27bLigne = function (x, i) { var l = f0.apply(this, arguments); if (l && x && (x.st === 'nt' || x.st === 'np')) l.st = x.st; return l; }; })();
/* la saisie gardée ; sans brouillon, ce que le billet marque déjà */
function l33nRelire(s) { if (!s || !B || B.m === 's') return s; var o = null; try { o = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (z) { o = null; }
  if (o && o.id === B.id && o.s && o.s.n33 && typeof o.s.n33 === 'object') s.n33 = l33nPropre(o.s.n33);
  else { s.n33 = {}; if (B.m === 'r') (B.R || []).forEach(function (x, k) { if (x.st && !x.plus) s.n33['r' + k] = x.st; }); }
  return s; }
(function () { var f0 = relireR; relireR = function () { return l33nRelire(f0.apply(this, arguments)); }; })();
(function () { var f0 = relire; relire = function () { var s = f0.apply(this, arguments); return B && B.m === 'r' ? s : l33nRelire(s); }; })();
/* les deux touches, la ligne repliée */
function l33nTouches(w, k, nom) { return '<div class="l33n-st" role="group" aria-label="' + esc(nom + ' : pas fait aujourd’hui') + '">' + ['nt', 'np'].map(function (s) {
  return '<button type="button" data-l33n="st" data-w="' + w + '" data-k="' + k + '" data-v="' + s + '" aria-label="' + esc(nom + ' : ' + L33N_ST[s].toLowerCase()) + '">' + L33N_ST[s] + '</button>'; }).join('') + '</div>'; }
function l33nPlie(cls, id, w, k, nom, s) { return '<button type="button" class="' + cls + ' l33n-plie" id="' + id + '" data-l33n="annuler" data-w="' + w + '" data-k="' + k + '" data-st="' + s + '" aria-label="' + esc(nom + ' : ' + L33N_ST[s].toLowerCase() + '. Toucher pour annuler') + '"><span class="l33n-m" aria-hidden="true">' + (s === 'np' ? 'NP' : 'NT') + '</span><b>' + esc(nom) + '</b><em>' + L33N_ST[s] + '</em></button>'; }
var l33nPeutR = function (x) { return !!x && !x.plus && !x.qg && L33N_Y.indexOf(x.y) >= 0; };
/* la réévaluation rapide et « À faire » */
(function () { var f0 = carteR; carteR = function (x, k) { var s = l33nSt('r' + k);
  if (s && l33nPeutR(x) && V.ouvre !== k) return '<section class="rc range l33n-rc" id="pr-r-' + k + '" data-y="' + x.y + '">' + l33nPlie('rres', 'l33n-r-' + k, 'r', k, x.n, s) + '</section>';
  var h = f0.apply(this, arguments); if (!l33nPeutR(x) || typeof h !== 'string' || h.indexOf('<section class="rc range') === 0 || h.slice(-10) !== '</section>') return h;
  return h.slice(0, -10) + l33nTouches('r', k, x.n) + '</section>'; }; })();
(function () { var f0 = comptesR; comptesR = function () { var c = f0.apply(this, arguments); try { var st = 0; (B.R || []).forEach(function (x, k) { if (l33nPeutR(x) && l33nSt('r' + k) && !faiteR(k)) st++; }); c.st = st; c.n += st; } catch (z) { /* les comptes d'avant */ } return c; }; })();
function l33nCompteTxt(pre) { var nt = 0, np = 0, m = l33nS(); Object.keys(m).forEach(function (c) { if (c.charAt(0) !== pre) return; if (m[c] === 'nt') nt++; else if (m[c] === 'np') np++; });
  return [nt ? pl(nt, 'non testé') : '', np ? np + ' non pertinent' + (np > 1 ? 's' : '') : ''].filter(Boolean).join(' · '); }
(function () { var f0 = piedR; piedR = function () { var h = f0.apply(this, arguments); try { var c = comptesR(); if (!c.st) return h;
  var t = [c.m ? pl(c.m, 'mesurée') : '', c.a ? c.a + ' pour plus tard' : '', l33nCompteTxt('r')].filter(Boolean).join(' · ');
  return h.replace(/<b id="pr-p1">[^<]*<\/b>/, '<b id="pr-p1">' + esc(t) + '</b>'); } catch (z) { return h; } }; })();
objetRetourR = (function (f) { return function () { var o = f.apply(this, arguments); try { if (!o || !B || B.m !== 'r') return o; var N = [];
  (B.R || []).forEach(function (x, k) { var s = l33nSt('r' + k); if (!s || !l33nPeutR(x)) return; N.push(['r', x.i, s]); if (Array.isArray(o.R)) o.R = o.R.filter(function (r) { return r[0] !== x.i; }); });
  if (N.length) o.N = N; } catch (z) { /* le retour d'avant */ } return o; }; })(objetRetourR);
(function () { var f0 = relectureR; relectureR = function () { var h = f0.apply(this, arguments); try { var l = '';
  (B.R || []).forEach(function (x, k) { var s = l33nSt('r' + k); if (s && l33nPeutR(x)) l += '<li class="l33n-li"><span>' + esc(x.n) + '</span><em>' + L33N_ST[s].toLowerCase() + '</em></li>'; });
  return l ? h.replace('</ul>', l + '</ul>') : h; } catch (z) { return h; } }; })();
/* l'examen du bilan : un test, une amplitude */
(function () { var f0 = ligneTest; ligneTest = function (x, i) { var s = l33nSt('t' + i); if (s && V.l27bT !== i) return l33nPlie('tr l27b-plie', 'pr-t-' + i, 't', i, x.n, s);
  var h = f0.apply(this, arguments); if (typeof h !== 'string' || h.indexOf('<div class="tr') !== 0 || h.slice(-6) !== '</div>') return h; return h.slice(0, -6) + l33nTouches('t', i, x.n) + '</div>'; }; })();
(function () { var f0 = ligneAmpl; ligneAmpl = function (x, i) { var s = l33nSt('a' + i); if (s) return '<div class="am l33n-am">' + l33nPlie('l27b-plie', 'pr-a-' + i, 'a', i, x.n, s) + '</div>';
  var h = f0.apply(this, arguments); if (typeof h !== 'string' || h.slice(-6) !== '</div>') return h; return h.slice(0, -6) + l33nTouches('a', i, x.n) + '</div>'; }; })();
(function () { var f0 = comptes; comptes = function () { var c = f0.apply(this, arguments); if (!B || B.m) return c;
  try { B.T.forEach(function (x, i) { if (l33nSt('t' + i)) { c.tc += cotesT(x).length; c.t++; } }); B.A.forEach(function (x, i) { if (l33nSt('a' + i)) c.a++; }); } catch (z) { /* les comptes d'avant */ }
  return c; }; })();
objetRetour = (function (f) { return function () { var o = f.apply(this, arguments); try { if (!o || !B || B.m) return o; var N = [];
  B.T.forEach(function (x, i) { var s = l33nSt('t' + i); if (!s) return; N.push(['t', i, s]); if (Array.isArray(o.T)) o.T = o.T.filter(function (r) { return r[0] !== i; }); });
  B.A.forEach(function (x, i) { var s = l33nSt('a' + i); if (!s) return; N.push(['a', i, s]); if (Array.isArray(o.A)) o.A = o.A.filter(function (r) { return r[0] !== i; }); });
  if (N.length) o.N = N; } catch (z) { /* le retour d'avant */ } return o; }; })(objetRetour);
/* les touches : marquer vide ce qui était noté sur la ligne ; annuler rouvre la ligne, vide */
function l33nClic(el) { var a = el.dataset.l33n, w = el.dataset.w, k = Number(el.dataset.k), v = el.dataset.v, m = l33nS(), c = w + k; if (!B || !Number.isInteger(k) || k < 0) return;
  if (w === 'r') { var x = B.R[k]; if (B.m !== 'r' || !l33nPeutR(x)) return;
    if (a === 'st' && L33N_ST[v]) { m[c] = v; delete S.r[k]; delete V.tmp[k]; try { delete l33tSx()[k]; } catch (z) { /* sans recueil */ } V.ouvre = null; V.vient = k; }
    else if (a === 'annuler') { delete m[c]; V.ouvre = k; V.l27bVers = k; } else return;
    garder(); rendreR(true); return; }
  if (B.m || (w !== 't' && w !== 'a')) return; var y = w === 't' ? B.T[k] : B.A[k]; if (!y) return;
  if (a === 'st' && L33N_ST[v]) { m[c] = v; if (w === 't') { delete S.r[k]; delete S.v[k]; try { delete l33tSx()[k]; } catch (z) { /* sans recueil */ } V.l27bT = null; } else { delete S.a[k]; try { delete l33tSa()[k]; } catch (z) { /* sans douleur */ } } }
  else if (a === 'annuler') { delete m[c]; if (w === 't') V.l27bT = k; } else return;
  garder(); rendre(true); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33n]') : null; if (!el || !B) return; if (V.efface === 1) V.efface = 0; l33nClic(el); });
/* ===== fin du lot N de la 3.3-test2 (praticien) ===== */
/* ===== 3.4, lot T (l34t), praticien version 7 : AME-361, les mêmes mots que le Mac (L34S_MOTS, recopiés) sur les tests et les amplitudes de l'examen du
   bilan : « Tout normal » ou « Le reste normal » (les tests pas encore touchés, notés négatifs), « Non testé » ou « Le reste non testé » (marqués « Non
   testé », la 3.3-test2), puis la partie se replie en une ligne, « Rouvrir » la rouvre ; « Non testé » (pas fait) n'est jamais « non testable ».
   RET-1041 : dans la séance du jour, la mesure que le patient note sur chaque série (Amplitude, Force, Temps, Hauteur de saut, RSI, Répétitions, Autre
   avec son unité) part dans le lien du patient (mx, avec so et p:1). AME-368 point 13 : le repos ne part plus d'office (rp:30) : seulement s'il est réglé.
   VERSION_PRATICIEN ne change pas (un billet d'avant se lit pareil ; un Mac d'avant ignore ce qui est neuf). ===== */
var L34T_MOTS = {resteNormal: 'Le reste normal', resteNonTeste: 'Le reste non testé', resteAbsent: 'Le reste absent', toutNormal: 'Tout normal', nonTeste: 'Non testé', nonTestable: 'non testable', rouvrir: 'Rouvrir', negatifs: 'Négatifs', annuler: 'Annuler'};
var L34T_SORTES = [['amp', 'Amplitude', '°'], ['force', 'Force', 'kg'], ['temps', 'Temps', 's'], ['saut', 'Hauteur de saut', 'cm'], ['rsi', 'RSI', ''], ['reps', 'Répétitions', 'rép.'], ['autre', 'Autre', null]];
/* --- AME-361 : la ligne de groupe, sous les tests et sous les amplitudes --- */
function l34tTouche(x, i) { var r = S.r[i] || {}, v = S.v[i] || {}; return cotesT(x).some(function (c) { return r[c] === 'pos' || r[c] === 'neg' || !!propre(v[c]); }); }
function l34tAmplTouche(x, i) { var a = S.a[i] || {}; return cotesA(x).some(function (c) { return !!propre(a[c]); }); }
function l34tPlie(w) { V.l34tPlie = V.l34tPlie || {}; return !!V.l34tPlie[w]; }
function l34tGroupe(w) { var T = w === 't', L = T ? B.T : B.A; if (!L || !L.length) return ''; var touche = L.some(function (x, i) { return l33nSt(w + i) || (T ? l34tTouche(x, i) : l34tAmplTouche(x, i)); });
  var b = function (a, mot) { return '<button type="button" data-l34t="' + a + '" data-w="' + w + '">' + mot + '</button>'; };
  return '<div class="l34t-grp" id="l34t-grp-' + w + '" role="group" aria-label="' + (T ? 'Les tests' : 'Les amplitudes') + ' : d’un coup">' + (T ? b('normal', touche ? L34T_MOTS.resteNormal : L34T_MOTS.toutNormal) : '') + b('nt', touche ? L34T_MOTS.resteNonTeste : L34T_MOTS.nonTeste) + '</div>'; }
function l34tResume(w) { var T = w === 't', L = T ? B.T : B.A, n = 0, neg = 0, nt = 0; L.forEach(function (x, i) { var s = l33nSt(w + i); if (s === 'nt') { nt++; return; } if (s) return;
    if (T && cotesT(x).every(function (c) { return (S.r[i] || {})[c] === 'neg'; }) && !cotesT(x).some(function (c) { return propre((S.v[i] || {})[c]); })) neg++; else if (T ? l34tTouche(x, i) : l34tAmplTouche(x, i)) n++; });
  var t = [neg ? neg + ' ' + L34T_MOTS.negatifs.toLowerCase() : '', n ? pl(n, T ? 'noté' : 'notée') : '', nt ? pl(nt, L34T_MOTS.nonTeste.toLowerCase()) : ''].filter(Boolean).join(' · ');
  return '<div class="l34t-plie" id="l34t-plie-' + w + '"><span><b>' + (T ? 'Tests' : 'Amplitudes') + '</b> ' + esc(t || 'rien de noté') + '</span><button type="button" data-l34t="rouvrir" data-w="' + w + '">' + L34T_MOTS.rouvrir + '</button></div>'; }
(function () { var f0 = ecranTests; ecranTests = function () { var h = f0.apply(this, arguments); try { if (!B || B.m || !B.T.length) return h;
  if (l34tPlie('t')) return h.replace(/<div class="carte tsts">[\s\S]*?<\/div><p class="petit" id="pr-compte">/, function () { return l34tResume('t') + '<p class="petit" id="pr-compte">'; });
  return h.replace('<p class="petit" id="pr-compte">', l34tGroupe('t') + '<p class="petit" id="pr-compte">'); } catch (z) { return h; } }; })();
(function () { var f0 = ecranAmpl; ecranAmpl = function () { var h = f0.apply(this, arguments); try { if (!B || B.m || !B.A.length) return h; var k = h.indexOf('<h2 id="l27b-chr">'); if (k < 0) return h;
  if (l34tPlie('a')) { var a = h.indexOf('<div class="carte">'); if (a >= 0 && a < k) return h.slice(0, a) + l34tResume('a') + h.slice(k); }
  return h.slice(0, k) + l34tGroupe('a') + h.slice(k); } catch (z) { return h; } }; })();
function l34tClic(el) { var a = el.dataset.l34t, w = el.dataset.w; if (!B || B.m || (w !== 't' && w !== 'a')) return; var T = w === 't', L = T ? B.T : B.A, m = l33nS(); V.l34tPlie = V.l34tPlie || {};
  if (a === 'rouvrir') { V.l34tPlie[w] = false; rendre(true); return; }
  L.forEach(function (x, i) { if (l33nSt(w + i) || (T ? l34tTouche(x, i) : l34tAmplTouche(x, i))) return;
    if (a === 'normal' && T) { var r = S.r[i] = S.r[i] || {}; cotesT(x).forEach(function (c) { r[c] = 'neg'; }); }
    else if (a === 'nt') m[w + i] = 'nt'; });
  V.l34tPlie[w] = true; if (T) V.l27bT = null; garder(); rendre(true); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l34t]') : null; if (!el || !B) return; if (el.dataset.l34t === 'so' || el.dataset.l34t === 'so-x') return; l34tClic(el); });
/* --- RET-1041 : la mesure que le patient note, dans la séance du jour --- */
function l34tMs() { if (!S) return {}; if (!S.l34tMs || typeof S.l34tMs !== 'object' || Array.isArray(S.l34tMs)) S.l34tMs = {}; return S.l34tMs; }
function l34tMsHtml(y) { var m = l34tMs()[y.c] || null, so = m && m.so;
  return '<div class="l34t-ms" id="l34t-ms-' + y.c + '"><p class="petit">Mesure notée par le patient, à chaque série <span>(facultatif)</span></p><div class="l34t-so" role="group" aria-label="La mesure">' + L34T_SORTES.map(function (s) {
    return '<button type="button" data-l34t="so" data-c="' + y.c + '" data-v="' + s[0] + '" aria-pressed="' + (so === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>'
    + (so === 'autre' ? '<p class="l34t-autre"><input type="text" maxlength="30" data-l34t-in="lib" data-c="' + y.c + '" value="' + esc(m.lib || '') + '" placeholder="Laquelle ?" aria-label="La mesure, son nom"><input type="text" maxlength="8" data-l34t-in="u" data-c="' + y.c + '" value="' + esc(m.u || '') + '" placeholder="Unité" aria-label="L’unité"></p>' : '') + '</div>'; }
(function () { var f0 = l28tEcran; l28tEcran = function () { var h = f0.apply(this, arguments); try { S.x.forEach(function (y, k) { var a = '<p class="petit l28t-d" id="l28t-d-' + k + '">', i = h.indexOf(a); if (i < 0) return; var f = h.indexOf('</p>', i); if (f < 0) return; f += 4;
  h = h.slice(0, f) + l34tMsHtml(y) + h.slice(f); }); } catch (z) { /* l'écran d'avant */ } return h; }; })();
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l34t=so]') : null; if (!el || !B || B.m !== 's') return; var c = Number(el.dataset.c), v = el.dataset.v, M = l34tMs();
  if (!Number.isInteger(c) || !B.C[c] || !L34T_SORTES.some(function (s) { return s[0] === v; })) return; if (M[c] && M[c].so === v) delete M[c]; else M[c] = Object.assign({}, v === 'autre' && M[c] ? {lib: M[c].lib, u: M[c].u} : {}, {so: v});
  garder(); l28tRendre(true); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l34tIn || !B || B.m !== 's') return; var c = Number(t.dataset.c), m = l34tMs()[c]; if (!m || m.so !== 'autre') return;
  m[t.dataset.l34tIn === 'u' ? 'u' : 'lib'] = t.value.replace(/\s+/g, ' ').trim().slice(0, t.dataset.l34tIn === 'u' ? 8 : 30); garder(); });
(function () { var f0 = relire; relire = function () { var s = f0.apply(this, arguments); try { if (B && B.m === 's' && s) { var o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (o && o.id === B.id && o.s && o.s.l34tMs && typeof o.s.l34tMs === 'object') s.l34tMs = o.s.l34tMs; } } catch (z) { /* rien de gardé */ } return s; }; })();
/* le lien du patient : mx (la mesure, sa sorte, p:1) ; le repos seulement s'il est réglé (point 13) */
(function () { var f0 = l28tCorps; l28tCorps = function () { var o = f0.apply(this, arguments); try { o.ex.forEach(function (x, k) { var y = S.x[k], c = y && B.C[y.c]; if (!c) return; if (c.rp == null) delete x.rp; else x.rp = c.rp;
  var m = l34tMs()[y.c], s = m && L34T_SORTES.filter(function (z) { return z[0] === m.so; })[0]; if (!s) return; var n = s[0] === 'autre' ? (m.lib || 'Autre') : s[1], u = s[0] === 'autre' ? (m.u || '') : s[2];
  x.mx = [{i: 'l34t-' + s[0], n: n, u: u, so: s[0], p: 1}]; if (c.co === 1) x.mx[0].c = 1; }); } catch (z) { /* le lien d'avant */ } return o; }; })();
/* ===== fin du lot T de la 3.4 (praticien) ===== */
/* ===== 3.4, reste R5 (l34r5), praticien : chaque test se note avec sa façon de noter, comme au Mac (AME-371, point 11 ; PAT-305, point 14).
   Le billet : rc peut valoir en plus « eff » (mieux / pareil / pire), « ou » (où), « li » (une réponse dans une liste), « dl » (douleur sur 10), « ch » (un chiffre),
   « mots » (en mots), « ? » (un test que personne n'a décrit : « Comment le noter ? », la façon choisie gardée dans la saisie, x33[k].fc). Le retour : l'élément x
   de la ligne, par côté {e}, {l:[…]}, {r, p}, {ev}, {v}, ou {t} pour les mots ; une laxité douloureuse (ard) ajoute dl:'oui' au côté. Un Mac d'avant ignore x.
   Les réponses des tests (L34R5_NOTER) sont recopiées de L34Q_NOTER du Mac ; le contrôle vérifie qu'elles sont les mêmes. ===== */
var L34R5_NOTER = {"test d adam, thoracique":{"c":"li","r":[["pas de bosse","Pas de bosse"],["a droite","À droite"],["a gauche","À gauche"]]},"test d adam, lombaire":{"c":"li","r":[["pas de bosse","Pas de bosse"],["a droite","À droite"],["a gauche","À gauche"]]},"pouls radial":{"c":"li","r":[["present","Présent"],["faible","Faible"],["absent","Absent"]]},"pouls du pied":{"c":"li","r":[["present","Présent"],["faible","Faible"],["absent","Absent"]]},"adduction horizontale":{"c":"ou","r":[["au dessus acromio claviculaire","Au-dessus (acromio-claviculaire)"],["posterieure","Postérieure"],["indolore","Indolore"]]},"adduction resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"apprehension (epaule)":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"apprehension rotulienne":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"arc douloureux":{"c":"ou","r":[["arc moyen","Arc moyen"],["fin d elevation","Fin d’élévation"],["indolore","Indolore"]]},"cozen":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"depistage cervical (mouvements repetes)":{"c":"eff"},"depistage lombaire (mouvements repetes)":{"c":"eff"},"distraction cervicale":{"c":"eff"},"douleur a l interligne":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"extension du genou resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"faber":{"c":"ou","r":[["aine","Aine"],["lateral","Latéral"],["fesse ou sacro iliaque","Fesse ou sacro-iliaque"],["indolore","Indolore"]]},"flexion du poignet resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"flexion forcee":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["posterieur","Postérieur"],["indolore","Indolore"]]},"flexion du genou resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"hyperextension forcee":{"c":"ou","r":[["anterieur","Antérieur"],["posterieur medial","Postérieur médial"],["posterieur central","Postérieur central"],["posterieur lateral","Postérieur latéral"],["indolore","Indolore"]]},"jobe":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"laxite de la mp du pouce en valgus":{"c":"ard"},"laxite de l ipp en valgus et en varus":{"c":"ard"},"maudsley":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"mcmurray":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"o brien":{"c":"ou","r":[["profonde","Profonde"],["au dessus acromio claviculaire","Au-dessus (acromio-claviculaire)"],["indolore","Indolore"]]},"palpation du tendon d achille":{"c":"ou","r":[["corps","Corps"],["insertion","Insertion"],["indolore","Indolore"]]},"palpation des facettes rotuliennes":{"c":"ou","r":[["mediale","Médiale"],["laterale","Latérale"],["indolore","Indolore"]]},"palpation des scalenes et du petit pectoral":{"c":"ou","r":[["scalenes","Scalènes"],["petit pectoral","Petit pectoral"],["indolore","Indolore"]]},"pronation resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"relever du sol":{"c":"li","r":[["seul","Seul"],["avec un appui","Avec un appui"],["n y arrive pas","N’y arrive pas"]]},"relocation":{"c":"li","r":[["mieux","Mieux"],["douleur seule","Douleur seule"],["pareil","Pareil"],["pire","Pire"]]},"rotation externe resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"talar tilt":{"c":"ard"},"thessaly":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"tiroir anterieur de la cheville":{"c":"ard"},"valgus force du coude":{"c":"ard"},"valgus force a 0°":{"c":"ard"},"valgus force a 30°":{"c":"ard"},"varus force a 0°":{"c":"ard"},"varus force a 30°":{"c":"ard"},"jerk test":{"c":"li","r":[["ressaut douloureux","Ressaut douloureux"],["ressaut indolore","Ressaut indolore"],["rien","Rien"]]},"abdominaux resistes":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"main sur la tete (bakody)":{"c":"eff"},"inhibition du quadriceps (ami)":{"c":"li","r":[["aucune","Aucune"],["grade 1","Grade 1"],["grade 2","Grade 2"],["grade 3","Grade 3"]],"p":[["resiste aux exercices simples","Résiste aux exercices simples"]]},"toux (paroi abdominale)":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"valsalva (paroi abdominale)":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"extension du coude resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"palpation de l olecrane et du tendon du triceps":{"c":"ou","r":[["olecrane","Olécrâne"],["tendon du triceps","Tendon du triceps"],["indolore","Indolore"]]},"apprehension":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"extension resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"flexion resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"palpation (corps ou insertion)":{"c":"ou","r":[["corps","Corps"],["insertion","Insertion"],["indolore","Indolore"]]},"valgus force":{"c":"ard"},"toux : voussure, fuite ou douleur":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"valsalva : voussure, fuite ou douleur":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1}};
var L34R5_EFF = [['mieux', 'Mieux'], ['pareil', 'Pareil'], ['pire', 'Pire']];
var L34R5_OU = [['devant', 'Devant'], ['derriere', 'Derrière'], ['dedans', 'Dedans'], ['dehors', 'Dehors'], ['indolore', 'Indolore']];
var L34R5_FACONS = [['pm', '+ / −'], ['ch', 'Un chiffre'], ['sd', 'Contrôle'], ['eff', 'Mieux / Pareil / Pire'], ['ou', 'Où'], ['mots', 'En mots']];
L33T_RC.push('eff', 'ou', 'li', 'dl', 'ch', 'mots', '?');
var l34r5Plat = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'\-]/g, ' ').replace(/\s+/g, ' ').trim(); };
/* décision 5 : « Nom : la question ? », le nom en titre et la question en gris dessous */
function l34r5Nq(n) { var s = String(n || ''), i = s.indexOf(':'); return i > 0 && s.slice(i + 1).trim() ? {n: s.slice(0, i).trim(), q: s.slice(i + 1).trim()} : {n: s, q: ''}; }
function l34r5Def(n) { return L34R5_NOTER[l34r5Plat(n)] || L34R5_NOTER[l34r5Plat(l34r5Nq(n).n)] || null; }
function l34r5Rep(rc, n) { var d = l34r5Def(n); if (rc === 'eff') return L34R5_EFF; if (rc === 'ou') return d && d.c === 'ou' ? d.r : L34R5_OU; if (rc === 'li') return d && d.c === 'li' ? d.r : []; return []; }
function l34r5Lignes() { return !B ? [] : B.m === 'r' ? B.R : B.m ? [] : B.T; }
function l34r5X(k) { return (l34r5Lignes() || [])[k] || null; }
/* « ? » : la façon choisie au téléphone devient le rc de la ligne (« + / − » : la ligne d'avant) */
function l34r5Appliquer() { var sx = l33tSx(); (l34r5Lignes() || []).forEach(function (x, k) { if (!x) return; if (x.rc === '?') x.rc0 = '?'; if (x.rc0 !== '?') return; var f = (sx[k] || {}).fc; x.rc = f === 'pm' ? '' : f || '?'; }); }
(function () { var f0 = rendre; rendre = function () { try { l34r5Appliquer(); } catch (z) { /* les lignes d'avant */ } return f0.apply(this, arguments); }; })();
(function () { var f0 = rendreR; rendreR = function () { try { l34r5Appliquer(); } catch (z) { /* les lignes d'avant */ } return f0.apply(this, arguments); }; })();
function l34r5Pastille(f, k, c, q, nom, cs, on, cl) { return '<button type="button"' + (cl ? ' class="' + cl + '"' : '') + ' data-l34r5="' + f + '" data-k="' + k + '" data-c="' + c + '" data-v="' + esc(q[0]) + '" aria-pressed="' + !!on + '" aria-label="' + esc(nom + (cs.length > 1 ? ', ' + libCote(c) : '') + ' : ' + q[1]) + '">' + esc(q[1]) + '</button>'; }
function l34r5QH(k, nom) { return '<div class="l34r5-fq"><p class="petit">Comment le noter ?</p><div class="cibles">' + L34R5_FACONS.map(function (q) { return '<button type="button" data-l34r5="fc" data-k="' + k + '" data-v="' + q[0] + '" aria-label="' + esc(nom + ' : ' + q[1]) + '">' + esc(q[1]) + '</button>'; }).join('') + '</div></div>'; }
/* les touches de chaque façon */
(function () { var f0 = l33tRecueilH; l33tRecueilH = function (rc, k, cs, o, nom) { o = o || {};
  if (rc === 'lax') { var h = f0.apply(this, arguments), d = l34r5Def(nom); if (!d || d.c !== 'ard') return h;
    return h + '<div class="cibles l33t-p l34r5-ard">' + cs.map(function (c) { return l34r5Pastille('dl', k, c, ['oui', cs.length > 1 ? c + ' douloureux' : 'Douloureux'], nom, cs, (o[c] || {}).dl === 'oui'); }).join('') + '</div>'; }
  if (rc === '?') return l34r5QH(k, nom);
  if (rc === 'mots') return '<div class="l34r5-mots"><input class="nb" type="text" maxlength="200" data-l34r5-in="t" data-k="' + k + '" value="' + esc(o.t || '') + '" placeholder="En quelques mots…" aria-label="' + esc(nom + ' : en quelques mots') + '"></div>';
  if (rc === 'dl' || rc === 'ch') { var x = l34r5X(k), u = rc === 'dl' ? 'douleur sur 10' : x && x.u && x.u !== 'val' ? (x.u === 'n' ? 'fois' : x.u) : '';   /* 3.5.2-test4, lot RS : ce qui est noté */
    return '<div class="l33t-saut l34r5-n">' + cs.map(function (c) { var v = (o[c] || {})[rc === 'dl' ? 'ev' : 'v']; return '<label class="l33t-cm">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + '<input class="nb" inputmode="decimal" data-l34r5-in="n" data-k="' + k + '" data-c="' + c + '" value="' + (v != null ? esc(String(v).replace('.', ',')) : '') + '" aria-label="' + esc(nom + (cs.length > 1 ? ', ' + libCote(c) : '') + (rc === 'dl' ? ', douleur sur 10' : ', la valeur')) + '"><i>' + esc(u) + '</i></label>'; }).join('') + '</div>'; }
  if (rc === 'eff' || rc === 'ou' || rc === 'li') { var R = l34r5Rep(rc, nom), d2 = l34r5Def(nom), F = rc === 'eff' ? 'e' : rc === 'ou' ? 'l' : 'r';
    return cs.map(function (c) { var s = o[c] || {}, on = function (f, v) { var w = s[f]; return Array.isArray(w) ? w.indexOf(v) >= 0 : w === v; };
      var h2 = rc === 'eff' ? '<div class="rpm l33t-r3' + (cs.length > 1 ? ' l33t-c' : '') + '">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + R.map(function (q) { return l34r5Pastille(F, k, c, q, nom, cs, on(F, q[0])); }).join('') + '</div>'
        : (cs.length > 1 ? '<p class="petit">' + esc(libCote(c)) + '</p>' : '') + '<div class="cibles">' + R.map(function (q) { return l34r5Pastille(F, k, c, q, nom, cs, on(F, q[0])); }).join('') + '</div>';
      if (rc === 'li' && d2 && d2.p) h2 += '<div class="cibles l33t-p">' + d2.p.map(function (q) { return l34r5Pastille('p', k, c, q, nom, cs, on('p', q[0])); }).join('') + '</div>';
      return '<div class="l33t-cote">' + h2 + '</div>'; }).join(''); }
  return f0.apply(this, arguments); }; })();
/* fait, le nombre de côtés notés, le texte, l'élément x */
var L34R5_CH = {eff: 'e', ou: 'l', li: 'r', dl: 'ev', ch: 'v'};
(function () { var f0 = l33tFait; l33tFait = function (rc, cs, o) { if (rc === '?') return false; if (rc === 'mots') return !!(o && o.t); var f = L34R5_CH[rc];
  if (f) return !!o && cs.every(function (c) { var s = o[c]; return !!s && s[f] != null && s[f] !== '' && !(Array.isArray(s[f]) && !s[f].length); }); return f0.apply(this, arguments); }; })();
(function () { var f0 = l33tNCotes; l33tNCotes = function (rc, cs, o) { if (rc === '?') return 0; if (rc === 'mots') return o && o.t ? cs.length : 0; var f = L34R5_CH[rc];
  if (f) return !o ? 0 : cs.filter(function (c) { var s = o[c]; return !!s && s[f] != null && s[f] !== '' && !(Array.isArray(s[f]) && !s[f].length); }).length; return f0.apply(this, arguments); }; })();
function l34r5Lib(L, v) { var q = (L || []).filter(function (z) { return z[0] === v; })[0]; return q ? q[1] : v; }
function l34r5CoteTxt(rc, s, nom) { if (!s) return ''; var d = l34r5Def(nom), l = function (w) { return Array.isArray(w) ? w : w ? [w] : []; };
  if (rc === 'eff') return l34r5Lib(L34R5_EFF, s.e);
  if (rc === 'ou') return l(s.l).map(function (v) { return l34r5Lib(l34r5Rep('ou', nom), v); }).join(', ');
  if (rc === 'li') return [l(s.r).map(function (v) { return l34r5Lib(l34r5Rep('li', nom), v); }).join(', '), l(s.p).map(function (v) { return l34r5Lib((d || {}).p, v).toLowerCase(); }).join(', ')].filter(Boolean).join(' · ');
  if (rc === 'dl') return s.ev != null ? String(s.ev).replace('.', ',') + '/10' : '';
  if (rc === 'ch') return s.v != null ? String(s.v).replace('.', ',') : '';
  return ''; }
(function () { var f0 = l33tTexte, nomDe = function (cs, o) { var x = null; (l34r5Lignes() || []).forEach(function (y, k) { if (l33tSx()[k] === o) x = y; }); return x ? x.n : ''; };
  l33tTexte = function (rc, cs, o) { if (!o) return ''; if (rc === 'mots') return o.t || ''; var nom = nomDe(cs, o);
    if (L34R5_CH[rc]) { var u = ''; if (rc === 'ch') { var x = (l34r5Lignes() || []).filter(function (y) { return y && y.n === nom; })[0]; u = x && x.u && x.u !== 'val' ? ' ' + x.u : ''; }
      return cs.filter(function (c) { return o[c]; }).map(function (c) { return (cs.length > 1 ? c + ' ' : '') + l34r5CoteTxt(rc, o[c], nom) + u; }).join(' · '); }
    var t = f0.apply(this, arguments); if (rc === 'lax') { var dl = cs.filter(function (c) { return o[c] && o[c].dl === 'oui'; }); if (dl.length) t = [t, (cs.length > 1 ? dl.join(', ') + ' ' : '') + 'douloureux'].filter(Boolean).join(' · '); }
    return t; }; })();
(function () { var f0 = l33tX; l33tX = function (rc, cs, o) { if (!o || typeof o !== 'object') return f0.apply(this, arguments); var x = {};
  if (rc === 'mots') { if (typeof o.t === 'string' && o.t.trim()) x.t = o.t.trim().slice(0, 200); }
  else if (L34R5_CH[rc]) cs.forEach(function (c) { var s = o[c], y = {}; if (!s) return; Object.keys(s).forEach(function (f) { var v = s[f]; if (Array.isArray(v)) { if (v.length) y[f] = v.slice(0, 8); } else if (typeof v === 'number' ? Number.isFinite(v) : v) y[f] = v; }); if (Object.keys(y).length) x[c] = y; });
  else return f0.apply(this, arguments);
  if (o.ga) x.ga = 1; return Object.keys(x).length ? x : null; }; })();
/* « ? » à la réévaluation : la question seule, sans « C'est noté » */
(function () { var f0 = corpsR; corpsR = function (x, k) { if (x && x.rc === '?') return l34r5QH(k, x.n); return f0.apply(this, arguments); }; })();
/* décision 5 : la question en gris sous le titre (la carte de la réévaluation, la ligne de l'examen) */
(function () { var f0 = carteR; carteR = function (x, k) { var h = f0.apply(this, arguments), z = x ? l34r5Nq(x.n) : null; if (typeof h !== 'string' || !z || !z.q) return h;
  return h.replace('<h2>' + esc(x.n) + '</h2>', '<h2>' + esc(z.n) + '</h2><p class="petit l34r5-q">' + esc(z.q) + '</p>'); }; })();
(function () { var f0 = ligneTest; ligneTest = function (x, i) { var h = f0.apply(this, arguments), z = x ? l34r5Nq(x.n) : null; if (typeof h !== 'string' || !z || !z.q) return h;
  return h.replace('<span class="tn">' + esc(x.n) + '</span>', '<span class="tn">' + esc(z.n) + '<span class="petit l34r5-q"> · ' + esc(z.q) + '</span></span>'); }; })();
/* les touches */
function l34r5Clic(el) { var a = el.dataset.l34r5, k = Number(el.dataset.k), c = el.dataset.c, v = el.dataset.v, r = B.m === 'r', sx = l33tSx(), x = l34r5X(k); if (!x) return;
  var fin = function () { if (r) { V.ouvre = k; garder(); rendreR(true); } else { V.l27bT = k; garder(); rendre(true); } };
  if (a === 'fc') { if (x.rc0 !== '?' || !L34R5_FACONS.some(function (q) { return q[0] === v; })) return; var o0 = sx[k] = sx[k] || {}; o0.fc = v; l34r5Appliquer(); fin(); return; }
  var rc = x.rc; if (l33tCotes(x).indexOf(c) < 0) return; var o = sx[k] = sx[k] || {}, s = o[c] = o[c] || {}, d = l34r5Def(x.n), seul = function (q) { return q === 'indolore' || q === 'rien'; };
  var bascule = function (f, liste, ex) { var l = Array.isArray(s[f]) ? s[f].slice() : []; if (l.indexOf(v) >= 0) l = l.filter(function (q) { return q !== v; }); else if (ex && seul(v)) l = [v]; else { l = l.filter(function (q) { return !ex || !seul(q); }); l.push(v); } if (l.length) s[f] = l; else delete s[f]; };
  if (a === 'e' && rc === 'eff') { if (!L34R5_EFF.some(function (q) { return q[0] === v; })) return; if (s.e === v) delete s.e; else s.e = v; }
  else if (a === 'l' && rc === 'ou') { if (!l34r5Rep('ou', x.n).some(function (q) { return q[0] === v; })) return; bascule('l', true, true); }
  else if (a === 'r' && rc === 'li') { if (!l34r5Rep('li', x.n).some(function (q) { return q[0] === v; })) return; if (d && d.m) bascule('r', true, true); else if (s.r === v) delete s.r; else s.r = v; }
  else if (a === 'p' && rc === 'li') { if (!((d || {}).p || []).some(function (q) { return q[0] === v; })) return; bascule('p', true, false); }
  else if (a === 'dl' && rc === 'lax') { if (s.dl === 'oui') delete s.dl; else s.dl = 'oui'; }
  else return;
  if (!Object.keys(s).length) delete o[c]; delete o.ga; if (!Object.keys(o).length) delete sx[k]; fin(); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l34r5]') : null; if (!el || !B || (B.m && B.m !== 'r')) return; if (V.efface === 1) V.efface = 0; l34r5Clic(el); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l34r5In || !B || (B.m && B.m !== 'r')) return; var k = Number(t.dataset.k), c = t.dataset.c, r = B.m === 'r', x = l34r5X(k), sx = l33tSx(); if (!x) return;
  var o = sx[k] = sx[k] || {};
  if (t.dataset.l34r5In === 't' && x.rc === 'mots') { var s = t.value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200); if (s) o.t = s; else delete o.t; }
  else if (t.dataset.l34r5In === 'n' && (x.rc === 'dl' || x.rc === 'ch') && l33tCotes(x).indexOf(c) >= 0) { var raw = String(t.value).trim().replace(',', '.'), n = Number(raw), f = x.rc === 'dl' ? 'ev' : 'v', s2 = o[c] = o[c] || {};
    if (raw === '' || !Number.isFinite(n) || (x.rc === 'dl' && (n < 0 || n > 10)) || Math.abs(n) > 100000) delete s2[f]; else s2[f] = x.rc === 'dl' ? Math.round(n * 10) / 10 : Math.round(n * 1000) / 1000; if (!Object.keys(s2).length) delete o[c]; }
  else return;
  delete o.ga; if (!Object.keys(o).length) delete sx[k]; if (!r) V.l27bT = k; garder(); majComptes(); });
/* ===== fin du reste R5 de la 3.4 (praticien) ===== */
/* ===== 3.5, lot G (l35g), praticien version 8 : le matin au téléphone (audit matin-telephone.md, décisions d'Antoine du 13/12).
   Le lien de la journée (format 2) porte en plus J : une entrée légère par patient du jour, {id, k?, e?, n:'Marc L.', rg?, ld?:'AAAA-MM-JJ', q?, c?} :
   le prénom et l'initiale du nom (point 1, B), la région, la date de la séance dont le lendemain est à demander (point 2), une pastille (q ; c : r une
   réévaluation, p un premier rendez-vous, b un bilan à compléter). Pas d'heure (point 12). Un billet de tests (P) peut porter de : l'entrée légère de son
   patient ; il se range alors sous sa ligne. « Ma journée » montre tous les patients (point 8), dans l'ordre de l'agenda ; un patient fait se réduit
   (touché au rond, ou tout noté). La fiche d'un patient (point 9, C) : le lendemain à demander, la réévaluation ; rien d'autre.
   Gardé sur ce téléphone, dans la liste « kine-praticien-jour » : pour une entrée légère, s:{ld:'normale'|'pas', h} et f (1 : fait à la main, -1 : rouvert) ; pour tout envoi
   renvoyé, hh (l'heure portée par le code) : renvoyé deux fois sans changement, un code garde la même heure, et le Mac ne le range pas deux fois.
   Le retour du lendemain : {e, t:'x', pv, m:'j', d, h, ld}, chiffré à la clé de son envoi, dans « Tout renvoyer au Mac » avec les autres. ===== */
var l35gEstJ = function (e) { return !!(e && e.o && e.o.t === 'j'); };
function l35gEntree(b) { if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !/^[A-Za-z0-9]{4,12}$/.test(b.id) || !txt(b.n, 40)) return null;
  var o = {t: 'j', id: b.id, n: txt(b.n, 40)}; if (typeof b.k === 'string' && b.k) { o.k = b.k.slice(0, 64); o.e = txt(b.e, 24); }
  if (txt(b.rg, 40)) o.rg = txt(b.rg, 40); if (o.k && l33tDate(b.ld)) o.ld = l33tDate(b.ld); if (txt(b.q, 40)) { o.q = txt(b.q, 40); o.c = b.c === 'r' || b.c === 'p' || b.c === 'b' || b.c === 'f' ? b.c : ''; }
  return o; }
l33tFusion = (function (f) { return function (o) { var n = f.apply(this, arguments), m = 0, j = l33tDate(o.j) || auj();
  (Array.isArray(o.J) ? o.J : []).slice(0, L33T_MAXJ).forEach(function (b) { var c = l35gEntree(b); if (c) { l33tAjouter(c, j); m++; } });
  if (m) { var J = l33tLire(), ordre = {}; (o.J || []).forEach(function (b, i) { if (b && typeof b.id === 'string') ordre[b.id] = i + 1; });   /* l'ordre de l'agenda, les autres à la suite */
    J.L = J.L.map(function (e, i) { return {e: e, k: l35gEstJ(e) && ordre[e.id] && (e.j || '') === j ? ordre[e.id] : 1000 + i}; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.e; }); l33tEcrire(J); }
  return m || n; }; })(l33tFusion);
l33tEtat = (function (f) { return function (e) { if (!l35gEstJ(e)) return f.apply(this, arguments);
  var N = e.o.ld ? 1 : 0, n = N && e.s && (e.s.ld === 'normale' || e.s.ld === 'pas') ? 1 : 0; return {n: n, N: N, note: n, quoi: N ? 'Lendemain' : '', etat: e.r && n ? 'renvoye' : !n ? 'afaire' : 'pret'}; }; })(l33tEtat);
/* les billets de tests rangés sous une entrée légère */
function l35gGrilles(L, id) { return L.filter(function (g) { return !l35gEstJ(g) && g.o && g.o.de === id; }); }
function l35gBilan(L, e) { var G = l35gGrilles(L, e.id), sl = l33tEtat(e), sg = G.map(l33tEtat), N = sl.N + G.length, n = sl.n + sg.filter(function (s) { return s.etat === 'pret' || (s.etat === 'renvoye'); }).length,
    notes = sl.note + sg.filter(function (s) { return s.note; }).length, renv = (sl.note && e.r ? 1 : 0) + sg.filter(function (s) { return s.etat === 'renvoye'; }).length;
  var fait = e.f === 1 || (e.f !== -1 && N > 0 && n >= N), etat = notes && renv >= notes ? 'renvoye' : !notes ? 'afaire' : n >= N ? 'pret' : 'encours';
  return {G: G, sg: sg, N: N, n: n, notes: notes, fait: fait, etat: etat, txt: !N ? '' : etat === 'renvoye' ? 'Renvoyé' : etat === 'afaire' ? 'À faire' : etat === 'pret' ? 'Prêt' : n + ' sur ' + N}; }
var L35G_C = {r: ' l35g-r', p: '', b: ' l35g-b'};
function l35gPastilles(e, G) { var o = e.o, h = ''; if (o.ld) h += '<i class="l35g-pz' + (e.s && e.s.ld ? ' l35g-ok' : '') + '">Lendemain</i>';
  if (o.q) h += '<i class="l35g-pz' + (L35G_C[o.c] || '') + '">' + esc(o.q) + '</i>'; else G.forEach(function (g) { h += '<i class="l35g-pz l35g-r">' + esc(txt(g.o.bl, 40) || 'Tests') + '</i>'; });
  return h; }
/* J5 revu : « Ma journée », tous les patients du jour ; un billet sans entrée légère (le code d'un seul patient, un lien d'avant) garde sa ligne d'avant */
l33tRendreListe = function (msg) { B = null; S = null; V.feuille = null; V.code = null; V.inc = null; V.l35gFiche = null; try { clearInterval(V.chr.minuteur); V.chr.t0 = 0; } catch (z) { /* rien */ }
  var L = l33tListe(), t = auj(), ids = {}; L.forEach(function (e) { if (l35gEstJ(e)) ids[e.id] = 1; });
  var R = L.filter(function (e) { return l35gEstJ(e) || !(e.o.de && ids[e.o.de]); }), et = L.map(l33tEtat), vieux = L.filter(function (e, i) { return (e.j || '') < t && et[i].note; }).length, n = L.filter(function (e, i) { return et[i].note && (!l35gEstJ(e) || e.o.k); }).length,
    j = L.map(function (e) { return e.j || ''; }).sort().pop() || t, nRv = R.filter(function (e) { return l35gEstJ(e) ? e.o.c === 'r' : e.o.m === 'r'; }).length;
  var ligne = function (e) { var o = e.o;
    if (!l35gEstJ(e)) { var pa = o.pa && typeof o.pa === 'object' ? o.pa : {}, s = l33tEtat(e), age = Number(pa.a);
      return '<li><button type="button" class="l33t-pt" data-l33t-j="ouvrir" data-id="' + esc(e.id) + '"><span class="l33t-qui"><b>' + esc(txt(pa.i, 12) || 'Patient') + (Number.isInteger(age) ? ', ' + age + ' ans' : '') + '</b><small>' + esc([txt(o.rg, 40), s.quoi].filter(Boolean).join(' · ')) + ((e.j || '') < t ? ' · ' + esc(l33tDfr(e.j)) : '') + '</small></span>'
        + '<em class="l33t-e l33t-' + s.etat + '">' + esc(l33tEtatTxt(s)) + '</em></button></li>'; }
    var b = l35gBilan(L, e), seul = !o.ld && b.G.length === 1 ? b.G[0].id : e.id, reste = Math.max(0, b.N - b.n);   /* une seule chose à faire, des tests : ils s'ouvrent tout de suite */
    return '<li class="l35g-li' + (b.fait ? ' l35g-fait' : '') + '" data-l35g-id="' + esc(e.id) + '"><button type="button" class="l33t-pt" data-l33t-j="ouvrir" data-id="' + esc(seul) + '"><span class="l33t-qui"><b>' + esc(o.n) + '</b>'
      + (b.fait ? '' : '<small>' + esc([o.rg || '', (e.j || '') < t ? l33tDfr(e.j) : ''].filter(Boolean).join(' · ')) + '</small><span class="l35g-pzs">' + l35gPastilles(e, b.G) + '</span>') + '</span>'
      + (b.txt ? '<em class="l33t-e l33t-' + b.etat + '">' + esc(b.txt) + '</em>' : '') + '</button>'
      + '<button type="button" class="l35g-rond" data-l35g="fait" data-id="' + esc(e.id) + '" aria-pressed="' + (b.fait ? 'true' : 'false') + '" aria-label="' + esc(o.n + (b.fait ? ' : fait, toucher pour rouvrir' : ' : marquer fait')) + '">' + (b.fait ? COCHE : reste ? String(reste) : '·') + '</button></li>'; };
  var h = '<div class="hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span></div><h1 id="l33t-titre">Ma journée</h1>'
    + '<p class="petit" id="l33t-sous">' + (R.length ? esc((j === t ? 'Aujourd’hui' : 'Le ' + l33tDfr(j)) + ' · ' + pl(R.length, 'patient') + (nRv ? ' · ' + pl(nRv, 'réévaluation') : '')) : 'Rien sur ' + l25jIci() + '.') + '</p>'
    + (msg ? '<p class="l33t-msg" id="l33t-msg" role="status">' + esc(msg) + '</p>' : '')
    + (vieux ? '<p class="l33t-vieux" id="l33t-vieux" role="note">' + esc((vieux > 1 ? vieux + ' patients notés' : 'Un patient noté') + ' un jour passé, pas encore renvoyé' + (vieux > 1 ? 's' : '') + ' : renvoie au Mac, ou efface.') + '</p>' : '')
    + (R.length ? '<ul class="l33t-l" id="l33t-liste">' + R.map(ligne).join('') + '</ul>'
      : '<p class="gros" id="l33t-rien">Au Mac, dans « La journée » : « Sur mon téléphone », puis « Copier la journée complète ». Ici, « Coller la journée ».</p>')
    + '<div class="l33t-bas">' + (L.length ? '<button class="btn" id="l33t-tout" data-l33t-j="tout"' + (n ? '' : ' disabled') + '>Tout renvoyer au Mac (' + n + ')</button>' : '')
    + '<button class="btn' + (L.length ? ' sec' : '') + '" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>'
    + (V.l33tColle ? '<div class="carte l33t-colle"><textarea id="l33t-colle" rows="3" placeholder="Colle ici le lien de la journée" aria-label="Le lien de la journée"></textarea><button class="btn sec" data-l33t-j="lire">Ouvrir ce lien</button></div>' : '')
    + (L.length ? '<button class="btn rouge" id="l33t-effacer" data-l33t-j="effacer">' + (V.l33tEff ? 'Toucher encore pour tout effacer' : 'Tout effacer de ' + l25jIci()) + '</button>' : '') + '</div>';
  var f = V.l33tTout ? l33tFeuilleTout() : '';
  app.className = 'l33t-jm'; app.innerHTML = h + (f ? '<div class="voile" data-l33t-j="fermer"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : ''); };
/* point 9, C : la fiche d'un patient : le lendemain à demander, la réévaluation */
function l35gRendreFiche(id) { var L = l33tListe(), e = L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e) { l33tRendreListe(); return; }
  B = null; S = null; V.l35gFiche = id; var o = e.o, b = l35gBilan(L, e), rep = e.s && e.s.ld, t = auj();
  var h = '<div class="hp"><button class="l26e1-ret l33t-ret" id="l33t-ret" data-l33t-j="liste" aria-label="Ma journée">' + L26E1_CHEV + '</button>' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span></div>'
    + '<h1 id="l35g-nom">' + esc(o.n) + '</h1><p class="petit" id="l35g-sous">' + esc([o.rg || '', (e.j || '') < t ? l33tDfr(e.j) : ''].filter(Boolean).join(' · ')) + '</p>';
  if (o.ld) h += '<section class="carte" id="l35g-ld"><div class="gt">À lui demander</div><p class="gros">Le lendemain du ' + esc(l33tDfr(o.ld)) + ', la douleur est…</p><div class="l35g-duo">'
    + [['normale', 'revenue à la normale'], ['pas', 'pas revenue']].map(function (x) { return '<button type="button" data-l35g="ld" data-id="' + esc(id) + '" data-v="' + x[0] + '" aria-pressed="' + (rep === x[0] ? 'true' : 'false') + '">' + x[1] + '</button>'; }).join('') + '</div></section>';
  var af = b.G.map(function (g, i) { var s = b.sg[i]; return '<button type="button" class="l35g-af" data-l33t-j="ouvrir" data-id="' + esc(g.id) + '"><span><b>' + esc(g.o.m === 'r' ? (o.c === 'r' && o.q ? o.q : 'Réévaluation') : txt(g.o.bl, 40) || 'Examen du bilan') + '</b><small>' + esc(s.N ? pl(s.N, 'ligne') + ' · ' + lc0(l33tEtatTxt(s)) : lc0(l33tEtatTxt(s))) + '</small></span><em aria-hidden="true">›</em></button>'; }).join('');
  if (!b.G.length && o.c === 'r') af = '<p class="gros" id="l35g-sans"><b>' + esc(o.q) + '</b> : ses tests ne sont pas sur ' + l25jIci() + '. Au Mac, « Sur mon téléphone » : « Copier la journée complète », ou le code de ce patient.</p>';
  else if (!b.G.length && o.q) af = '<p class="gros" id="l35g-info"><b>' + esc(o.q) + '</b>' + (o.c === 'f' ? ' : à rouvrir au Mac.' : ', au Mac.') + '</p>';
  if (af) h += '<section class="carte" id="l35g-af"><div class="gt">À faire aujourd’hui</div>' + af + '</section>';
  if (!o.ld && !af) h += '<p class="gros" id="l35g-rien">Rien à demander ni à tester aujourd’hui.</p>';
  h += '<button class="btn sec" id="l35g-fait" data-l35g="fait" data-id="' + esc(id) + '" data-de="fiche">' + (b.fait && V.l35gDeja === id ? 'Rouvrir ce patient' : 'Fait') + '</button>'
    + '<button class="btn" id="l35g-renvoyer" data-l35g="renvoyer" data-id="' + esc(id) + '"' + (b.notes && (o.k || o.hj || b.G.length) ? '' : ' disabled') + '>Renvoyer au Mac</button>';
  app.className = 'l33t-jm l35g-fiche'; app.innerHTML = h; window.scrollTo(0, 0); }
var lc0 = function (s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); };
l33tOuvrirId = (function (f) { return function (id) { var e = l33tListe().filter(function (x) { return x.id === id; })[0]; if (e && l35gEstJ(e)) { V.l33tTout = null; V.l33tEff = 0; V.l35gDeja = l35gBilan(l33tListe(), e).fait ? id : ''; l35gRendreFiche(id); return; }   /* 3.5.2-test9, lot 12 : « Rouvrir ce patient » seulement quand on ouvre un patient déjà fait ; sinon « Fait » reste sous le pouce */ return f.apply(this, arguments); }; })(l33tOuvrirId);
/* J7 revu : « Tout renvoyer au Mac » : les codes des patients notés, lendemains compris ; un envoi déjà renvoyé et pas retouché garde l'heure de son code */
l33tTout = function () { var seul = V.l35gSeul || ''; V.l35gSeul = ''; var sv = {B: B, S: S, V: V.l33tO, cle: CLE, sans: V.l33tSans}, l = [], hs = {}, J = l33tLire(), code = function (r) { return r.code; };
  J.L.forEach(function (e) { if (seul && e.id !== seul && !(e.o && e.o.de === seul)) return; if (!l33tEtat(e).note) return;
    if (l35gEstJ(e)) { if (!e.o.k && !e.o.hj) return; var h = (e.r && Number(e.hh)) || Number(e.s.h) || Date.now(); hs[e.id] = h;   /* lot AD : un patient déjà renvoyé et pas retouché garde l'heure de son premier envoi (e.hh), le Mac dit « Déjà rangé » */   /* 3.5-test11 : un « + Patient » part sans clé, en clair */
      try { l.push(Codec.retour(e.id, e.o.k || '', l35tlRetourJ(e, h), 1).then(code)); } catch (z) { delete hs[e.id]; } return; }
    try { V.l33tSans = 1; var b = lireBillet(e.o); if (!b) return; CLE = l33tBrouillon(e.id); B = b; S = relire(); l27bPoser(); var o = objetRetour(); if (e.r && e.hh) o.h = e.hh; hs[e.id] = o.h; l.push(Codec.retour(b.id, b.k, o, b.z).then(code)); }
    catch (z) { /* ce patient reste à renvoyer seul */ } finally { B = sv.B; S = sv.S; V.l33tO = sv.V; CLE = sv.cle; V.l33tSans = sv.sans; } });
  var qe = seul ? J.L.filter(function (x) { return x.id === seul; })[0] : null, d = V.l33tTout = {n: l.length, codes: '', qui: qe && qe.o && qe.o.n ? String(qe.o.n).split(' ')[0] : ''}, p = Promise.all(l).then(function (c) { d.codes = c.join('\n'); return d.codes; });
  var fini = function () { var J2 = l33tLire(), t = Date.now(); J2.L.forEach(function (e) { if (hs[e.id] == null) return; if (!e.r) e.r = t; e.hh = hs[e.id]; }); l33tEcrire(J2); l36rvGarder(d.codes); };
  p.then(function () { fini(); if (V.l33tTout === d) l33tRendreListe(); }, function () { d.err = 'Les codes n’ont pas pu être préparés sur ce téléphone.'; if (V.l33tTout === d) l33tRendreListe(); });
  try { if (typeof ClipboardItem === 'function' && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({'text/plain': p.then(function (t) { return new Blob([t], {type: 'text/plain'}); })})]).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {});
    else if (navigator.clipboard) p.then(function (t) { return navigator.clipboard.writeText(t); }).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {}); } catch (z) { /* « Copier les codes » reste */ }
  l33tRendreListe(); };
/* SO-05 : après « Fait », le patient suivant de la journée vient à l'écran ; plus personne : le haut de la liste */
function so05Suivant(id) { try { var bs = [].slice.call(document.querySelectorAll('.l35g-li [data-l35g="fait"]')).filter(function (b) { return b.getAttribute('aria-pressed') !== 'true'; }), o = l33tListe().map(function (x) { return x.id; }), i = o.indexOf(id);
  var s = bs.filter(function (b) { return o.indexOf(b.getAttribute('data-id')) > i; })[0] || bs[0], li = s && s.closest('.l35g-li'); if (li && li.scrollIntoView) li.scrollIntoView({block: 'center'}); else window.scrollTo(0, 0); } catch (z) { window.scrollTo(0, 0); } }
function l35gClic(el) { var a = el.dataset.l35g, id = el.dataset.id, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e) return;
  if (a === 'ld') { var v = el.dataset.v === 'pas' ? 'pas' : 'normale'; if (!e.o.ld) return;
    if (e.s && e.s.ld === v) { delete e.s; e.r = 0; l33tEcrire(J); l35gRendreFiche(id); return; }
    e.s = {ld: v, h: Date.now()}; e.r = 0; l33tEcrire(J);
    if (!l35gGrilles(J.L, id).length) { l33tRendreListe(e.o.n + ' : lendemain noté.'); return; }   /* rien d'autre à faire : retour à la journée, la ligne réduite */
    l35gRendreFiche(id); }
  else if (a === 'fait') { var b = l35gBilan(J.L, e), fi = el.dataset.de === 'fiche'; e.f = b.fait && (!fi || V.l35gDeja === id) ? -1 : 1; if (fi) V.l35gDeja = ''; l33tEcrire(J); if (el.dataset.de === 'fiche' && e.f === -1) l35gRendreFiche(id); else { l33tRendreListe(); if (fi) so05Suivant(id); } }   /* f : 1 fait à la main, -1 rouvert à la main ; sans f, fait quand tout est noté */
  else if (a === 'renvoyer') { V.l35gSeul = id; l33tTout(); } }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35g]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l35gClic(el); });
/* ===== fin du lot G de la 3.5 (praticien) ===== */
/* ===== 3.5, lot TL (l35tl), praticien version 9 : demander plus au téléphone (audits/telephone-14-12/DECISIONS.md, décisions d'Antoine du 14/12).
   La fiche d'un patient devient une page qui défile, dans l'ordre de la note du Mac, avec ses mots et ses boutons : le lendemain (inchangé) ; « Depuis la
   dernière séance » en cinq crans, de Mieux à Pire (3.5-test11), « Pourquoi » sous un pire ; deux problèmes : un bloc par problème (son nom, son curseur, son « Depuis
   le… », ses marqueurs) ; la douleur de la semaine de 0 à 10 (un point : la dernière fois) ; les marqueurs patient, la gêne de 0 à 10 et le repère chiffré
   dessous ; le programme maison (Faits, En partie, Pas faits) ; « Depuis le… » (Mieux, Pareil, Pire) ; le sport de la semaine passée ; « En attente »
   (Reçu, Pas encore) ; « + Ses mots », dicté ou tapé ; la carte « En fin de séance », repliée : l'effort de 1 à 10, le retest de chaque marqueur séance en
   cinq crans, de Mieux à Pire, ou Mieux, Pareil, Pire. Rien n'est obligatoire ; un second toucher annule. La fiche reste ouverte ; « Fait » ramène à la liste.
   L'entrée légère (l35gEntree) lit en plus p, w, m, h, s, a, t, x (voir le lot TL de l'appli) ; une entrée d'avant (sans x) garde la fiche de la version 8.
   Gardé sur ce téléphone dans e.s, à côté du lendemain : pb {rang: {ev, pq, dp}}, dw, mq {id: {g, r}}, mh, sp {rang: valeur}, at {id: 'r'|'p'}, mo, rpe,
   rt {id: cran}, ap. Le retour du lendemain porte en plus pb, dw, mq, mh, sp, at, mo, rpe, rt, ap (l35tlRetourJ). VERSION_PRATICIEN reste 5. ===== */
var L35TL_CUR = [['mieux', 'Mieux'], ['plutot-mieux', 'Plutôt mieux'], ['pareil', 'Pareil'], ['plutot-pire', 'Plutôt pire'], ['moins', 'Pire']];   /* 3.5-test11 : Mieux d'abord partout (Antoine, 15/12) ; les valeurs ne changent pas */
var L35TL_RT = [['mieux', 'Mieux'], ['plutot-mieux', 'Plutôt mieux'], ['pareil', 'Pareil'], ['plutot-pire', 'Plutôt pire'], ['pire', 'Pire']];
var L35TL_EVOL = [['mieux', 'Mieux'], ['pareil', 'Pareil'], ['moins', 'Pire']];
var L35TL_PQ = [['seance', 'Séance'], ['activite', 'Excès d’activité'], ['malade', 'Malade'], ['nuit', 'Nuit, stress'], ['reprise', 'Reprise du sport'], ['choc', 'Choc'], ['sans', 'Sans raison'], ['autre', 'Autre']];
/* 3.8-test9 (DS) : la table des raisons de « Pourquoi », la même que L38T9_PQ au Mac : par famille de problème, puis par réponse. Elle se remplace ici, sans toucher aux écrans.
   y[5] d'une question : ce que dit « Pourquoi » quand « Pareil » surprend (calculé au Mac) ; sans lui (un lien d'avant), « Pareil » ne surprend jamais. */
var L38T9 = true; try { L38T9 = localStorage.getItem('kine-avant-t9') !== '1'; } catch (z) { /* sans mémoire : la page du jour */ }   /* « kine-avant-t9 » à '1' : la fiche d'avant (le contrôle seulement) */
var L38T9_MOTS = {seance: 'La séance', maison: 'Exercices pas faits', choc: 'Choc', activite: 'Excès d’activité', reprise: 'Reprise du sport', nuit: 'Nuit, stress', malade: 'Malade', sans: 'Sans raison'};
var L38T9_PQ = {tous: {moins: ['seance', 'maison', 'choc', 'activite', 'reprise', 'nuit', 'malade', 'sans'], pareil: ['maison', 'activite', 'reprise', 'nuit', 'malade', 'sans']}};
/* 3.8-test10, lot DT (l38u) : le début de séance, partie B (Antoine, 28/12, second tour). La même table qu'au Mac (L38U_MOTS, L38U_COMMUN, L38U_PB, L38U_REG ; le contrôle les compare).
   Le lien dit la suite : y[6] d'une question, la clé du plan du problème, ou « ~ » et sa région ; y[7], ce que son plan dit d'un « Pareil » sans raison ; « d » dans x, la
   douleur de séance reste à noter. Un lien d'avant n'a rien de tout ça : sa fiche garde les raisons et la fin de la version 49. */
var L38U_MOTS = {seance:'La séance', activite:'Excès d’activité', choc:'Choc, chute', maison:'Exercices pas\u00a0faits', nuit:'Nuit, stress', sans:'Sans raison', facile:'Trop facile', peur:'Peur de bouger',
  exos:'Ses exercices', repos:'Moins d’activité', medic:'Médicament', derob:'Dérobement', deb:'Déboîtement', gonfl:'Gonflement', bloc:'Blocage', claq:'Claquement', vive:'Douleur vive',
  mollet:'Mollet gonflé', reposm:'Mal au repos', nuitm:'Mal la nuit', periph:'Périphérise', bras:'Dans le bras', force:'Moins de force', fourm:'Fourmillements', cicat:'Cicatrice rouge',
  rouge:'Rougeur, chaleur', raideur:'Raideur', leve:'Ne lève plus', vomit:'Vomit, confus', change:'Différent d’avant', mdt:'Mal de tête', artic:'Autre articulation', oeil:'Œil rouge', fievre:'Fièvre',
  malaise:'Malaise', respire:'Essoufflement', bleu:'Main gonflée, bleue', infu:'Infection urinaire', saigne:'Saignements', dure:'Bosse dure', fatigue:'Fatigue', sport:'Sport', assis:'Trop assis',
  debout:'Trop debout', marche:'Trop marché', porte:'Port de charge', escal:'Escaliers', accr:'Accroupi', genoux:'À genoux', dormi:'Dormi dessus', brasl:'Bras en l’air', gestes:'Gestes répétés',
  appui:'Appui sur la main', ecrans:'Écrans', volant:'Écrans, volant', vitesse:'Vitesse, côtes', descente:'Descentes', longue:'Sortie longue', sauts:'Sauts', frappe:'Frappe, sprint', etire:'Étirements',
  brusque:'Geste brusque', croise:'Jambes croisées', pieds:'Pieds nus', chauss:'Chaussures', attelle:'Attelle oubliée', repas:'Repas sauté', trait:'Traitement changé', toux:'Toux, rhume',
  constip:'Constipation', cafe:'Café, thé', rapports:'Rapports', regles:'Règles', cambre:'Dos cambré', effort:'Effort', chaleur:'Chaleur', nouvmed:'Nouveau médicament', tourne:'Toux, rotation',
  travail:'Travail', apprehen:'Appréhension', central:'Centralise', dort:'Dort mieux', infil:'Infiltration', orthese:'Attelle', strap:'Strapping', semelle:'Semelles', chaussm:'Chaussures',
  poste:'Poste adapté', cafem:'Moins de café', transit:'Transit réglé', pessaire:'Pessaire', canne:'Canne', degonfl:'Dégonflé'};
var L38U_COMMUN = {pire:['seance', 'activite', 'choc', 'maison', 'nuit', 'sans'], perinee:['seance', 'toux', 'constip', 'maison', 'nuit', 'sans'], pareil:['facile', 'activite', 'peur', 'maison', 'nuit', 'sans'],
  mieux:['seance', 'exos', 'repos', 'medic']};
var L38U_PB = {lca:{p:['derob', 'gonfl', 'bloc'], b:['gonfl', 'apprehen', 'sport'], m:['degonfl']}, menisque:{p:['derob', 'gonfl', 'bloc'], b:['gonfl', 'accr', 'sport'], m:['degonfl', 'infil']},
  collateraux:{p:['derob', 'gonfl', 'sport'], b:['gonfl', 'apprehen', 'sport'], m:['degonfl', 'orthese']},
  'rotule-instable':{p:['deb', 'gonfl', 'sport'], b:['gonfl', 'apprehen', 'sport'], m:['degonfl', 'orthese']}, dag:{p:['derob', 'escal', 'assis'], b:['escal', 'assis', 'accr'], m:['strap', 'semelle']},
  rotulienne:{p:['claq', 'sauts', 'escal'], b:['sauts', 'escal', 'sport'], m:[]}, bandelette:{p:['descente', 'longue', 'chauss'], b:['descente', 'longue', 'chauss'], m:['chaussm']},
  'apophysite-genou':{p:['nuitm', 'sauts', 'genoux'], b:['sport', 'sauts', 'genoux'], m:[]}, arthrose:{p:['gonfl', 'derob', 'debout'], b:['debout', 'genoux', 'porte'], m:['infil', 'canne']},
  prothese:{p:['mollet', 'cicat', 'raideur'], b:null, m:['degonfl', 'canne']}, entorse:{p:['derob', 'gonfl', 'sport'], b:['gonfl', 'apprehen', 'sport'], m:['degonfl', 'orthese']},
  achille:{p:['claq', 'vitesse', 'sauts'], b:['vitesse', 'sauts', 'chauss'], m:['chaussm']}, aponevropathie:{p:['reposm', 'debout', 'pieds'], b:['debout', 'pieds', 'chauss'], m:['semelle', 'strap']},
  sstm:{p:['reposm', 'vitesse', 'chauss'], b:['vitesse', 'sauts', 'chauss'], m:['semelle', 'chaussm']}, 'fracture-fatigue':{p:['reposm', 'marche', 'sport'], b:['marche', 'sport', 'chauss'], m:[]},
  mollet:{p:['mollet', 'vive', 'vitesse'], b:['marche', 'vitesse', 'sport'], m:[]}, ischios:{p:['vive', 'frappe', 'assis'], b:['frappe', 'assis', 'sport'], m:[]},
  quadriceps:{p:['vive', 'frappe', 'escal'], b:['frappe', 'escal', 'sport'], m:[]}, aine:{p:['nuitm', 'frappe', 'sport'], b:['frappe', 'sport', 'gestes'], m:[]},
  tpi:{p:['assis', 'vitesse', 'etire'], b:['assis', 'vitesse', 'etire'], m:['poste']}, glutes:{p:['dormi', 'escal', 'croise'], b:['dormi', 'escal', 'croise'], m:['dort', 'infil']},
  cfa:{p:['bloc', 'assis', 'accr'], b:['assis', 'accr', 'sport'], m:['infil', 'poste']}, 'fracture-membre-inferieur':{p:['mollet', 'gonfl', 'marche'], b:null, m:['degonfl', 'canne']},
  lombalgie:{p:['periph', 'assis', 'porte'], b:['assis', 'porte', 'travail'], m:['central', 'poste']}, sciatique:{p:['periph', 'force', 'assis'], b:['assis', 'porte', 'travail'], m:['central', 'infil']},
  'stenose-lombaire':{p:['force', 'debout', 'marche'], b:['debout', 'marche', 'porte'], m:['infil', 'canne']}, spondylolyse:{p:['reposm', 'sport', 'cambre'], b:['sport', 'cambre', 'assis'], m:[]},
  'sacro-iliaque':{p:['debout', 'assis', 'marche'], b:['debout', 'assis', 'marche'], m:['poste']}, dorsalgie:{p:['nuitm', 'assis', 'porte'], b:['assis', 'porte', 'travail'], m:['dort', 'poste']},
  'fracture-fatigue-cote':{p:['respire', 'tourne', 'sport'], b:['tourne', 'porte', 'sport'], m:['dort']},
  cervicalgie:{p:['bras', 'volant', 'porte'], b:['volant', 'porte', 'travail'], m:['central', 'poste']}, ncb:{p:['periph', 'force', 'volant'], b:['volant', 'dormi', 'porte'], m:['central', 'infil']},
  'coup-du-lapin':{p:['bras', 'mdt', 'volant'], b:['volant', 'porte', 'travail'], m:['dort', 'poste']},
  'cephalee-tension':{p:['change', 'ecrans', 'repas'], b:['ecrans', 'repas', 'travail'], m:['dort', 'poste']}, commotion:{p:['vomit', 'ecrans', 'effort'], b:['ecrans', 'effort', 'travail'], m:['dort']},
  'defile-thoraco-brachial':{p:['bleu', 'brasl', 'porte'], b:['brasl', 'dormi', 'porte'], m:['dort', 'poste']},
  'epaule-irritable':{p:['leve', 'dormi', 'brasl'], b:['dormi', 'brasl', 'porte'], m:['dort', 'infil']},
  'epaule-raide':{p:['raideur', 'dormi', 'brusque'], b:['dormi', 'brusque', 'travail'], m:['dort', 'infil']},
  'epaule-arthrose':{p:['rouge', 'dormi', 'porte'], b:['dormi', 'porte', 'brasl'], m:['dort', 'infil']}, 'epaule-instable':{p:['deb', 'brasl', 'sport'], b:['apprehen', 'brasl', 'sport'], m:[]},
  'acromio-claviculaire':{p:['nuitm', 'dormi', 'porte'], b:['dormi', 'porte', 'sport'], m:['dort', 'infil']},
  epicondylalgie:{p:['gestes', 'porte', 'sport'], b:['gestes', 'porte', 'travail'], m:['orthese', 'infil']},
  epitrochlealgie:{p:['fourm', 'gestes', 'porte'], b:['gestes', 'porte', 'travail'], m:['orthese', 'poste']}, 'coude-posterieur':{p:['rouge', 'bloc', 'sport'], b:['appui', 'porte', 'sport'], m:[]},
  'fracture-coude':{p:['raideur', 'rouge', 'fourm'], b:null, m:['degonfl']}, 'canal-carpien':{p:['force', 'gestes', 'attelle'], b:['gestes', 'attelle', 'travail'], m:['orthese', 'infil']},
  quervain:{p:['gestes', 'porte', 'attelle'], b:['gestes', 'porte', 'attelle'], m:['orthese', 'infil']}, tfcc:{p:['appui', 'porte', 'attelle'], b:['appui', 'porte', 'attelle'], m:['orthese']},
  'doigts-ipp':{p:['gonfl', 'raideur', 'attelle'], b:['gonfl', 'attelle', 'sport'], m:['degonfl', 'orthese']}, 'fracture-poignet':{p:['fourm', 'gonfl', 'raideur'], b:null, m:['degonfl']},
  'scaphoide-scapholunaire':{p:['gonfl', 'appui', 'porte'], b:['appui', 'porte', 'attelle'], m:['orthese']},
  'rhumatisme-inflammatoire':{p:['artic', 'fievre', 'trait'], b:['trait', 'gestes', 'travail'], m:['trait', 'infil']},
  spondyloarthrite:{p:['oeil', 'fievre', 'trait'], b:['trait', 'assis', 'travail'], m:['trait', 'dort']},
  'equilibre-chutes':{p:['malaise', 'fatigue', 'trait'], b:['fatigue', 'trait'], m:['canne', 'trait']},
  'neurologie-marche':{p:['force', 'fatigue', 'trait'], b:['fatigue', 'trait', 'chaleur'], m:['canne', 'trait']},
  'souffle-deconditionnement':{p:['respire', 'malaise', 'toux'], b:['toux', 'fatigue', 'trait'], m:['trait']},
  'paroi-abdominale':{p:['dure', 'porte', 'toux'], b:['porte', 'toux', 'constip'], m:['transit']}, 'post-partum':{p:['saigne', 'porte', 'sport'], b:null, m:['transit'], per:1},
  iue:{p:['infu', 'porte', 'sport'], b:null, m:['transit', 'pessaire'], per:1}, hav:{p:['infu', 'cafe', 'nouvmed'], b:null, m:['cafem', 'transit'], per:1},
  mixte:{p:['infu', 'cafe', 'porte'], b:null, m:['cafem', 'transit'], per:1}, prolapsus:{p:['porte', 'debout', 'sport'], b:null, m:['pessaire', 'transit'], per:1},
  douleur:{p:['rapports', 'regles', 'assis'], b:null, m:['transit'], per:1}, 'perinee-chirurgie':{p:['saigne', 'fievre', 'porte'], b:null, m:['transit'], per:1}};
var L38U_REG = {genou:['derob', 'gonfl', 'sport'], cheville:['derob', 'gonfl', 'sport'], pied:['reposm', 'debout', 'chauss'], jambe:['mollet', 'vitesse', 'chauss'], cuisse:['vive', 'frappe', 'assis'],
  hanche:['assis', 'escal', 'sport'], lombaire:['periph', 'assis', 'porte'], thoracique:['nuitm', 'assis', 'porte'], cervical:['bras', 'volant', 'porte'], tete:['change', 'ecrans', 'effort'],
  epaule:['leve', 'dormi', 'brasl'], coude:['gestes', 'porte', 'sport'], poignet:['gestes', 'appui', 'porte'], agee:['malaise', 'fatigue', 'trait'], autre:['fatigue', 'trait'],
  perinee:['infu', 'porte', 'sport']};
var L38T10 = L38T9; try { if (localStorage.getItem('kine-avant-t10') === '1') L38T10 = false; } catch (z) { /* la page du jour */ }
function l38uListe(k, ev) { var r = k.charAt(0) === '~' ? k.slice(1) : '', g = L38U_REG[r] || [], p = L38U_PB[k] || {p: g, b: g, m: [], per: r === 'perinee'};
  return ev === 'mieux' ? L38U_COMMUN.mieux.concat(p.m) : ev === 'pareil' ? (p.b || []).concat(L38U_COMMUN.pareil) : p.p.concat(p.per ? L38U_COMMUN.perinee : L38U_COMMUN.pire); }
var l38uMieux = function (v) { return v === 'mieux' || v === 'plutot-mieux'; };
var l38uFd = function (o) { return L38T10 && o.c !== 'r' && (o.x || '').indexOf('d') >= 0; };
/* fin du lot DT (l38u) */
function l38t9Raisons(y, ev, notees) { if (L38T10 && y && y[6]) { var U = l38uMieux(ev) ? 'mieux' : l35tlPire(ev) ? 'moins' : ev === 'pareil' && y[5] ? 'pareil' : ''; if (!U) return []; U = l38uListe(y[6], U); return U.concat((notees || []).filter(function (x) { return U.indexOf(x) < 0; })).map(function (x) { return [x, L38U_MOTS[x] || L38T9_MOTS[x] || x]; }); } if (!L38T9) return l35tlPire(ev) ? L35TL_PQ : []; var F = L38T9_PQ[(y && y[6]) || 'tous'] || L38T9_PQ.tous, k = l35tlPire(ev) ? F.moins : ev === 'pareil' && y && y[5] ? F.pareil : [];
  return k.map(function (x) { return [x, L38T9_MOTS[x] || x]; }).concat(k.length ? (notees || []).filter(function (x) { return k.indexOf(x) < 0; }).map(function (x) { return [x, (L35TL_PQ.filter(function (q) { return q[0] === x; })[0] || [x, L38T9_MOTS[x] || x])[1]]; }) : []); }
var L35TL_MAISON = [['faits', 'Faits'], ['partiel', 'En partie'], ['non', 'Pas faits']];
var l35tlPire = function (v) { return v === 'moins' || v === 'plutot-pire'; };
/* l'entrée légère : les questions, relues une à une */
function l35tlLire(b, o) { if (typeof b.x !== 'string' || !o.k) return o; o.tl = 1; o.x = b.x.replace(/[^rfod]/g, '').slice(0, 4);
  var ent = function (v, a, z) { return typeof v === 'number' && Number.isFinite(v) && v >= a && v <= z ? v : null; }, ids = function (v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : ''; };
  var L = function (v, n) { return Array.isArray(v) ? v.slice(0, n).filter(Array.isArray) : []; };
  var P = L(b.p, 4).map(function (y0) { var y = y0, q = [ids(y[0]), txt(y[1], 60), y[2] === 1 ? 1 : 0, y[3] === 1 ? 1 : l33tDate(y[3]) || 0].concat(typeof y[4] === 'number' && y[4] >= 0 && y[4] <= 10 ? [Math.round(y[4])] : txt(y[5], 40) ? [-1] : [], txt(y[5], 40) ? [txt(y[5], 40)] : []); if (L38T10 && typeof y[6] === 'string' && /^~?[a-z0-9-]{1,40}$/.test(y[6])) { while (q.length < 6) q.push(q.length === 4 ? -1 : ''); q.push(y[6]); if (txt(y[7], 240)) q.push(txt(y[7], 240)); } return q; }).filter(function (y) { return y[0] || y[2] || y[3]; }); if (P.length) o.p = P;
  if (!L38T9) { var w = ent(b.w, -1, 10); if (w != null) o.w = Math.round(w); if (b.h === 1) o.h = 1; }
  if (L38T9 && P.length && (b.dv === 'b' || l33tDate(b.dv))) o.dv = b.dv === 'b' ? 'b' : l33tDate(b.dv);   /* la séance d'avant, ou « b » : le bilan */
  /* 3.8-test9 : la douleur de la semaine (w), le programme maison (h) et « Depuis le début » hors réévaluation (un lien d'avant les porte encore) ne se demandent plus */
  if (L38T9 && o.c !== 'r') { P.forEach(function (y) { y[3] = 0; }); if (o.p) { o.p = P.filter(function (y) { return y[0] || y[2]; }); if (!o.p.length) delete o.p; } }
  var M = L(b.m, 3).map(function (y) { var u = txt(y[3], 12); return [ids(y[0]), txt(y[1], 60), ent(y[2], -1, 10) == null ? -1 : y[2], u, u && typeof y[4] === 'number' && Number.isFinite(y[4]) ? y[4] : '', ent(y[5], 0, 3) || 0, ids(y[6])]; }).filter(function (y) { return y[0] && y[1]; }); if (M.length) o.m = M;
  var S = L(b.s, 6).map(function (y) { return [txt(y[0], 60), y[1] === 'km' ? 'km' : 'h']; }).filter(function (y) { return y[0]; }); if (S.length) o.s = S;
  var A = L(b.a, 3).map(function (y) { return [ids(y[0]), txt(y[1], 90)]; }).filter(function (y) { return y[0] && y[1]; }); if (A.length) o.a = A;
  var T = L(b.t, 3).map(function (y) { return [ids(y[0]), txt(y[1], 60)]; }).filter(function (y) { return y[0] && y[1]; }); if (T.length) o.tt = T;
  return o; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { return o ? l35tlLire(b, o) : o; } catch (z) { return o; } }; })(l35gEntree);
/* 3.5, lot MX : le rang, dans o.p, du problème d'un marqueur ; par son id (m[6]) d'abord, -1 s'il n'y est pas ; un lien d'avant, sans id : son rang (m[5]) */
function l35mxPb(P, m) { if (m[6]) { for (var i = 0; i < (P || []).length; i++) if (P[i][0] === m[6]) return i; return -1; } return m[5] || 0; }
/* ce qui est demandé, ce qui est noté */
/* 3.5-test11 : fin de séance et clé (Antoine, 15/12) : « Effort de la séance » seulement pour une séance de renforcement, c'est-à-dire des exercices
   préparés pour aujourd'hui (la carte « Exercices » le dit, xe[0] = 0), ou au moins un exercice coché fait ici (ce qui range la séance en Renfo au Mac) ;
   plus de « En fin de séance » (Mieux, Pareil, Pire) : la clé ap ne part plus (le Mac la lit encore d'un téléphone d'avant). */
function l35ft2Renfo(o, s) { var xe = o.xe || [], ex = (s && s.ex) || {}; return (xe[0] === 0 && xe.length > 1) || Object.keys(ex).some(function (k) { return ex[k] && ex[k].f; }); }
var l35ft2Effort = function (o, s) { return (o.x || '').indexOf('r') < 0 && l35ft2Renfo(o, s); };
var l35tlFinDem = function (o, s) { return !!((o.tt || []).length || l35ft2Effort(o, s) || l38uFd(o)); };
function l35tlFinNote(o, s) { return !!((s.fd && l38uFd(o)) || (s.rpe && l35ft2Effort(o, s)) || (s.rt && Object.keys(s.rt).length)); }
function l35tlCompte(e) { var o = e.o, s = e.s || {}, N = 0, n = 0, q = function (on, ok) { if (!on) return; N++; if (ok) n++; };
  if (!L38T9) q(o.ld, s.ld); (o.p || []).forEach(function (y, i) { var r = (s.pb || {})[i] || {}; q(y[2], r.ev); q(y[3], r.dp); });
  q(o.w != null, s.dw != null); (o.m || []).forEach(function (y) { var r = (s.mq || {})[y[0]]; q(1, r && r.g != null); });
  q(o.h, s.mh); q((o.s || []).length, s.sp && Object.keys(s.sp).length); (o.a || []).forEach(function (y) { q(1, (s.at || {})[y[0]]); }); q(l35tlFinDem(o, s), l35tlFinNote(o, s));
  return {N: N, n: n, note: n > 0 || !!s.ld || !!(s.mo && String(s.mo).trim()) || !!(s.mq && Object.keys(s.mq).length) || !!(s.pb && Object.keys(s.pb).length)}; }
l33tEtat = (function (f) { return function (e) { if (!l35gEstJ(e) || !e.o.tl) return f.apply(this, arguments); var c = l35tlCompte(e);
  return {n: c.n, N: c.N, note: c.note ? 1 : 0, quoi: '', etat: e.r && c.note ? 'renvoye' : !c.note ? 'afaire' : c.n >= c.N ? 'pret' : 'encours'}; }; })(l33tEtat);
/* le retour : le lendemain et tout ce qui est noté */
function l35tlRetourJ(e, h) { var o = e.o, s = e.s || {}, r = {e: o.e || '', t: 'x', pv: VERSION_PRATICIEN, m: 'j', d: auj(), h: h}; if (s.ld) r.ld = s.ld; if (!o.tl) return r;
  var l = function (src, fn) { return (src || []).map(fn).filter(Boolean); };
  var pb = l(o.p, function (y, i) { var z = (s.pb || {})[i] || {}; return z.ev || z.dp ? [y[0], z.ev || '', z.ev && z.pq && l38t9Raisons(y, z.ev).length ? z.pq : [], z.dp || ''] : null; }); if (pb.length) r.pb = pb;
  if (o.w != null && s.dw != null) r.dw = s.dw;
  var mq = l(o.m, function (y) { var z = (s.mq || {})[y[0]]; return z && (z.g != null || z.r != null) ? [y[0], z.g != null ? z.g : null, z.r != null ? z.r : ''] : null; }); if (mq.length) r.mq = mq;
  if (o.h && s.mh) r.mh = s.mh;
  var sp = l(o.s, function (y, i) { var v = (s.sp || {})[i]; return typeof v === 'number' ? [y[0], v, y[1]] : null; }); if (sp.length) r.sp = sp;
  var at = l(o.a, function (y) { var v = (s.at || {})[y[0]]; return v ? [y[0], v] : null; }); if (at.length) r.at = at;
  if (s.mo && String(s.mo).trim() && (o.x || '').indexOf('o') < 0) r.mo = String(s.mo).trim().slice(0, 2000);
  if (s.fd && l38uFd(o)) r.fd = Number(s.fd);
  if (s.rpe && l35ft2Effort(o, s)) r.rpe = Number(s.rpe);
  var rt = l(o.tt, function (y) { var v = (s.rt || {})[y[0]]; return v ? [y[0], v] : null; }); if (rt.length) r.rt = rt;
  return r; }
/* la fiche : les questions sous le lendemain */
function l35tlB(id, k, c, v, on, lab, cls) { return '<button type="button"' + (cls ? ' class="' + cls + '"' : '') + ' data-l35tl="' + k + '" data-id="' + esc(id) + '" data-c="' + esc(c) + '" data-v="' + esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + lab + '</button>'; }
function l35tlCurseur(id, k, c, liste, cur, lab) { return '<div class="l35tl-cur" role="group" aria-label="' + esc(lab) + '">' + liste.map(function (x) { return l35tlB(id, k, c, x[0], cur === x[0], esc(x[1])); }).join('') + '</div>'; }
function l35tlOnze(id, k, c, a, z, cur, der, lab) { var h = '', cls = z - a > 9 ? 'l35tl-onze' : 'l35tl-dix'; for (var i = a; i <= z; i++) h += l35tlB(id, k, c, String(i), cur === i, String(i), der === i && cur == null ? 'l35tl-der' : '');
  return '<div class="' + cls + '" role="group" aria-label="' + esc(lab) + '">' + h + '</div>'; }
function l35tlPuces(id, k, c, liste, cur, lab) { return '<div class="l35tl-ch" role="group" aria-label="' + esc(lab) + '">' + liste.map(function (x) { return l35tlB(id, k, c, x[0], Array.isArray(cur) ? cur.indexOf(x[0]) >= 0 : cur === x[0], esc(x[1])); }).join('') + '</div>'; }
var l35tlDepLab = function (d) { return d === 1 ? 'Depuis le début' : 'Depuis le ' + l33tDfr(d); };
function l35tlBlocEv(e, y, i) { var id = e.id, z = ((e.s || {}).pb || {})[i] || {}, h = '';
  if (y[2]) { var o = e.o, dep = !L38T9 ? 'Depuis la dernière séance' : o.dv === 'b' ? 'Depuis le bilan' : o.dv || o.ld ? 'Depuis le ' + l33tDfr(o.dv || o.ld) : 'Depuis la dernière séance', pq = l38t9Raisons(y, z.ev, z.pq);
    h += '<div class="l35tl-q">' + esc(dep) + '</div>' + l35tlCurseur(id, 'ev', i, L35TL_CUR, z.ev || '', dep);
    if (pq.length) h += '<div class="l35tl-q l35tl-q2">' + (l38uMieux(z.ev) ? 'Grâce à quoi ?' : 'Pourquoi') + (l35tlPire(z.ev) || l38uMieux(z.ev) ? '' : '<small> · ' + esc(y[5]) + '</small>') + '</div>'
      + (L38T10 && y[6] ? l35tlPuces(id, 'pq', i, pq, z.pq || [], l38uMieux(z.ev) ? 'Grâce à quoi ?' : 'Pourquoi').replace('l35tl-ch', 'l35tl-ch l38u-gr') + (z.ev === 'pareil' && y[7] && (z.pq || []).indexOf('sans') >= 0 ? '<p class="l38u-plan"><b>Ton plan</b> ' + esc(y[7]) + '.</p>' : '')
        : l35tlPuces(id, 'pq', i, pq, z.pq || [], 'Pourquoi')); }
  return h; }
function l35tlDep(e, y, i) { var z = ((e.s || {}).pb || {})[i] || {}; var t = L38T9 ? 'Depuis le bilan' : l35tlDepLab(y[3]); return y[3] ? '<div class="l35tl-q">' + esc(t) + (L38T9 ? '' : '<small> · une fois par mois</small>') + '</div>' + l35tlPuces(e.id, 'dp', i, L35TL_EVOL, z.dp || '', t) : ''; }
function l35tlMq(e, y) { var id = e.id, z = ((e.s || {}).mq || {})[y[0]] || {}, u = y[3], h = '<div class="l35tl-mq"><div class="l35tl-q">' + esc(y[1]) + (y[2] >= 0 ? '<small> · ' + y[2] + '/10 la fois d’avant</small>' : '') + '</div>'
    + l35tlOnze(id, 'mq', y[0], 0, 10, z.g == null ? null : z.g, y[2] >= 0 ? y[2] : null, y[1] + ', gêne de 0 à 10');
  if (u === 'o') h += '<div class="l35tl-rep"><span>repère</span>' + l35tlPuces(id, 'rp', y[0], [['oui', 'Oui'], ['non', 'Non']], z.r == null ? '' : z.r ? 'oui' : 'non', y[1] + ', possible ou non') + '</div>';
  else if (u) { var base = z.r != null ? z.r : typeof y[4] === 'number' ? y[4] : null;
    h += '<div class="l35tl-rep"><span>repère</span><span class="l35tl-pm">' + l35tlB(id, 'rp', y[0], '-1', false, '−', 'l35tl-pmb') + l35tlB(id, 'rp', y[0], '0', z.r != null, base == null ? '—' : esc(String(base).replace('.', ',')) + ' ' + esc(u), 'l35tl-val' + (z.r == null ? ' l35tl-gris' : '')) + l35tlB(id, 'rp', y[0], '+1', false, '+', 'l35tl-pmb') + '</span></div>'; }
  return h + '</div>'; }
var L35TL_GENE = '<p class="petit">la gêne, de 0 (pas du tout) à 10 (impossible)</p>';
function l35tlHtml(e) { var o = e.o, s = e.s || {}, id = e.id, P = o.p || [], M = o.m || [], deux = P.some(function (y) { return y[0]; }), h = '', x = o.x || '', sec = function (k, t, corps, cls) { return '<section class="carte l35tl-c' + (cls ? ' ' + cls : '') + '" id="l35tl-' + k + '">' + (t ? '<div class="gt">' + t + '</div>' : '') + corps + '</section>'; };
  var ch = l35ftChoix(e);   /* 3.5, lot FT (point 9) : plusieurs problèmes, le ou les problèmes traités choisis d'abord, rien d'avance */
  if (ch) h += '<div class="l35tl-c l35ft-pt" id="l35ft-pt"><div class="l35tl-q">Problème traité aujourd’hui<small> · un ou plusieurs</small></div><div class="l35tl-ch" role="group" aria-label="Problème traité aujourd’hui">'
    + P.map(function (y, i) { return l35tlB(id, 'pt', String(i), '1', !!ch[i], esc(y[1] || 'Problème ' + (i + 1))); }).join('') + '</div></div>';
  if (!deux && P[0] && P[0][2]) h += sec('ev', '', l35tlBlocEv(e, P[0], 0));
  if (deux) P.forEach(function (y, i) { if (ch && !ch[i]) return; var mq = M.filter(function (m) { return l35mxPb(P, m) === i; });
    h += sec('pb-' + i, '', '<h2 class="l35tl-pbn">' + esc(y[1] || 'Problème ' + (i + 1)) + '</h2>' + l35tlBlocEv(e, y, i) + l35ftDwp(e, y, i, ch) + l35tlDep(e, y, i) + (mq.length ? '<div class="l35tl-q l35tl-q3">Marqueurs patient</div>' + L35TL_GENE + mq.map(function (m) { return l35tlMq(e, m); }).join('') : ''), 'l35tl-pb'); });
  if (o.w != null && !l35ftPlusieurs(ch)) h += sec('dw', 'Douleur de la semaine', '<p class="petit">la pire des 7 derniers jours' + (o.w >= 0 ? ' · le point : la fois d’avant (' + o.w + ')' : '') + '</p>' + l35tlOnze(id, 'dw', '', 0, 10, s.dw == null ? null : s.dw, o.w >= 0 ? o.w : null, 'Douleur de la semaine, de 0 à 10'));
  var mqs = deux ? M.filter(function (m) { var j = l35mxPb(P, m); return !P[j] || !P[j][0]; }) : M;   /* (lot FT : ceux-là ne sont sous aucun problème, toujours montrés) */ if (mqs.length) h += sec('mq', 'Marqueurs patient', L35TL_GENE + mqs.map(function (m) { return l35tlMq(e, m); }).join(''));
  if (o.h) h += sec('mh', 'Programme maison', l35tlPuces(id, 'mh', '', L35TL_MAISON, s.mh || '', 'Programme maison'));
  if (!deux && P[0] && P[0][3]) h += sec('dp', '', l35tlDep(e, P[0], 0));
  if ((o.s || []).length) h += sec('sp', 'Sport, la semaine passée', '<p class="petit">un nombre par sport</p>' + o.s.map(function (y, i) { var v = (s.sp || {})[i];
    return '<label class="l35tl-sp"><span>' + esc(y[0]) + '</span><input type="text" inputmode="decimal" data-l35tl-in="sp" data-id="' + esc(id) + '" data-c="' + i + '" value="' + (typeof v === 'number' ? esc(String(v).replace('.', ',')) : '') + '" aria-label="' + esc(y[0] + ', en ' + (y[1] === 'km' ? 'km' : 'heures')) + '" autocomplete="off"><em>' + (y[1] === 'km' ? 'km' : 'h') + '</em></label>'; }).join(''));
  if ((o.a || []).length) h += sec('at', 'En attente', o.a.map(function (y) { return '<div class="l35tl-at"><div class="l35tl-q">' + esc(y[1]) + '</div>' + l35tlPuces(id, 'at', y[0], [['r', 'Reçu'], ['p', 'Pas encore']], (s.at || {})[y[0]] || '', y[1]) + '</div>'; }).join(''));
  if (x.indexOf('o') < 0) h += '<section class="l35tl-mots" id="l35tl-mots"><div class="l35tl-q">Ses mots<small> · dictés ou tapés, sans nom</small></div>'   /* lot FT (point 6) : le champ et le micro déjà là, plus de « + Ses mots » */
    + '<div class="rnote l35tl-mo l35ft-mots"><textarea id="l35tl-mo" data-l35tl-in="mo" data-id="' + esc(id) + '" rows="1" maxlength="2000" placeholder="Ce qu’il raconte" aria-label="Ses mots">' + esc(s.mo || '') + '</textarea>'
    + '<button class="micb" data-l35tl="dicter" data-id="' + esc(id) + '" data-c="" data-v="" aria-pressed="' + !!V.l35tlDic + '" aria-label="' + (V.l35tlDic ? 'Arrêter la dictée' : 'Dicter ses mots') + '">' + MICRO + '</button></div></section>';
  if (l35tlFinDem(o, s)) { var fo = true, T = o.tt || [], corps = '';   /* lot FT (point 10) : « À la fin » dépliée d'office au téléphone */
    if (l38uFd(o)) corps += '<div class="l35tl-q l38u-fd">Douleur de séance</div>' + l35tlOnze(id, 'fd', '', 0, 10, s.fd ? Number(s.fd) : null, null, 'Douleur de séance, de 0 à 10');
    if (fo) { if (l35ft2Effort(o, s)) corps += '<div class="l35tl-q l35ft2-rpe">Effort de la séance</div><p class="petit">ressenti par le patient, de 1 à 10</p>' + l35tlOnze(id, 'rpe', '', 1, 10, s.rpe ? Number(s.rpe) : null, null, 'Effort de la séance, ressenti par le patient, de 1 à 10');
      if (T.length) corps += T.map(function (y) { return '<div class="l35tl-q">Retest · ' + esc(y[1]) + '</div>' + l35tlCurseur(id, 'rt', y[0], L35TL_RT, (s.rt || {})[y[0]] || '', 'Retest : ' + y[1]); }).join(''); }
    h += '<section class="carte l35tl-c l35tl-fin" id="l35tl-fin">' + corps + '</section>'; }
  return h; }
l35gRendreFiche = (function (f) { return function (id) { var y = V.l35tlY; V.l35tlY = null; f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || V.l35gFiche !== id) return;
  var z = document.getElementById('l35g-ld') || document.getElementById('l35g-sous'); if (z) z.insertAdjacentHTML('afterend', l35tlHtml(e)); var r = document.getElementById('l35g-rien'); if (r && r.parentNode) r.parentNode.removeChild(r);
  app.classList.add('l35tl-fiche'); if (y != null) window.scrollTo(0, y); } catch (x) { /* la fiche de la version 8 */ } }; })(l35gRendreFiche);
function l35tlRedessiner(id) { V.l35tlY = window.scrollY || 0; l35gRendreFiche(id); }
/* les touches */
function l35tlClic(el) { var k = el.dataset.l35tl, id = el.dataset.id, c = el.dataset.c || '', v = el.dataset.v, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl) return;
  if (k === 'fin') { V.l35tlFin = V.l35tlFin === id ? null : id; l35tlRedessiner(id); if (V.l35tlFin) { var f = document.getElementById('l35tl-fin'); if (f && f.scrollIntoView) f.scrollIntoView({block: 'nearest'}); } return; }
  if (k === 'mots') { V.l35tlMots = V.l35tlMots === id ? null : id; l35tlRedessiner(id); var t = document.getElementById('l35tl-mo'); if (t) t.focus(); return; }
  if (k === 'dicter') { l35tlDicter(id); return; }
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, sub = function (n) { return (s[n] = s[n] && typeof s[n] === 'object' ? s[n] : {}); }, bas = function (o, q) { if (o[q] === v) delete o[q]; else o[q] = v; };
  if (k === 'ev' || k === 'dp') { var P = sub('pb'), z = P[c] = P[c] || {}, av = z.ev; bas(z, k); if (z.pq && k === 'ev' && L38T10 && l38uMieux(av) !== l38uMieux(z.ev)) z.pq = []; if (z.pq) { var R9 = l38t9Raisons((e.o.p || [])[c], z.ev).map(function (q) { return q[0]; }); z.pq = z.pq.filter(function (q) { return R9.indexOf(q) >= 0; }); if (!z.pq.length) delete z.pq; } if (!Object.keys(z).length) delete P[c]; }
  else if (k === 'pq') { var P2 = sub('pb'), z2 = P2[c] = P2[c] || {}, l = Array.isArray(z2.pq) ? z2.pq : []; z2.pq = l.indexOf(v) >= 0 ? l.filter(function (q) { return q !== v; }) : l.concat([v]); if (!z2.pq.length) delete z2.pq; }
  else if (k === 'dw') { var n = Number(v); if (s.dw === n) delete s.dw; else s.dw = n; }
  else if (k === 'mq') { var M = sub('mq'), w = M[c] = M[c] || {}, g = Number(v); if (w.g === g) delete w.g; else w.g = g; if (!Object.keys(w).length) delete M[c]; }
  else if (k === 'rp') { var M2 = sub('mq'), w2 = M2[c] = M2[c] || {}, m = (e.o.m || []).filter(function (y) { return y[0] === c; })[0]; if (!m) return;
    if (m[3] === 'o') { var b = v === 'oui' ? 1 : 0; if (w2.r === b) delete w2.r; else w2.r = b; }
    else { var base = w2.r != null ? w2.r : typeof m[4] === 'number' ? m[4] : 0; if (v === '0') { if (w2.r != null) delete w2.r; else w2.r = base; } else w2.r = Math.max(0, Math.round((base + Number(v)) * 10) / 10); }
    if (!Object.keys(w2).length) delete M2[c]; }
  else if (k === 'mh') bas(s, k);
  else if (k === 'fd') { if (s.fd === v) delete s.fd; else s.fd = v; }
  else if (k === 'rpe') { if (s.rpe === v) delete s.rpe; else s.rpe = v; }
  else if (k === 'at' || k === 'rt') { var A = sub(k); if (A[c] === v) delete A[c]; else A[c] = v; }
  else return;
  ['pb', 'mq', 'at', 'rt', 'sp'].forEach(function (q) { if (s[q] && !Object.keys(s[q]).length) delete s[q]; });
  s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tlRedessiner(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35tl]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l35tlClic(el); });
/* la saisie : le sport, ses mots (sans redessiner, le clavier reste) */
function l35tlEcrireIn(id, q, c, val) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl) return; var s = e.s = e.s && typeof e.s === 'object' ? e.s : {};
  if (q === 'mo') { var t = String(val).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, 2000); if (t.trim()) s.mo = t; else delete s.mo; }
  else if (q === 'sp') { var raw = String(val).trim().replace(',', '.'), n = Number(raw), y = (e.o.s || [])[Number(c)]; if (!y) return; var sp = s.sp = s.sp && typeof s.sp === 'object' ? s.sp : {};
    if (raw === '' || !Number.isFinite(n) || n < 0 || n > (y[1] === 'km' ? 1000 : 100)) delete sp[c]; else sp[c] = Math.round(n * 10) / 10; if (!Object.keys(sp).length) delete s.sp; }
  else return;
  s.h = Date.now(); e.r = 0; l33tEcrire(J); }
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l35tlIn || B) return; l35tlEcrireIn(t.dataset.id, t.dataset.l35tlIn, t.dataset.c || '', t.value); });
app.addEventListener('change', function (ev) { var t = ev.target; if (!t || !t.dataset || t.dataset.l35tlIn !== 'sp' || B) return; var id = t.dataset.id; l362blApres(t, function () { if (V.l35gFiche === id) l35tlRedessiner(id); }); });
/* 3.6.2, lot BL : une valeur tapée se redessine après le clic en cours : sinon le bouton touché juste après disparaît avant son clic, et l'appui est perdu */
function l362blApres(t, f) { var fait = 0, go = function () { if (fait) return; fait = 1; document.removeEventListener('click', go); var a = document.activeElement; if (t.isConnected && !(a && a !== t && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)))) f(); }; document.addEventListener('click', go); setTimeout(go, 400); }
/* point 7 : ses mots, dictés (la dictée de la note de réévaluation, « sans nom ») */
/* JT-A : quitter un patient arrête le micro ; ce qui est déjà écrit reste chez lui */
function dicQuitter() { ['l35tlDic', 'b5Dic', 'tbDic', 'dic'].forEach(function (k) { var d = V[k]; if (!d) return; V[k] = null; try { d.rec.abort(); } catch (z) { /* déjà arrêtée */ } }); }
function l35tlDicter(id) { var t = document.getElementById('l35tl-mo'), SR = l27bSR(); if (!t) return;
  if (V.l35tlDic) { try { V.l35tlDic.rec.stop(); } catch (z) { /* déjà arrêtée */ } return; }
  if (!SR) { l27bClavier('l35tl-mo'); return; }
  var rec; try { rec = new SR(); } catch (z) { V.l27bSans = 1; l27bClavier('l35tl-mo'); return; }
  var d = V.l35tlDic = {rec: rec, base: String(t.value || '').replace(/\s+$/, ''), fin: ''}; rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
  var maj = function () { var b = app.querySelector('[data-l35tl=dicter]'); if (b) { b.setAttribute('aria-pressed', String(V.l35tlDic === d)); b.classList.toggle('l27b-ecoute', V.l35tlDic === d); } };
  rec.onresult = function (ev) { if (V.l35tlDic !== d || !ev || !ev.results) return; var prov = ''; for (var i = ev.resultIndex || 0; i < ev.results.length; i++) { var r = ev.results[i], x = r && r[0] ? String(r[0].transcript || '') : ''; if (r && r.isFinal) d.fin += x; else prov += x; }
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(), v = brPlein('l35tl-mo', d.base && neuf ? d.base + ' ' + neuf : d.base || neuf, 2000, d.rec), z = document.getElementById('l35tl-mo'); if (z && V.l35gFiche === id) z.value = v; l35tlEcrireIn(id, 'mo', '', v); };
  rec.onend = function () { if (V.l35tlDic === d) V.l35tlDic = null; maj(); };
  rec.onerror = function () { if (V.l35tlDic === d) V.l35tlDic = null; maj(); };
  try { rec.start(); } catch (z) { V.l35tlDic = null; l27bClavier('l35tl-mo'); return; } maj(); }
/* le lendemain : un second toucher annule sans effacer le reste ; la fiche reste ouverte quand il y a d'autres questions */
l35gClic = (function (f) { return function (el) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === el.dataset.id && l35gEstJ(x); })[0];
  if (!e || !e.o.tl || el.dataset.l35g !== 'ld' || !e.o.ld) return f.apply(this, arguments);
  var v = el.dataset.v === 'pas' ? 'pas' : 'normale', s = e.s = e.s && typeof e.s === 'object' ? e.s : {}; if (s.ld === v) delete s.ld; else s.ld = v; s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tlRedessiner(e.id); }; })(l35gClic);
/* une entrée avec des questions s'ouvre sur sa fiche, même sans lendemain et avec une seule grille (la grille s'ouvre de la fiche) */
l33tRendreListe = (function (f) { return function () { var r = f.apply(this, arguments); try { var L = l33tListe();
  [].forEach.call(document.querySelectorAll('#l33t-liste li.l35g-li'), function (li) { var e = L.filter(function (x) { return x.id === li.getAttribute('data-l35g-id') && l35gEstJ(x); })[0], b = li.querySelector('.l33t-pt');
    if (e && e.o.tl && b && b.getAttribute('data-id') !== e.id) b.setAttribute('data-id', e.id); }); } catch (z) { /* la liste d'avant */ } return r; }; })(l33tRendreListe);
/* ===== fin du lot TL de la 3.5 (praticien) ===== */
/* ===== 3.5, lot TS (l35ts), praticien version 10 : le téléphone du praticien, la suite (audits/telephone-14-12/suite/DECISIONS.md, décisions d'Antoine
   du 14/12, seconde et troisième pages). Trois chantiers, dans l'ordre :
   1. « Ma journée » en une ligne par patient (points 6, A, et 7 ; le code couleur de la troisième page) : le nom, puis la région et ce qui change la façon de
      le recevoir (une réévaluation en ocre ; un bilan à terminer, un premier rendez-vous, des points à compléter en bleu), en écriture discrète ; à droite,
      l'anneau à crans du Mac, un cran par carte de la fiche, fermé en vert quand c'est fait : la rangée se réduit sur place et dit « à renvoyer », puis
      « renvoyé » ; un « ! » rouge pour un drapeau rouge présent, le seul rouge. En bas, une barre fixe « n à renvoyer · puis ⌘V au Mac » et « Renvoyer au
      Mac », seulement quand il y a quelque chose à renvoyer. « Coller la journée » et « Tout effacer de ce téléphone » passent dans le menu « ⋯ » ; sans
      journée, « Coller la journée » reste au milieu de l'écran. Les couleurs sont dans quelques variables CSS (--l35ts-…).
   2. la carte « Exercices » de la fiche ; 3. la carte « À compléter dans le bilan » (plus bas).
   Gardé sur ce téléphone : e.f, e.r du lot G ; e.s.ex, e.s.xa (les exercices), e.s.bi (le bilan). VERSION_PRATICIEN reste 5. ===== */
/* --- chantier 1 : « Ma journée » --- */
/* --- le code couleur de la rangée (troisième page, répondue le 14/12 à 16 h 03) : une couleur par chose, toujours la même : l'ocre (--vig) une réévaluation
   ou des tests, le bleu (--prep) le bilan (bilan à terminer, premier rendez-vous, points à compléter), le vert (--ok) fait, le rouge (--alerte) une alerte
   seulement ; une couleur n'est jamais seule (le mot reste écrit, en écriture discrète : mots entiers, minuscules, sans gras). L'état se lit à droite :
   l'anneau à crans du Mac (l30fAnneau), un cran par carte de la fiche ; une rangée faite dit « à renvoyer », puis « renvoyé ». --- */
var l35tsSorteQ = function (o) { return o.c === 'r' ? 'rv' : o.c === 'b' || o.c === 'p' ? 'bi' : ''; };
var l35tsQuoi = function (o) { if (!o.q) return ''; var t = o.c === 'b' && /^Bilan à compl/.test(o.q) ? 'Bilan à terminer' : o.q, k = l35tsSorteQ(o);   /* « Bilan à terminer » partout */
  return '<span class="l35ts-q' + (k ? ' l35ts-q-' + k : '') + '">' + esc(lc0(t)) + '</span>'; };
var l35tsLigneSous = function (e) { var o = e.o; return [o.rg ? esc(o.rg) : '', l35tsQuoi(o)].filter(Boolean).join(' · '); };
/* les crans : une carte de la fiche chacun ; on : quelque chose y est noté. « À lui demander », « Exercices », « En fin de séance », les tests (ou la réévaluation),
   et ce qu'un autre chantier ajoute (L35TS_CRANS : le bilan à compléter). */
var L35TS_CRANS = [];
function l35tsCrans(L, e) { var o = e.o, s = e.s || {}, c = [], G = l35gGrilles(L, e.id), ob = function (x) { return !!(x && typeof x === 'object' && Object.keys(x).length); };
  if (o.tl) { var P = o.p || [], dem = !!((!L38T9 && o.ld) || P.some(function (y) { return y[2] || y[3]; }) || o.w != null || (o.m || []).length || o.h || (o.s || []).length || (o.a || []).length || (o.x || '').indexOf('o') < 0);
    if (dem) c.push({k: 'dem', on: !!(s.ld || ob(s.pb) || s.dw != null || ob(s.mq) || s.mh || ob(s.sp) || ob(s.at) || (s.mo && String(s.mo).trim()))});
    if (o.xe) c.push({k: 'ex', on: !!(s.ex && Object.keys(s.ex).some(function (k) { return s.ex[k] && s.ex[k].f; }))});
    if (l35tlFinDem(o, s)) c.push({k: 'fin', on: l35tlFinNote(o, s)}); }
  else if (o.ld) c.push({k: 'dem', on: !!s.ld});
  if (G.length) c.push({k: 'tests', on: G.some(function (g) { return l33tEtat(g).note; })});
  L35TS_CRANS.forEach(function (f) { try { var x = f(L, e); if (x) c.push(x); } catch (z) { /* sans ce cran */ } });
  return c; }
/* fait : touché « Fait », ou toutes les cartes notées (le rond d'avant faisait de même avec les questions) */
l35gBilan = (function (f) { return function (L, e) { var b = f.apply(this, arguments); try { var c = l35tsCrans(L, e); b.cr = c;
  if (c.length) b.fait = e.f === 1 || (e.f !== -1 && c.every(function (x) { return x.on; })); } catch (z) { /* le compte d'avant */ } return b; }; })(l35gBilan);
/* l'anneau à crans, celui du Mac (l30fAnneau) : n sur N ; fait : fermé en vert, coché ; parti : renvoyé, la pastille éteinte ; alerte : le « ! » rouge */
function l35tsAnneau(n, N, o) { o = o || {}; N = Math.max(1, Math.round(N) || 1); n = Math.max(0, Math.min(N, Math.round(n) || 0));
  var fait = o.fait != null ? !!o.fait : n >= N, s = fait ? 'done' : n > 0 ? 'prog' : 'todo', C = 50.265, g = N === 1 ? 0 : N > 8 ? 1 : 1.8, Lg = C / N, arcs = '';
  for (var i = 0; i < N; i++) arcs += '<circle class="l35ts-a' + (fait || i < n ? ' on' : '') + '" cx="10" cy="10" r="8" transform="rotate(' + (i * 360 / N - 90 + g / 2 * 360 / C).toFixed(1) + ' 10 10)"/>';
  return '<span class="l35ts-an' + (o.parti ? ' l35ts-parti' : '') + '" data-s="' + s + '" data-n="' + N + '" data-f="' + n + '">' + (fait || !n ? '' : '<span class="l35ts-cnt">' + n + '/' + N + '</span>')
    + '<svg viewBox="0 0 20 20" style="--l:' + (Lg - g).toFixed(2) + 'px;--L:' + (Lg + 0.3).toFixed(2) + 'px" aria-hidden="true">' + arcs + '<circle class="l35ts-dq" cx="10" cy="10" r="6.9"/><path class="l35ts-ck" d="M6.3 10.3l2.6 2.6 5-5.5"/></svg>'
    + (o.alerte ? '<i class="l35ts-al" aria-hidden="true">!</i>' : '') + '</span>'; }
var L35TS_ALERTE = function () { return false; };   /* un drapeau rouge noté « Présent » (le chantier du bilan) */
function l35tsLigneJ(L, e, t) { var o = e.o, b = l35gBilan(L, e), seul = o.tl ? e.id : !o.ld && b.G.length === 1 ? b.G[0].id : e.id, cr = b.cr || [], n = cr.filter(function (x) { return x.on; }).length, N = cr.length || 1;
  var parti = !!(b.notes && b.etat === 'renvoye'), ar = !!(b.notes && !parti), al = L35TS_ALERTE(e), jour = (e.j || '') < t ? l33tDfr(e.j) : '';
  var lab = o.n + (b.fait ? (parti ? ' : fait, renvoyé' : ar ? ' : fait, à renvoyer' : ' : fait') + ', toucher pour rouvrir' : ' : ' + (n ? n + ' cartes notées sur ' + N + ', ' : '') + 'marquer fait') + (al ? ' ; drapeau rouge présent' : '');
  var corps = b.fait ? '<b>' + esc(o.n) + '</b>' : '<b>' + esc(o.n) + '</b><small>' + [l35tsLigneSous(e), jour ? esc(jour) : ''].filter(Boolean).join(' · ') + '</small>';
  return '<li class="l35g-li l35ts-li' + (b.fait ? ' l35g-fait l35ts-fait' : '') + (b.fait && parti ? ' l35ts-li-parti' : '') + '" data-l35g-id="' + esc(e.id) + '"><button type="button" class="l33t-pt" data-l33t-j="ouvrir" data-id="' + esc(seul) + '"><span class="l33t-qui">' + corps + '</span></button>'
    + (b.fait && (parti || ar) ? '<em class="l35ts-et l35ts-et-' + (parti ? 'rv' : 'ar') + '">' + (parti ? 'renvoyé' : 'à renvoyer') + '</em>' : '')
    + '<button type="button" class="l35g-rond l35ts-rond" data-l35g="fait" data-id="' + esc(e.id) + '" aria-pressed="' + (b.fait ? 'true' : 'false') + '" aria-label="' + esc(lab) + '">' + l35tsAnneau(b.fait ? N : n, N, {fait: b.fait, parti: b.fait && parti, alerte: al}) + '</button></li>'; }
function l35tsLigneB(e, t) { var o = e.o, pa = o.pa && typeof o.pa === 'object' ? o.pa : {}, s = l33tEtat(e), age = Number(pa.a);   /* un billet sans entrée légère (le code d'un seul patient, un lien d'avant) : sa ligne d'avant */
  return '<li class="l35ts-li"><button type="button" class="l33t-pt" data-l33t-j="ouvrir" data-id="' + esc(e.id) + '"><span class="l33t-qui"><b>' + esc(txt(pa.i, 12) || 'Patient') + (Number.isInteger(age) ? ', ' + age + ' ans' : '') + '</b><small>' + esc([txt(o.rg, 40), s.quoi].filter(Boolean).join(' · ')) + ((e.j || '') < t ? ' · ' + esc(l33tDfr(e.j)) : '') + '</small></span>'
    + '<em class="l33t-e l33t-' + s.etat + '">' + esc(l33tEtatTxt(s)) + '</em></button></li>'; }
/* les comptes de la liste : patients, faits, réévaluations, à renvoyer (par patient), codes notés (pour « Renvoyer au Mac ») */
function l35tsComptes(L) { var t = auj(), ids = {}; L.forEach(function (e) { if (l35gEstJ(e)) ids[e.id] = 1; });
  var R = L.filter(function (e) { return l35gEstJ(e) || !(e.o.de && ids[e.o.de]); }), c = {R: R, fait: 0, rv: 0, bi: 0, ar: 0, vieux: 0};
  R.forEach(function (e) { if (l35gEstJ(e)) { var b = l35gBilan(L, e); if (b.fait) c.fait++; if (e.o.c === 'r') c.rv++; if (l35tsSorteQ(e.o) === 'bi' || (b.cr || []).some(function (x) { return x.k === 'bilan'; })) c.bi++; if (b.notes && b.etat !== 'renvoye' && (e.o.k || e.o.hj || b.G.length)) c.ar++; }   /* 3.5-test11 : un « + Patient » part sans clé */
    else { var s = l33tEtat(e); if (e.o.m === 'r') c.rv++; if (s.note && !e.r) c.ar++; } });
  L.forEach(function (e) { if ((e.j || '') < t && l33tEtat(e).note && !(e.r && brA(e))) c.vieux++; }); return c; }
l33tRendreListe = function (msg) { B = null; S = null; V.feuille = null; V.code = null; V.inc = null; V.l35gFiche = null; try { clearInterval(V.chr.minuteur); V.chr.t0 = 0; } catch (z) { /* rien */ }
  var L = l33tListe(), t = auj(), c = l35tsComptes(L), R = c.R, j = L.map(function (e) { return e.j || ''; }).sort().pop() || t; if (!L.length) V.l35tsMenu = 0;
  var colle = V.l33tColle ? '<div class="carte l33t-colle"><textarea id="l33t-colle" rows="3" placeholder="Colle ici le lien de la journée" aria-label="Le lien de la journée"></textarea><button class="btn sec" data-l33t-j="lire">Ouvrir ce lien</button></div>' : '';
  var h = '<div class="hp l35ts-hp">' + LOGO + '<b>KINÉ</b><span class="l26e1-role">praticien</span>'
    + (L.length ? '<button type="button" class="l35ts-menu-b" id="l35ts-menu" data-l35ts="menu" aria-haspopup="true" aria-expanded="' + (V.l35tsMenu ? 'true' : 'false') + '" aria-label="Plus">⋯</button>' : '') + '</div>'
    + (L.length && V.l35tsMenu ? '<div class="l35ts-menu" id="l35ts-menu-l" role="menu"><button type="button" role="menuitem" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>'
      + '<button type="button" role="menuitem" class="l35ts-rouge" id="l33t-effacer" data-l33t-j="effacer">' + (V.l33tEff ? 'Toucher encore pour tout effacer' : 'Tout effacer de ' + l25jIci()) + '</button></div>' : '')
    + '<h1 id="l33t-titre">Ma journée</h1>'
    + '<p class="petit l35ts-sous" id="l33t-sous">' + (R.length ? esc((j === t ? 'Aujourd’hui' : 'Le ' + l33tDfr(j)) + ' · ' + pl(R.length, 'patient'))   /* le sous-titre sert de légende : chaque compte dans la couleur de ce qu'il compte */
      + (c.fait ? ' · <span class="l35ts-q-ok">' + esc(pl(c.fait, 'fait')) + '</span>' : (c.rv ? ' · <span class="l35ts-q-rv">' + esc(pl(c.rv, 'réévaluation')) + '</span>' : '') + (c.bi ? ' · <span class="l35ts-q-bi">' + esc(pl(c.bi, 'bilan')) + '</span>' : '')) : 'Rien sur ' + l25jIci() + '.') + '</p>'
    + (msg ? '<p class="l33t-msg" id="l33t-msg" role="status">' + esc(msg) + '</p>' : '')
    + (c.vieux ? '<p class="l33t-vieux" id="l33t-vieux" role="note">' + esc((c.vieux > 1 ? c.vieux + ' patients notés' : 'Un patient noté') + ' un jour passé, pas encore renvoyé' + (c.vieux > 1 ? 's' : '') + ' : renvoie au Mac, ou efface.') + '</p>' : '')
    + (R.length ? '<ul class="l33t-l l35ts-l" id="l33t-liste">' + R.map(function (e) { return l35gEstJ(e) ? l35tsLigneJ(L, e, t) : l35tsLigneB(e, t); }).join('') + '</ul>' + colle
      : '<div class="l35ts-vide"><p class="gros" id="l33t-rien">Au Mac, dans « La journée » : « Sur mon téléphone », puis « Copier la journée complète ». Ici, « Coller la journée ».</p>'
        + '<button class="btn" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>' + colle + '</div>')
    + (c.ar ? '<div class="l35ts-barre" id="l35ts-barre" role="region" aria-label="À renvoyer"><span class="l35ts-bt"><b id="l35ts-n">' + esc(c.ar + ' à renvoyer') + '</b><small>puis ⌘V au Mac</small></span><button class="btn" id="l33t-tout" data-l33t-j="tout">Tout renvoyer</button></div>' : '');   /* lot AD : le geste reprend tous les patients notés, renvoyés ou non */
  var f = V.l33tTout ? l33tFeuilleTout() : '';
  app.className = 'l33t-jm l35ts-jm' + (c.ar ? ' l35ts-avec-barre' : ''); app.innerHTML = h + (f ? '<div class="voile" data-l33t-j="fermer"></div><div class="feuille" id="pr-feuille" role="dialog" aria-modal="true">' + f + '</div>' : ''); };
/* le menu « ⋯ » : il s'ouvre et se ferme d'un toucher ; un toucher ailleurs le ferme ; « Tout effacer » demande un second toucher, menu ouvert */
app.addEventListener('click', function (ev) { if (B || V.l35gFiche) return; var el = ev.target.closest ? ev.target.closest('[data-l35ts=menu]') : null, dans = ev.target.closest ? ev.target.closest('#l35ts-menu-l') : null;
  if (el) { V.l35tsMenu = V.l35tsMenu ? 0 : 1; l33tRendreListe(); return; }
  if (!V.l35tsMenu) return; var a = dans && ev.target.closest('[data-l33t-j]') ? ev.target.closest('[data-l33t-j]').dataset.l33tJ : '';
  if (a === 'effacer' && V.l33tEff) return;   /* le premier toucher : le menu reste ouvert pour le second */
  V.l35tsMenu = 0; if (a === 'effacer') { var m = document.getElementById('l35ts-menu-l'); if (m && m.parentNode) m.parentNode.removeChild(m); } });
/* un toucher hors du menu ouvert le ferme, et rien d'autre (la ligne dessous ne s'ouvre pas) */
app.addEventListener('click', function (ev) { if (!V.l35tsMenu || B || V.l35gFiche || !ev.target.closest || ev.target.closest('#l35ts-menu-l') || ev.target.closest('[data-l35ts=menu]')) return;
  ev.stopPropagation(); ev.preventDefault(); V.l35tsMenu = 0; l33tRendreListe(); }, true);
/* les noms des 494 exercices de la bibliothèque du Mac (PICTOS, dans l'ordre) et les 121 drapeaux rouges (L35TS_DR : la question courte, et sa précision quand
   elle diffère), et leur signature (h36 des noms joints par « | », « # », puis des drapeaux [clé, question, précision] joints par « | » et « / ») : un lien
   numérote exercices et drapeaux, la page les nomme ; une bibliothèque changée au Mac change la signature, et la page dit qu'elle doit être mise à jour. */
var L35TS_SIG = '1h74lxy';
var L35TS_NOMS = ["Squat", "Fente avant", "Mollet unipodal", "Soulevé de terre roumain", "Pont fessier", "Nordic hamstring", "Extension lombaire à plat ventre", "Appui unipodal", "Mollet debout", "Mollet debout à l'haltère", "Appui unipodal sur surface instable", "Knee-to-wall", "Step-down", "Step-down à l'haltère", "Pogo", "Contraction du quadriceps", "Glissement du talon", "Élévation jambe tendue", "Step-up", "Step-up aux haltères", "Squat bulgare", "Soulevé de terre roumain unipodal", "Pont unipodal", "Bird-dog", "Gainage latéral", "Extension lombaire debout", "Farmer carry", "Ischio-jambiers isométriques, talon sur une marche", "Diver", "Y-balance", "Chaise", "Assis-debout", "Pompe", "Pompe inclinée", "Gainage ventral", "Dead bug", "Hip thrust", "Spanish squat", "Élévation dans le plan de l'omoplate", "Chat-vache", "Presse à cuisses", "Leg extension", "Leg curl au swiss ball", "Mollet assis", "Extension terminale du genou à l'élastique", "Abduction de hanche debout à l'élastique", "Copenhagen", "Good morning", "Swing à la kettlebell", "Box jump", "Développé assis aux haltères", "Rowing debout à l'élastique", "Biering-Sørensen", "Back squat", "Front squat", "Soulevé de terre à la trap bar", "Squat jump", "Drop jump", "Drop landing", "Broad jump", "Hop and stick", "Skater bound", "Split jump", "Bounding", "Flexion dorsale à l'élastique", "Marche talons-pointes", "Sissy squat", "Extension de hanche au banc à 45°", "Extension lombaire à 45°", "Adduction de hanche debout à l'élastique", "Monster walk", "Squeeze adducteurs", "Leg curl glissé", "Fente latérale", "Razor curl", "Clean", "Power clean", "Hang clean", "Traîneau poussé", "Pallof press", "Wood chop", "Gainage ventral sur swiss ball, en cercles", "Reverse hyper", "Slam ball", "Rotation interne à l'élastique, coude au corps", "Traction", "Tirage vertical à la poulie haute", "Développé couché", "Extension triceps à la poulie haute", "Élévation murale", "Lancer de poitrine au médecine-ball", "Reactive jump sur signal", "Changement de direction sur signal", "Appui unipodal sur signal", "Pas directionnel sur signal", "Frappe de balle lumineuse", "Perturbations contrôlées", "Réception de médecine-ball en appui unipodal", "Marche en tandem", "Course", "Course en côte", "Freinage tracté à l'élastique", "Vélo", "Sprint décisionnel", "Soulevé de terre roumain à la trap bar", "Trap bar jump", "Squat isométrique, contre une sangle", "Split squat", "Fente arrière", "Fente arrière à la barre", "Back extension au GHD", "Squat excentrique au kBox", "Assisted jump à l'élastique", "Single-leg CMJ", "Sprint", "Belt squat", "Leg curl à la machine", "Étirement des fléchisseurs de hanche", "Jump shrug", "Hang high pull", "Extension lombaire sur les coudes", "Flexion lombaire couché", "Rétraction puis extension cervicale", "Flexion cervicale", "Étirement des ischio-jambiers", "Étirement du mollet au mur", "Étirement du fessier assis", "Étirement des adducteurs en papillon", "Abduction de hanche couché sur le côté", "Élévation des bras au bâton", "Rotation externe à l'élastique, coude au corps", "Superman", "Adduction de hanche glissée à l'élastique", "Fente latérale glissée", "Fente arrière glissée", "Passage de kettlebell en appui unipodal", "Extension de hanche debout à l'élastique", "Mountain climber glissé", "Gainage ventral glissé d'avant en arrière", "Extension thoracique assis", "Glider", "Lateral drop hop", "Développé en demi-genou à la landmine", "Rotation à la landmine", "Squat à la landmine", "Étirement des ischio-jambiers à la sangle", "Étirement du grand dorsal au banc", "Glissement du nerf sciatique, assis", "Étirement du mollet sur une marche", "Face pull à l'élastique", "Step-up latéral", "Squat unipodal jusqu'à la box", "Contraction du transverse à quatre pattes", "Rétroversion du bassin couché", "Gainage ventral sur les genoux", "Dead bug bras seuls", "Snatch", "Jerk", "Push press", "Overhead squat", "Soulevé de terre", "Snatch pull", "Curl biceps aux haltères", "Élévation frontale aux haltères", "Oiseau, buste penché", "Haussement d'épaules aux haltères", "Relevé de jambes suspendu", "Roue abdominale", "Extension de hanche à quatre pattes", "Leg curl debout", "Rétraction des omoplates à l'élastique", "Marche sur place genoux hauts", "CARs de la cheville", "Extension passive du genou, talon surélevé", "McGill curl-up", "Charnière de hanche au bâton", "Extender", "Rotation externe couché sur le côté", "Rétraction cervicale", "Éversion à l'élastique", "Inversion à l'élastique", "Clamshell", "Hip airplane", "90/90, bascule des genoux", "90/90, buste penché", "YTW", "Rotation thoracique à quatre pattes", "Thruster", "Lancer rotatif au médecine-ball", "Rotation externe isométrique contre un mur", "Rotation interne isométrique contre un mur", "Rotation externe en 90/90 à l'élastique", "Gainage bras tendus, touches d'épaule alternées", "Lancer au médecine-ball contre un mur", "Pendulaire", "Rotation externe active aidée au bâton", "Étirement en rotation externe à la porte", "Main dans le dos à la serviette", "Flexion cranio-cervicale, couché", "Cou isométrique à l'élastique", "Glissement du nerf médian", "Pompage de cheville", "Alphabet avec le pied", "Transfert d'appui debout", "Repeated hops", "Mollet unipodal, serviette roulée sous les orteils", "Side hop", "Reverse Nordic", "Pull-through à la poulie basse", "Extension du poignet isométrique, coude fléchi", "Abduction de hanche isométrique couché", "Inclinaison latérale à la kettlebell", "Jefferson curl", "Antéversion-rétroversion du bassin sur un ballon", "Rotation lombaire couché, genoux fléchis", "Auto-MWM de cheville en fente à l'élastique", "CARs de la hanche", "CARs de l'épaule", "CARs de la colonne", "CARs du cou", "Ischio-jambiers isométriques, genou à 90°", "Crossover hop", "Position d'accélération contre le mur", "Lâcher-rattraper en 90/90", "Arm bar à la kettlebell", "Squat to stand", "Leg swing d'avant en arrière", "Leg swing latéral", "Inchworm", "Stabilisation du regard", "Pallof press sur un pied", "CARs du coude", "CARs du genou", "Étirement en grenouille", "Flexion lombaire assis", "Glissement du nerf fémoral, à plat ventre", "Abduction d'épaule isométrique contre un mur", "Pronosupination au marteau", "Étirement du soléaire, genou fléchi au mur", "Pont à long levier, talon sur un banc", "Adduction de hanche couché sur le côté", "Gainage latéral avec abduction de hanche", "Cercles au ballon contre le mur, bras tendu", "Extension thoracique sur un ballon", "Coup de poing du dentelé, couché", "Suivi de cible au laser frontal", "Mollet excentrique au bord d'une marche", "Flexion active du genou en fin de course", "Flexion de hanche debout à l'élastique", "Pont avec marche", "Rotation interne de hanche assis à l'élastique", "Antéversion-rétroversion du bassin, debout", "Squat sur plan incliné", "Flexion du genou assis, pied qui recule", "Copenhagen genou sur le banc", "Extension lombaire à plat ventre, avec surpression", "Gainage creux", "Gainage latéral pieds sur un banc", "Marche du psoas couché", "Mollet debout, balle entre les talons", "Pallof press en demi-genou", "Pogo genou fléchi", "Flexion dorsale dos au mur", "Reverse Nordic assisté à l'élastique", "Fente latérale à la landmine", "Flexion lombaire debout", "Glissement du nerf sciatique, couché", "Extension passive du genou, chargée", "Abduction de hanche debout à la poulie basse", "Adduction de hanche debout à la poulie basse", "Extension de hanche debout à la poulie basse", "Flexion de hanche debout à la poulie basse", "Élévation latérale à la poulie basse", "Lift à la poulie basse", "Rotation interne en 90/90 à l'élastique", "Étirement du trapèze supérieur", "Inclinaison latérale active du cou", "Rotation active du cou", "Étirement transversal de l'épaule", "Anges au mur", "CARs de l'omoplate", "Bascule arrière à quatre pattes", "Glissement latéral contre le mur", "CARs du poignet", "Étirement des épicondyliens", "Étirement du quadriceps debout", "Étirement du tenseur du fascia lata, debout", "Mobilisation de la rotule", "Étirement du fascia plantaire, assis", "Balle roulée sous la voûte plantaire", "Étirement des épitrochléens", "Pronosupination active, coude au corps", "Contraction des fessiers, couché", "Extension du poignet à l'haltère", "Préhension, pince serrée", "CMJ", "Flexion dorsale à la tib bar, jambe tendue", "Reverse Nordic unipodal en contrepoids", "Pompe pliométrique en dépose", "Lay-up jump", "Bascule du bassin sur une marche", "Poussée latérale isométrique", "Ischio-jambiers isométriques en 90/90", "Mollet assis isométrique", "Adduction de hanche isométrique, long levier", "Abduction de hanche isométrique, long levier", "Flexion de hanche isométrique, assis", "Rotation externe isométrique, assis", "Rotation interne isométrique, assis", "Cou isométrique au harnais", "IMTP", "Belt squat isométrique", "Marche", "Leg curl assis à l'élastique", "Tuck jump", "Hurdle jump", "Lancer au médecine-ball par-dessus la tête", "Rotation externe isométrique en 90/90", "Pallof press vers le haut", "Flexion du poignet à l'haltère", "Écarté à la poulie", "Développé incliné aux haltères", "Dips entre deux bancs", "Rowing à un bras à l'haltère", "Tirage bras tendus à la poulie haute", "Curl au pupitre", "Curl marteau", "Rotation externe de hanche assis à l'élastique", "Suspension à la barre", "Enroulement du bassin couché", "Roulé au swiss ball", "Rowing inversé aux sangles", "Pompe aux sangles", "Fallout aux sangles", "Genoux à la poitrine aux sangles", "Leg curl aux sangles", "Fente arrière, le pied dans la sangle", "Y aux sangles", "Traîneau tiré en marche arrière", "Mollet à la presse", "Développé à la kettlebell à l'envers", "Wall ball", "Turkish get-up", "Pallof press en fente", "Étirement en rotation interne, couché sur le côté", "Porté bras tendu au-dessus de la tête", "Pull-over couché à la kettlebell", "Gainage latéral sur les genoux", "Position de l'ours", "Marche de l'ours", "Soulevé de terre à la kettlebell", "Squat sumo", "Squat du patineur", "Extension du genou sur un rouleau", "Snap-down", "Skipping A", "Fente avec rotation du buste", "Étirement en pigeon", "Extension cervicale à quatre pattes", "Rowing à un bras en fente à la poulie", "Course en arrière", "Mollet debout, genou fléchi", "Gainage ventral sur swiss ball", "Rotation externe à la poulie, coude au corps", "Rotation interne à la poulie, coude au corps", "Squat unipodal aux sangles", "Fente arrière avec montée de genou", "Passage 90/90 au genou dressé", "Gainage ventral, genou au coude", "Slam ball en rotation", "Bascule arrière à quatre pattes, jambe de côté", "Cossack squat", "Fente marchée aux haltères", "Hack squat", "Box squat", "Rowing buste penché à la barre", "Rowing poitrine appuyée sur banc incliné", "Rowing inversé à la barre", "Développé debout à la barre", "Dips aux barres parallèles", "Abduction de hanche assis à la machine", "Adduction de hanche assis à la machine", "Rameur", "Ski-erg", "Battle rope", "Rowing assis à la poulie, prise serrée", "Pistol squat", "Pallof press à genoux", "Sprint en côte", "Pompe sur les genoux", "Squat à talons surélevés", "Step-up avec montée de genou", "Fente avant au déficit", "Fente arrière au déficit", "Presse à cuisses pieds hauts", "Marche du psoas debout à l'élastique", "Flexion de hanche isométrique, genou haut", "Short foot", "Star excursion, huit directions", "Hop d'avant en arrière sur une ligne", "Four-square hop", "Gainage latéral avec rotation", "Extension lombaire unipodale au banc à 45°", "Rotation thoracique assis au bâton", "Inclinaison thoracique assis", "Prière à quatre pattes, mains sur un ballon", "Rotation thoracique debout à l'élastique", "Développé assis à la barre", "Glissement du nerf radial", "Farmer carry, prise en pince", "Pogo latéral", "Pogo d'avant en arrière", "Single-leg drop landing", "Single-leg drop jump", "Rotational hop 90°", "Rotational jump 90°", "Rotational jump 180°", "Drop jump to broad jump", "Skipping B", "Talons-fesses", "Accélération départ arrêté", "Hurdle hop", "Timed hop 6 m", "Lateral hop", "Approach jump", "Seated box jump", "Kneeling jump", "Split squat jump", "Broad jumps enchaînés", "Single-leg box jump", "Rotation externe en 90/90, à plat ventre", "Lateral hurdle jump", "Rotation thoracique en fente basse", "Glissement du nerf ulnaire", "Inclinaison latérale au banc, couché sur le côté", "Step-up croisé", "Triple hop", "Extension thoracique à genoux au banc", "Développé pectoraux assis à la machine", "Écarté assis à la machine", "Oiseau assis à la machine", "Étirement du triceps", "Étirement du grand dorsal debout", "Inclinaison latérale debout", "Torsion assise, jambe croisée", "Clean à un bras à la kettlebell", "Snatch à un bras à la kettlebell", "Développé à un bras debout à la kettlebell", "Développé au sol à un bras à la kettlebell", "Gorilla row à la kettlebell", "Renegade row à la kettlebell", "Soulevé de terre roumain au kBox", "Split squat au kBox", "Mollet debout au kBox", "Dribble au mur en 90/90", "Lancer à un bras contre le mur en 90/90", "Glissements tendineux des doigts", "Serrage d'une serviette roulée", "Open book, couché sur le côté", "Auto-grandissement", "Étirement des sous-occipitaux", "Cou isométrique contre la main", "Isométrie du long biceps", "Auto-traction de hanche à la sangle", "CARs thoraciques assis", "CARs lombaires", "CARs des doigts", "Lift-off de la jambe tendue, assis", "Lift-off du bras en élévation, à plat ventre", "Lift-off de la hanche en rotation interne, en 90/90", "Nageur à plat ventre", "Squat profond tenu", "Hinge du genou, à genoux", "Assis en ours", "Du papillon au 90/90, en isométrie", "Isométries de hanche, couché", "Gainage abdominal croisé", "Poussée à l'élastique", "Corde à sauter", "Ankling", "Bounding bas", "Repeated hops délestés, pied sur une marche", "Pogo lesté", "Rotation externe en 90/90, à genoux au banc", "Fente arrière à la landmine", "Fente arrière avec montée de genou à la landmine", "Soulevé de terre roumain unipodal à la landmine", "Rowing à un bras à la landmine", "Développé à un bras en fente à la landmine", "Développé rotatif à la landmine", "Anti-rotation à la landmine", "Thruster à la landmine", "Squat jump à la landmine", "Step-up à la landmine"];
var L35TS_DR = ["Antécédent de cancer", "Amaigrissement inexpliqué", ["Fièvre", "Fièvre ou altération de l’état général"], ["Nuit non mécanique", "Douleur nocturne non mécanique"], "Traumatisme important", ["Corticoïdes, ostéoporose", "Corticoïdes au long cours ou ostéoporose"], ["Queue de cheval", "Queue de cheval : troubles sphinctériens, anesthésie en selle, déficit bilatéral ou progressif"], ["Claudication vasculaire", "Claudication vasculaire : douleur du mollet qui cède à l’arrêt debout sans se pencher, pouls du pied abolis, facteurs de risque artériel"], "Déficit moteur qui s’aggrave ou pied qui tombe", ["Maladresse des mains, marche instable, réflexes vifs", "Maladresse des mains, marche instable, réflexes vifs : myélopathie cervicale associée"], ["Déficit énergétique", "Déficit d’énergie : avis médical"], ["Artères cervicales", "Atteinte artérielle cervicale (5 D et 3 N)"], ["Myélopathie", "Myélopathie : Hoffmann, troubles de la marche, maladresse des mains"], ["Trauma cervical", "Traumatisme récent : règles canadiennes"], ["Grade IV", "Grade IV : fracture ou luxation"], "Amyotrophie ou faiblesse objective de la main", "Œdème, cyanose ou pâleur du membre", ["Coup de tonnerre", "Céphalée brutale, en coup de tonnerre"], ["Syndrome méningé", "Fièvre et raideur de nuque"], ["Déficit neurologique", "Déficit neurologique associé"], ["Après 50 ans", "Céphalée nouvelle après 50 ans"], ["Céphalée changée", "Changement récent de caractère ou d’intensité"], ["Origine cardiaque", "Douleur thoracique non mécanique : à l’effort, essoufflement, irradiation au bras ou à la mâchoire"], ["Zona", "Zona : douleur en bande, éruption"], ["Fracture vertébrale", "Fracture vertébrale : ostéoporose, corticoïdes, chute"], ["Myélopathie", "Myélopathie : troubles de la marche, déficit des deux jambes"], ["Spondyloarthrite", "Spondyloarthrite : raideur matinale de plus de 30 min, réveils en seconde partie de nuit, sujet jeune"], ["Douleur référée", "Douleur référée cardiaque ou viscérale : épaule gauche à l’effort, épaule droite et vésicule"], ["Pancoast", "Tumeur de l’apex pulmonaire : fumeur, ptosis et myosis du même côté"], ["Luxation, fracture", "Luxation ou fracture après traumatisme"], ["Rupture massive", "Perte brutale de l’élévation active après traumatisme"], ["Arthrite septique", "Arthrite septique : épaule chaude, fièvre"], ["Acromio-claviculaire", "Après un choc : marche d’escalier, clavicule saillante ou douleur à la mobilité du bras"], ["Sterno-claviculaire", "Gêne pour avaler ou respirer après un choc : luxation sterno-claviculaire postérieure"], ["SDRC", "Syndrome douloureux régional complexe : douleur disproportionnée au traumatisme, avec des signes à l’examen dans au moins deux de ces quatre familles : sensibilité (allodynie, hyperalgésie), chaleur ou couleur de la peau, œdème ou sueur, mobilité ou trophicité (critères de Budapest)"], ["Déplacement secondaire", "Douleur nouvelle après un nouveau traumatisme : déplacement secondaire"], ["Fracture du coude", "Fracture : extension complète impossible après traumatisme"], ["Infection du coude", "Arthrite ou bursite septique : rougeur, chaleur, fièvre"], ["Déficit moteur", "Déficit moteur ulnaire ou radial"], ["Biceps distal", "Rupture du biceps distal : ecchymose, hook test positif"], ["Ostéochondrite", "Adolescent gymnaste ou lanceur : douleur latérale profonde avec accrochages ou blocages (ostéochondrite du capitellum)"], ["Lanceur, gymnaste ou haltérophile", "Lanceur, gymnaste ou haltérophile : douleur osseuse de l’olécrâne à la palpation, en fin d’extension, qui ne cède pas au repos relatif (fracture de fatigue de l’olécrâne)"], "Bursite de l’olécrâne rouge et chaude, avec fièvre ou plaie en regard", "Claquement, ecchymose, creux au-dessus de l’olécrâne, extension contre pesanteur impossible (rupture du triceps)", "Blocage ou perte d’extension qui s’installe (ostéophyte, corps étranger)", ["Fracture du scaphoïde", "Fracture du scaphoïde suspectée après une chute main en extension, même avec une radio normale"], ["Fonte du thénar", "Déficit moteur ou fonte du thénar"], ["Infection de la main", "Infection de la main : doigt en crochet, douleur à l’extension passive, fièvre"], ["IPP luxée", "Luxation de l’IPP non réduite ou instable"], ["Doigt en maillet", "Doigt en maillet : chute de la dernière phalange"], ["Jersey finger", "Jersey finger : la dernière phalange ne se plie pas activement après un traumatisme"], ["Pouce du skieur", "Pouce : ouverture en valgus sans arrêt net après une chute"], ["Col fémoral", "Fracture de fatigue du col fémoral : coureur, douleur à l’appui, saut unipodal douloureux"], ["Épiphysiolyse", "Épiphysiolyse : adolescent qui boite"], ["Obésité", "Obésité : IMC ≥ 30"], ["Infection de prothèse", "Infection : cicatrice rouge, chaude, écoulement, fièvre"], ["Phlébite", "Thrombose veineuse : mollet chaud et gonflé"], ["Luxation de prothèse", "Luxation de prothèse : douleur brutale, membre raccourci et en rotation"], ["Phlébite", "Thrombose veineuse : œdème, douleur, immobilisation ou long trajet récents"], ["Avulsion des ischios", "Avulsion proximale des ischio-jambiers : ecchymose étendue, défaut palpable"], ["Fracture de fatigue", "Fracture de fatigue du col ou de la diaphyse fémorale : coureur, douleur à l’appui"], ["Myosite ossifiante", "Myosite ossifiante : contusion récente, induration"], ["Syndrome des loges", "Syndrome de loge après contusion"], ["Ottawa genou", "Règles d’Ottawa du genou (traumatisme)"], ["Hémarthrose", "Hémarthrose : gros genou dans les deux heures"], ["Genou bloqué", "Genou bloqué : extension ou flexion impossible (anse de seau)"], ["Enfant ou adolescent", "Enfant ou adolescent : douleur de nuit ou de repos, tuméfaction qui grossit, boiterie sans effort, fièvre ou fatigue (tumeur ou infection osseuse)"], "Douleur brutale sur un saut ou une réception, extension active du genou impossible (avulsion de la tubérosité tibiale, fracture en manchon de la rotule)", "Douleur de genou sans signe local, boiterie, rotation interne de hanche limitée (épiphysiolyse)", ["Fracture de fatigue", "Fracture de fatigue : douleur focale, saut douloureux"], ["Phlébite", "Thrombose veineuse : mollet chaud et gonflé"], "Syndrome des loges", ["Fracture de fatigue", "Fracture de fatigue : course arrêtée, imagerie"], ["Ottawa cheville", "Règles d’Ottawa de la cheville (traumatisme)"], ["Rupture d’Achille", "Rupture du tendon d’Achille : Thompson"], ["Rupture d’Achille", "Suspicion de rupture du tendon"], ["Maladie inflammatoire", "Maladie inflammatoire systémique"], "Syndrome métabolique", ["Hypercholestérolémie", "Hypercholestérolémie familiale"], "Trouble endocrinien", ["Fluoroquinolones, corticoïdes", "Réaction médicamenteuse (fluoroquinolones, corticoïdes…)"], ["Ottawa pied", "Règles d’Ottawa du pied : base du 5e métatarsien, naviculaire"], ["Fracture de fatigue", "Fracture de fatigue : métatarsiens, naviculaire (à haut risque)"], ["Lisfranc", "Lésion de Lisfranc : ecchymose plantaire, douleur du médio-pied à l’appui"], ["Arthrite du gros orteil", "Arthrite microcristalline ou septique : MTP1 rouge et chaude"], ["Pied diabétique", "Pied neuropathique (diabète)"], "Douleur ou sensibilité du cou après le choc", "Crise convulsive", "Vision double", "Perte de connaissance", "Faiblesse ou fourmillements dans plus d’un bras ou dans les jambes", "Conscience qui se dégrade, score de Glasgow sous 15", "Vomissements", "Mal de tête sévère ou qui augmente", "Agitation ou agressivité croissante", "Déformation visible du crâne", ["Hématurie", "Sang dans les urines"], ["Infection fébrile", "Infection urinaire avec fièvre"], ["Rétention", "Rétention urinaire"], ["Fuite permanente", "Fuite urinaire permanente"], ["Masse pelvienne", "Masse ou douleur pelvienne inexpliquée"], ["Saignement ménopause", "Saignement après la ménopause"], "Infections urinaires à répétition", "Chirurgie ou radiothérapie du bassin", "Énurésie récente", "Maladie neurologique suspectée", ["Anesthésie en selle", "Anesthésie en selle, troubles sphinctériens brutaux ou déficit d’une jambe"], ["Phlébite", "Post-partum : mollet douloureux et gonflé"], ["Cicatrice", "Post-partum : cicatrice infectée ou désunie"], ["Hémorragie", "Post-partum : saignements abondants"], "Idées suicidaires", "Chutes répétées", ["Malaise", "Malaise ou perte de connaissance"], ["Hypotension orthostatique", "Hypotension orthostatique : vertige au lever"], ["Infection", "Infection : cicatrice rouge, chaude, écoulement, fièvre"], ["Cicatrice désunie", "Désunion de la cicatrice : la plaie s’ouvre"], ["Saignement après hystérectomie", "Après une hystérectomie : saignement vaginal anormal"], ["Occlusion", "Occlusion : arrêt des matières et des gaz, vomissements, ventre distendu"], ["Étranglement", "Éventration douloureuse et irréductible : étranglement"], ["Thrombose, embolie", "Thrombose ou embolie : mollet chaud et gonflé, essoufflement, douleur thoracique"], ["Rétention", "Rétention urinaire"]];
/* --- chantier 2 : la carte « Exercices » de la fiche (points 1 à 5 de la seconde page). L'entrée légère porte xe [d, exercice…] : d 0 (préparés pour
   aujourd'hui), n > 0 (la dernière séance, n jours avant), -1 (rien noté avant) ; un exercice : son numéro dans la bibliothèque (L35TS_NOMS) ou son nom,
   seul ou [exercice, charge] (un nombre de kilos, ou le texte d'une charge qui n'est pas en kilos) ; xd : les exercices de son dossier, pour « + Exercice » ;
   xs (sur une entrée du lien) : la signature de la bibliothèque du Mac. Gardé sur ce téléphone, dans e.s : ex {l0 | a0 : {f:1, c}} (fait, charge changée),
   xa [exercice…] (ajoutés par « + Exercice »). Le retour porte ex [[exercice, charge changée, charge d'avant]…], les exercices faits seulement. --- */
var L35TS_PAS = L28T_PAS.kg[0];   /* le pas de « La séance du jour » : 2,5 kg */
var l35tsKgTxt = function (c) { return typeof c === 'number' ? String(Math.round(c * 100) / 100).replace('.', ',') + ' kg' : c ? String(c) : ''; };
var l35tsNb = function (v) { var s = String(v == null ? '' : v).trim().replace(',', '.'); var n = Number(s); return s !== '' && Number.isFinite(n) && n >= 0 && n <= 999 ? Math.round(n * 100) / 100 : null; };
function l35tsRefOk(r) { return typeof r === 'number' ? Number.isInteger(r) && r >= 0 && r < 2000 : typeof r === 'string' && !!txt(r, 40); }
function l35tsLireEx(b, o) { if (Array.isArray(b.xe) && typeof b.xe[0] === 'number' && b.xe[0] >= -1 && b.xe[0] <= 400) {
    var L = b.xe.slice(1, 21).map(function (y) { var r = Array.isArray(y) ? y[0] : y, c = Array.isArray(y) ? y[1] : null; if (!l35tsRefOk(r)) return null; if (typeof r === 'string') r = txt(r, 90);
      return [r, typeof c === 'number' && Number.isFinite(c) && c >= 0 && c <= 999 ? c : typeof c === 'string' && txt(c, 24) ? txt(c, 24) : null]; }).filter(Boolean);
    o.xe = [Math.round(b.xe[0])].concat(L); }
  if (Array.isArray(b.xd)) { var D = b.xd.slice(0, 12).filter(l35tsRefOk).map(function (r) { return typeof r === 'string' ? txt(r, 90) : r; }); if (D.length) o.xd = D; }
  if (typeof b.xs === 'string' && /^[a-z0-9]{1,8}$/.test(b.xs)) o.xs = b.xs;
  if (Array.isArray(b.xk)) { var X = b.xk.slice(0, 20).filter(function (y) { return Array.isArray(y) && l35tsRefOk(y[0]) && typeof y[1] === 'string' && L36TT_RE.test(y[1]); }).map(function (y) { return [y[0], y[1]]; }); if (X.length) o.xk = X; }   /* 3.6.2, lot TT */
  return o; }
/* la signature de la bibliothèque, portée par une seule entrée du lien, vaut pour toutes ses entrées */
l33tFusion = (function (f) { return function (o) { var s = ''; (Array.isArray(o && o.J) ? o.J : []).forEach(function (b) { if (b && typeof b.xs === 'string' && /^[a-z0-9]{1,8}$/.test(b.xs)) s = b.xs; }); V.l35tsXs = s;
  try { return f.apply(this, arguments); } finally { V.l35tsXs = ''; } }; })(l33tFusion);
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl) { l35tsLireEx(b, o); if (!o.xs && V.l35tsXs && o.xe) o.xs = V.l35tsXs; } } catch (z) { /* sans les exercices */ } return o; }; })(l35gEntree);
var l35tsSigOk = function (o) { return o.xs === L35TS_SIG; };
function l35tsNom(o, r) { return typeof r === 'number' ? (l35tsSigOk(o) && L35TS_NOMS[r] ? L35TS_NOMS[r] : '') : String(r || ''); }
/* les lignes de la carte : la liste venue du Mac (l0…), puis les ajoutés (a0…) */
function l35tsLignes(e) { var o = e.o, s = e.s || {}, st = s.ex || {}, l = [];
  (o.xe || []).slice(1).forEach(function (y, i) { l.push({k: 'l' + i, r: y[0], c0: y[1], cr: l36ttDe(o, y[0]), st: st['l' + i] || {}}); });
  (Array.isArray(s.xa) ? s.xa : []).forEach(function (r, i) { l.push({k: 'a' + i, r: r, c0: null, st: st['a' + i] || {}, aj: 1}); });
  return l; }
var l35tsCharge = function (x) { return x.st.c != null ? x.st.c : x.c0; };
/* 3.5.2-test9, lot 12 : la charge au clic, à l'élastique et au kBox aussi (décision du 22/12, « au clique dessus (sinon ca prend trop de place) ») : fermée d'office,
   une ligne à la fois ; élastique : vert, jaune, orange, rouge ; kBox : S, M, L, XL, trois au plus ; choisir coche la ligne. Quels exercices : la table L352CE
   (7e case : 1 à l'élastique seul, 2 au kBox), ou les mots de la charge venue du Mac. Un exercice à l'élastique ajouté ici part en vert, comme au Mac. Gardé sur
   ce téléphone : s.ex[k].el, s.ex[k].rx ; au retour, une quatrième case {e, r, o} (la couleur, les roues, l'exercice d'origine d'une variante). */
var EL_COUL = ['vert', 'jaune', 'orange', 'rouge'], RX_T = ['S', 'M', 'L', 'XL'];
var l35tsElDe = function (c) { var m = typeof c === 'string' ? /élastique (verte?|jaune|orange|rouge)(?![a-zà-ÿ])/i.exec(c) : null; return m ? m[1].toLowerCase().replace('verte', 'vert') : ''; };
var l35tsRxDe = function (c) { var m = typeof c === 'string' ? /roues?\s+((?:XL|S|M|L)(?:\s*\+\s*(?:XL|S|M|L)){0,2})(?![A-Za-z])/i.exec(c) : null, l = m ? m[1].toUpperCase().split(/[^A-Z]+/) : []; return RX_T.filter(function (x) { return l.indexOf(x) >= 0; }); };
var l35tsEl = function (c) { var v = l35tsElDe(c); return v ? '<i class="el-p el-' + v + '" aria-hidden="true"></i>' : ''; };
function l35tsMat(r) { var i = typeof r === 'number' ? r : L35TS_NOMS.indexOf(String(r || '')), x = typeof L352CE === 'object' && L352CE && L352CE.E ? L352CE.E[i] : null; return x ? x[6] || 0 : 0; }
/* la charge venue du Mac vaut-elle pour cette ligne ? une variante d'une autre sorte repart sans elle */
function l35tsSorte(x) { var t = l35tsMat(x.r), c = x.r0 != null && l35tsMat(x.r0) ? '' : x.c0; return typeof c === 'number' && !(x.r0 != null && t) ? 'kg' : t === 2 || l35tsRxDe(c).length ? 'rx' : t === 1 || l35tsElDe(c) ? 'el' : 'kg'; }
function l35tsMeme(x) { var y = l35tsSorte(x); return y === 'el' ? !!l35tsElDe(x.c0) : y === 'rx' ? l35tsRxDe(x.c0).length > 0 : x.r0 == null || (!l35tsElDe(x.c0) && !l35tsRxDe(x.c0).length); }
function l35tsVue(x) { var y = l35tsSorte(x), t = x.st; if (y === 'el' && EL_COUL.indexOf(t.el) >= 0) return 'élastique ' + t.el; if (y === 'rx' && t.rx) { var l = l35tsRxDe('roues ' + t.rx); if (l.length) return (l.length > 1 ? 'roues ' : 'roue ') + l.join(' + '); }
  if (y === 'kg' && t.c != null) return t.c; if (x.c0 != null && l35tsMeme(x)) return x.c0; return y === 'el' && (x.aj || x.r0 != null) ? 'élastique vert' : null; }
var l35tsChange = function (x) { var v = l35tsVue(x); return v != null && v !== x.c0 && (x.st.c != null || !!x.st.el || !!x.st.rx); };
function l35tsExHtml(e) { var o = e.o, id = e.id, d = o.xe[0], L = l35tsLignes(e), nf = L.filter(function (x) { return x.st.f; }).length, sig = !L.some(function (x) { return typeof x.r === 'number'; }) || l35tsSigOk(o);
  var ou = d === 0 ? 'préparés pour aujourd’hui' : d > 0 ? 'comme le ' + l33tDfr(l35tsJmoins(e.j || auj(), d)) : '';
  var h = '<div class="l35ts-ex-t"><div class="gt">Exercices</div>' + (ou ? '<small id="l35ts-ou">' + esc(ou) + '</small>' : '') + (L.length && sig ? '<button type="button" class="l35ts-tout" id="l35ts-tout" data-l35ts-x="tout" data-id="' + esc(id) + '" data-k="">' + (nf === L.length ? 'Tout décocher' : 'Tout cocher') + '</button>' : '') + '</div>';
  if (!sig) return h + '<p class="gros" id="l35ts-maj">Les noms de ces exercices ne sont pas sur cette page : recharge-la, ou redépose le dossier telephone/ de KINÉ.</p>';
  if (!L.length) h += '<p class="petit" id="l35ts-aucun">Aucun exercice noté avant.</p>';
  else h += '<ul class="l35ts-exl" id="l35ts-exl">' + L.map(function (x) { var f = !!x.st.f, y = l35tsSorte(x), c = l35tsVue(x), ouv = V.l35tsKg === id + '|' + x.k, nom = l35tsNom(o, x.r) || '—', plus = y === 'el' ? '+ élastique' : y === 'rx' ? '+ roue' : '+ kg';
      var kg = c != null || f ? '<button type="button" class="l35ts-kg' + (c == null ? ' l35ts-kg-plus' : l35tsChange(x) ? ' l35ts-kg-ch' : '') + '" data-l35ts-x="kg" data-id="' + esc(id) + '" data-k="' + x.k + '" aria-expanded="' + ouv + '" aria-label="' + esc(nom + (c == null ? ', ajouter une charge' : ', charge ' + l35tsKgTxt(c))) + '">' + (c == null ? plus : l35tsEl(c) + esc(l35tsKgTxt(c))) + '</button>' : '';
      var bt = function (a, v, on, lab, al) { return '<button type="button" data-l35ts-x="' + a + '" data-id="' + esc(id) + '" data-k="' + x.k + '" data-v="' + v + '" aria-pressed="' + on + '" aria-label="' + esc(nom + ', ' + al) + '">' + lab + '</button>'; };
      var av = x.c0 == null || (x.r0 != null && y !== 'kg' && !l35tsMeme(x)) ? (x.aj ? 'ajouté aujourd’hui' : 'pas de charge notée avant') : l35tsKgTxt(x.c0) + (d > 0 ? ' le ' + l33tDfr(l35tsJmoins(e.j || auj(), d)) : typeof x.c0 === 'number' ? ' prévus' : y === 'rx' && /roues/.test(x.c0) ? ' prévues' : y === 'rx' ? ' prévue' : y === 'el' ? ' prévu' : ', prévu');
      var ed = !ouv ? '' : '<div class="l35ts-pan" data-l35ts-pan="' + x.k + '">' + (y === 'el' ? '<div class="l35ts-cps" role="group" aria-label="La couleur de l’élastique">' + EL_COUL.map(function (v) { return bt('el', v, l35tsElDe(c) === v, l35tsEl('élastique ' + v) + '<span>' + v + '</span>', 'élastique ' + v); }).join('') + '</div>'
        : y === 'rx' ? '<div class="l35ts-cps" role="group" aria-label="Les roues du kBox, trois au plus">' + RX_T.map(function (v) { return bt('rx', v, l35tsRxDe(c).indexOf(v) >= 0, '<span>' + v + '</span>', 'roue ' + v); }).join('') + '</div>'
        : '<div class="l35ts-kged"><button type="button" data-l35ts-x="m" data-id="' + esc(id) + '" data-k="' + x.k + '" aria-label="Moins 2,5 kg">− 2,5</button><label><input type="text" inputmode="decimal" data-l35ts-in="kg" data-id="' + esc(id) + '" data-k="' + x.k + '" value="' + esc(typeof c === 'number' ? String(c).replace('.', ',') : '') + '" aria-label="' + esc(nom + ', charge en kg') + '" autocomplete="off"><span>kg</span></label><button type="button" data-l35ts-x="p" data-id="' + esc(id) + '" data-k="' + x.k + '" aria-label="Plus 2,5 kg">+ 2,5</button></div>')
        + l36ttAvant(e, x, y, nom, '<p class="petit l35ts-avant">' + esc(av) + '</p>') + '</div>';
      return '<li class="l35ts-exi' + (f ? ' l35ts-on' : '') + '"><div class="l35ts-exr"><button type="button" class="l35ts-exb" data-l35ts-x="f" data-id="' + esc(id) + '" data-k="' + x.k + '" aria-pressed="' + f + '"><i class="l35ts-cc" aria-hidden="true">' + (f ? COCHE : '') + '</i>' + l35p3Vign(nom) + '<span>' + esc(nom) + '</span></button>' + kg + '</div>' + ed + '</li>'; }).join('') + '</ul>';
  var q = V.l35tsQ && V.l35tsQ.id === id;
  h += q ? '<div class="l35ts-cherche"><input type="search" id="l35ts-q" data-l35ts-in="q" data-id="' + esc(id) + '" value="' + esc(V.l35tsQ.t || '') + '" placeholder="Chercher un exercice (trois lettres)" aria-label="Chercher un exercice" autocomplete="off" enterkeyhint="search"><div id="l35ts-res" class="l35ts-res">' + l35tsResultats(e, V.l35tsQ.t || '') + '</div></div>'
    : '<button type="button" class="l35tl-plus l35ts-plus" id="l35ts-plus" data-l35ts-x="plus" data-id="' + esc(id) + '" data-k="">+ Exercice</button>';
  return h; }
/* une ligne faite, telle qu'elle part : [exercice, kilos, kilos d'avant, {e : la couleur, r : les roues, o : l'exercice d'origine}] ; sans rien de neuf, l'exercice seul */
function l35tsRendre(x) { var y = [x.r], s = l35tsSorte(x), v = l35tsVue(x), m = {}; if (s === 'kg' && x.st.c != null && (x.st.c !== x.c0 || x.r0 != null)) { y.push(x.st.c); if (typeof x.c0 === 'number' && x.r0 == null) y.push(x.c0); } else if (s === 'kg' && x.r0 != null && typeof v === 'number') y.push(v);
  if (s === 'el' && v != null && v !== x.c0) m.e = l35tsElDe(v); if (s === 'rx' && v != null && v !== x.c0) m.r = l35tsRxDe(v).join('+'); if (x.r0 != null) m.o = x.r0; l36ttRendre(x, m);
  if (Object.keys(m).length) { while (y.length < 3) y.push(null); y.push(m); } return y; }
var l35tsJmoins = function (j, n) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(j || '')); if (!m) return ''; var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/* « + Exercice » : son dossier d'abord, puis la bibliothèque, puis le nom tel qu'il l'écrit ; rien ne part au réseau */
function l35tsResultats(e, t) { var q = l27bPlat(t).trim(), o = e.o, id = e.id; if (q.length < 3) return '<p class="petit">Trois lettres suffisent.</p>';
  var deja = {}, out = [], aj = function (r, src) { var n = l35tsNom(o, r); if (!n || deja[l27bPlat(n)] || l27bPlat(n).indexOf(q) < 0 || out.length >= 8) return; deja[l27bPlat(n)] = 1; out.push([r, n, src]); };
  (o.xd || []).forEach(function (r) { aj(r, 'son dossier'); });
  if (l35tsSigOk(o) || !(o.xe || []).length) L35TS_NOMS.forEach(function (n, i) { if (L35TQ_HORS.indexOf(n) < 0) aj(i, ''); });   /* 3.5-test14, lot TQ : les quatre Tindeq retirés, plus proposés */
  var libre = txt(t, 40), h = out.map(function (x) { return '<button type="button" class="l35ts-r" data-l35ts-x="aj" data-id="' + esc(id) + '" data-k="" data-r="' + esc(typeof x[0] === 'number' ? '#' + x[0] : x[0]) + '"><span>' + esc(x[1]) + '</span>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</button>'; }).join('');
  if (libre && !deja[l27bPlat(libre)]) h += '<button type="button" class="l35ts-r l35ts-libre" data-l35ts-x="aj" data-id="' + esc(id) + '" data-k="" data-r="' + esc(libre) + '"><span>« ' + esc(libre) + ' »</span><small>tel quel, sans dessin</small></button>';
  return h; }
l35gRendreFiche = (function (f) { return function (id) { var y = V.l35tsY; V.l35tsY = null; f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || !e.o.xe || V.l35gFiche !== id) return;
  var sec = '<section class="carte l35ts-ex" id="l35ts-ex">' + l35tsExHtml(e) + '</section>', fin = document.getElementById('l35tl-fin') || document.getElementById('l35g-fait');
  if (fin) fin.insertAdjacentHTML('beforebegin', sec); else app.insertAdjacentHTML('beforeend', sec); if (y != null) window.scrollTo(0, y); } catch (x) { /* la fiche sans les exercices */ } }; })(l35gRendreFiche);
function l35tsRedessiner(id) { V.l35tsY = window.scrollY || 0; V.l35tlY = V.l35tsY; l35gRendreFiche(id); }
function l35tsClic(el) { var a = el.dataset.l35tsX, id = el.dataset.id, k = el.dataset.k || '', J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || !e.o.xe) return;
  if (a === 'plus') { V.l35tsQ = {id: id, t: ''}; l35tsRedessiner(id); var q = document.getElementById('l35ts-q'); if (q) q.focus(); return; }
  if (a === 'kg' && !(((e.s || {}).ex || {})[k] || {}).f && l35tsLignes(e).filter(function (x) { return x.k === k; }).every(function (x) { return x.c0 == null; })) return;
  if (a === 'kg') { V.l35tsKg = V.l35tsKg === id + '|' + k ? null : id + '|' + k; l35tsRedessiner(id); var ci = V.l35tsKg && app.querySelector('[data-l35ts-in="kg"][data-k="' + k + '"]'); if (ci && !ci.value) ci.focus({preventScroll: true}); return; }
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}, L = l35tsLignes(e), x = L.filter(function (z) { return z.k === k; })[0];
  if (a === 'f' && x) { if (st[k] && st[k].f) { delete st[k].f; if (V.l35tsKg === id + '|' + k) V.l35tsKg = null; } else st[k] = Object.assign(st[k] || {}, {f: 1}); if (!Object.keys(st[k]).length) delete st[k]; }
  else if (a === 'tout') { var tous = L.every(function (z) { return z.st.f; }); L.forEach(function (z) { if (tous) { if (st[z.k]) { delete st[z.k].f; if (!Object.keys(st[z.k]).length) delete st[z.k]; } } else st[z.k] = Object.assign(st[z.k] || {}, {f: 1}); }); V.l35tsKg = null; }
  else if ((a === 'm' || a === 'p') && x) { var c = l35tsVue(x), b = typeof c === 'number' ? c : 0, n = Math.max(0, Math.round((b + (a === 'p' ? L35TS_PAS : -L35TS_PAS)) * 100) / 100);
    st[k] = Object.assign(st[k] || {}, {f: 1}); if (n === x.c0) delete st[k].c; else st[k].c = n; }   /* changer la charge coche la ligne */
  else if (a === 'el' && x && EL_COUL.indexOf(el.dataset.v) >= 0) { st[k] = Object.assign(st[k] || {}, {f: 1}); if (el.dataset.v === l35tsElDe(x.c0) && l35tsMeme(x)) delete st[k].el; else st[k].el = el.dataset.v; }
  else if (a === 'rx' && x && RX_T.indexOf(el.dataset.v) >= 0) { var rl = l35tsRxDe(l35tsVue(x)), ri = rl.indexOf(el.dataset.v); if (ri >= 0 ? rl.length < 2 : rl.length >= 3) return; if (ri >= 0) rl.splice(ri, 1); else rl.push(el.dataset.v);
    var rn = RX_T.filter(function (v) { return rl.indexOf(v) >= 0; }).join('+'); st[k] = Object.assign(st[k] || {}, {f: 1}); if (rn === l35tsRxDe(x.c0).join('+') && l35tsMeme(x)) delete st[k].rx; else st[k].rx = rn; }
  else if (a === 'aj') { var r = String(el.dataset.r || ''), ref = /^#\d+$/.test(r) ? Number(r.slice(1)) : txt(r, 90); if (!l35tsRefOk(ref)) return; var xa = s.xa = Array.isArray(s.xa) ? s.xa : []; if (xa.length >= 12) return;
    xa.push(ref); st['a' + (xa.length - 1)] = {f: 1}; V.l35tsQ = null; }
  else return;
  if (!Object.keys(st).length) delete s.ex; s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35ts-x]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l35tsClic(el); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l35tsIn || B) return; var id = t.dataset.id, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.xe) return;
  if (t.dataset.l35tsIn === 'q') { V.l35tsQ = {id: id, t: String(t.value).slice(0, 40)}; var r = document.getElementById('l35ts-res'); if (r) r.innerHTML = l35tsResultats(e, V.l35tsQ.t); return; }
  if (t.dataset.l35tsIn === 'kg') { var k = t.dataset.k, x = l35tsLignes(e).filter(function (z) { return z.k === k; })[0]; if (!x) return; var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}, n = l35tsNb(t.value);
    st[k] = Object.assign(st[k] || {}, {f: 1}); if (n == null || n === x.c0) delete st[k].c; else st[k].c = n; s.h = Date.now(); e.r = 0; l33tEcrire(J); } });
/* 3.6.2, lot BL : le premier appui dans la case d'une charge (ou des heures de sport) choisit l'ancienne valeur, taper la remplace */
app.addEventListener('click', function (ev) { var t = ev.target; if (!t || !t.dataset || (t.dataset.l35tsIn !== 'kg' && t.dataset.l35tlIn !== 'sp') || t.l362blVu) return; t.l362blVu = 1; var tout = function () { try { if (document.activeElement === t) t.setSelectionRange(0, t.value.length); } catch (z) { /* le curseur, comme avant */ } }; tout(); setTimeout(tout, 0); });
app.addEventListener('focusout', function (ev) { if (ev.target && ev.target.l362blVu) ev.target.l362blVu = 0; });
app.addEventListener('change', function (ev) { var t = ev.target; if (!t || !t.dataset || t.dataset.l35tsIn !== 'kg' || B) return; var id = t.dataset.id; l362blApres(t, function () { if (V.l35gFiche === id) l35tsRedessiner(id); }); });
/* ce qui compte : la carte compte comme une question (notée dès qu'un exercice est fait) */
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); try { if (e.o.xe && l35tsLignes(e).length) { c.N++; if (l35tsLignes(e).some(function (x) { return x.st.f; })) { c.n++; c.note = true; } } } catch (z) { /* rien */ } return c; }; })(l35tlCompte);
/* le retour : les exercices faits, leur charge si elle a changé (et celle d'avant, pour que le Mac ne remplace pas une charge changée chez lui) */
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { if (e.o.tl && e.o.xe) { var ex = l35tsLignes(e).filter(function (x) { return x.st.f; }).map(function (x) { return l35tsRendre(x); });
    if (ex.length) r.ex = ex; } } catch (z) { /* sans les exercices */ } return r; }; })(l35tlRetourJ);
/* --- chantier 3 : la carte « À compléter dans le bilan » (points 8 et 9 de la seconde page). L'entrée légère porte bi [N, point…] : N, les points à compléter
   au Mac (« bilan · N ») ; un point que le téléphone sait remplir : 's' le sport, 'n' compétition ou loisir, 'f' séances par semaine, 'a' les antécédents,
   'o' les objectifs, un nombre (un drapeau rouge de L35TS_DR), ['d', clé, question, précision] (un drapeau hors de la table), ['p', i, porte, précision]
   (la porte « Autre »). Les autres (les critères, l'activité physique, un angle à chiffrer) restent au Mac. Gardé sur ce téléphone, dans e.s.bi : {s, n, f,
   a ('aucun' | 'oui'), at (ses antécédents, dictés), o, d<n> ('a' | 'p'), p<i> ('e' | 'x'), np {sport, atcd, objectifs}}. Le retour porte bi [[point, valeur]…]. --- */
var L35TS_NIV = [['loisir', 'Loisir'], ['regional', 'Compétition régionale'], ['national', 'Compétition nationale'], ['haut', 'Haut niveau']];
var L35TS_NP = {s: 'sport', n: 'sport', f: 'sport', a: 'atcd', o: 'objectifs'};
function l35tsLireBi(b, o) { if (!Array.isArray(b.bi) || typeof b.bi[0] !== 'number' || b.bi[0] < 1 || b.bi[0] > 200) return o; var L = [], vus = {};
  b.bi.slice(1, 61).forEach(function (y) { var x = null;
    if (typeof y === 'string' && L35TS_NP[y]) x = {k: y, t: y};
    else if (typeof y === 'number' && Number.isInteger(y) && y >= 0 && y < 1000) x = {k: 'd' + y, t: 'd', ref: y};
    else if (Array.isArray(y) && y[0] === 'd' && typeof y[1] === 'string' && /^[a-z0-9-]{1,40}$/.test(y[1])) x = {k: 'd' + y[1], t: 'd', ref: y[1], q: txt(y[2], 80), sd: txt(y[3], 200)};
    else if (Array.isArray(y) && y[0] === 'p' && Number.isInteger(y[1]) && y[1] >= 0 && y[1] < 20) x = {k: 'p' + y[1], t: 'p', ref: y[1], q: txt(y[2], 110), sd: txt(y[3], 200)};
    if (x && !vus[x.k]) { vus[x.k] = 1; L.push(x); } });
  if (L.length) { o.bi = L; o.biN = Math.max(Math.round(b.bi[0]), L.length); } return o; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl) { l35tsLireBi(b, o); if (!o.xs && V.l35tsXs && o.bi) o.xs = V.l35tsXs; } } catch (z) { /* sans le bilan */ } return o; }; })(l35gEntree);
/* un drapeau : sa question et sa précision, de la table (même signature que la bibliothèque) ou de l'entrée */
function l35tsDr(o, x) { if (typeof x.ref === 'number') { var d = l35tsSigOk(o) ? L35TS_DR[x.ref] : null; return d ? {q: typeof d === 'string' ? d : d[0], sd: typeof d === 'string' ? '' : d[1]} : null; } return {q: x.q || x.ref, sd: x.sd || ''}; }
var l35tsBiS = function (e) { return (e.s && e.s.bi && typeof e.s.bi === 'object') ? e.s.bi : {}; };
function l35tsBiRempli(e, x) { var r = l35tsBiS(e), np = r.np || {}; if (np[L35TS_NP[x.t] || ''] ) return true; return x.t === 'a' ? !!r.a : r[x.k] != null && String(r[x.k]).trim() !== ''; }
function l35tsBiCompte(e) { var o = e.o, L = o.bi || [], n = L.filter(function (x) { return !l35tsBiRempli(e, x); }), dr = n.filter(function (x) { return x.t === 'd'; }).length;
  return {reste: o.biN - (L.length - n.length), dr: dr, rien: L.length === n.length, mac: o.biN - L.length}; }
var L35TS_BI_T = {s: 'Sport pratiqué', n: 'Compétition ou loisir', f: 'Séances de sport par semaine', a: 'Antécédents généraux et chirurgicaux', o: 'Objectifs du patient'};
function l35tsBiPt(e, x) { var o = e.o, id = e.id, r = l35tsBiS(e), np = r.np || {}, q = '', sd = '', c = '', npk = L35TS_NP[x.t] || '';
  var touches = function (l, cur, k) { return '<div class="l35ts-bt2">' + l.map(function (y) { return '<button type="button" data-l35ts-b="v" data-id="' + esc(id) + '" data-k="' + esc(k) + '" data-v="' + esc(y[0]) + '" aria-pressed="' + (cur === y[0]) + '">' + esc(y[1]) + '</button>'; }).join('') + '</div>'; };
  var champ = function (k, lab, area, im) { var v = r[k] == null ? '' : String(r[k]); return area ? '<textarea class="l35ts-bin" rows="2" maxlength="400" data-l35ts-bin="' + esc(k) + '" data-id="' + esc(id) + '" aria-label="' + esc(lab) + '" placeholder="Dicté ou tapé">' + esc(v) + '</textarea>'
    : '<input class="l35ts-bin" type="text"' + (im ? ' inputmode="decimal"' : '') + ' maxlength="60" data-l35ts-bin="' + esc(k) + '" data-id="' + esc(id) + '" aria-label="' + esc(lab) + '" value="' + esc(v) + '" autocomplete="off">'; };
  if (x.t === 's') { q = L35TS_BI_T.s; c = champ('s', q); }
  else if (x.t === 'n') { q = L35TS_BI_T.n; c = touches(L35TS_NIV, r.n || '', 'n'); }
  else if (x.t === 'f') { q = L35TS_BI_T.f; c = champ('f', q, false, 1); }
  else if (x.t === 'a') { q = L35TS_BI_T.a; c = touches([['aucun', 'Aucun antécédent'], ['oui', 'Oui']], r.a || '', 'a') + (r.a === 'oui' ? champ('at', 'Ses antécédents', true) : ''); }
  else if (x.t === 'o') { q = L35TS_BI_T.o; c = champ('o', q, true); }
  else if (x.t === 'd') { var d = l35tsDr(o, x); if (!d) return ''; q = d.q; sd = d.sd && d.sd !== d.q ? d.sd : ''; c = touches([['a', 'Absent'], ['p', 'Présent']], r[x.k] || '', x.k); }
  else if (x.t === 'p') { q = 'Porte « Autre » : ' + (x.q || ''); sd = x.sd || ''; c = touches([['e', 'Écarté'], ['x', 'À explorer']], r[x.k] || '', x.k); }
  var npOn = !!(npk && np[npk]);
  return '<section class="l35ts-bpt' + (x.t === 'd' && r[x.k] === 'p' ? ' l35ts-bpt-al' : '') + '" data-k="' + esc(x.k) + '"><h3 class="l35ts-bq">' + esc(q) + '</h3>' + (sd ? '<p class="l35ts-bs">' + esc(sd) + '</p>' : '') + (npOn ? '' : c)
    + (npk && (x.t !== 'n' && x.t !== 'f') ? '<button type="button" class="l35ts-np" data-l35ts-b="np" data-id="' + esc(id) + '" data-k="' + npk + '" data-v="" aria-pressed="' + npOn + '"><i class="l35ts-cc" aria-hidden="true">' + (npOn ? COCHE : '') + '</i><span>Non pertinent pour ' + (l33tListe().some(function (y) { return y.id === id && y.o && y.o.rg === 'athlète'; }) ? 'cet athlète' : 'ce patient') + '</span></button>' : '') + '</section>'; }
function l35tsBiHtml(e) { var o = e.o, id = e.id, c = l35tsBiCompte(e), ouv = V.l35tsBi === id, L = o.bi, drs = L.filter(function (x) { return x.t === 'd'; }), r = l35tsBiS(e);
  var resume = c.reste ? pl(c.reste, 'point') + (c.dr ? ', dont ' + pl(c.dr, 'drapeau rouge').replace('drapeau rouges', 'drapeaux rouges') : '') : 'tout est noté';
  var h = '<section class="carte l35ts-bi" id="l35ts-bi"><button type="button" class="l35ts-bi-t" data-l35ts-b="ouvrir" data-id="' + esc(id) + '" data-k="" data-v="" aria-expanded="' + ouv + '"><span><span class="l35ts-bi-titre">À compléter dans le bilan</span><small id="l35ts-bi-n">' + esc(resume) + '</small></span><em class="t9-dp" aria-hidden="true">›</em></button>';
  if (!ouv) return h + '</section>';
  var bloc = function (t) { return L.filter(function (x) { return x.t === t; }).map(function (x) { return l35tsBiPt(e, x); }).join(''); };
  h += '<div class="l35ts-bi-c">' + bloc('a');
  if (drs.length) h += '<div class="l35ts-bi-g"><div class="gt">Drapeaux rouges</div>' + (drs.some(function (x) { return !r[x.k]; }) ? '<button type="button" class="l35ts-tous" id="l35ts-tous" data-l35ts-b="tous" data-id="' + esc(id) + '" data-k="" data-v="">Tous absents</button>' : '') + '</div>' + bloc('d');
  h += bloc('p') + bloc('s') + bloc('n') + bloc('f') + bloc('o');
  if (c.mac > 0) h += '<p class="petit" id="l35ts-bi-mac">Reste au Mac : ' + esc(pl(c.mac, 'point')) + '.</p>';
  return h + '</div></section>'; }
var l35tsDrPresent = function (e) { var r = l35tsBiS(e); return (e.o.bi || []).some(function (x) { return x.t === 'd' && r[x.k] === 'p'; }); };
L35TS_ALERTE = (function (f) { return function (e) { return f(e) || !!(e.o && e.o.bi && l35tsDrPresent(e)); }; })(L35TS_ALERTE);
L35TS_CRANS.push(function (L, e) { if (!e.o.bi) return null; var r = l35tsBiS(e); return {k: 'bilan', on: Object.keys(r).some(function (k) { return k === 'np' ? Object.keys(r.np || {}).length : r[k] != null && String(r[k]).trim() !== ''; })}; });
l35gRendreFiche = (function (f) { return function (id) { var y = V.l35tsY; f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || !e.o.bi || V.l35gFiche !== id) return;
  var fa = document.getElementById('l35g-fait'), h = l35tsBiHtml(e); if (fa) fa.insertAdjacentHTML('beforebegin', h); else app.insertAdjacentHTML('beforeend', h); if (y != null) window.scrollTo(0, y); } catch (z) { /* la fiche sans le bilan */ } }; })(l35gRendreFiche);
function l35tsBiClic(el) { var a = el.dataset.l35tsB, id = el.dataset.id, k = el.dataset.k || '', v = el.dataset.v || '', J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.bi) return;
  if (a === 'ouvrir') { V.l35tsBi = V.l35tsBi === id ? null : id; l35tsRedessiner(id); if (V.l35tsBi) { var c = document.getElementById('l35ts-bi'); if (c && c.scrollIntoView) c.scrollIntoView({block: 'start'}); } return; }
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, r = s.bi = s.bi && typeof s.bi === 'object' ? s.bi : {};
  if (a === 'v') { if (r[k] === v) delete r[k]; else r[k] = v; if (k === 'a' && r.a !== 'oui') delete r.at; }
  else if (a === 'tous') e.o.bi.forEach(function (x) { if (x.t === 'd' && !r[x.k] && l35tsDr(e.o, x)) r[x.k] = 'a'; });
  else if (a === 'np') { var np = r.np = r.np && typeof r.np === 'object' ? r.np : {}; if (np[k]) delete np[k]; else np[k] = 1; if (!Object.keys(np).length) delete r.np; }
  else return;
  if (!Object.keys(r).length) delete s.bi; s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35ts-b]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l35tsBiClic(el); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || !t.dataset.l35tsBin || B) return; var id = t.dataset.id, k = t.dataset.l35tsBin, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.bi) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, r = s.bi = s.bi && typeof s.bi === 'object' ? s.bi : {}, v = String(t.value).slice(0, 400);
  if (v.trim()) r[k] = v; else delete r[k]; if (!Object.keys(r).length) delete s.bi; s.h = Date.now(); e.r = 0; l33tEcrire(J);
  var n = document.getElementById('l35ts-bi-n'), c = l35tsBiCompte(e); if (n) n.textContent = c.reste ? pl(c.reste, 'point') + (c.dr ? ', dont ' + pl(c.dr, 'drapeau rouge').replace('drapeau rouges', 'drapeaux rouges') : '') : 'tout est noté'; });
/* le retour : les points remplis, rien d'autre (le Mac ne remplit que des points vides) */
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { if (e.o.tl && e.o.bi) { var b = l35tsBiS(e), out = [], np = b.np || {};
    e.o.bi.forEach(function (x) { var v = b[x.k];
      if (x.t === 'd' && (v === 'a' || v === 'p')) out.push(['d', x.ref, v]);
      else if (x.t === 'p' && (v === 'e' || v === 'x')) out.push(['p', x.ref, v]);
      else if (x.t === 'a' && (v === 'aucun' || v === 'oui')) out.push(v === 'oui' && b.at && String(b.at).trim() ? ['a', v, String(b.at).trim().slice(0, 400)] : ['a', v]);
      else if ((x.t === 's' || x.t === 'o') && v != null && String(v).trim()) out.push([x.t, String(v).trim().slice(0, 400)]);
      else if (x.t === 'n' && L35TS_NIV.some(function (y) { return y[0] === v; })) out.push(['n', v]);
      else if (x.t === 'f' && l35tsNb(v) != null) out.push(['f', l35tsNb(v)]); });
    Object.keys(np).forEach(function (k) { if (['sport', 'atcd', 'objectifs'].indexOf(k) >= 0) out.push(['np', k]); });
    if (out.length) r.bi = out; } } catch (z) { /* sans le bilan */ } return r; }; })(l35tlRetourJ);
/* « Renvoyer » compte la carte du bilan : un patient dont seul le bilan est noté a quelque chose à renvoyer */
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); try { if (e.o.bi) { c.N++; var r = l35tsBiS(e); if (Object.keys(r).length) { c.n++; c.note = true; } } } catch (z) { /* rien */ } return c; }; })(l35tlCompte);
/* --- la fiche prend les mêmes couleurs (point 4 de la troisième page) : sous le nom, la même ligne que dans la liste ; la réévaluation en ocre dans « À faire
   aujourd'hui » ; une carte où quelque chose est noté porte la pastille verte, c'est un cran de l'anneau de la liste. Posé en dernier, sur la fiche entière. --- */
var L35TS_CARTE = {dem: function () { var g = [].filter.call(document.querySelectorAll('#app .gt'), function (x) { return x.textContent === 'À lui demander'; })[0]; return g || null; },
  ex: function () { return document.querySelector('#l35ts-ex .gt'); }, fin: function () { return document.querySelector('#l35tl-fin .l35tl-fin-t > span'); },
  tests: function () { return document.querySelector('#l35g-af .gt'); }, bilan: function () { return document.querySelector('#l35ts-bi .l35ts-bi-titre'); }};
l35gRendreFiche = (function (f) { return function (id) { f.apply(this, arguments); try { var L = l33tListe(), e = L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || V.l35gFiche !== id) return;
  var so = document.getElementById('l35g-sous'), t = auj(); if (so) so.innerHTML = [l35tsLigneSous(e), (e.j || '') < t ? esc(l33tDfr(e.j)) : ''].filter(Boolean).join(' · ');
  if (e.o.c === 'r') [].forEach.call(document.querySelectorAll('#l35g-af .l35g-af b'), function (b) { b.classList.add('l35ts-q-rv'); });
  (l35gBilan(L, e).cr || []).forEach(function (c) { var g = c.on && L35TS_CARTE[c.k] ? L35TS_CARTE[c.k]() : null; if (g && !g.querySelector('.l35ts-pz')) g.insertAdjacentHTML('beforeend', '<i class="l35ts-pz" role="img" aria-label="noté"></i>'); });
  } catch (z) { /* la fiche sans ses couleurs */ } }; })(l35gRendreFiche);
/* ===== fin du lot TS de la 3.5 (praticien) ===== */
/* ===== 3.5, lot RS (l35rs) : le résumé d'un patient dans « Ma journée » (Antoine, 14/12 : « un petit encart de résumé de 3-4 ligne avec eventuellement
   un petit cercle qui me eprmette de remettre le patient rapidement »). L'entrée légère porte rs : [[clé, texte]…], quatre lignes au plus (la bulle « ? »
   de l'Accueil du Mac : a son attente, n ne pas faire, d la dernière séance, p la phase en cours, b le bloc en cours), chacune de 60 signes au plus.
   Sur la rangée, un rond « i » (44 px) déplie l'encart sous la rangée ; un deuxième toucher le replie ; un seul ouvert à la fois. Rien n'est gardé :
   l'encart ouvert est un état de l'écran (V.l35rsOuv). Un lien sans rs : pas de rond. ===== */
var L35RS_LIB = {a: 'Son attente', n: 'Ne pas faire', d: 'Dernière séance', p: 'Phase', b: 'Bloc'};
function l35rsLire(b, o) { if (!Array.isArray(b.rs)) return o; var r = b.rs.slice(0, 4).map(function (y) { return Array.isArray(y) && L35RS_LIB[y[0]] && txt(y[1], 60) ? [y[0], txt(y[1], 60)] : null; }).filter(Boolean);
  if (r.length) o.rs = r; if (typeof b.pk === 'string' && /^[a-z0-9]{1,12}$/.test(b.pk)) o.pk = b.pk; o.l35rsT = Date.now(); return o; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o) l35rsLire(b, o); } catch (z) { /* sans le résumé */ } return o; }; })(l35gEntree);
function l35rsEncart(e, ouv) { return '<div class="l35rs-enc" id="l35rs-' + esc(e.id) + '" role="region" aria-label="' + esc('Résumé de ' + e.o.n) + '"' + (ouv ? '' : ' hidden') + '>'
  + e.o.rs.map(function (y) { return '<p class="l35rs-l" data-k="' + y[0] + '"><span class="l35rs-k">' + esc(L35RS_LIB[y[0]]) + '</span> ' + esc(y[1]) + '</p>'; }).join('') + '</div>'; }
l35tsLigneJ = (function (f) { return function (L, e) { var h = f.apply(this, arguments); try { if (typeof h !== 'string' || !e || !e.o) return h;
  var k = h.lastIndexOf('</li>'); if (k < 0) return h; var rs = Array.isArray(e.o.rs) && e.o.rs.length;
  if (!rs) return h.slice(0, k) + '<span class="l35rs-vide" aria-hidden="true"></span>' + h.slice(k);   /* la colonne du rond, gardée : les anneaux restent alignés */
  var ouv = V.l35rsOuv === e.id;
  var rond = '<button type="button" class="l35rs-rond" data-l35rs="' + esc(e.id) + '" aria-expanded="' + (ouv ? 'true' : 'false') + '" aria-controls="l35rs-' + esc(e.id) + '" aria-label="' + esc('Résumé de ' + e.o.n) + '"><span class="l35rs-o" aria-hidden="true">i</span></button>';
  return h.slice(0, k).replace('class="l35g-li l35ts-li', 'class="l35g-li l35ts-li l35rs-li') + rond + l35rsEncart(e, ouv) + h.slice(k); } catch (z) { return h; } }; })(l35tsLigneJ);
/* le rond : un toucher déplie, un deuxième replie ; ouvrir un patient replie l'autre */
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35rs]') : null; if (!el || B || V.l35gFiche) return; var id = el.dataset.l35rs;
  V.l35rsOuv = V.l35rsOuv === id ? '' : id;
  Array.prototype.forEach.call(app.querySelectorAll('[data-l35rs]'), function (b) { var on = b.dataset.l35rs === V.l35rsOuv, enc = document.getElementById('l35rs-' + b.dataset.l35rs);
    b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (enc) enc.hidden = !on; }); });
/* --- une rangée par patient (Antoine, 14/12 : des patients deux fois dans « Ma journée »). La cause : l'entrée d'un patient porte l'identifiant de
   son envoi ; le Mac le reprend d'un collage à l'autre tant que l'envoi n'est pas revenu, mais un envoi rangé au Mac (ou un lendemain qui apparaît, ou un
   autre jour de collage) en crée un neuf : recollée, la journée ajoutait une seconde rangée « à faire » sous la première, « renvoyé ». Le téléphone
   regroupe donc par patient (pk, l'empreinte du dossier ; pour une entrée d'avant sans pk : le nom court, l'épisode et la région) et par jour, et garde
   une rangée : celle qui a un retour pas encore renvoyé (jamais perdue : deux telles rangées restent deux), sinon la plus avancée (renvoyée, puis notée
   ou faite, puis intacte), à égalité la plus récente ; elle prend le résumé le plus récent ; les billets de tests rangés sous une rangée écartée passent
   sous la gardée. --- */
function l35rsCle(e) { var o = e.o || {}; return (e.j || '') + '|' + (o.pk ? 'k:' + o.pk : 'n:' + (o.n || '') + '|' + (o.e || '') + '|' + (o.rg || '')); }
function l35rsRang(e) { var s = {}; try { s = l33tEtat(e) || {}; } catch (z) { s = {}; } return s.note && !e.r ? 4 : s.note && e.r ? 3 : s.note || e.f === 1 ? 2 : 1; }
function l35rsDedoubler(J) { var G = {}, ote = {}, vers = {}, n = 0;
  J.L.forEach(function (e) { if (l35gEstJ(e)) (G[l35rsCle(e)] = G[l35rsCle(e)] || []).push(e); });
  Object.keys(G).forEach(function (k) { var g = G[k]; if (g.length < 2) return;
    var r = g.map(function (e, i) { return {e: e, r: l35rsRang(e), a: Number(e.o.l35rsT) || 0, i: i}; }).sort(function (x, y) { return y.r - x.r || y.a - x.a || y.i - x.i; });
    var gd = r[0].e, neuf = r.slice().sort(function (x, y) { return y.a - x.a || y.i - x.i; })[0].e;
    if (neuf !== gd) { if (neuf.o.rs) gd.o.rs = neuf.o.rs; else delete gd.o.rs; if (neuf.o.nn) gd.o.nn = neuf.o.nn; else delete gd.o.nn; if (neuf.o.pk) gd.o.pk = neuf.o.pk; }
    r.slice(1).forEach(function (x) { if (x.r === 4) return; ote[x.e.id] = 1; vers[x.e.id] = gd.id; if (brA(x.e)) gd.br = Object.assign({}, x.e.br, gd.br || {}); n++; }); });
  if (!n) return 0;
  J.L = J.L.filter(function (e) { return !ote[e.id]; }); J.L.forEach(function (e) { if (e.o && e.o.de && vers[e.o.de]) e.o.de = vers[e.o.de]; }); return n; }
l33tFusion = (function (f) { return function () { var r = f.apply(this, arguments); try { var J = l33tLire(); if (l35rsDedoubler(J)) l33tEcrire(J); } catch (z) { /* la liste telle quelle */ } return r; }; })(l33tFusion);
l33tRendreListe = (function (f) { return function () { try { var J = l33tLire(); if (l35rsDedoubler(J)) l33tEcrire(J); } catch (z) { /* la liste telle quelle */ } return f.apply(this, arguments); }; })(l33tRendreListe);
/* ===== fin du lot RS de la 3.5 (praticien) ===== */
/* ===== 3.5, lot FT (l35ft), praticien version 11 : la fiche d'un patient au téléphone (audits/fiche-telephone/DECISIONS.md v2, décisions d'Antoine
   du 14/12, 22 h 27, 22 h 29 et 22 h 30 ; maquette banc/apres.js, posée ici sur la fiche rendue). « Ma journée » n'est pas touchée.
   1. Trois moments dans l'ordre de la séance, un cadre chacun : « Au début » (le choix du problème traité, le lendemain, « Depuis la dernière séance »,
      la douleur de la semaine, les marqueurs patient, le programme maison, « Depuis le… », le sport, « En attente », « Ses mots ») ; « Pendant la séance »
      (la réévaluation ou les tests, les exercices, « À compléter dans le bilan ») ; « À la fin » (l'effort, le retest, ou Mieux, Pareil, Pire), dépliée.
      Un moment sans rien n'est pas affiché. Les cartes gardent leur id (rangées du cadre), les questions leurs touches.
   2. Tout le texte de la fiche en noir (le CSS du lot) ; les écritures : le nom 20 px gras, le moment 12 px gras en capitales, la question 18 px semi-gras,
      la précision 14 px après un point médian. La couleur reste sur ce qui n'est pas du texte (pastille verte, « ! » rouge, touche choisie, onglet).
   3. Une seule forme de touche de réponse (le CSS du lot) ; 4. trois onglets sous le nom (un toucher fait défiler, l'onglet suit le défilement, la
      pastille verte quand le moment a quelque chose de noté) ; 5. une barre fixe en bas : le patient d'avant, « Fait », le patient d'après (l'ordre de
      « Ma journée ») ; « Renvoyer au Mac » reste en fin de fiche ; 9. plusieurs problèmes : « Problème traité aujourd'hui » en tête, rien de choisi
      d'avance, seuls les blocs choisis s'affichent ; un problème non choisi ne compte pas et ne renvoie rien. Le choix est gardé sur ce téléphone
      (e.s.pt, les rangs choisis) ; il part dans le retour (pt, les id des problèmes ; point 7 de la page du 14/12, 23 h 04), que le Mac garde sur la
      séance (s.pbTraites) ; un retour d'avant, sans pt, se lit comme avant. 11. l'anneau à crans dans l'ordre de la fiche : au début, tests,
      exercices, bilan, fin. VERSION_PRATICIEN reste 5. ===== */
/* le choix : null sans choix à faire (un seul problème), sinon {rang: 1} des problèmes choisis */
function l35ftChoix(e) { var o = e && e.o || {}, P = o.p || [], s = e && e.s || {}, c = {}; if (!o.tl || P.length < 2 || !P.some(function (y) { return y[0]; })) return null;
  if (Array.isArray(s.pt)) { s.pt.forEach(function (i) { if (P[i]) c[i] = 1; }); return c; }
  Object.keys(s.pb || {}).forEach(function (i) { if (P[i]) c[i] = 1; });   /* un brouillon d'avant ce lot : les problèmes déjà notés */
  (o.m || []).forEach(function (m) { var i = l35mxPb(P, m), z = (s.mq || {})[m[0]]; if (z && Object.keys(z).length && P[i] && P[i][0]) c[i] = 1; });
  return c; }
/* point 8 de la page « Blocs de Claude avec plusieurs problèmes » (23 h 04) : la douleur de la semaine par problème quand plusieurs sont traités,
   une seule sinon ; gardée ici dans e.s.dwp {rang : 0 à 10} ; le retour porte pt (les id des problèmes choisis) et, plusieurs traités, dwp [[id, note]…]
   à la place de dw. Le point d'avant de chaque problème : y[4] de son entrée (le Mac l'ajoute ; absent, pas de point). */
var l35ftPlusieurs = function (c) { return !!c && Object.keys(c).length >= 2; };
function l35ftDwp(e, y, i, c) { if (!l35ftPlusieurs(c) || e.o.w == null) return ''; var v = (((e.s || {}).dwp) || {})[i], av = typeof y[4] === 'number' && y[4] >= 0 ? y[4] : null;
  return '<div class="l35tl-q l35ft-dwq">Douleur de la semaine<small> · la pire des 7 jours' + (av != null ? ' · ' + av + ' la fois d’avant' : '') + '</small></div>'
    + l35tlOnze(e.id, 'dwp', String(i), 0, 10, typeof v === 'number' ? v : null, av, 'Douleur de la semaine, ' + (y[1] || 'problème ' + (i + 1)) + ', de 0 à 10'); }
var l35ftMqOn = function (P, c, m) { var i = l35mxPb(P, m); return !c || !P[i] || !P[i][0] || !!c[i]; };
/* ce qui compte et ce qui part : l'entrée vue sans les problèmes non choisis (leurs questions, leurs marqueurs, ce qui y serait noté) */
function l35ftFiltre(e) { var c = l35ftChoix(e); if (!c) return e; var o = e.o, s = e.s || {}, P = o.p || [];
  var o2 = Object.assign({}, o, {p: P.map(function (y, i) { return c[i] ? y : [y[0], y[1], 0, 0]; }), m: (o.m || []).filter(function (m) { return l35ftMqOn(P, c, m); })});
  var s2 = Object.assign({}, s), pb = {}, mq = {}; Object.keys(s.pb || {}).forEach(function (i) { if (c[i]) pb[i] = s.pb[i]; });
  (o.m || []).forEach(function (m) { if (l35ftMqOn(P, c, m) && (s.mq || {})[m[0]]) mq[m[0]] = s.mq[m[0]]; });
  if (Object.keys(pb).length) s2.pb = pb; else delete s2.pb; if (Object.keys(mq).length) s2.mq = mq; else delete s2.mq; delete s2.pt; delete s2.dwp;
  if (l35ftPlusieurs(c)) { o2.w = null; delete s2.dw; }   /* plusieurs traités : la douleur de la semaine se note par problème (dwp) */
  return Object.assign({}, e, {o: o2, s: s2}); }
function l35ftDwpNotes(e) { var c = l35ftChoix(e), d = (e.s || {}).dwp || {}, P = e.o.p || [], l = []; if (!l35ftPlusieurs(c) || e.o.w == null) return null;
  Object.keys(c).map(Number).sort().forEach(function (i) { if (P[i]) l.push([i, typeof d[i] === 'number' ? d[i] : null]); }); return l; }
l35tlCompte = (function (f) { return function (e) { var c = f.call(this, l35ftFiltre(e)); try { var l = l35ftDwpNotes(e); if (l) l.forEach(function (x) { c.N++; if (x[1] != null) { c.n++; c.note = true; } }); } catch (z) { /* le compte d'avant */ } return c; }; })(l35tlCompte);
l35tlRetourJ = (function (f) { return function (e, h) { var r = f.call(this, l35ftFiltre(e), h); try { var c = l35ftChoix(e), P = e.o.p || [], l = l35ftDwpNotes(e);
  if (c) { var pt = Object.keys(c).map(Number).sort().map(function (i) { return P[i] ? P[i][0] : ''; }).filter(Boolean); if (pt.length) r.pt = pt; }
  if (l) { var d = l.filter(function (x) { return x[1] != null; }).map(function (x) { return [P[x[0]][0], x[1]]; }); if (d.length) r.dwp = d; } } catch (z) { /* le retour d'avant */ } return r; }; })(l35tlRetourJ);
var L35FT_ORDRE = {dem: 0, tests: 1, ex: 2, bilan: 3, fin: 4};
l35tsCrans = (function (f) { return function (L, e) { var c = f.call(this, L, l35ftFiltre(e));
  try { var l = l35ftDwpNotes(e); if (l && l.some(function (x) { return x[1] != null; })) c.forEach(function (x) { if (x.k === 'dem') x.on = true; }); } catch (z) { /* rien */ }
  return c.map(function (x, i) { return [x, i]; }).sort(function (a, b) { var ra = L35FT_ORDRE[a[0].k], rb = L35FT_ORDRE[b[0].k]; return (ra == null ? 9 : ra) - (rb == null ? 9 : rb) || a[1] - b[1]; }).map(function (x) { return x[0]; }); }; })(l35tsCrans);
/* le toucher sur un problème : choisi, puis un second toucher le retire */
l35tlClic = (function (f) { return function (el) { if (el.dataset.l35tl === 'dwp') { var J0 = l33tLire(), e0 = J0.L.filter(function (x) { return x.id === el.dataset.id && l35gEstJ(x); })[0], k0 = el.dataset.c, n0 = Number(el.dataset.v); if (!e0 || !e0.o.tl || !(e0.o.p || [])[k0]) return;
    var s0 = e0.s = e0.s && typeof e0.s === 'object' ? e0.s : {}, d0 = s0.dwp = s0.dwp && typeof s0.dwp === 'object' ? s0.dwp : {}; if (d0[k0] === n0) delete d0[k0]; else d0[k0] = n0; if (!Object.keys(d0).length) delete s0.dwp;
    s0.h = Date.now(); e0.r = 0; l33tEcrire(J0); l35tlRedessiner(e0.id); return; }
  if (el.dataset.l35tl !== 'pt') return f.apply(this, arguments);
  var id = el.dataset.id, i = Number(el.dataset.c), J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0], c = e ? l35ftChoix(e) : null; if (!c || !Number.isInteger(i) || !(e.o.p || [])[i]) return;
  if (c[i]) delete c[i]; else c[i] = 1; e.s = e.s && typeof e.s === 'object' ? e.s : {}; e.s.pt = Object.keys(c).map(Number).sort(); e.s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tlRedessiner(id); }; })(l35tlClic);
/* --- la fiche rangée en trois moments --- */
function l35ftQ(t, p) { var d = document.createElement('div'); d.className = 'l35tl-q'; d.textContent = t; if (p) { var s = document.createElement('small'); s.textContent = ' · ' + p; d.appendChild(s); } return d; }
function l35ftPz() { var i = document.createElement('i'); i.className = 'l35ts-pz'; i.setAttribute('role', 'img'); i.setAttribute('aria-label', 'noté'); return i; }
var l35ftAvant = function (v) { return v >= 0 ? v + ' la fois d’avant' : ''; };
function l35ftRanger(e, L) { var o = e.o, $ = function (x) { return document.getElementById(x); }, x, hp = app.querySelector('.hp'); if (!hp || app.querySelector('.l35ft-m')) return;
  app.classList.add('l35ft-fiche'); [].forEach.call(app.querySelectorAll('.l35ts-pz'), function (z) { z.parentNode.removeChild(z); });
  /* le nom dans la barre du haut, à la place de « KINÉ praticien » ; ce qui change la façon de le recevoir à côté */
  [].slice.call(hp.children).forEach(function (c) { if (c.tagName !== 'BUTTON') hp.removeChild(c); });
  var nom = $('l35g-nom'), so = $('l35g-sous'), b = document.createElement('b'); b.className = 'l35ft-nom'; b.id = 'l35g-nom'; b.textContent = o.n; if (nom) nom.parentNode.removeChild(nom); hp.appendChild(b);
  if (so) { var sp = document.createElement('span'); sp.className = 'l35ft-sous'; sp.id = 'l35g-sous'; sp.innerHTML = so.innerHTML; so.parentNode.removeChild(so); if (sp.textContent.trim()) hp.appendChild(sp); }
  var mk = function (t, k) { var g = document.createElement('div'); g.className = 'l35ft-m'; g.id = 'l35ft-' + k; g.innerHTML = '<div class="gt l35ft-gt"><span>' + t + '</span></div><div class="carte l35ft-c"></div>'; return g; };
  var deb = mk('Au début', 'deb'), pen = mk('Pendant la séance', 'pen'), fin = mk('À la fin', 'fin');
  var rang = function (g, el) { if (!el) return null; el.classList.remove('carte'); el.classList.add('l35ft-r'); g.querySelector('.l35ft-c').appendChild(el); return el; };
  var oter = function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); };
  var gtEn = function (sec, t, p) { var g = sec && sec.querySelector(':scope > .gt'); if (g) g.parentNode.replaceChild(l35ftQ(t, p), g); };
  var mqs = function (sec) { if (!sec) return; [].forEach.call(sec.querySelectorAll('.l35tl-q3'), oter); [].forEach.call(sec.querySelectorAll(':scope > .petit'), oter);
    [].forEach.call(sec.querySelectorAll('.l35tl-mq'), function (m) { var q = m.querySelector('.l35tl-q'), bt = m.querySelector('[data-l35tl=mq]'), y = bt ? (o.m || []).filter(function (z) { return z[0] === bt.dataset.c; })[0] : null; if (!q || !y) return;
      q.parentNode.replaceChild(l35ftQ(y[1], ['gêne de 0 à 10', l35ftAvant(y[2])].filter(Boolean).join(' · ')), q); }); };
  /* au début */
  rang(deb, $('l35ft-pt'));
  if ((x = $('l35g-ld'))) { oter(x.querySelector('.gt')); var gr = x.querySelector('.gros'); if (gr) gr.parentNode.replaceChild(l35ftQ('Lendemain du ' + l33tDfr(o.ld), 'la douleur est…'), gr); rang(deb, x); }
  [].forEach.call(app.querySelectorAll(':scope > section.l35tl-c'), function (s) { if (s.id === 'l35tl-fin') return;
    if (s.id === 'l35tl-dw') { gtEn(s, 'Douleur de la semaine', ['la pire des 7 jours', l35ftAvant(o.w)].filter(Boolean).join(' · ')); oter(s.querySelector(':scope > .petit')); }
    else if (s.id === 'l35tl-mq') { oter(s.querySelector(':scope > .gt')); mqs(s); }
    else if (s.id === 'l35tl-mh') gtEn(s, 'Programme maison');
    else if (s.id === 'l35tl-sp') { gtEn(s, 'Sport, la semaine passée', 'un nombre par sport'); oter(s.querySelector(':scope > .petit')); }
    else if (s.id === 'l35tl-at') { oter(s.querySelector(':scope > .gt')); [].forEach.call(s.querySelectorAll('.l35tl-at > .l35tl-q'), function (q) { var sm = document.createElement('small'); sm.textContent = ' · en attente'; q.appendChild(sm); }); }
    else if (/^l35tl-pb-/.test(s.id)) mqs(s);
    rang(deb, s); });
  rang(deb, $('l35tl-mots'));
  /* pendant la séance */
  if ((x = $('l35g-af'))) { oter(x.querySelector(':scope > .gt')); rang(pen, x); }
  if ((x = $('l35ts-ex'))) { var t0 = x.querySelector('.l35ts-ex-t .gt'), ou = $('l35ts-ou'), q = l35ftQ('Exercices'); q.classList.add('l35ft-exq');
    if (ou) { var pt = document.createElement('small'); pt.textContent = ' · '; q.appendChild(pt); q.appendChild(ou); }
    if (t0) t0.parentNode.replaceChild(q, t0); var pl = $('l35ts-plus'); if (pl) pl.textContent = '+ Ajouter un exercice'; rang(pen, x); }
  rang(pen, $('l35ts-bi'));
  /* à la fin */
  rang(fin, $('l35tl-fin'));
  var fa = $('l35g-fait'), ref = fa || $('l35g-renvoyer'), M = [deb, pen, fin].filter(function (g) { return g.querySelector('.l35ft-r'); });
  M.forEach(function (g) { if (ref) app.insertBefore(g, ref); else app.appendChild(g); });
  /* deux ou trois touches à parts égales ; « Plutôt pire » et « Plutôt mieux » sur deux lignes */
  [].forEach.call(app.querySelectorAll('.l35tl-ch'), function (c) { if (c.children.length <= 3) c.classList.add('l35ft-eq'); });
  [].forEach.call(app.querySelectorAll('.l35tl-cur button'), function (bt) { var m = /^Plutôt (.+)$/.exec(bt.textContent); if (m) bt.innerHTML = '<span class="l35ft-l">Plutôt</span> ' + esc(m[1]); });
  /* les pastilles « noté » : sur le moment, et dans « Pendant » sur la rangée notée */
  var cr = (l35gBilan(L, e).cr || []), on = {}; cr.forEach(function (c) { if (c.on) on[c.k] = 1; });
  var met = function (el) { if (el && !el.querySelector('.l35ts-pz')) el.appendChild(l35ftPz()); };
  if (on.dem) met(deb.querySelector('.l35ft-gt'));
  if (on.tests) met(app.querySelector('#l35g-af .l35g-af b'));
  if (on.ex) met(app.querySelector('#l35ts-ex .l35ft-exq'));
  if (on.bilan) met(app.querySelector('#l35ts-bi .l35ts-bi-titre'));
  if (on.fin) met(fin.querySelector('.l35ft-gt'));
  var note = {'l35ft-deb': !!on.dem, 'l35ft-pen': !!(on.tests || on.ex || on.bilan), 'l35ft-fin': !!on.fin};
  /* les onglets, collés sous le nom */
  if (M.length) { var nav = document.createElement('nav'); nav.className = 'l35ft-nav'; nav.id = 'l35ft-nav'; nav.setAttribute('aria-label', 'Les moments de la séance');
    M.forEach(function (g) { var bt = document.createElement('button'); bt.type = 'button'; bt.setAttribute('data-l35ft', 'm'); bt.setAttribute('data-m', g.id);
      bt.innerHTML = '<span>' + (g.id === 'l35ft-pen' ? 'Pendant' : g.querySelector('.l35ft-gt span').textContent) + '</span>' + (note[g.id] ? '<i class="l35ts-pz" role="img" aria-label="noté"></i>' : ''); nav.appendChild(bt); });
    hp.parentNode.insertBefore(nav, hp.nextSibling); }
  /* en bas, sous le pouce : le patient d'avant, « Fait », le patient d'après */
  var J = L.filter(l35gEstJ), k = -1; J.forEach(function (y, i) { if (y.id === e.id) k = i; });
  var bas = document.createElement('div'); bas.className = 'l35ft-bas'; bas.id = 'l35ft-bas';
  var vo = function (y, av) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'l35ft-vo ' + (av ? 'l35ft-av' : 'l35ft-su'); if (!y) { bt.disabled = true; bt.setAttribute('aria-hidden', 'true'); bt.tabIndex = -1; return bt; }
    bt.setAttribute('data-l35ft', 'voir'); bt.setAttribute('data-id', y.id); bt.setAttribute('aria-label', (av ? 'Patient d’avant : ' : 'Patient d’après : ') + y.o.n);
    bt.innerHTML = av ? '<em aria-hidden="true">‹</em><span>' + esc(y.o.n) + '</span>' : '<span>' + esc(y.o.n) + '</span><em aria-hidden="true">›</em>'; return bt; };
  bas.appendChild(vo(k > 0 ? J[k - 1] : null, 1)); if (fa) { fa.classList.remove('sec'); bas.appendChild(fa); } bas.appendChild(vo(k >= 0 && k < J.length - 1 ? J[k + 1] : null, 0));
  app.appendChild(bas); l35ftMots(); l35ftSuivre(); }
/* le champ de ses mots grandit avec le texte */
function l35ftMots() { var t = document.getElementById('l35tl-mo'); if (!t || !app.classList.contains('l35ft-fiche')) return; t.style.height = ''; if (t.scrollHeight > t.clientHeight + 1) t.style.height = (t.scrollHeight + 3) + 'px'; }
app.addEventListener('input', function (ev) { if (ev.target && ev.target.id === 'l35tl-mo') l35ftMots(); });
/* l'onglet du moment à l'écran : le dernier dont le titre est passé sous les onglets */
function l35ftSuivre() { var nav = document.getElementById('l35ft-nav'); if (!nav || !V.l35gFiche) return; var bs = [].slice.call(nav.querySelectorAll('button')), lim = nav.getBoundingClientRect().bottom + 24, act = bs[0];
  bs.forEach(function (b) { var g = document.getElementById(b.getAttribute('data-m')); if (g && g.getBoundingClientRect().top <= lim) act = b; });
  if ((window.innerHeight + (window.scrollY || 0)) >= document.documentElement.scrollHeight - 2 && V.l35ftVise) bs.forEach(function (b) { if (b.getAttribute('data-m') === V.l35ftVise) act = b; });
  bs.forEach(function (b) { b.classList.toggle('on', b === act); b.setAttribute('aria-current', b === act ? 'true' : 'false'); }); }
window.addEventListener('scroll', function () { if (V.l35gFiche && !B) l35ftSuivre(); }, {passive: true});
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35ft]') : null; if (!el || B || !V.l35gFiche) return; var a = el.getAttribute('data-l35ft');
  if (a === 'm') { var g = document.getElementById(el.getAttribute('data-m')); V.l35ftVise = el.getAttribute('data-m'); if (g && g.scrollIntoView) g.scrollIntoView({block: 'start'}); l35ftSuivre(); }
  else if (a === 'voir') { var id = el.getAttribute('data-id'); dicQuitter(); V.l35ftVise = null; l35gRendreFiche(id); } });
l35gRendreFiche = (function (f) { return function (id) { var y = V.l35tsY != null ? V.l35tsY : V.l35tlY; f.apply(this, arguments); try { var L = l33tListe(), e = L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || V.l35gFiche !== id) return;
  l35ftRanger(e, L); if (y != null) window.scrollTo(0, y); l35ftSuivre(); } catch (z) { /* la fiche d'avant, en cartes */ } }; })(l35gRendreFiche);
/* ===== fin du lot FT de la 3.5 (praticien) ===== */
/* ===== 3.5, lot PP (l35pp), praticien version 12 : « + Patient » (décision d'Antoine du 15/12, point 3 de « À changer ou à ajouter »).
   Sous « Ma journée », « + Patient » : un patient hors de la journée, son nom tapé ici, noté comme les autres (depuis la dernière séance, la douleur de
   la semaine, ses mots, la fin de séance). Le lien de la journée porte hk, la clé « hors de la journée » du Mac (gardée ici sous « kine-praticien-hj ») :
   sans elle (un Mac d'avant, rien de visé), pas de « + Patient ». L'entrée est une entrée légère comme les autres ({t:'j', id:'h…', n, k:hk, e:'hj', tl:1,
   p, w, x, hj:1}) ; son retour, chiffré à cette clé, porte en plus hj {n : le nom tapé, j : le jour} : le nom ne quitte ce téléphone que dans le code
   chiffré du retour (jamais dans une adresse, jamais vers un serveur). Au Mac, la ligne « Hors de la journée » la rattache à un dossier.
   « Tout effacer » efface aussi la clé. VERSION_PRATICIEN reste 5.
   3.5-test11 : fin de séance et clé (Antoine, 15/12, « non pas besoin ») : plus de clé « hors de la journée » ni de chiffrement. Le nom tapé part en clair
   dans le code KINE1 du retour (mode « p »), comme le reste du retour, par le presse-papiers ou le QR, jamais vers un serveur. « + Patient » paraît dès
   que « Ma journée » d'un Mac de la 3.5 est là (une entrée de la journée) ; la clé d'une page d'avant, gardée ici, s'efface. ===== */
var L35PP_CLE = 'kine-praticien-hj';
try { localStorage.removeItem(L35PP_CLE); } catch (z) { /* rien */ }
function l35ppCle() { try { return l33tListe().some(l35gEstJ) ? 1 : 0; } catch (z) { return 0; } }   /* « + Patient » possible : une journée de la 3.5 est là */
function l35ppNom(v) { return txt(String(v == null ? '' : v).replace(/\s+/g, ' '), 40); }
function l35ppAjouter(nom) { nom = l35ppNom(nom); if (!l35ppCle() || !nom) return ''; var id = 'h', u = Codec.alea(8); for (var i = 0; i < 8; i++) id += L28T_ABC[u[i] % L28T_ABC.length];
  l33tAjouter({t: 'j', id: id, n: nom, k: '', e: 'hj', rg: 'Hors de la journée', tl: 1, x: 'f', p: [['', '', 1, 0]], np: (l33tListe().filter(function (e) { return e.o.np; })[0] || {o: {np: L36NT_DEF}}).o.np, hj: 1, xe: [-1], xs: L35TS_SIG}   /* 3.5.2-test9, lot 12 : noté comme les autres, exercices et effort compris */
  , auj()); return id; }
function l35ppBloc() { if (!l35ppCle()) return '';
  return V.l35ppForm ? '<div class="carte l35pp-form" id="l35pp-form"><label for="l35pp-nom">Un patient hors de la journée</label><input id="l35pp-nom" type="text" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Prénom Nom">'
      + '<p class="petit">Son nom reste sur ' + l25jIci() + ' ; il ne part qu’au Mac, dans le code du retour. Au Mac, tu le rattaches à son dossier.</p>'
      + '<div class="l35pp-fb"><button type="button" class="btn sec" data-l35pp="annuler">Annuler</button><button type="button" class="btn" id="l35pp-ok" data-l35pp="ok">Ajouter</button></div></div>'
    : '<button type="button" class="btn sec l35pp-plus" id="l35pp-plus" data-l35pp="plus">+ Patient</button>'; }
l33tRendreListe = (function (f) { return function () { var r = f.apply(this, arguments); try { var b = l35ppBloc(); if (!b) return r;
    var ul = document.getElementById('l33t-liste'), v = app.querySelector('.l35ts-vide'); if (ul) ul.insertAdjacentHTML('afterend', b); else if (v) v.insertAdjacentHTML('beforeend', b); else app.insertAdjacentHTML('beforeend', b); } catch (z) { /* la liste sans « + Patient » */ } return r; }; })(l33tRendreListe);
function l35ppValider() { var i = document.getElementById('l35pp-nom'), id = l35ppAjouter(i ? i.value : ''); if (!id) { if (i) { try { i.focus(); } catch (z) { /* rien */ } } return; } V.l35ppForm = 0; l33tOuvrirId(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35pp]') : null; if (!el || B) return; var a = el.dataset.l35pp;
  if (a === 'plus') { V.l35ppForm = 1; l33tRendreListe(); var i = document.getElementById('l35pp-nom'); if (i) { try { i.focus(); i.scrollIntoView({block: 'center'}); } catch (z) { /* rien */ } } }
  else if (a === 'annuler') { V.l35ppForm = 0; l33tRendreListe(); }
  else if (a === 'ok') l35ppValider();
  else if (a === 'oter') { var id = el.dataset.id, e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x) && x.o.hj; })[0]; if (!e) return;
    if (V.l35ppOter !== id) { V.l35ppOter = id; el.textContent = 'Toucher encore pour retirer ' + e.o.n; setTimeout(function () { if (V.l35ppOter === id) { V.l35ppOter = ''; var b = document.getElementById('l35pp-oter'); if (b) b.textContent = 'Retirer ce patient de ' + l25jIci(); } }, 4000); return; }
    V.l35ppOter = ''; l33tOter(id); l33tRendreListe(e.o.n + ' : retiré de ' + l25jIci() + '.'); } });
app.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target && ev.target.id === 'l35pp-nom') { ev.preventDefault(); l35ppValider(); } });
/* la fiche d'un patient ajouté ici : la même que les autres, et « Retirer ce patient » (deux touchers) */
l35gRendreFiche = (function (f) { return function (id) { f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.hj || V.l35gFiche !== id) return; V.l35ppOter = '';
    var h = '<button type="button" class="btn sec l35pp-oter" id="l35pp-oter" data-l35pp="oter" data-id="' + esc(id) + '">Retirer ce patient de ' + l25jIci() + '</button>', ms = app.querySelectorAll('.l35ft-m'), fin = ms.length ? ms[ms.length - 1] : null;
    if (fin) fin.insertAdjacentHTML('afterend', h); else app.insertAdjacentHTML('beforeend', h); } catch (z) { /* la fiche sans « Retirer » */ } }; })(l35gRendreFiche);
/* le retour : le nom tapé et le jour, dans le code du retour (en clair, sans clé) */
l35tlRetourJ = (function (f) { return function (e, h) { var r = f.apply(this, arguments); try { if (r && e && e.o && e.o.hj) r.hj = {n: l35ppNom(e.o.n), j: l33tDate(e.j) || auj()}; } catch (z) { /* le retour d'avant */ } return r; }; })(l35tlRetourJ);
/* « Tout effacer » referme le champ de « + Patient » */
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33t-j=effacer]') : null; if (!el) return;
  setTimeout(function () { if (l33tListe().length || V.l33tEff) return; V.l35ppForm = 0; if (!B && !V.l35gFiche) l33tRendreListe('Tout est effacé de ' + l25jIci() + '.'); }, 0); });
/* ===== fin du lot PP de la 3.5 (praticien) ===== */
/* ===== 3.5, lot P3 (l35p3), praticien version 13 : la miniature 3D de l'exercice dans la carte « Exercices » de la fiche d'un patient (pictos3d.js, lu par son nom) ;
   sans pictos3d.js (une page en ligne pas encore mise à jour), ou pour un exercice sans image, la ligne reste comme avant. ===== */
function l35p3Vign(nom) { try { var P = window.Pictos3dTel, id = P && P.deNom ? P.deNom(nom) : ''; return id ? '<span class="l35p3-v" aria-hidden="true">' + P.svg(id, 44, nom) + '</span>' : ''; } catch (e) { return ''; } }
/* ===== fin du lot P3 de la 3.5 (praticien) ===== */
/* ===== 3.5-test11, lot B52 (b5), praticien version 15 : le bilan de 5 minutes d'un nouveau problème (Antoine, 15/12, 13 h 50 : la maquette B5 telle
   quelle, et « ok » aux quatre choix). « + Nouveau problème » en tête de la fiche d'un patient de la journée ; un seul écran qui défile : Où (la région,
   puis le côté), Ce qui le module (ce qui le déclenche, ce qui le soulage, « En ses mots » à la dictée), Examen (1 à 3 marqueurs de 0 à 10, trois signes
   proposés selon la région, Oui / Non / ±, « + Un autre test »), Drapeaux rouges, la note de fin à la dictée ; en bas « Annuler » (rien n'est écrit) et
   « Garder pour le Mac ». Ce qui est gardé vit dans l'état de l'entrée (e.s.b5, trois au plus, « Revoir » le rouvre) et part dans le retour de la journée,
   clé np (lue au Mac par la page du retour, lot RP2) : np : [{rg, c, mq, sg, dt, dd, ag, so, dr, nf}, …] ; rg une clé de REGIONS du Mac (les douze clés
   d'ici sont les siennes, mot pour mot) ; c 'D', 'G', 'bilat' (les deux) ou 'axial' (central), sinon '' ; mq [[nom, gêne 0-10], …] ; sg les signes notés
   « nom : Oui » (huit au plus) ; dt « En ses mots », dd le temps de sa dictée en s ; ajoutés par ce lot : ag ce qui le déclenche, so ce qui le soulage
   (textes des touches), dr 1 « À voir au Mac » ou 0 « Rien d'inquiétant », nf la note de fin. VERSION_PRATICIEN reste 5. ===== */
var B5_REG = [['epaule', 'Épaule'], ['coude', 'Coude'], ['poignet', 'Poignet, main'], ['cervical', 'Cervical'], ['thoracique', 'Dorsal'], ['lombaire', 'Lombaire'],
  ['hanche', 'Hanche'], ['cuisse', 'Cuisse'], ['genou', 'Genou'], ['jambe', 'Jambe'], ['cheville', 'Cheville'], ['pied', 'Pied']];   /* les clés de REGIONS du Mac */
var B5_RACHIS = {cervical: 1, thoracique: 1, lombaire: 1};
var B5_AGG = {lombaire: ['Assis prolongé', 'Se pencher en avant', 'Port de charge', 'Debout prolongé', 'Toux ou éternuement'], thoracique: ['Inspiration profonde', 'Rotation du tronc', 'Assis prolongé', 'Port de charge'],
  cervical: ['Écran', 'Conduite', 'Tourner la tête', 'Sommeil et oreiller'], epaule: ['Bras au-dessus de la tête', 'Main dans le dos', 'Dormir sur l’épaule', 'Lancer', 'Nager'],
  coude: ['Serrer ou saisir', 'Souris et clavier', 'Porter un sac', 'Raquette'], poignet: ['Appui sur la main', 'Saisir ou serrer', 'Tordre', 'Clavier ou téléphone'],
  hanche: ['Assis prolongé', 'Sortir de voiture', 'Course', 'Escaliers', 'Couché sur le côté'], cuisse: ['Sprint', 'Accélération', 'Frappe de balle', 'Étirement'],
  genou: ['Descente d’escaliers', 'Accroupissement', 'Assis genoux pliés', 'Course', 'Sauts', 'Pivot'], jambe: ['Course', 'Sauts', 'Impacts', 'Côte'],
  cheville: ['Terrain irrégulier', 'Course', 'Sauts', 'Changements de direction'], pied: ['Premiers pas du matin', 'Debout prolongé', 'Course', 'Chaussures']};
var B5_SOUL = ['Repos', 'Mouvement', 'Froid', 'Chaleur', 'Antalgiques'];
var B5_SIG = {genou: ['Épanchement (choc rotulien)', 'Douleur à l’interligne', 'Step-down'], epaule: ['Arc douloureux', 'Hawkins', 'Rotation externe résistée'],
  lombaire: ['SLR', 'Extensions répétées', 'Slump'], cervical: ['Spurling', 'Rotation active', 'ULTT médian (ULTT 1)', 'ULTT radial (ULTT 2b)', 'ULTT ulnaire (ULTT 3)'], cheville: ['Ottawa (palpation)', 'Tiroir antérieur', 'Squeeze test'],
  hanche: ['FADIR', 'FABER', 'Pont unipodal'], cuisse: ['Palpation du site', 'Étirement passif', 'Contraction résistée'], coude: ['Palpation de l’épicondyle', 'Cozen', 'Grip douloureux']};
var B5_SIG0 = ['Palpation douloureuse', 'Mouvement actif douloureux', 'Contraction résistée douloureuse'];
var B5_RES = [['oui', 'Oui'], ['non', 'Non'], ['pm', '±']];
/* 3.5.2-test9, lot 12 : « Extensions répétées » dit ce qu'elles font (centralise, périphéralise, sans effet) ; un Oui, Non ou ± déjà noté se relit et se voit encore */
var B5_EXT = [['cen', 'Centralise'], ['per', 'Périphéralise'], ['sans', 'Sans effet']], B5_EXTN = 'Extensions répétées';
var b5ResDe = function (n, v) { return n !== B5_EXTN ? B5_RES : B5_RES.some(function (r) { return r[0] === v; }) ? B5_EXT.concat(B5_RES.filter(function (r) { return r[0] === v; })) : B5_EXT; };
var b5ResLib = function (n, v) { var x = B5_RES.concat(n === B5_EXTN ? B5_EXT : []).filter(function (y) { return y[0] === v; })[0]; return x ? x[1] : ''; };
var B5_COTE = {d: 'D', g: 'G', gd: 'bilat', c: 'axial'};   /* le côté d'ici, le côté du dossier au Mac */
function b5Vide() { return {rg: '', co: '', ag: [], so: [], mo: '', dd: 0, mq: [{n: '', g: null}], sg: {}, sx: [], dr: '', no: ''}; }
var b5Reg = function (k) { var r = B5_REG.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : ''; };
function b5Titre(z) { if (!z || !z.rg) return 'Nouveau problème'; var n = b5Reg(z.rg), m = /^(Genou|Coude|Poignet|Pied|Dorsal|Cervical|Lombaire)/.test(n);
  var c = z.co === 'g' ? 'gauche' : z.co === 'd' ? (m ? 'droit' : 'droite') : z.co === 'gd' ? 'des deux côtés' : ''; return n + (c ? ' ' + c : ''); }
function b5B(k, v, on, lab, c) { return '<button type="button" data-b5="' + k + '" data-v="' + esc(v) + '"' + (c != null ? ' data-c="' + c + '"' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' + lab + '</button>'; }
function b5Puces(k, l, cur, eq, c) { return '<div class="l35tl-ch' + (eq ? ' l35ft-eq' : '') + '">' + l.map(function (x) { var v = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[1] : x; return b5B(k, v, Array.isArray(cur) ? cur.indexOf(v) >= 0 : cur === v, esc(lab), c); }).join('') + '</div>'; }
function b5Onze(c, cur) { var h = ''; for (var i = 0; i <= 10; i++) h += b5B('mg', String(i), cur === i, String(i), c); return '<div class="l35tl-onze">' + h + '</div>'; }
function b5Mic(k) { var on = !!(V.b5Dic && V.b5Dic.k === k); return '<button type="button" class="micb' + (on ? ' l27b-ecoute' : '') + '" data-b5="dic" data-v="' + k + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Arrêter la dictée' : 'Dicter') + '">' + MICRO + '</button>'; }
var b5Peut = function (e) { return !!(e && e.o && (e.o.k || e.o.hj)); };   /* un patient dont le retour peut partir (sa clé, ou « + Patient ») */
var b5Gardes = function (e) { var l = e && e.s && Array.isArray(e.s.b5) ? e.s.b5 : []; return l.filter(function (z) { return z && typeof z === 'object' && typeof z.rg === 'string'; }).slice(0, 3); };
function b5Html(e) { var z = V.b5, o = e.o, r = function (id, corps) { return '<div class="l35ft-r" id="' + id + '">' + corps + '</div>'; }, Q = function (t, p) { return '<div class="l35tl-q">' + t + (p ? '<small> · ' + p + '</small>' : '') + '</div>'; };
  var cad = function (id, t, rows) { return '<div class="l35ft-m" id="' + id + '"><div class="gt l35ft-gt"><span>' + t + '</span></div><div class="carte l35ft-c">' + rows + '</div></div>'; };
  var cotes = B5_RACHIS[z.rg] ? [['c', 'Central'], ['g', 'Gauche'], ['d', 'Droite']] : [['g', 'Gauche'], ['d', 'Droite'], ['gd', 'Les deux']];
  var h = '<div class="hp"><button class="l26e1-ret l33t-ret" data-b5="fermer" aria-label="Retour à la fiche">' + L26E1_CHEV + '</button><b class="l35ft-nom" id="l35g-nom">' + esc(b5Titre(z)) + '</b><span class="l35ft-sous">' + esc(o.n) + ' · bilan de 5 minutes</span></div>'
    + '<nav class="l35ft-nav" id="l35ft-nav"><button type="button" data-l35ft="m" data-m="b5-ou" class="on"><span>Où</span>' + (z.rg && z.co ? '<i class="l35ts-pz"></i>' : '') + '</button><button type="button" data-l35ft="m" data-m="b5-mod"><span>Modulation</span>' + (z.ag.length || z.so.length ? '<i class="l35ts-pz"></i>' : '') + '</button><button type="button" data-l35ft="m" data-m="b5-ex"><span>Examen</span>' + (Object.keys(z.sg).length ? '<i class="l35ts-pz"></i>' : '') + '</button></nav>';
  h += cad('b5-ou', 'Où', r('b5-rg', Q('Région') + '<div class="b5-grille">' + B5_REG.map(function (x) { return b5B('rg', x[0], z.rg === x[0], esc(x[1])); }).join('') + '</div>')
    + (z.rg ? r('b5-co', Q('Côté') + b5Puces('co', cotes, z.co, 1)) : ''));
  if (z.rg) {
    h += cad('b5-mod', 'Ce qui le module', r('b5-ag', Q('Ce qui le déclenche', 'un ou plusieurs') + b5Puces('ag', (B5_AGG[z.rg] || []).concat(['Autre']), z.ag))
      + r('b5-so', Q('Ce qui le soulage') + b5Puces('so', B5_SOUL.concat(['Rien']), z.so))
      + r('b5-mo', Q('En ses mots', 'dictés, sans nom') + '<div class="rnote l35tl-mo l35ft-mots"><textarea id="b5-mo-t" rows="2" maxlength="4000" placeholder="Quand, depuis quand, comment">' + esc(z.mo) + '</textarea>' + b5Mic('mo') + '</div>'));
    var sig = B5_SIG[z.rg] || B5_SIG0;
    h += cad('b5-ex', 'Examen', r('b5-mq', Q('Marqueurs patient', 'le geste qui gêne, 1 à 3, gêne de 0 à 10') + z.mq.map(function (m, i) {
        return '<div class="b5-mq"><input class="b5-in" type="text" maxlength="80" data-b5in="mqn" data-c="' + i + '" value="' + esc(m.n) + '" placeholder="Le geste qui gêne" aria-label="Marqueur ' + (i + 1) + '">' + b5Onze(i, m.g) + '</div>'; }).join('')
        + (z.mq.length < 3 ? '<button type="button" class="l35tl-plus" data-b5="mq+">+ Un marqueur</button>' : ''))
      + r('b5-sg', Q('Signes et tests', 'proposés pour ' + esc(b5Reg(z.rg).toLowerCase())) + sig.map(function (n, i) { return '<div class="b5-sig"><span>' + esc(n) + '</span>' + b5Puces('sg', b5ResDe(n, z.sg[i]), z.sg[i] || '', 1, i) + '</div>'; }).join('')
        + z.sx.map(function (x, i) { return '<div class="b5-sig"><input class="b5-in" type="text" maxlength="60" data-b5in="sxn" data-c="' + i + '" value="' + esc(x.n) + '" placeholder="Le nom du test" aria-label="Autre test ' + (i + 1) + '">' + b5Puces('sx', B5_RES, x.v || '', 1, i) + '</div>'; }).join('')
        + (sig.length + z.sx.length < 8 ? '<button type="button" class="l35tl-plus" data-b5="sg+">+ Un autre test</button>' : ''))
      + r('b5-dr', Q('Drapeaux rouges') + b5Puces('dr', [['rien', 'Rien d’inquiétant'], ['voir', 'À voir au Mac']], z.dr, 1))
      + r('b5-no', Q('Note', 'dictée ou tapée') + '<div class="rnote l35tl-mo l35ft-mots"><textarea id="b5-no-t" rows="3" maxlength="1000" placeholder="Ce que tu en penses, ce qui reste à faire au Mac">' + esc(z.no) + '</textarea>' + b5Mic('no') + '</div>'));
  }
  h += '<div class="l35ft-bas b5-bas" id="l35ft-bas"><button type="button" class="l35ft-vo l35ft-av" data-b5="fermer"><span>Plus tard</span></button><button class="btn" id="b5-garder" data-b5="garder"' + (z.rg ? '' : ' disabled') + '>Garder pour le Mac</button></div>';
  return h; }
/* le bilan gardé, tel qu'il part dans le retour (clé np) */
function b5Np(z) { var t = function (v, n) { return txt(String(v == null ? '' : v).replace(/\s+/g, ' '), n); }, lab = function (v) { var x = B5_RES.filter(function (y) { return y[0] === v; })[0]; return x ? x[1] : ''; };
  var sig = B5_SIG[z.rg] || B5_SIG0, y = {rg: z.rg, c: B5_COTE[z.co] || ''};
  y.mq = (z.mq || []).filter(function (m) { return m && t(m.n, 80); }).slice(0, 3).map(function (m) { return [t(m.n, 80), typeof m.g === 'number' ? m.g : null]; });
  y.sg = sig.map(function (n, i) { return (z.sg || {})[i] ? n + ' : ' + (n === B5_EXTN ? b5ResLib(n, z.sg[i]).toLowerCase() : lab(z.sg[i])) : ''; }).concat((z.sx || []).map(function (x) { return x && t(x.n, 60) && x.v ? t(x.n, 60) + ' : ' + lab(x.v) : ''; })).filter(Boolean).slice(0, 8);
  var mo = t(z.mo, 4000); if (mo) { y.dt = mo; if (z.dd > 0) y.dd = Math.min(3600, Math.round(z.dd)); }
  var ag = (z.ag || []).filter(function (x) { return x !== 'Autre'; }); if (ag.length) y.ag = ag.slice(0, 8);
  if ((z.so || []).length) y.so = z.so.slice(0, 8);
  if (z.dr === 'voir') y.dr = 1; else if (z.dr === 'rien') y.dr = 0;
  var nf = t(z.no, 1000); if (nf) y.nf = nf;
  return y; }
l35tlRetourJ = (function (f) { return function (e, h) { var r = f.apply(this, arguments); try { var g = b5Gardes(e); if (r && g.length && b5Peut(e)) r.np = g.map(b5Np); } catch (z) { /* le retour sans le nouveau problème */ } return r; }; })(l35tlRetourJ);
/* un nouveau problème gardé compte comme une note : « Renvoyer au Mac », « Tout renvoyer au Mac » */
l33tEtat = (function (f) { return function (e) { var r = f.apply(this, arguments); try { if (l35gEstJ(e) && b5Gardes(e).length && b5Peut(e) && r && !r.note) { r.note = 1; r.etat = e.r ? 'renvoye' : 'encours'; } } catch (z) { /* l'état d'avant */ } return r; }; })(l33tEtat);
/* la dictée (comme « Ses mots ») ; « En ses mots » compte son temps (dd) */
function b5DicStop() { var d = V.b5Dic; if (d) { try { d.rec.stop(); } catch (z) { /* déjà arrêtée */ } } }
function b5DicFin(d) { if (V.b5Dic !== d) return; V.b5Dic = null; if (d.k === 'mo' && V.b5 && d.t0) V.b5.dd = (V.b5.dd || 0) + (Date.now() - d.t0) / 1000; b5MicMaj(); }
function b5MicMaj() { Array.prototype.forEach.call(app.querySelectorAll('[data-b5=dic]'), function (b) { var on = !!(V.b5Dic && V.b5Dic.k === b.dataset.v); b.classList.toggle('l27b-ecoute', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Arrêter la dictée' : 'Dicter'); }); }
function b5Dicter(k) { var id = 'b5-' + k + '-t', t = document.getElementById(id), SR = l27bSR(); if (!t || !V.b5) return;
  if (V.b5Dic) { var autre = V.b5Dic.k !== k; b5DicStop(); if (!autre) return; }
  if (!SR) { l27bClavier(id); return; }
  var rec; try { rec = new SR(); } catch (z) { V.l27bSans = 1; l27bClavier(id); return; }
  var d = V.b5Dic = {rec: rec, k: k, base: String(t.value || '').replace(/\s+$/, ''), fin: '', t0: Date.now()}; rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = function (ev) { if (V.b5Dic !== d || !ev || !ev.results || !V.b5) return; var prov = ''; for (var i = ev.resultIndex || 0; i < ev.results.length; i++) { var x = ev.results[i], s = x && x[0] ? String(x[0].transcript || '') : ''; if (x && x.isFinal) d.fin += s; else prov += s; }
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(), z = document.getElementById(id), v = brPlein(id, d.base && neuf ? d.base + ' ' + neuf : d.base || neuf, k === 'mo' ? 4000 : 1000, d.rec); if (z) z.value = v; V.b5[k] = v; brNote(); };
  rec.onend = function () { b5DicFin(d); }; rec.onerror = function () { b5DicFin(d); };
  try { rec.start(); } catch (z) { V.b5Dic = null; l27bClavier(id); return; } b5MicMaj(); }
/* la fiche : « + Nouveau problème » en tête, les problèmes gardés (« Revoir ») ; ouvert, l'écran du bilan de 5 minutes à la place */
l35gRendreFiche = (function (f) { return function (id) { f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || V.l35gFiche !== id || !b5Peut(e)) return;
  if (V.b5 && V.b5Id === id && V.b5Ouvert) { app.innerHTML = b5Html(e); app.classList.add('l35ft-fiche', 'l35tl-fiche'); ['b5-mo-t', 'b5-no-t'].forEach(function (k) { var t = document.getElementById(k); if (t) { t.style.height = ''; t.style.height = (t.scrollHeight + 3) + 'px'; } }); window.scrollTo(0, V.b5Y || 0); V.b5Y = null; return; }
  var g = b5Gardes(e), ent = '<div id="b5-np-z">' + (g.length ? '<div class="carte b5-np-c">' + g.map(function (z, i) { return '<div class="l35ft-r b5-np-g"><div class="b5-np-l"><span><b>Nouveau problème · ' + esc(b5Titre(z)) + '</b><br><small>bilan de 5 minutes · part au Mac avec le retour</small></span><button type="button" class="l35tl-plus" data-b5="rouvrir" data-c="' + i + '">Revoir</button></div></div>'; }).join('') + '</div>' : '')
    + (g.length < 3 ? '<button type="button" class="l35tl-plus" id="b5-np" data-b5="ouvrir">+ Nouveau problème</button>' : '') + '</div>';
  var m = app.querySelector('.l35ft-m') || document.getElementById('l35g-fait'); if (m) m.insertAdjacentHTML('beforebegin', ent); else app.insertAdjacentHTML('beforeend', ent); } catch (z) { /* la fiche sans le bilan de 5 minutes */ } }; })(l35gRendreFiche);
function b5Redessiner() { V.b5Y = window.scrollY || 0; l35gRendreFiche(V.b5Id); }
function b5Fermer(id) { b5DicStop(); V.b5Dic = null; V.b5Ouvert = 0; V.b5 = null; V.b5I = null; V.b5Y = 0; l35gRendreFiche(id); window.scrollTo(0, 0); }
function b5Garder(id) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0], z = V.b5; if (!e || !z || !z.rg) return;
  b5DicStop(); if (V.b5Dic && V.b5Dic.k === 'mo' && V.b5Dic.t0) z.dd = (z.dd || 0) + (Date.now() - V.b5Dic.t0) / 1000; V.b5Dic = null;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, l = b5Gardes(e), c = JSON.parse(JSON.stringify(z));
  if (V.b5I != null && l[V.b5I]) l[V.b5I] = c; else if (l.length < 3) l.push(c); s.b5 = l; s.h = Date.now(); e.r = 0; l33tEcrire(J); b5Fermer(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-b5]') : null; if (!el || B || !V.l35gFiche) return; var a = el.dataset.b5, v = el.dataset.v, c = el.dataset.c, z = V.b5, id = V.l35gFiche;
  if (a === 'ouvrir') { V.b5 = brLire(id, 'n') || b5Vide(); V.b5I = null; V.b5Id = id; V.b5Ouvert = 1; V.b5Y = 0; l35gRendreFiche(id); return; }
  if (a === 'rouvrir') { var e = l33tListe().filter(function (x) { return x.id === id; })[0], g = b5Gardes(e)[Number(c)]; if (!g) return; V.b5 = brLire(id, String(Number(c))) || Object.assign(b5Vide(), JSON.parse(JSON.stringify(g))); V.b5I = Number(c); V.b5Id = id; V.b5Ouvert = 1; V.b5Y = 0; l35gRendreFiche(id); return; }
  if (a === 'fermer') { b5Fermer(id); return; }
  if (a === 'garder') { b5Garder(id); return; }
  if (!z || V.b5Id !== id) return;
  if (a === 'dic') { b5Dicter(v); return; }
  var bas = function (k) { var l = z[k], i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); };
  if (a === 'rg') { if (z.rg !== v) { z.rg = v; z.co = ''; z.ag = []; z.sg = {}; } }
  else if (a === 'co') z.co = z.co === v ? '' : v; else if (a === 'ag' || a === 'so') bas(a); else if (a === 'dr') z.dr = z.dr === v ? '' : v;
  else if (a === 'mg') { var m = z.mq[c]; if (m) m.g = m.g === Number(v) ? null : Number(v); } else if (a === 'mq+') { if (z.mq.length < 3) z.mq.push({n: '', g: null}); }
  else if (a === 'sg') { if (z.sg[c] === v) delete z.sg[c]; else z.sg[c] = v; }
  else if (a === 'sx') { var x = z.sx[c]; if (x) x.v = x.v === v ? '' : v; } else if (a === 'sg+') { if ((B5_SIG[z.rg] || B5_SIG0).length + z.sx.length < 8) z.sx.push({n: '', v: ''}); }
  else return;
  b5Redessiner(); });
app.addEventListener('input', function (ev) { var t = ev.target, z = V.b5; if (!t || !z || B || !V.b5Ouvert) return; if (t.id === 'b5-mo-t') z.mo = t.value; else if (t.id === 'b5-no-t') z.no = t.value;
  else if (t.dataset && t.dataset.b5in === 'mqn' && z.mq[t.dataset.c]) z.mq[t.dataset.c].n = t.value; else if (t.dataset && t.dataset.b5in === 'sxn' && z.sx[t.dataset.c]) z.sx[t.dataset.c].n = t.value; });
/* ===== fin du lot B52 de la 3.5 (praticien) ===== */
/* ===== 3.5-test11 : Ma journée repliée (Antoine, 15/12, « Replie les séances effectuées (pouvoir les chercher si besoin mais replier quand effectué ou
   validé) »), praticien version 16. Dans « Ma journée », seules les séances qui restent à faire sont dépliées ; les faites (la rangée « fait » : touchée
   « Fait » ou toutes ses cartes notées, qu'elle soit à renvoyer ou renvoyée ; un billet d'avant noté ou renvoyé) passent derrière une ligne « Faites · n »
   en bas de la liste, qui s'ouvre et se referme d'un toucher (V.l35mjOuv, le temps de la page). Ouverte, les faites reviennent sous la ligne, telles
   qu'avant : un toucher sur le nom rouvre la fiche, un toucher sur l'anneau la rouvre à faire (elle remonte alors parmi les dépliées). Pas de recherche
   dans « Ma journée » : on les retrouve en ouvrant « Faites ». La barre « n à renvoyer · Renvoyer au Mac » ne change pas. Aucune donnée neuve. ===== */
var l35mjAvant = function () { try { return !!localStorage.getItem('kine-avant-mj'); } catch (z) { return false; } };   /* le contrôle seulement : la liste d'avant, dépliée */
function l35mjFaite(L, li) { if (li.classList.contains('l35ts-fait')) return true; if (li.classList.contains('l35g-li')) return false;
  var b = li.querySelector('[data-l33t-j=ouvrir]'), id = b ? b.getAttribute('data-id') : '', e = L.filter(function (x) { return x.id === id; })[0];
  try { return !!(e && !l35gEstJ(e) && (l33tEtat(e).note || e.r)); } catch (z) { return false; } }
l33tRendreListe = (function (f) { return function () { var r = f.apply(this, arguments); try { var ul = document.getElementById('l33t-liste'); if (!ul || l35mjAvant()) return r; var L = l33tListe();
  var F = [].filter.call(ul.children, function (li) { return li.tagName === 'LI' && l35mjFaite(L, li); }); if (!F.length) return r;
  var ouv = !!V.l35mjOuv, t = document.createElement('li'); t.className = 'l35mj-li' + (ouv ? ' l35mj-ouv' : '');
  t.innerHTML = '<button type="button" class="l35mj-b" id="l35mj-faites" data-l35mj="faites" aria-expanded="' + ouv + '" aria-controls="l33t-liste"><span>Faites · ' + F.length + '</span><i class="l35mj-chev" aria-hidden="true">' + L26E1_CHEV + '</i></button>';
  ul.appendChild(t); F.forEach(function (li) { if (ouv) { li.classList.add('l35mj-faite'); ul.appendChild(li); } else ul.removeChild(li); });
  } catch (z) { /* la liste dépliée, comme avant */ } return r; }; })(l33tRendreListe);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35mj=faites]') : null; if (!el || B || V.l35gFiche) return;
  V.l35mjOuv = V.l35mjOuv ? 0 : 1; var y = window.scrollY || 0; l33tRendreListe(); window.scrollTo(0, y); var b = document.getElementById('l35mj-faites'); if (b) { try { b.focus({preventScroll: true}); } catch (z) { /* rien */ } } });
/* ===== fin de « Ma journée repliée » (praticien) ===== */
/* ===== 3.5-test11, lot CO (l35co), praticien version 18 (Antoine, 16/12 au matin : « si j'ai pas réussi à coller si je ferme je ne peux plus
   rouvrir »). « Renvoyer au Mac » marque les patients renvoyés dès que leurs codes sont prêts, avant tout collage au Mac : la barre « n à renvoyer »
   disparaissait, et le code ne se retrouvait plus que dans la fiche de chaque patient (souvent repliée sous « Faites »). Désormais, quand plus rien n'est
   à renvoyer mais que des patients du jour ont des notes déjà renvoyées, une barre discrète reste en bas : « Tout est renvoyé · Renvoyer encore »
   (#l33t-tout, le même geste) refait les codes de tous les patients notés ; un patient renvoyé et pas retouché garde l'heure de son code, le Mac dit
   « Déjà rangé » pour ce qui l'est déjà. Les notes restent sur le téléphone jusqu'à « Tout effacer ». Aucune donnée neuve. ===== */
function l35coRenvoyes(L) { var n = 0;
  try { l35tsComptes(L).R.forEach(function (e) { if (l35gEstJ(e)) { var b = l35gBilan(L, e); if (b.notes && b.etat === 'renvoye' && (e.o.k || e.o.hj || b.G.length)) n++; } else if (e.r && l33tEtat(e).note) n++; }); }
  catch (z) { return 0; } return n; }
l33tRendreListe = (function (f) { return function () { var r = f.apply(this, arguments);
  try { if (B || V.l35gFiche || document.getElementById('l35ts-barre') || document.getElementById('l35co-barre')) return r; var L = l33tListe(); if (!L.length || l35tsComptes(L).ar) return r;
    var n = l35coRenvoyes(L); if (!n) return r;
    var b = document.createElement('div'); b.className = 'l35ts-barre l35co-barre'; b.id = 'l35co-barre'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Tout est renvoyé');
    b.innerHTML = '<span class="l35ts-bt"><b id="l35co-n">Tout est renvoyé</b><small>' + esc(n > 1 ? n + ' patients : le code se refait, puis ⌘V' : 'le code se refait, puis ⌘V') + '</small></span><button class="btn sec" id="l33t-tout" data-l33t-j="tout">Renvoyer encore</button>';
    app.insertBefore(b, app.querySelector('.voile')); app.classList.add('l35ts-avec-barre'); }
  catch (z) { /* la liste, comme avant */ } return r; }; })(l33tRendreListe);
/* ===== fin du lot CO (praticien) ===== */
/* ===== 3.5-test12, lot AD (l35ad), praticien version 19 (Antoine, 16/12 : le presse-papiers universel iPhone → Mac ne passe pas chez lui ; oui au
   secours par AirDrop, en fichier). « Partager (AirDrop…) » partage désormais un fichier texte « retour-kine-AAAA-MM-JJ-HHMM.txt » (les codes, une ligne
   chacun ; aucun nom de patient dans le nom du fichier), sur la feuille d'un patient et sur la feuille « Tout renvoyer au Mac ». Si le téléphone ne sait
   pas partager un fichier, le texte part comme avant. Au Mac, le fichier reçu (Téléchargements) se glisse dans « Coller le code du téléphone » ou sur
   l'accueil. Aucune donnée neuve.
   Puis (Antoine, 16/12 : « Pas pratique, trouve une solution pour quand il y a un bug ») : « Tout renvoyer » reprend en un geste tous les patients du jour
   qui ont des notes, déjà renvoyés ou non (le Mac écarte les doublons : « Déjà rangé ») ; la barre du bas reste dès qu'un patient a des notes : « n à
   renvoyer · Tout renvoyer » s'il en reste, sinon « Tout est renvoyé · Renvoyer encore » (lot CO). Un patient déjà renvoyé et pas retouché garde l'heure
   de son premier envoi (e.hh, l33tTout plus haut). Le partage de la feuille porte tous les codes. ===== */
function l35adNom() { var d = new Date(), z = function (n) { return String(n).padStart(2, '0'); };
  return 'retour-kine-' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + '.txt'; }
function l35adPartager(codes) { if (!codes || !navigator.share) return; var t = String(codes), o = {text: t};
  try { if (typeof File === 'function' && navigator.canShare) { var f = new File([t.replace(/\n?$/, '\n')], l35adNom(), {type: 'text/plain'}); if (navigator.canShare({files: [f]})) o = {files: [f]}; } }
  catch (z) { /* le texte, comme avant */ }
  try { var p = navigator.share(o); if (p && p.catch) p.catch(function () {}); } catch (z) { /* annulé */ } }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33t-j="partager"]') : null; if (!el) return; var d = V.l33tTout; if (d && d.codes) l35adPartager(d.codes); });
/* ===== fin du lot AD (praticien) ===== */
/* ===== 3.5-test14, lot PD (l35pd), praticien version 20 (décisions d'Antoine du 16/12, chantier-encart-journee/DECISIONS.md, encart A).
   1. L'encart gris de « Ma journée », complet, dans l'ordre : « Qui » (âge, sport, métier ; l'hypothèse du bilan en gris, au périnée le motif) ; « Séance n »
      et « Semaine n » en rectangles, sans la douleur ; « Ne pas faire » en rouge, seulement s'il y en a (la première, « + n ») ; « La dernière fois » (il y a
      combien de jours, mieux / pareil / moins bien ; ce qui a été fait, en familles ; la note en court) ; « Prévu aujourd'hui » (la suite notée, la séance
      préparée) ; « Son attente » en dernier. Une ligne vide ne s'affiche pas. Le Mac l'envoie (rs, clés q h s w n l f o v a ; une entrée d'avant, clés
      a n d p b, garde l'encart d'avant). Le jour de « La dernière fois » se compte ici, au jour du téléphone.
   2. L'encart du premier patient pas encore fait est ouvert d'office ; marqué fait, celui du suivant s'ouvre. Un rond touché à la main garde son choix
      jusqu'au prochain « fait ».
   3. Les champs de texte : autocomplete="off" (Safari ne propose plus adresses et contacts dans « Ses mots »), la majuscule en début de phrase, la
      correction orthographique gardée ; les champs de nombres et de recherche gardent leur clavier.
   4. « Ma journée » : plus le mot « renvoyé » sur une rangée renvoyée ; les deux verts (fait, renvoyé) restent. ===== */
var L35PD_LIM = {q: 80, h: 90, s: 3, w: 3, n: 160, l: 10, f: 80, o: 100, v: 130, a: 130};
var L35PD_NEUF = 'qhswlfov';
/* l43at (KINÉ 92) : une alerte à voir avant de charger prend la place de « Ne pas faire », sans son signe */
function l43atSigne(t, lu) { return /^À voir avant/.test(t) ? '' : (lu ? '<span class="l35pd-sr">Ne pas faire : </span>' : '') + '<span aria-hidden="true">⊘ </span>'; }
l35rsLire = function (b, o) { if (!Array.isArray(b.rs)) return o; var r = [];
  b.rs.slice(0, 16).forEach(function (y) { if (!Array.isArray(y) || typeof y[0] !== 'string') return; var k = y[0], v;
    if (L35PD_LIM[k]) { v = txt(y[1], L35PD_LIM[k]); if (!v || (k === 'l' && !/^\d{4}-\d\d-\d\d$/.test(v)) || ((k === 's' || k === 'w') && !/^\d{1,3}$/.test(v))) return;
      r.push(k === 'n' ? [k, v, Math.max(0, Math.min(99, Math.round(Number(y[2]) || 0)))] : k === 'l' ? [k, v, txt(y[2], 20)] : [k, v]); }
    else if (L35RS_LIB[k]) { v = txt(y[1], 60); if (v) r.push([k, v]); } });
  if (Array.isArray(b.nn)) { var nn = b.nn.slice(0, 12).map(function (y) { return txt(y, 160); }).filter(Boolean); if (nn.length) o.nn = nn; }   /* 3.6.2, lot TT */
  if (r.length) o.rs = r; if (typeof b.pk === 'string' && /^[a-z0-9]{1,12}$/.test(b.pk)) o.pk = b.pk; o.l35rsT = Date.now(); return o; };
function l35pdIlYa(iso) { var a = Date.parse(iso + 'T12:00:00'), b = Date.parse(auj() + 'T12:00:00'); if (isNaN(a) || isNaN(b)) return ''; var n = Math.round((b - a) / 864e5);
  return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n <= 13 ? 'il y a ' + n + ' jours' : 'il y a ' + Math.round(n / 7) + ' semaines'; }
var l35pdEncartAvant = l35rsEncart;
l35rsEncart = function (e, ouv) { var rs = e.o.rs || [], R = {};
  if (!rs.some(function (y) { return L35PD_NEUF.indexOf(y[0]) >= 0; })) return l35pdEncartAvant(e, ouv);
  rs.forEach(function (y) { if (L35PD_LIM[y[0]] && !R[y[0]]) R[y[0]] = y; });
  var v = function (k) { return R[k] ? R[k][1] : ''; }, h = '';
  if (v('q') || v('h')) h += '<div class="l35pd-qui" data-k="q">' + (v('q') ? '<p class="l35pd-q">' + esc(v('q')) + '</p>' : '') + (v('h') ? '<p class="l35pd-h">' + esc(v('h')) + '</p>' : '') + '</div>';
  if (v('s') || v('w')) h += '<p class="l35pd-chif" data-k="s">' + (v('s') ? '<span class="l35pd-c">Séance ' + esc(v('s')) + '</span>' : '') + (v('w') ? '<span class="l35pd-c">Semaine ' + esc(v('w')) + '</span>' : '') + '</p>';
  if (v('n')) h += '<p class="l35pd-np" data-k="n">' + l43atSigne(v('n'), 1) + esc(v('n')) + l36ttPlus(e, R.n[2]) + '</p>';
  var bloc = function (k, titre, sous, corps) { return '<div class="l35pd-b" data-k="' + k + '"><p class="l35pd-k">' + esc(titre) + (sous ? '<span> · ' + esc(sous) + '</span>' : '') + '</p>' + corps + '</div>'; };
  if (v('l') || v('f') || v('o')) h += bloc('l', 'La dernière fois', [v('l') ? l35pdIlYa(v('l')) : '', R.l ? R.l[2] : ''].filter(Boolean).join(' · '),
    (v('f') ? '<p class="l35pd-v l35pd-f">' + esc(v('f')) + '</p>' : '') + (v('o') ? '<p class="l35pd-v">' + esc(v('o')) + '</p>' : ''));
  if (v('v')) h += bloc('v', (e.j || auj()) === auj() ? 'Prévu aujourd’hui' : 'Prévu', '', '<p class="l35pd-v">' + esc(v('v')) + '</p>');
  if (v('a')) h += bloc('a', 'Son attente', '', '<p class="l35pd-v">' + esc(v('a')) + '</p>');
  return '<div class="l35rs-enc l35pd-enc" id="l35rs-' + esc(e.id) + '" role="region" aria-label="' + esc('Résumé de ' + e.o.n) + '"' + (ouv ? '' : ' hidden') + '>' + h + '</div>'; };
/* 4. plus le mot « renvoyé » sur la rangée (« à renvoyer » reste) */
l35tsLigneJ = (function (f) { return function () { var h = f.apply(this, arguments); return typeof h === 'string' ? h.replace(/<em class="l35ts-et l35ts-et-rv">renvoyé<\/em>/, '') : h; }; })(l35tsLigneJ);
/* 2. ouvert d'office : le premier patient pas encore fait ; un rond touché à la main garde son choix jusqu'au prochain « fait » */
function l35pdSync() { Array.prototype.forEach.call(app.querySelectorAll('[data-l35rs]'), function (b) { var on = b.dataset.l35rs === V.l35rsOuv, enc = document.getElementById('l35rs-' + b.dataset.l35rs);
  if (b.getAttribute('aria-expanded') !== (on ? 'true' : 'false')) b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (enc && enc.hidden === on) enc.hidden = !on; }); }
function l35pdAuto() { try { if (B || V.l35gFiche || V.l35pdMain) return; if (localStorage.getItem('kine-avant-pd')) return; var ul = document.getElementById('l33t-liste'); if (!ul) return;
  var li = ul.querySelector('li.l35rs-li:not(.l35ts-fait)'), b = li && li.querySelector('[data-l35rs]'), id = b ? b.dataset.l35rs : '';
  if (V.l35rsOuv === id) return; V.l35rsOuv = id; l35pdSync(); } catch (z) { /* l'encart, comme avant */ } }
app.addEventListener('click', function (ev) { var t = ev.target.closest ? ev.target : null; if (!t) return;
  if (t.closest('[data-l35rs]')) V.l35pdMain = 1;
  else { var f = t.closest('[data-l35g="fait"]'); if (f && f.getAttribute('aria-pressed') !== 'true') V.l35pdMain = 0; } }, true);
/* 3. les champs de texte */
function l35pdChamps(r) { Array.prototype.forEach.call((r || document).querySelectorAll('textarea, input:not([type]), input[type="text"], input[type="search"]'), function (x) {
  if (x.getAttribute('autocomplete') !== 'off') x.setAttribute('autocomplete', 'off');
  if (x.readOnly || x.dataset.l35pd || /^(decimal|numeric)$/.test(x.getAttribute('inputmode') || '') || x.type === 'search') return; x.dataset.l35pd = '1';
  if (x.id === 'l33t-colle') { x.setAttribute('autocapitalize', 'off'); x.setAttribute('autocorrect', 'off'); x.spellcheck = false; return; }   /* un lien collé n'est pas une phrase */
  x.setAttribute('autocapitalize', x.id === 'l35pp-nom' ? 'words' : 'sentences'); x.setAttribute('autocorrect', 'on'); x.spellcheck = true; }); }
var l35pdAttente = false;
new MutationObserver(function () { if (l35pdAttente) return; l35pdAttente = true;
  Promise.resolve().then(function () { l35pdAttente = false; l35pdChamps(document); l35pdAuto(); }); }).observe(document.body, {childList: true, subtree: true});
/* ===== fin du lot PD (praticien) ===== */
/* ===== 3.5-test14, lot TQ (l35tq), praticien version 21 (Antoine, 16/12, page des pictos 3D, point 7) : quatre Tindeq retirés de la bibliothèque.
   « + Exercice » ne les propose plus depuis la bibliothèque (L35TS_NOMS garde sa longueur et son ordre : les numéros et la signature ne bougent pas) ;
   cités par le dossier du patient (xd) ou par une liste venue du Mac, ils s'affichent toujours, sous leur nom. */
var L35TQ_HORS = ['Ischio-jambiers isométriques en 90/90', 'Adduction de hanche isométrique, long levier', 'Abduction de hanche isométrique, long levier', 'Cou isométrique au harnais'];
/* ===== fin du lot TQ (praticien) ===== */
/* ===== 3.5-test16, lot BIB (l35bib), praticien version 23 (la nouvelle bibliothèque d'exercices du Mac, Antoine, 16/12) : 61 exercices prennent le nom de
   leur ligne (« Soulevé de terre à la trap bar » devient « Soulevé de terre ») ; L35TS_NOMS garde sa longueur et son ordre, les numéros ne bougent pas :
   seuls les noms changent, et la signature de la bibliothèque du Mac (L35TS_SIG). Une entrée qui porte l'ancienne signature (une fiche du jour envoyée
   avant l'installation) se lit toujours : ses numéros désignent les mêmes exercices, montrés sous leur nouveau nom. « + Exercice » ne propose plus
   les dix exercices retirés ni les exercices réunis dans une ligne ou devenus variantes (ils se choisissent au Mac) ; cités par le dossier du patient
   ou par une liste venue du Mac, ils s'affichent toujours, sous leur nom. */
var L35BIB_SIG0 = L35TS_SIG;
var L35BIB_SIGS = ["lywix8", "13jhvq1", "1gtt1ju", "aa1cvx"];   /* 3.5.2-test9, lot 1 : les signatures d'avant, écrites par outils/telephone_choix.py ; les numéros n'ont jamais bougé, une vieille liste se lit donc toujours */
L35TS_SIG = "q4aep6";
(function () { var R = {"7": "Travail unipodal", "10": "Travail unipodal sur surface instable", "16": "Flexion de genou", "27": "Ischio-jambiers isométriques", "38": "Élévation d'épaule", "50": "Développé assis", "51": "Rowing", "58": "Drop landing (réception tenue)", "68": "Extension lombaire au banc à 45°", "70": "Marche latérale à l'élastique", "71": "Adduction de hanche isométrique, ballon entre les genoux", "82": "Extension de hanche inversée, buste sur le banc", "84": "RI d'épaule", "86": "Tirage vertical", "88": "Extension triceps", "90": "Lancer de médecine-ball", "93": "Travail unipodal sur signal", "95": "Réaction à la balle lumineuse", "96": "Travail unipodal avec perturbations", "97": "Travail unipodal, réception de médecine-ball", "98": "Travail de la marche", "101": "Freinage tracté", "106": "Squat isométrique contre une sangle", "125": "Étirement du mollet", "126": "Étirement du fessier", "127": "Étirement des adducteurs", "128": "Abduction de hanche", "130": "RE d'épaule", "135": "Travail unipodal, passage de kettlebell", "136": "Extension de hanche", "137": "Mountain climber", "139": "Extension thoracique", "140": "Fente glissée (glider)", "146": "Étirement du grand dorsal", "147": "Glissement du nerf sciatique", "152": "Contraction du transverse", "162": "Curl biceps", "163": "Élévation frontale", "164": "Oiseau", "165": "Shrug", "169": "Leg curl", "171": "Marche sur place, genoux hauts", "173": "Extension passive du genou", "174": "Relevé de tête et d'épaules, mains sous les lombaires", "175": "Soulevé de terre au bâton (apprentissage)", "176": "Jambe tendue vers le plafond, couché (extender)", "181": "Ouverture du genou, couché sur le côté, à l'élastique", "183": "90/90", "186": "Rotation thoracique", "188": "Lancer de médecine-ball en rotation", "193": "Lancer de médecine-ball contre un mur", "199": "Cou isométrique", "203": "Travail bipodal", "204": "Hop (rebonds sur un pied)", "209": "Extension du poignet isométrique", "212": "Flexion lombaire debout avec charge", "213": "Antéversion-rétroversion du bassin", "215": "Auto-MWM de cheville en flexion dorsale", "220": "Ischio-jambiers isométriques, genou à 90°, talon sur un banc", "226": "Leg swing", "234": "Flexion lombaire", "235": "Glissement du nerf fémoral", "236": "Abduction d'épaule isométrique", "237": "Pronosupination", "243": "Extension thoracique sur un rouleau", "250": "Rotation de hanche assis à l'élastique", "256": "Gainage sur le dos, jambes décollées", "262": "Relevés de pointes, dos au mur", "269": "Adduction de hanche", "271": "Flexion de hanche", "277": "Mobilité active du cou", "285": "Étirement du quadriceps", "286": "Étirement du tenseur du fascia lata", "288": "Étirement du fascia plantaire", "293": "Extension du poignet", "294": "Préhension", "310": "Tirage isométrique à mi-cuisse (IMTP)", "316": "Lancer de médecine-ball par-dessus la tête", "319": "Flexion du poignet", "329": "Crunch inversé, couché", "345": "Porté au-dessus de la tête (overhead carry)", "355": "Skipping", "368": "Gainage ventral, un genou vers le coude", "378": "Développé debout", "379": "Dips", "386": "Squat unipodal", "402": "Extension lombaire au banc à 45°, sur une jambe", "404": "Inclinaison thoracique", "405": "Prière à quatre pattes", "415": "Saut avec rotation", "416": "Saut avec rotation à 180°", "420": "Sprint départ arrêté", "425": "Box jump départ assis", "450": "Gainage ventral sur kettlebells, avec tirage", "468": "Lift-off d'épaule", "469": "Lift-off de hanche", "476": "Dead bug isométrique, main contre le genou opposé", "490": "Tenue anti-rotation à la landmine"}; Object.keys(R).forEach(function (i) { L35TS_NOMS[+i] = R[i]; }); })();
l35tsSigOk = function (o) { return o.xs === L35TS_SIG || o.xs === L35BIB_SIG0 || L35BIB_SIGS.indexOf(o.xs) >= 0; };
L35TQ_HORS = L35TQ_HORS.concat(["Mollet unipodal", "Soulevé de terre roumain", "Mollet debout à l'haltère", "Travail unipodal sur surface instable", "Step-down", "Step-down à l'haltère", "Step-up aux haltères", "Squat bulgare", "Soulevé de terre roumain unipodal", "Pont unipodal", "Extension lombaire debout", "Assis-debout", "Pompe inclinée", "Hip thrust", "Spanish squat", "Presse à cuisses", "Leg curl au swiss ball", "Extension terminale du genou à l'élastique", "Abduction de hanche debout à l'élastique", "Biering-Sørensen", "Back squat", "Front squat", "Soulevé de terre à la trap bar", "Squat jump", "Drop landing (réception tenue)", "Hop and stick", "Skater bound", "Split jump", "Bounding", "Marche talons-pointes", "Adduction de hanche debout à l'élastique", "Marche latérale à l'élastique", "Adduction de hanche isométrique, ballon entre les genoux", "Leg curl glissé", "Razor curl", "Power clean", "Hang clean", "Wood chop", "Gainage ventral sur swiss ball, en cercles", "Reactive jump sur signal", "Changement de direction sur signal", "Travail unipodal sur signal", "Pas directionnel sur signal", "Travail unipodal avec perturbations", "Travail unipodal, réception de médecine-ball", "Course en côte", "Sprint décisionnel", "Soulevé de terre roumain à la trap bar", "Trap bar jump", "Squat isométrique contre une sangle", "Fente arrière à la barre", "Squat excentrique au kBox", "Assisted jump à l'élastique", "Single-leg CMJ", "Belt squat", "Leg curl à la machine", "Jump shrug", "Hang high pull", "Extension lombaire sur les coudes", "Flexion lombaire couché", "Rétraction puis extension cervicale", "Flexion cervicale", "Adduction de hanche glissée à l'élastique", "Fente latérale glissée", "Fente arrière glissée", "Travail unipodal, passage de kettlebell", "Gainage ventral glissé d'avant en arrière", "Lateral drop hop", "Développé en demi-genou à la landmine", "Squat à la landmine", "Étirement des ischio-jambiers à la sangle", "Étirement du mollet sur une marche", "Face pull à l'élastique", "Step-up latéral", "Squat unipodal jusqu'à la box", "Rétroversion du bassin couché", "Gainage ventral sur les genoux", "Dead bug bras seuls", "Jerk", "Push press", "Overhead squat", "Snatch pull", "Élévation frontale", "Roue abdominale", "Extension de hanche à quatre pattes", "Rétraction des omoplates à l'élastique", "Marche sur place, genoux hauts", "Soulevé de terre au bâton (apprentissage)", "Rotation externe couché sur le côté", "Ouverture du genou, couché sur le côté, à l'élastique", "Hip airplane", "90/90, buste penché", "Thruster", "Lancer de médecine-ball en rotation", "Rotation externe isométrique contre un mur", "Rotation interne isométrique contre un mur", "Rotation externe en 90/90 à l'élastique", "Gainage bras tendus, touches d'épaule alternées", "Lancer de médecine-ball contre un mur", "Flexion cranio-cervicale, couché", "Alphabet avec le pied", "Mollet unipodal, serviette roulée sous les orteils", "Side hop", "Pull-through à la poulie basse", "Abduction de hanche isométrique couché", "Ischio-jambiers isométriques, genou à 90°, talon sur un banc", "Crossover hop", "Lâcher-rattraper en 90/90", "Leg swing latéral", "Inchworm", "Pallof press sur un pied", "Étirement en grenouille", "Étirement du soléaire, genou fléchi au mur", "Pont à long levier, talon sur un banc", "Adduction de hanche couché sur le côté", "Gainage latéral avec abduction de hanche", "Extension thoracique sur un rouleau", "Mollet excentrique au bord d'une marche", "Flexion active du genou en fin de course", "Flexion de hanche debout à l'élastique", "Pont avec marche", "Antéversion-rétroversion du bassin, debout", "Squat sur plan incliné", "Flexion du genou assis, pied qui recule", "Copenhagen genou sur le banc", "Extension lombaire à plat ventre, avec surpression", "Gainage sur le dos, jambes décollées", "Gainage latéral pieds sur un banc", "Marche du psoas couché", "Mollet debout, balle entre les talons", "Pallof press en demi-genou", "Pogo genou fléchi", "Relevés de pointes, dos au mur", "Reverse Nordic assisté à l'élastique", "Fente latérale à la landmine", "Flexion lombaire debout", "Glissement du nerf sciatique, couché", "Extension passive du genou, chargée", "Abduction de hanche debout à la poulie basse", "Extension de hanche debout à la poulie basse", "Élévation latérale à la poulie basse", "Lift à la poulie basse", "Rotation interne en 90/90 à l'élastique", "Inclinaison latérale active du cou", "Anges au mur", "Bascule arrière à quatre pattes", "Étirement du tenseur du fascia lata", "Mobilisation de la rotule", "Pronosupination active, coude au corps", "Contraction des fessiers, couché", "Flexion dorsale à la tib bar, jambe tendue", "Reverse Nordic unipodal en contrepoids", "Pompe pliométrique en dépose", "Lay-up jump", "Bascule du bassin sur une marche", "Poussée latérale isométrique", "Mollet assis isométrique", "Flexion de hanche isométrique, assis", "Rotation externe isométrique, assis", "Rotation interne isométrique, assis", "Tirage isométrique à mi-cuisse (IMTP)", "Belt squat isométrique", "Leg curl assis à l'élastique", "Tuck jump", "Hurdle jump", "Lancer de médecine-ball par-dessus la tête", "Rotation externe isométrique en 90/90", "Pallof press vers le haut", "Écarté à la poulie", "Développé incliné aux haltères", "Dips entre deux bancs", "Rowing à un bras à l'haltère", "Tirage bras tendus à la poulie haute", "Curl au pupitre", "Curl marteau", "Rotation externe de hanche assis à l'élastique", "Roulé au swiss ball", "Rowing inversé aux sangles", "Pompe aux sangles", "Fallout aux sangles", "Genoux à la poitrine aux sangles", "Leg curl aux sangles", "Fente arrière, le pied dans la sangle", "Y aux sangles", "Traîneau tiré en marche arrière", "Mollet à la presse", "Développé à la kettlebell à l'envers", "Wall ball", "Pallof press en fente", "Étirement en rotation interne, couché sur le côté", "Porté au-dessus de la tête (overhead carry)", "Pull-over couché à la kettlebell", "Gainage latéral sur les genoux", "Position de l'ours", "Marche de l'ours", "Soulevé de terre à la kettlebell", "Squat sumo", "Squat du patineur", "Extension du genou sur un rouleau", "Snap-down", "Fente avec rotation du buste", "Étirement en pigeon", "Rowing à un bras en fente à la poulie", "Course en arrière", "Mollet debout, genou fléchi", "Gainage ventral sur swiss ball", "Rotation externe à la poulie, coude au corps", "Rotation interne à la poulie, coude au corps", "Squat unipodal aux sangles", "Fente arrière avec montée de genou", "Passage 90/90 au genou dressé", "Gainage ventral, un genou vers le coude", "Slam ball en rotation", "Bascule arrière à quatre pattes, jambe de côté", "Cossack squat", "Fente marchée aux haltères", "Hack squat", "Box squat", "Rowing buste penché à la barre", "Rowing poitrine appuyée sur banc incliné", "Rowing inversé à la barre", "Abduction de hanche assis à la machine", "Adduction de hanche assis à la machine", "Battle rope", "Rowing assis à la poulie, prise serrée", "Pallof press à genoux", "Sprint en côte", "Pompe sur les genoux", "Squat à talons surélevés", "Step-up avec montée de genou", "Fente avant au déficit", "Fente arrière au déficit", "Presse à cuisses pieds hauts", "Marche du psoas debout à l'élastique", "Flexion de hanche isométrique, genou haut", "Short foot", "Star excursion, huit directions", "Hop d'avant en arrière sur une ligne", "Four-square hop", "Gainage latéral avec rotation", "Extension lombaire au banc à 45°, sur une jambe", "Rotation thoracique assis au bâton", "Rotation thoracique debout à l'élastique", "Développé assis à la barre", "Farmer carry, prise en pince", "Pogo latéral", "Pogo d'avant en arrière", "Single-leg drop landing", "Single-leg drop jump", "Rotational hop 90°", "Saut avec rotation à 180°", "Drop jump to broad jump", "Skipping B", "Talons-fesses", "Sprint départ arrêté", "Hurdle hop", "Timed hop 6 m", "Lateral hop", "Approach jump", "Box jump départ assis", "Broad jumps enchaînés", "Single-leg box jump", "Rotation externe en 90/90, à plat ventre", "Lateral hurdle jump", "Rotation thoracique en fente basse", "Inclinaison latérale au banc, couché sur le côté", "Step-up croisé", "Triple hop", "Extension thoracique à genoux au banc", "Développé pectoraux assis à la machine", "Écarté assis à la machine", "Oiseau assis à la machine", "Étirement du grand dorsal debout", "Inclinaison latérale debout", "Clean à un bras à la kettlebell", "Snatch à un bras à la kettlebell", "Développé à un bras debout à la kettlebell", "Développé au sol à un bras à la kettlebell", "Gorilla row à la kettlebell", "Gainage ventral sur kettlebells, avec tirage", "Soulevé de terre roumain au kBox", "Split squat au kBox", "Mollet debout au kBox", "Dribble au mur en 90/90", "Lancer à un bras contre le mur en 90/90", "Glissements tendineux des doigts", "Open book, couché sur le côté", "Auto-grandissement", "Cou isométrique contre la main", "Isométrie du long biceps", "CARs des doigts", "Lift-off de la jambe tendue, assis", "Squat profond tenu", "Hinge du genou, à genoux", "Assis en ours", "Du papillon au 90/90, en isométrie", "Isométries de hanche, couché", "Dead bug isométrique, main contre le genou opposé", "Poussée à l'élastique", "Bounding bas", "Repeated hops délestés, pied sur une marche", "Pogo lesté", "Rotation externe en 90/90, à genoux au banc", "Fente arrière à la landmine", "Fente arrière avec montée de genou à la landmine", "Soulevé de terre roumain unipodal à la landmine", "Rowing à un bras à la landmine", "Développé à un bras en fente à la landmine", "Développé rotatif à la landmine", "Tenue anti-rotation à la landmine", "Thruster à la landmine", "Squat jump à la landmine", "Step-up à la landmine", "Contrôle du genou à l'élastique, tirage en varus", "Fente croisée", "Dead bug, jambes seules", "Mountain climber au sol", "Mountain climber croisé, genou vers le coude opposé", "Mountain climber mains surélevées", "Relevé de genoux suspendu", "Essuie-glaces suspendu", "Suspension active, omoplates engagées", "Suspension à un bras", "Pallof press à une main", "Pallof press vers le bas", "Extension au banc à 45° avec rotation", "Inclinaison latérale au banc à 45°", "Tenue isométrique, buste à l’horizontale", "Back extension au GHD, sur une jambe", "Relevé de buste au GHD (sit-up)", "Gainage abdominal au GHD, buste en arrière (tenue)", "Relevé de buste au GHD, avec rotation", "Nordic hamstring assisté", "Nordic hamstring au banc incliné", "Nordic hamstring au banc décliné", "Glute-ham raise au GHD", "Leg curl assis isométrique, talon qui écrase un ballon", "Soulevé de terre sumo", "Soulevé de terre jambes tendues", "Soulevé de terre au déficit", "Soulevé de terre surélevé (rack pull)", "Soulevé de terre aux haltères", "Kang squat (good morning puis squat)", "Good morning assis sur un banc", "Good morning à l'élastique", "Good morning en appui décalé", "Good morning unipodal", "Extension du poignet isométrique, coude tendu", "Extension du poignet excentrique, remontée aidée par l'autre main", "Pronosupination à l'élastique", "Déviation radiale au marteau", "Déviation ulnaire au marteau", "Serrage d'un grip ou d'une balle", "Pince pouce-doigts sur un bloc", "Extension des doigts à l'élastique", "Tenue de barre épaisse", "Flexion de hanche excentrique, assis sur une box, pied bloqué sous une kettlebell", "Reverse Nordic en fin d'amplitude", "Split squat à la barre, départ sur les sécurités", "Squat unipodal avec atteintes de la jambe libre (avant, côté, croisé)", "Cou isométrique contre la table, couché sur le dos", "Extension thoracique à genoux, mains au sol (puppy stretch)", "Rotation thoracique debout, jambes écartées, bras croisés", "Prière à quatre pattes, mains au sol", "Auto-SNAG cervical C1-C2 en rotation, à la sangle", "Auto-SNAG cervical à la serviette (rotation ou extension)", "Auto-SNAG lombaire à la ceinture (flexion ou extension)", "Auto-MWM d'épaule à la sangle, en élévation", "Auto-MWM du coude, glissement latéral à la sangle", "Auto-MWM du poignet, glissement latéral", "Auto-MWM du genou, rotation interne du tibia en flexion", "Auto-MWM de hanche à la sangle, glissement latéral en flexion ou rotation interne", "Lift-off d'épaule en rotation interne, main dans le dos", "Lift-off d'épaule en rotation externe, à plat ventre", "Lift-off d'épaule en extension, assis mains derrière", "Lift-off de hanche en rotation externe, en 90/90", "Lift-off de hanche en flexion, assis genou fléchi", "Lift-off de hanche en abduction, assis jambes écartées", "Lift-off de hanche en extension, à plat ventre", "Lift-off par-dessus un bloc", "Glissement du nerf tibial (jambe tendue, flexion dorsale et éversion)", "Glissement du nerf fibulaire (jambe tendue, flexion plantaire et inversion)", "Glissement du nerf sural (jambe tendue, flexion dorsale et inversion)", "Glissement du nerf fémoral couché sur le côté (slump fémoral)", "Étirement du grand dorsal en posture de l'enfant, mains de côté", "Étirement des fléchisseurs de hanche à genoux, hanches en avant", "Depth jump (rebondir haut)", "Drop jump latéral, réception de côté", "Drop jump en position de course", "Freinage tracté de côté", "Freinage tracté en croisé", "Freinage tracté en marche arrière", "Freinage tracté sur un pied", "Travail unipodal, yeux fermés", "Travail unipodal en double tâche", "Travail bipodal, yeux fermés", "Travail bipodal sur surface instable", "Travail bipodal, pieds l'un devant l'autre", "Travail bipodal avec perturbations", "Marche en arrière", "Marche yeux fermés", "Marche sur surface instable", "Lift-off d'épaule en rotation interne, couché sur le côté", "Départ freiné à l'élastique", "Freinage tracté, arrêt sur deux pieds", "Glissement du nerf", "CARs", "Rotational jump", "Abdominaux croisés", "Déviation radiale et ulnaire", "Fente ou squat avec traction vers le dedans", "Marche sur une poutre ou une ligne", "Rentrer le ventre, couché", "Lift-off de hanche en fente genou au sol", "Décélération après sprint", "Appui unipodal, lunettes stroboscopiques", "Curl biceps, inversé", "PAILs/RAILs de la hanche, en extension", "PAILs/RAILs de la hanche, en rotation interne", "CARs de la hanche à quatre pattes", "PAILs/RAILs des ischio-jambiers, assis", "Fente genou au sol, ballon au-dessus de la tête, pied décollé", "Suitcase carry", "Extension terminale du genou assis, jambe tendue", "Freinage sur signal"]);
/* ===== fin du lot BIB (praticien) ===== */
/* ===== 3.5.1-test1, lot TB (l351tb), praticien version 25 : « Terminer le bilan » au téléphone (Antoine, 17/12, page « Terminer le bilan au téléphone »
   répondue à 10 h 55, tout selon la recommandation). L'entrée légère d'un patient au bilan pas fini (c 'b') porte tb : {r (la clé de région du Mac), c ('G',
   'D', 'bilat' ou ''), d (ce qui est déjà au dossier, en mots courts, sans texte du patient), m (les parties vides : 'ag' ce qui aggrave, 'so' ce qui soulage,
   'mq' les marqueurs, 'sg' les signes de l'examen, 'dg' le diagnostic), pl ([[clé de piste, nom]…] : les pathologies de la région qui ont un plan, quand
   aucune piste n'est choisie)}. La fiche : « Bilan à terminer, au Mac » devient la carte « Terminer le bilan », qui dit ce qui manque ; la carte « À compléter
   dans le bilan » entre dedans (le patient, les drapeaux rouges, les régions à éliminer : les mêmes points, gardés dans e.s.bi). Gardé sur ce téléphone :
   e.s.tb {ag, so, mq [{n, g}], sg {i: 'oui'|'non'|'pm'}, sx [{n, v}], dg, dd, pl, f (1 : gardé pour le Mac)}. Le retour porte tb {ag, so, mq [[nom, gêne]],
   sg [[nom, 'oui'|'non'|'pm']], dg, dd, pl}, seulement les parties vides au Mac ; le Mac le range avec « Compléter le dossier », dans les cases vides
   seulement. Pas de « Terminer le bilan » au périnée (pas de clé de retour). VERSION_PRATICIEN reste 5. ===== */
var TB_PARTS = {ag: 'ce qui aggrave', so: 'ce qui soulage', mq: 'les marqueurs', sg: 'l’examen', dg: 'le diagnostic', pl: 'le plan de soin'};
function tbLire(b, o) { var t = b && b.tb; if (!t || typeof t !== 'object' || !o.k) return o; var r = B5_REG.filter(function (x) { return x[0] === t.r; })[0] ? t.r : '';
  var m = (Array.isArray(t.m) ? t.m : []).filter(function (k) { return ['ag', 'so', 'mq', 'sg', 'dg'].indexOf(k) >= 0; });
  var pl = (Array.isArray(t.pl) ? t.pl : []).slice(0, 24).filter(function (y) { return Array.isArray(y) && /^[a-z0-9-]{1,40}$/.test(String(y[0])) && txt(y[1], 80); }).map(function (y) { return [String(y[0]), txt(y[1], 80)]; });
  if (!m.length && !pl.length) return o; o.tb = {r: r, c: ['G', 'D', 'bilat'].indexOf(t.c) >= 0 ? t.c : '', d: txt(t.d, 200), m: m, pl: pl}; return o; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o) tbLire(b, o); } catch (z) { /* sans « Terminer le bilan » */ } return o; }; })(l35gEntree);
var tbS = function (e) { var s = e && e.s && e.s.tb; return s && typeof s === 'object' ? s : null; };
var tbGarde = function (e) { var s = tbS(e); return !!(s && s.f); };
var tbPeut = function (e) { return !!(e && e.o && e.o.tb && e.o.k); };
function tbVide() { return {ag: [], so: [], mq: [{n: '', g: null}], sg: {}, sx: [], dg: '', dd: 0, pl: ''}; }
function tbSig(e) { return B5_SIG[e.o.tb.r] || B5_SIG0; }
function tbCote(o) { var c = o.tb.c, n = b5Reg(o.tb.r), m = /^(Genou|Coude|Poignet|Pied|Dorsal|Cervical|Lombaire)/.test(n); return n ? n + (c === 'G' ? ' gauche' : c === 'D' ? (m ? ' droit' : ' droite') : c === 'bilat' ? ' des deux côtés' : '') : ''; }
/* ce qui manque, en mots : les parties vides, et les points du bilan pas encore notés */
function tbManque(e) { var o = e.o, l = o.tb.m.map(function (k) { return TB_PARTS[k]; }); if (o.tb.pl.length) l.push(TB_PARTS.pl); try { if (o.bi) { var c = l35tsBiCompte(e); if (c.reste - c.mac > 0) l.push(pl(c.reste - c.mac, 'point') + ' à compléter'); } } catch (z) { /* sans les points */ } return l; }
function tbCarte(e) { var f = tbGarde(e), l = tbManque(e);
  return '<section class="l35ts-bi tb-carte' + (f ? ' tb-fait' : '') + '" id="tb-carte"><button type="button" class="l35ts-bi-t" data-tb="ouvrir"><span><span class="l35ts-bi-titre">' + (f ? 'Bilan complété' : 'Terminer le bilan') + '</span><small id="tb-manque">'
    + esc(f ? 'Gardé · part au Mac avec la journée' : l.length ? 'Il manque : ' + l.join(', ') : 'Le bilan au téléphone') + '</small></span><em aria-hidden="true">›</em></button></section>'; }
function tbB(k, v, on, lab, c) { return '<button type="button" data-tb="' + k + '" data-v="' + esc(v) + '"' + (c != null ? ' data-c="' + c + '"' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' + lab + '</button>'; }
function tbPuces(k, l, cur, eq, c) { return '<div class="l35tl-ch' + (eq ? ' l35ft-eq' : '') + '">' + l.map(function (x) { var v = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[1] : x; return tbB(k, v, Array.isArray(cur) ? cur.indexOf(v) >= 0 : cur === v, esc(lab), c); }).join('') + '</div>'; }
function tbOnze(c, cur) { var h = ''; for (var i = 0; i <= 10; i++) h += tbB('mg', String(i), cur === i, String(i), c); return '<div class="l35tl-onze">' + h + '</div>'; }
function tbMic() { var on = !!V.tbDic; return '<button type="button" class="micb' + (on ? ' l27b-ecoute' : '') + '" data-tb="dic" aria-pressed="' + on + '" aria-label="' + (on ? 'Arrêter la dictée' : 'Dicter') + '">' + MICRO + '</button>'; }
function tbHtml(e) { var o = e.o, T = o.tb, z = V.tb.z, m = function (k) { return T.m.indexOf(k) >= 0; }, r = function (id, corps) { return '<div class="l35ft-r" id="' + id + '">' + corps + '</div>'; };
  var Q = function (t, p) { return '<div class="l35tl-q">' + t + (p ? '<small> · ' + p + '</small>' : '') + '</div>'; };
  var cad = function (id, t, rows) { return '<div class="l35ft-m" id="' + id + '"><div class="gt l35ft-gt"><span>' + t + '</span></div><div class="carte l35ft-c">' + rows + '</div></div>'; };
  var pz = function (b) { return b ? '<i class="l35ts-pz"></i>' : ''; }, L = o.bi || [], blocs = function (f) { return L.filter(f).map(function (x) { return l35tsBiPt(e, x); }).join(''); };
  var pat = blocs(function (x) { return x.t !== 'd' && x.t !== 'p'; }), drs = L.filter(function (x) { return x.t === 'd'; }), por = blocs(function (x) { return x.t === 'p'; }), rb = l35tsBiS(e);
  var mod = m('ag') || m('so'), ex = m('mq') || m('sg'), sy = m('dg') || T.pl.length, nav = [];
  if (mod) nav.push(['tb-mod', 'Modulation', z.ag.length || z.so.length]); if (ex) nav.push(['tb-ex', 'Examen', z.mq.some(function (x) { return x.n; }) || Object.keys(z.sg).length]);
  if (pat) nav.push(['tb-pa', 'Patient', L.some(function (x) { return x.t !== 'd' && x.t !== 'p' && l35tsBiRempli(e, x); })]); if (drs.length) nav.push(['tb-dr', 'Drapeaux', drs.some(function (x) { return rb[x.k]; })]); if (por) nav.push(['tb-po', 'À éliminer', L.some(function (x) { return x.t === 'p' && l35tsBiRempli(e, x); })]); if (sy) nav.push(['tb-sy', 'Synthèse', z.dg || z.pl]);
  var h = '<div class="hp"><button class="l26e1-ret l33t-ret" data-tb="fermer" aria-label="Retour à la fiche">' + L26E1_CHEV + '</button><b class="l35ft-nom" id="l35g-nom">Terminer le bilan</b><span class="l35ft-sous">' + esc([o.n, tbCote(o)].filter(Boolean).join(' · ')) + '</span></div>'
    + (nav.length > 1 ? '<nav class="l35ft-nav" id="l35ft-nav">' + nav.map(function (x, i) { return '<button type="button" data-l35ft="m" data-m="' + x[0] + '"' + (i ? '' : ' class="on"') + '><span>' + x[1] + '</span>' + pz(x[2]) + '</button>'; }).join('') + '</nav>' : '');
  if (T.d) h += '<p class="tb-deja" id="tb-deja"><span>Déjà au dossier</span>' + esc(T.d) + '</p>';
  if (mod) h += cad('tb-mod', 'Ce qui le module', (m('ag') ? r('tb-ag', Q('Ce qui le déclenche', 'un ou plusieurs') + tbPuces('ag', B5_AGG[T.r] || [], z.ag)) : '') + (m('so') ? r('tb-so', Q('Ce qui le soulage') + tbPuces('so', B5_SOUL.concat(['Rien']), z.so)) : ''));
  if (ex) { var sig = tbSig(e);
    h += cad('tb-ex', 'Examen', (m('mq') ? r('tb-mq', Q('Marqueurs patient', 'le geste qui gêne, 1 à 3, gêne de 0 à 10') + z.mq.map(function (x, i) {
        return '<div class="b5-mq"><input class="b5-in" type="text" maxlength="80" data-tbin="mqn" data-c="' + i + '" value="' + esc(x.n) + '" placeholder="Le geste qui gêne" aria-label="Marqueur ' + (i + 1) + '">' + tbOnze(i, x.g) + '</div>'; }).join('')
        + (z.mq.length < 3 ? '<button type="button" class="l35tl-plus" data-tb="mq+">+ Un marqueur</button>' : '')) : '')
      + (m('sg') ? r('tb-sg', Q('Signes et tests', 'proposés pour ' + esc((b5Reg(T.r) || 'la région').toLowerCase()) + (T.c === 'G' ? ', côté gauche' : T.c === 'D' ? ', côté droit' : '')) + sig.map(function (n, i) { return '<div class="b5-sig"><span>' + esc(n) + '</span>' + tbPuces('sg', b5ResDe(n, z.sg[i]), z.sg[i] || '', 1, i) + '</div>'; }).join('')
        + z.sx.map(function (x, i) { return '<div class="b5-sig"><input class="b5-in" type="text" maxlength="60" data-tbin="sxn" data-c="' + i + '" value="' + esc(x.n) + '" placeholder="Le nom du test" aria-label="Autre test ' + (i + 1) + '">' + tbPuces('sx', B5_RES, x.v || '', 1, i) + '</div>'; }).join('')
        + (sig.length + z.sx.length < 8 ? '<button type="button" class="l35tl-plus" data-tb="sg+">+ Un autre test</button>' : '')) : '')); }
  if (pat) h += cad('tb-pa', 'Le patient', '<div class="l35ts-bi-c tb-ts">' + pat + '</div>');
  if (drs.length) h += cad('tb-dr', 'Drapeaux rouges', '<div class="l35ts-bi-c tb-ts">' + (drs.some(function (x) { return !rb[x.k]; }) ? '<button type="button" class="l35ts-tous tb-tous" id="l35ts-tous" data-l35ts-b="tous" data-id="' + esc(e.id) + '" data-k="" data-v="">Tous absents</button>' : '') + blocs(function (x) { return x.t === 'd'; }) + '</div>');
  if (por) h += cad('tb-po', 'À éliminer', '<div class="l35ts-bi-c tb-ts">' + por + '</div>');
  if (sy) h += cad('tb-sy', 'Synthèse', (m('dg') ? r('tb-dg', Q('Diagnostic', 'dicté, sans nom') + '<div class="rnote l35tl-mo l35ft-mots"><textarea id="tb-dg-t" rows="2" maxlength="2000" placeholder="Ce que tu retiens">' + esc(z.dg || '') + '</textarea>' + tbMic() + '</div>') : '')
      + (T.pl.length ? r('tb-pl', Q('Plan de soin', 'une pathologie de la région, une seule') + tbPuces('pl', T.pl, z.pl || '')) : ''));
  h += '<div class="l35ft-bas b5-bas" id="l35ft-bas"><button type="button" class="l35ft-vo l35ft-av" data-tb="fermer"><span>Plus tard</span></button><button class="btn" id="tb-garder" data-tb="garder">Garder pour le Mac</button></div>';
  return h; }
/* la fiche : la carte à la place de « Bilan à terminer, au Mac » (et de la carte « À compléter dans le bilan ») ; ouverte, l'écran de « Terminer le bilan » */
l35gRendreFiche = (function (f) { return function (id) { var y0 = V.l35tsY; f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || V.l35gFiche !== id || !tbPeut(e)) return;
  if (V.tb && V.tb.id === id) { app.innerHTML = tbHtml(e); app.className = 'l33t-jm l35g-fiche l35ft-fiche l35tl-fiche tb-fiche'; var t = document.getElementById('tb-dg-t'); if (t) { t.style.height = ''; t.style.height = (t.scrollHeight + 3) + 'px'; }
    var y = y0 != null ? y0 : V.tb.y; window.scrollTo(0, y || 0); V.tb.y = 0; return; }
  var bi = document.getElementById('l35ts-bi'), p = document.getElementById('l35g-info'), h = tbCarte(e); if (bi) bi.parentNode.removeChild(bi);
  if (p) p.outerHTML = h; else { var fa = document.getElementById('l35g-fait'); if (fa) fa.insertAdjacentHTML('beforebegin', h); else app.insertAdjacentHTML('beforeend', h); } } catch (z) { /* la fiche sans « Terminer le bilan » */ } }; })(l35gRendreFiche);
function tbRedessiner() { if (V.tb) V.tb.y = window.scrollY || 0; l35gRendreFiche(V.l35gFiche); }
function tbDicStop() { var d = V.tbDic; if (d) { try { d.rec.stop(); } catch (z) { /* déjà arrêtée */ } } }
function tbDicFin(d) { if (V.tbDic !== d) return; V.tbDic = null; if (V.tb && d.t0) V.tb.z.dd = (V.tb.z.dd || 0) + (Date.now() - d.t0) / 1000; var b = app.querySelector('[data-tb=dic]'); if (b) { b.classList.remove('l27b-ecoute'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Dicter'); } }
function tbDicter() { var t = document.getElementById('tb-dg-t'), SR = l27bSR(); if (!t || !V.tb) return; if (V.tbDic) { tbDicStop(); return; } if (!SR) { l27bClavier('tb-dg-t'); return; }
  var rec; try { rec = new SR(); } catch (z) { V.l27bSans = 1; l27bClavier('tb-dg-t'); return; }
  var d = V.tbDic = {rec: rec, base: String(t.value || '').replace(/\s+$/, ''), fin: '', t0: Date.now()}; rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = function (ev) { if (V.tbDic !== d || !ev || !ev.results || !V.tb) return; var prov = ''; for (var i = ev.resultIndex || 0; i < ev.results.length; i++) { var x = ev.results[i], s = x && x[0] ? String(x[0].transcript || '') : ''; if (x && x.isFinal) d.fin += s; else prov += s; }
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(), z = document.getElementById('tb-dg-t'), v = brPlein('tb-dg-t', d.base && neuf ? d.base + ' ' + neuf : d.base || neuf, 2000, d.rec); if (z) z.value = v; V.tb.z.dg = v; brNote(); };
  rec.onend = function () { tbDicFin(d); }; rec.onerror = function () { tbDicFin(d); };
  try { rec.start(); } catch (z) { V.tbDic = null; l27bClavier('tb-dg-t'); return; } var b = app.querySelector('[data-tb=dic]'); if (b) { b.classList.add('l27b-ecoute'); b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'Arrêter la dictée'); } }
function tbFermer() { tbDicStop(); V.tbDic = null; V.tb = null; l35gRendreFiche(V.l35gFiche); window.scrollTo(0, 0); }
function tbGarder() { var id = V.l35gFiche, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !V.tb) return;
  if (V.tbDic && V.tbDic.t0) V.tb.z.dd = (V.tb.z.dd || 0) + (Date.now() - V.tbDic.t0) / 1000; tbDicStop(); V.tbDic = null;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, c = JSON.parse(JSON.stringify(V.tb.z)); c.f = 1; s.tb = c; s.h = Date.now(); e.r = 0; l33tEcrire(J); tbFermer(); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-tb]') : null; if (!el || B || !V.l35gFiche) return; var a = el.dataset.tb, v = el.dataset.v, c = el.dataset.c, id = V.l35gFiche;
  if (a === 'ouvrir') { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!tbPeut(e)) return; var g = tbS(e);
    V.tb = {id: id, z: brLire(id, 'tb') || Object.assign(tbVide(), g ? JSON.parse(JSON.stringify(g)) : {}), y: 0}; delete V.tb.z.f; if (!V.tb.z.mq.length) V.tb.z.mq = [{n: '', g: null}]; l35gRendreFiche(id); window.scrollTo(0, 0); return; }
  if (!V.tb || V.tb.id !== id) return; var z = V.tb.z;
  if (a === 'fermer') { tbFermer(); return; } if (a === 'garder') { tbGarder(); return; } if (a === 'dic') { tbDicter(); return; }
  var bas = function (k) { var l = z[k], i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); };
  if (a === 'ag' || a === 'so') bas(a);
  else if (a === 'mg') { var q = z.mq[c]; if (q) q.g = q.g === Number(v) ? null : Number(v); } else if (a === 'mq+') { if (z.mq.length < 3) z.mq.push({n: '', g: null}); }
  else if (a === 'sg') { if (z.sg[c] === v) delete z.sg[c]; else z.sg[c] = v; }
  else if (a === 'sx') { var x = z.sx[c]; if (x) x.v = x.v === v ? '' : v; } else if (a === 'sg+') { var e2 = l33tListe().filter(function (y) { return y.id === id; })[0]; if (e2 && tbSig(e2).length + z.sx.length < 8) z.sx.push({n: '', v: ''}); }
  else if (a === 'pl') z.pl = z.pl === v ? '' : v;
  else return;
  tbRedessiner(); });
app.addEventListener('input', function (ev) { var t = ev.target, z = V.tb && V.tb.z; if (!t || !z || B) return; if (t.id === 'tb-dg-t') z.dg = t.value;
  else if (t.dataset && t.dataset.tbin === 'mqn' && z.mq[t.dataset.c]) z.mq[t.dataset.c].n = t.value; else if (t.dataset && t.dataset.tbin === 'sxn' && z.sx[t.dataset.c]) z.sx[t.dataset.c].n = t.value; });
/* le retour : les parties vides au Mac, telles que notées ici */
function tbRetour(e) { var o = e.o, T = o.tb, z = tbS(e), y = {}, t = function (v, n) { return txt(String(v == null ? '' : v).replace(/\s+/g, ' '), n); }, m = function (k) { return T.m.indexOf(k) >= 0; };
  if (m('ag') && (z.ag || []).length) y.ag = z.ag.filter(function (x) { return (B5_AGG[T.r] || []).indexOf(x) >= 0; }).slice(0, 8);
  if (m('so') && (z.so || []).length) y.so = z.so.filter(function (x) { return B5_SOUL.indexOf(x) >= 0 || x === 'Rien'; }).slice(0, 8);
  if (m('mq')) { var mq = (z.mq || []).filter(function (q) { return q && t(q.n, 80); }).slice(0, 3).map(function (q) { return [t(q.n, 80), typeof q.g === 'number' ? q.g : null]; }); if (mq.length) y.mq = mq; }
  if (m('sg')) { var ok = function (v) { return B5_RES.some(function (r) { return r[0] === v; }); }, sig = tbSig(e);
    var sg = sig.map(function (n, i) { var v = (z.sg || {})[i]; return b5ResLib(n, v) ? [n, v] : null; }).concat((z.sx || []).map(function (x) { return x && t(x.n, 60) && ok(x.v) ? [t(x.n, 60), x.v] : null; })).filter(Boolean).slice(0, 8); if (sg.length) y.sg = sg; }
  if (m('dg')) { var dg = t(z.dg, 2000); if (dg) { y.dg = dg; if (z.dd > 0) y.dd = Math.min(3600, Math.round(z.dd)); } }
  if (T.pl.length && z.pl && T.pl.some(function (p) { return p[0] === z.pl; })) y.pl = z.pl;
  ['ag', 'so'].forEach(function (k) { if (y[k] && !y[k].length) delete y[k]; }); return Object.keys(y).length ? y : null; }
l35tlRetourJ = (function (f) { return function (e, h) { var r = f.apply(this, arguments); try { if (r && tbPeut(e) && tbGarde(e)) { var y = tbRetour(e); if (y) r.tb = y; } } catch (z) { /* le retour sans « Terminer le bilan » */ } return r; }; })(l35tlRetourJ);
/* gardé, il compte comme une note (« Renvoyer au Mac ») ; un cran de l'anneau, à la place de celui de « À compléter dans le bilan » */
l33tEtat = (function (f) { return function (e) { var r = f.apply(this, arguments); try { if (l35gEstJ(e) && tbPeut(e) && tbGarde(e) && r && !r.note) { r.note = 1; r.etat = e.r ? 'renvoye' : 'encours'; } } catch (z) { /* l'état d'avant */ } return r; }; })(l33tEtat);
L35TS_CRANS.forEach(function (f, i) { L35TS_CRANS[i] = function (L, e) { var x = f(L, e); return x && x.k === 'bilan' && tbPeut(e) ? null : x; }; });
L35TS_CRANS.push(function (L, e) { return tbPeut(e) ? {k: 'tb', on: tbGarde(e)} : null; });
(function () { var s = document.createElement('style'); s.textContent = '.tb-deja{margin:10px 16px 4px;font-size:15px;color:var(--gris)}.tb-deja span{display:block;font-size:14px;font-weight:700;margin-bottom:2px}.tb-deja::before{content:"✓ ";color:var(--ok)}'
  + '.tb-tous{margin:4px 0 8px}.tb-ts{padding:0}.tb-carte{margin:0 0 4px}.tb-carte .l35ts-bi-t{padding:8px 0}.tb-carte .l35ts-bi-titre{color:var(--prep)}.tb-fait .l35ts-bi-titre{color:var(--ok)}'; document.head.appendChild(s); })();
/* ===== fin du lot TB de la 3.5.1 (praticien) ===== */

/* ===== 3.5.1-test1, lot MQ (l351mq), praticien version 26 : le retest d'un marqueur séance chiffré dans son unité (Antoine, 17/12, une amplitude en degrés).
   Le billet porte l'unité en troisième place de « t » ([id, nom, unité]) ; un marqueur qui en a une montre, dans « À la fin », avant › après en chiffres
   au lieu des cinq crans ; gardé dans e.s.rc {id: [avant, après]} ; le retour porte rc [[id, avant, après]] (les deux notés seulement). Un billet sans
   unité garde les cinq crans. ===== */
function mqU(o, c) { return (o && o.mqU && o.mqU[c]) || ''; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl && Array.isArray(b.t)) { var U = {};
  b.t.slice(0, 3).forEach(function (y) { if (Array.isArray(y) && typeof y[2] === 'string' && /^[^<>"&]{1,6}$/.test(y[2]) && y[2] !== '/10') U[String(y[0]).slice(0, 40)] = y[2]; });
  if (Object.keys(U).length) o.mqU = U; } } catch (z) { /* sans unité */ } return o; }; })(l35gEntree);
function mqFiche(id) { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; return e || null; }
function mqNb(v) { return typeof v === 'number' ? String(v).replace('.', ',') : ''; }
l35tlCurseur = (function (f) { return function (id, k, c, liste, cur, lab) { try { if (k === 'rt') { var e = mqFiche(id), u = e && mqU(e.o, c); if (u) { var v = ((e.s || {}).rc || {})[c] || [], ue = esc(u === '°' ? '°' : ' ' + u);
  var ch = function (i, n) { return '<label class="mq-ch"><input type="text" inputmode="decimal" data-l35tl-in="rc" data-id="' + esc(id) + '" data-c="' + esc(c) + '|' + i + '" value="' + esc(mqNb(v[i])) + '" aria-label="' + esc(lab + ', ' + n) + '" autocomplete="off"><em>' + ue + '</em></label>'; };
  return '<div class="mq-av" role="group" aria-label="' + esc(lab) + '">' + ch(0, 'avant') + '<span class="mq-fl">avant › après</span>' + ch(1, 'après') + '</div>'; } } } catch (z) { /* les crans */ } return f.apply(this, arguments); }; })(l35tlCurseur);
l35tlEcrireIn = (function (f) { return function (id, q, c, val) { if (q !== 'rc') return f.apply(this, arguments);
  var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl) return; var s = e.s = e.s && typeof e.s === 'object' ? e.s : {};
  var p = String(c).split('|'), mid = p[0], i = p[1] === '1' ? 1 : 0; if (!mqU(e.o, mid)) return; var raw = String(val).trim().replace(',', '.'), n = Number(raw);
  var R = s.rc = s.rc && typeof s.rc === 'object' ? s.rc : {}, w = R[mid] = Array.isArray(R[mid]) ? R[mid] : [null, null];
  w[i] = raw === '' || !Number.isFinite(n) || Math.abs(n) >= 10000 ? null : Math.round(n * 10) / 10; if (w[0] == null && w[1] == null) delete R[mid]; if (!Object.keys(R).length) delete s.rc;
  s.h = Date.now(); e.r = 0; l33tEcrire(J); }; })(l35tlEcrireIn);
l35tlFinNote = (function (f) { return function (o, s) { return f.apply(this, arguments) || !!(s && s.rc && Object.keys(s.rc).some(function (k) { var w = s.rc[k]; return Array.isArray(w) && (w[0] != null || w[1] != null); })); }; })(l35tlFinNote);
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var s = e.s || {}; if (r && e.o.tl && s.rc) { var rc = (e.o.tt || []).map(function (y) { var w = s.rc[y[0]];
  return mqU(e.o, y[0]) && Array.isArray(w) && (typeof w[0] === 'number' || typeof w[1] === 'number') ? [y[0], typeof w[0] === 'number' ? w[0] : null, typeof w[1] === 'number' ? w[1] : null] : null; }).filter(Boolean); if (rc.length) r.rc = rc; } } catch (z) { /* le retour d'avant */ } return r; }; })(l35tlRetourJ);
(function () { var st = document.createElement('style'); st.textContent = '.mq-av{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 10px}.mq-ch{display:inline-flex;align-items:center;gap:4px}.mq-ch input{width:5.5em;min-height:48px;font:inherit;font-size:20px;text-align:center;border:1px solid var(--hair, #D5D8DD);border-radius:10px;background:var(--card, #fff);color:inherit}.mq-ch em{font-style:normal;font-weight:600}.mq-fl{color:var(--l2, #5B6068);font-size:14px}'; document.head.appendChild(st); })();
/* ===== fin du lot MQ de la 3.5.1 (praticien) ===== */
/* ===== 3.5.2-test1, lot TA (l352ta), praticien version 27 : deux retours d'Antoine du 18/12.
   1. « Ses mots » (et « En ses mots », la Note du bilan de 5 minutes, le Diagnostic de « Terminer le bilan ») : Safari d'iOS proposait encore
      « Préremplir le contact » et des adresses, malgré autocomplete="off" (Safari ne le respecte pas). Ces champs deviennent des zones de texte
      modifiables (contenteditable="plaintext-only"), que Safari ne remplit jamais : le texte, la dictée, la majuscule et la correction restent ;
      la zone garde son id, ses data-* et une propriété value, lue et écrite par le code d'avant comme celle d'un textarea.
   2. « Pendant » › Exercices › « + Exercice » : d'abord des exercices à toucher (ceux de son dossier, puis ceux que tu ajoutes le plus souvent
      sur ce téléphone), la recherche en second, sans clavier ouvert d'office. Version simple : la liste d'exercices va changer. ===== */
var L352_ZONES = ['l35tl-mo', 'b5-mo-t', 'b5-no-t', 'tb-dg-t'];
function l352Vide(d) { d.classList.toggle('l352z-vide', !String(d.textContent || '').trim()); }
function l352Zone(t) { var d = document.createElement('div'), foc = document.activeElement === t, v = t.value || '';
  Array.prototype.forEach.call(t.attributes, function (a) { if (/^(id|class|data-.*|aria-label)$/.test(a.name)) d.setAttribute(a.name, a.value); });
  d.classList.add('l352z'); d.setAttribute('contenteditable', 'plaintext-only'); if (d.contentEditable !== 'plaintext-only') d.setAttribute('contenteditable', 'true');
  d.setAttribute('role', 'textbox'); d.setAttribute('aria-multiline', 'true'); d.setAttribute('data-ph', t.getAttribute('placeholder') || '');
  d.setAttribute('autocomplete', 'off'); d.setAttribute('autocapitalize', 'sentences'); d.setAttribute('autocorrect', 'on'); d.spellcheck = true; d.dataset.l35pd = '1';
  var max = Number(t.getAttribute('maxlength')) || 500; d.dataset.max = String(max);
  Object.defineProperty(d, 'value', {configurable: true, get: function () { return String(d.innerText == null ? d.textContent : d.innerText).replace(/\n$/, '').slice(0, max); },
    set: function (x) { d.textContent = x == null ? '' : String(x).slice(0, max); l352Vide(d); }});
  d.textContent = v; l352Vide(d); t.parentNode.replaceChild(d, t);
  if (foc) { d.focus(); try { var r = document.createRange(); r.selectNodeContents(d); r.collapse(false); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r); } catch (z) { /* sans curseur */ } } }
function l352Zones() { L352_ZONES.forEach(function (k) { var t = document.getElementById(k); if (t && t.tagName === 'TEXTAREA') l352Zone(t); }); }
app.addEventListener('input', function (ev) { var d = ev.target; if (d && d.classList && d.classList.contains('l352z')) l352Vide(d); }, true);
app.addEventListener('beforeinput', function (ev) { var d = ev.target; if (!d || !d.classList || !d.classList.contains('l352z') || !/^insert/.test(ev.inputType || '')) return;
  var sl = window.getSelection(), pris = sl && sl.rangeCount ? String(sl.getRangeAt(0)).length : 0; if (d.value.length - pris >= Number(d.dataset.max || 500)) ev.preventDefault(); }, true);
var l352Attente = false;
new MutationObserver(function () { if (l352Attente) return; l352Attente = true; Promise.resolve().then(function () { l352Attente = false; l352Zones(); }); }).observe(document.body, {childList: true, subtree: true});
l352Zones();
/* 2. « + Exercice » : les propositions d'abord */
var L352_AJ = 'kine-l352-aj';
function l352AjLire() { try { var o = JSON.parse(localStorage.getItem(L352_AJ) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (z) { return {}; } }
function l352AjNoter(nom) { nom = txt(nom, 40); if (!nom) return; var o = l352AjLire(); o[nom] = Math.min(9999, (Number(o[nom]) || 0) + 1);
  var k = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).slice(0, 60), n = {}; k.forEach(function (x) { n[x] = o[x]; });
  try { localStorage.setItem(L352_AJ, JSON.stringify(n)); } catch (z) { /* sans mémoire */ } }
function l352Ref(o, nom) { var i = l35tsSigOk(o) || !(o.xe || []).length ? L35TS_NOMS.indexOf(nom) : -1; return i >= 0 && L35TQ_HORS.indexOf(nom) < 0 ? '#' + i : nom; }
function l352Propose(e) { var o = e.o, id = e.id, deja = {}, h = '';
  l35tsLignes(e).forEach(function (x) { var n = l35tsNom(o, x.r); if (n) deja[l27bPlat(n)] = 1; });
  var bt = function (r, n) { return '<button type="button" class="l35ts-r l352-p" data-l35ts-x="aj" data-id="' + esc(id) + '" data-k="" data-r="' + esc(r) + '"><span>' + esc(n) + '</span></button>'; };
  var dos = [], sou = [];
  (o.xd || []).forEach(function (r) { var n = l35tsNom(o, r); if (!n || deja[l27bPlat(n)]) return; deja[l27bPlat(n)] = 1; dos.push(bt(typeof r === 'number' ? '#' + r : r, n)); });
  var c = l352AjLire(); Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).forEach(function (n) { if (sou.length >= 6 || deja[l27bPlat(n)]) return; deja[l27bPlat(n)] = 1; sou.push(bt(l352Ref(o, n), n)); });
  if (dos.length) h += '<p class="l352-g">De son dossier</p>' + dos.join('');
  if (sou.length) h += '<p class="l352-g">Souvent ajoutés</p>' + sou.join('');
  return h; }
var l352Resultats = l35tsResultats;
l35tsResultats = function (e, t) { if (l27bPlat(t).trim().length >= 3) return l352Resultats.apply(this, arguments);
  var p = l352Propose(e); return p + '<p class="petit">' + (p ? 'Ou cherche plus bas : trois lettres suffisent.' : 'Trois lettres suffisent.') + '</p>'; };
l35tsExHtml = (function (f) { return function (e) { var h = f.apply(this, arguments); if (!V.l35tsQ || V.l35tsQ.id !== e.id) return h;
  /* les propositions au-dessus du champ de recherche : le champ en second */
  var m = /<div class="l35ts-cherche">(<input [^>]*>)(<div id="l35ts-res" class="l35ts-res">[\s\S]*<\/div>)<\/div>$/.exec(h); if (!m) return h;
  return h.slice(0, m.index) + '<div class="l35ts-cherche l352-cherche">' + m[2] + m[1].replace('placeholder="Chercher un exercice (trois lettres)"', 'placeholder="Chercher un autre exercice"') + '</div>'; }; })(l35tsExHtml);
l35tsClic = (function (f) { return function (el) { var a = el.dataset.l35tsX;
  if (a === 'aj') { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === el.dataset.id && l35gEstJ(x); })[0], r = String(el.dataset.r || ''); if (e) l352AjNoter(/^#\d+$/.test(r) ? l35tsNom(e.o, Number(r.slice(1))) : r); }
  if (a !== 'plus') return f.apply(this, arguments);
  V.l35tsQ = {id: el.dataset.id, t: ''}; l35tsRedessiner(el.dataset.id); var c = document.getElementById('l35ts-res'); if (c && c.scrollIntoView) try { c.scrollIntoView({block: 'nearest'}); } catch (z) { /* rien */ } }; })(l35tsClic);
/* ===== fin du lot TA de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test4, lot CE (l352ce), praticien version 28 : chercher et choisir un exercice au téléphone (page « Chercher et choisir un exercice, Mac
   et téléphone », choix-exercices-2026-12-20, répondue par Antoine le 20/12 à 10 h 09, tout selon la recommandation ; son mot : « pouvoir en sélectionner
   plusieurs, travailler sur l'interface pour que ça soit le plus fluide possible, je donne en général 4 à 7 exercices différents par séance »).
   « + Exercice » ouvre une feuille sur tout l'écran, clavier fermé : en haut la recherche (sans majuscule ni correction), dessous des exercices à toucher,
   avec leur image : « Dernières séances » (les trois dernières, xt), « Son plan » (sa phase, xp), « Les plus mis » (le classement du cabinet, xr, envoyé
   avec la journée) ; puis « Par mouvement » et « Par matériel ». Un toucher coche l'exercice, un second le retire ; la feuille reste ouverte (« Terminé · n »).
   La recherche : chaque morceau tapé est le début d'un mot du nom, d'un autre nom, du mouvement, du matériel ou d'un muscle (deux lettres suffisent,
   dans n'importe quel ordre) ; une faute pardonnée à cinq lettres ; une ligne par exercice, ses variantes derrière « n variantes › » ; une variante se
   trouve aussi par son nom ; à résultat égal, ceux de son dossier, puis les plus mis au cabinet ; « tel quel, sans dessin » en dernier. La table vient
   de l'appli (outils/telephone_choix.py). Rien de neuf dans ce qui est gardé : s.xa et s.ex, comme avant (vingt ajouts au plus au lieu de douze).
   « kine-avant-352ce » (localStorage, 1) rend l'ancien « + Exercice ». ===== */
/* L352CE : la table (outils/telephone_choix.py, ne pas récrire à la main) */
var L352CE = {"sig":"q4aep6","T":["Maison","Landmine","Kettlebell","kBox","GHD","Banc à 45°","Unipodal","Haltérophilie"],"G":["Squat et quadriceps","Fente et unipodal","Mollet et pied","Charnière et ischios","Hanche et pont","Mobilité et étirement","Équilibre et réaction","Saut et course","Gainage et anti-rotation","Poussée","Tirage et coiffe","Cardio",""],"E":[["Squat goblet|Mini-squat|Squat au poids du corps|Goblet squat|Air squat|Squat gobelet|Squat tempo en descente lente|Squat avec pause en bas","quadriceps|fessiers|adducteurs|genou|hanche",0,5,[31,107,351],0,0],["Fente|Fentes marchées|Fente et variantes","quadriceps|fessiers|genou|hanche",1,69,[372],0,0],["Flexion plantaire unipodale|Heel raise unipodal|Calf raise mono excentrique|Mollet unipodal excentrique|Montée sur pointes sur une jambe|Single-leg calf raise|Mollet tempo lent excentrique unipodal|Mollet unipodal belt","mollets|achille|cheville",2,69,[43],0,0],["RDL|Soulevé de terre roumain (RDL)|Romanian deadlift|Soulevé de terre roumain à la kettlebell","ischios|fessiers|spinaux|hanche",3,5,[21,104,208],0,0],["Glute bridge|Pont bipodal|Bridge","fessiers|ischios|hanche",4,5,[22,36,239],0,0],["Nordic|Ischios excentrique|Nordic assisté|Nordic curl|Nordic curl retour aidé|Excentrique des ischio-jambiers","ischios",3,1,[72],0,0],["Extension lombaire couchée|Extension en procubitus|Press-up McKenzie|Cobra|Extension lombaire|Extensions lombaires répétées (MDT)|Extension couché","spinaux|lombaire",5,1,[255],0,0],["Appui unipodal|Single-leg stance|Proprioception unipodale|Équilibre sur une jambe|Station unipodale|Équilibre unipodal|Double tâche","pied|cheville|genou",6,65,[10,203,93,135,230],0,0],["Montée sur pointes|Flexion plantaire gastroc|Heel raise|Mollets|Mollets sur une marche|Mollet chargé|Mollet KBox|Heel raise iso|Montées sur pointes|Calf raise|Montée sur pointes planche inclinée|Mollet isométrique|Mollet debout à la poulie basse|moll","mollets|achille|cheville",2,9,[2,43,259,339,9],0,0],["Montée sur pointes chargée|Montée sur pointes à l'haltère|Mollet debout chargé","mollets|achille|cheville",2,1,[],0,0],["Appui unipodal sur surface instable|Appui unipodal sur coussin|Appui unipodal sur bosu|Appui unipodal sur mousse|Appui unipodal sur plaquette|Appui unipodal sur planche inclinée|Appui unipodal sur demi-cylindre|Appui unipodal sur trampoline|Proprioception coussin|Single-leg stance coussin|Dôme|Équilibre + tâche cognitive|Équilibre + double tâche cognitive|Double tâche cognitive|Unipodal instable","pied|cheville|genou",6,65,[],0,0],["Mobilité dorsiflexion|Fente genou au mur|Weight Bearing Lunge Test|WBLT|Mobilité dorsiflexion (knee-to-wall)|Flexion dorsale en fente, genou fléchi","mollets|soléaire|cheville",5,1,[],0,0],["Descente de marche|Step-down (décélération)|Step-down latéral|Step-down avant","quadriceps|fessiers|genou",1,65,[151,13],0,0],["Step-down lesté|Step-down chargé|Step-down goblet","quadriceps|fessiers|genou",1,65,[],0,0],["Pogo verticaux|Mini-bonds|Sauts bas|10-5 hop|Pogo et raideur|Pogo (mini-bonds)|Petits sauts sur place","mollets|achille|cheville|genou",7,1,[261,204,8,410,482],0,0],["Quad set|Écrasement du rouleau|Isométrique quadriceps|Isométrie du quadriceps|Contraction des cuisses et des fesses, allongée","quadriceps|genou",0,1,[41,353],0,0],["Glissement du talon|Heel slide|Flexion active du genou","genou",5,1,[],0,0],["SLR|Straight leg raise","quadriceps|psoas|genou|hanche",0,1,[],0,0],["Montée de marche|Box step-up|Step-up explosif","quadriceps|fessiers|genou|hanche",1,65,[12,493,19],0,0],["Step-up lesté|Step-up chargé|Dumbbell step-up","quadriceps|fessiers|genou|hanche",1,69,[],0,0],["Split squat bulgare|Fente pied arrière surélevé|Fente bulgare|Bulgarian split squat","quadriceps|fessiers|genou|hanche",1,69,[151,336],0,0],["RDL unipodal|Single-leg RDL|RDL sur une jambe","ischios|fessiers|hanche",3,69,[486],0,0],["Glute bridge unipodal|Pont sur une jambe|Pont fessier unilatéral","fessiers|ischios|hanche",4,65,[],0,0],["Quadrupédie bras jambe opposés","abdos|spinaux|fessiers|lombaire",8,1,[348],0,0],["Side plank|Planche latérale|Gainage costal|Side bridge","abdos|obliques|moyen fessier|lombaire",8,65,[257,241,347],0,0],["Extension debout McKenzie|Mouvements répétés en extension debout, mains au bas du dos","spinaux|lombaire",5,1,[],0,0],["Marche du fermier|Farmer walk","abdos|obliques|avant-bras|trapèzes|lombaire|coude-poignet",8,4,[345],0,0],["Ischio-jambiers isométriques, talon sur une marche|Isométrie des ischios, talon sur une marche|Isométrie des ischios, talon au sol|Isométrique des ischios|Pont jambes allongées|Talon enfoncé au sol|Isométrique talon au sol","ischios",3,1,[],0,0],["Diver (Askling)|Protocole L, diver","ischios|fessiers",3,1,[],0,0],["Y-balance drill|Star excursion|SEBT","quadriceps|fessiers|pied|cheville|genou",6,1,[],0,0],["La chaise|Wall sit|Chaise contre le mur|Squat isométrique au mur|Wall sit lesté|Chaise 1 pied","quadriceps|genou",0,1,[37],0,0],["Sit to stand|Lever de chaise|5 levers de chaise","quadriceps|fessiers|genou|hanche",0,1,[],0,0],["Push-up|Pompes|Iso push-up|Pompe isométrique|Iso push-up (plateforme)|push","pectoraux|triceps|abdos|épaule",9,1,[33,298,322,332],0,0],["Pompe mains sur un banc|Pompe sur chaise|Pompe contre le mur","pectoraux|triceps|épaule",9,1,[],0,0],["Planche|Plank|Gainage sur les coudes|Gainage frontal|Gainage","abdos|lombaire",8,1,[192,154,362,368],0,0],["Insecte mort","abdos|lombaire",8,1,[256],0,0],["Hip thrust au banc|Extension de hanche au banc|Hip thrust unipodal|Extension de hanche assis","fessiers|ischios|hanche",4,64,[],0,0],["Squat espagnol|Squat élastique derrière les genoux|Spanish squat ISO|Spanish squat isométrique","quadriceps|genou",0,0,[],0,1],["Élévation dans le plan de l'omoplate|Élévation latérale|Scaption|Abduction d'épaule aux haltères|Full can","deltoïdes|épaule",9,1,[272],0,0],["Cat-camel|Dos rond, dos creux|Cat cow","spinaux|lombaire|thoracique",5,1,[],0,0],["Leg press|Presse inclinée|Presse à une jambe|Presse à cuisses unipodale","quadriceps|fessiers|genou|hanche",0,64,[],1,0],["Extension du genou assis|Leg extension à l'élastique|Leg extension isométrique|Leg ext. iso|Leg extension unipodal|Leg extension isométrique à 60°|Leg extension excentrique, deux jambes montent, une descend","quadriceps|genou",0,64,[37],0,0],["Leg curl swiss ball|Curl ischios au ballon|Leg curl au ballon","ischios|hanche",3,1,[],0,0],["Flexion plantaire soléaire|Soléaire assis|Seated calf raise|Soléaire","soléaire|mollets|achille|cheville",2,1,[303,361],0,0],["Terminal knee extension|TKE|Extension terminale du genou","quadriceps|genou",0,1,[],0,1],["Abduction élastique debout|Abduction de hanche debout|Abduction de hanche à l'élastique, debout|Abduction de hanche à l'élastique","moyen fessier|hanche",4,65,[210,70,268],0,1],["Copenhagen adduction|Planche latérale adducteurs|Copenhagen, appui à la cheville|Copenhague","adducteurs|obliques|hanche",4,64,[254],0,0],["Good morning à la barre","ischios|spinaux|hanche|lombaire",3,0,[],0,0],["Kettlebell swing|Swing|Balancier kettlebell","fessiers|ischios|spinaux|hanche",3,4,[],0,0],["Saut sur box|Saut sur caisson","quadriceps|fessiers|mollets|genou|cheville",7,0,[58],0,0],["Développé assis aux haltères|Développé militaire|Développé épaules|Développé haltères|Développé haltères assis","deltoïdes|triceps|épaule",9,0,[142,340],0,0],["Rowing debout à l'élastique|Tirage horizontal|Rowing élastique|Tirage à la poulie|Rowing à l'élastique|Tirage horizontal à l'élastique|Pull élastique","trapèzes|dorsaux|biceps|épaule",10,1,[170,323,331,359],0,0],["Test de Sørensen|Extension lombaire isométrique","spinaux|lombaire",8,0,[],1,0],["Squat barre|Squat barre sur le dos|Squat à la barre|Squat lourd|Back squat tempo|Squat barre haute|Squat barre basse|Back squat, complet","quadriceps|fessiers|spinaux|genou|hanche",0,0,[0,54,374],0,0],["Squat avant|Squat barre devant|Squat barre avant","quadriceps|fessiers|genou",0,128,[0],0,0],["Trap bar|Trap bar deadlift|Hex bar|Soulevé de terre hexagonal","fessiers|quadriceps|spinaux|hanche|genou",3,0,[],0,0],["Saut squat|SJ|Saut vertical|Saut squat (SJ/CMJ)|Saut explosif|Squat sauté|Jump squat","quadriceps|fessiers|mollets|genou|cheville",7,1,[314,113,105,295],0,0],["Saut en contrebas|Drop jump 20, 30, 40 cm|Dépose-saut réactif|Drop jump box figée|Depth jump","mollets|achille|quadriceps|genou|cheville",7,0,[413,417],0,0],["Drop landing|Dépose-saut|Drop & stick|Réception de saut|Dépose-saut sur signal|Dépose-saut (drop & stick)","quadriceps|fessiers|genou",7,1,[412,57,354],0,0],["Saut horizontal|Saut en longueur sans élan|Saut horizontal bipodal|Saut horizontal (broad jump)","fessiers|quadriceps|mollets|genou|hanche",7,1,[60,315,63],0,0],["Saut unipodal, réception tenue|Hop & stick|Saut unipodal avec réception|Hop unipodal|Single-leg hop and stick|Bondissements + réception sur signal|Hop stabilization|Single hop|Broad jump unipodal|Single hop for distance","quadriceps|fessiers|mollets|genou|cheville",7,65,[436,414,141],0,0],["Bonds du patineur|Sauts latéraux|Skater|Skater jump|Sauts latéraux (skater)|Bonds latéraux","moyen fessier|fessiers|hanche|genou|cheville",7,1,[206],0,0],["Fentes sautées|Jumping lunge|Fentes alternées sautées|Saut en fente alternée","quadriceps|fessiers|genou|hanche",7,1,[],0,0],["Foulées bondissantes|Bondissements|Bonds alternés","fessiers|ischios|mollets|hanche|cheville",7,0,[],0,0],["Dorsiflexion à l'élastique|Dorsiflexion (tibialis)|Tibialis|Relevé du pied à l'élastique|Releveurs du pied|Flexion dorsale","releveurs|cheville",2,1,[262,296],0,1],["Marche sur la pointe des pieds|Marche sur les talons|Marche pointes-talons","releveurs|mollets|pied|cheville",2,1,[],0,0],["Sissy squat assisté|Squat sissy","quadriceps|genou",0,1,[],0,0],["Hyperextension à 45°|Hyperextension 45°|Back extension hanche","fessiers|spinaux|ischios|hanche",3,32,[],0,0],["Extension lombaire à 45°|Extension lombaire 45°|Back extension 45°|Extension du tronc au banc à 45°|Extension lombaire au banc","spinaux|lombaire",3,32,[67],0,0],["Adduction à l'élastique|Adduction élastique|Adduction de hanche debout|Adducteurs debout","adducteurs|hanche",4,65,[269,132],0,1],["Monster walk|Pas chassés à l'élastique|Crab walk|Marche du monstre","moyen fessier|hanche",4,1,[],0,1],["Squeeze adducteurs|Squeeze adducteurs (iso)|Squeeze ballon|Adduction isométrique|Squeeze test|Adducteurs","adducteurs|hanche",4,1,[],0,0],["Leg curl aux sliders|Hamstring slider|Curl ischios au sol|Leg curl serviette","ischios",3,1,[335],0,0],["Lateral lunge|Fente sur le côté|Fente latérale haltère|Fente latérale chargée","quadriceps|fessiers|adducteurs|hanche|genou",1,69,[264,61,133,371],0,0],["Razor curl Freak Athlete|Curl ischios à genoux|Nordic razor","ischios",3,0,[],1,0],["Épaulé|Épaulé (clean)|Épaulé léger|Épaulé léger (clean)|Squat clean|Épaulé en flexion","fessiers|quadriceps|trapèzes|hanche|genou",3,128,[76],0,0],["Épaulé en force|Power clean depuis le sol|Épaulé debout","fessiers|quadriceps|trapèzes|hanche|genou",3,128,[77],0,0],["Épaulé depuis la suspension|Hang power clean|Épaulé en suspension","fessiers|quadriceps|trapèzes|hanche|genou",3,128,[],0,0],["Sled push|Traîneau|Sled push/pull|Poussée de traîneau|Tirage de traîneau|poussé","quadriceps|fessiers|mollets|hanche|genou",7,0,[338],0,0],["Anti-rotation|Pallof press à l'élastique|Pallof à la poulie|Pallof press isométrique","obliques|abdos|lombaire",8,1,[260,318,230,343],0,0],["Wood chop à la poulie|Wood chop poulie|Bûcheron|Chop haut-bas","obliques|lombaire",8,0,[],1,0],["Gainage sur swiss ball en cercles|Stir the pot|Stir-the-pot swiss ball|Gainage sur swiss ball|Touiller la marmite","abdos|lombaire",8,1,[],0,0],["Reverse hyper|Reverse hyperextension|Extension de hanche inversée|Reverse hyper Freak Athlete","fessiers|spinaux|hanche|lombaire",3,0,[],0,0],["Slam ball overhead|Med ball slam|Lancer au sol|Slam","abdos|dorsaux|lombaire|épaule",9,0,[316,369],0,0],["Rotation interne à l'élastique, coude au corps|Rotation interne à l'élastique|Rotation interne élastique|RI élastique|Rotation interne de l'épaule|Rotateurs internes|Rotation interne|Rotation interne, coude au corps","coiffe|épaule",10,65,[190,274,364],0,1],["Pull-up|Chin-up|Tractions assistées|Traction excentrique|Tractions","dorsaux|biceps|épaule",10,0,[328],0,0],["Tirage vertical à la poulie haute|Lat pulldown|Tirage poitrine à la poulie haute|Tirage nuque|Tirage vertical prise large|Tirage vertical prise serrée","dorsaux|biceps|épaule",10,0,[324],0,0],["Bench press|Développé couché haltères|Développé couché barre","pectoraux|triceps|épaule",9,0,[320,321],0,0],["Extension triceps à la poulie haute|Extension triceps à la poulie|Extension triceps poulie|Triceps pushdown|Extension des coudes à la poulie haute|Triceps à l'élastique","triceps|coude-poignet",9,0,[],0,0],["Wall slide|Glissement au mur|Mobilité épaule (élévation murale)|Mobilité épaule au mur","dentelé|épaule",5,1,[],0,0],["Lancer de poitrine au médecine-ball|Lancer de med ball poitrine|Med ball chest throw|Chest pass|Passe poitrine au mur|Lancer poitrine","pectoraux|triceps|épaule",9,0,[193],0,0],["Saut directionnel sur signal|Saut réactif sur signal|Saut sur lumière|Saut directionnel","quadriceps|mollets|genou|cheville",7,0,[],1,0],["Cutting sur signal|COD réactif|Cutting 45°, 90°|Changement d'appui réactif|Cutting sur signal (COD réactif)","quadriceps|fessiers|genou|cheville",7,32,[],1,0],["Appui unipodal sur signal|Réaction-X appui sur stimulus|Réaction-X — appui sur stimulus|Appui sur lumière","pied|cheville|genou",6,64,[],0,0],["Réaction-X pas directionnel|Réaction-X — pas directionnel|Pas réactif","cheville|genou",6,0,[],1,0],["Frappe de balle lumineuse|Balle lumineuse frappe réactive|Balle lumineuse — frappe réactive|Frappe sur signal","épaule|cheville",6,0,[],0,0],["Perturbations contrôlées|Appui unipodal perturbé|Perturbations à l'élastique|Perturbations sur une jambe","pied|cheville|genou",6,65,[],0,1],["Réception de médecine-ball en appui unipodal|Réception de médecine-ball sur une jambe|Réception de med ball sur une jambe|Single-leg + réception med ball|Appui unipodal avec réception de ballon|Réception de ballon unipodal","pied|cheville|genou",6,64,[],0,0],["Marche en tandem|Funambule|Tandem / funambule|Tandem|Marche talon-orteils sur une ligne","pied|cheville",6,1,[],0,0],["Course continue|Footing|Fractionné VMA|Course à pied|Fractionné|Retour couru|Sortie longue|Endurance fondamentale","genou|cheville",7,1,[],0,0],["Côte|Montée en courant|Course sur tapis incliné|Côtes","fessiers|mollets|genou|cheville|hanche",7,0,[],1,0],["Freinage tracté à l'élastique|Accélération-décélération|Freinage|Sprint et arrêt|Navette accélération-décélération|Décélération à l'élastique|Freinage contre élastique|Freinage tracté par un élastique|Départ retenu à l'élastique","quadriceps|fessiers|genou|cheville",7,0,[],0,1],["Vélo d'appartement|Home trainer|Cardio vélo|Vélo elliptique","quadriceps|genou",11,1,[],0,0],["Décision Y — sprint sur signal|Décision Y sprint sur signal|Y-agility|Sprint réactif en Y","genou|cheville",7,0,[],0,0],["RDL à la trap bar|RDL trap bar|RDL trap bar poignées hautes|Hinge trap bar|Trap bar, RDL, poignées hautes","ischios|fessiers|hanche",3,0,[],0,0],["Saut à la trap bar|Trap bar jump poignées hautes|Saut chargé trap bar|Trap bar jump léger","quadriceps|fessiers|mollets|genou|hanche",7,0,[118],0,0],["Squat isométrique, contre une sangle|Squat isométrique au Tindeq, contre une sangle|Iso overcoming au Tindeq|Iso overcoming|Isométrie overcoming|Iso squat contre sangle|Isométrie maximale Tindeq","quadriceps|fessiers|genou|hanche",0,0,[310],0,0],["Split squat lesté|Fente statique|Fente sur place|Split squat haltères","quadriceps|fessiers|genou|hanche",1,69,[20,62],0,0],["Fente reverse|Reverse lunge|Fente en arrière","quadriceps|fessiers|genou|hanche",1,69,[1,134,366,484,109],0,0],["Fente arrière barre sur le dos|Reverse lunge à la barre|Fente arrière chargée|Barbell reverse lunge","quadriceps|fessiers|genou|hanche",1,64,[],0,0],["GHD back extension lestée|GHD lesté|Extension du dos au GHD|Back extension horizontale","spinaux|fessiers|ischios|hanche|lombaire",3,16,[],0,0],["KBox squat excentrique|Squat sur flywheel|Squat inertiel|Squat Kbox","quadriceps|fessiers|genou|hanche",0,8,[],0,2],["Saut assisté à l'élastique|Saut assisté|Band-assisted jump|Saut allégé|Saut assisté élastique|Assisted jump","quadriceps|mollets|genou|cheville",7,0,[56],0,1],["CMJ unipodal|Saut vertical unipodal|Countermovement jump unipodal|Saut unipodal sur place","quadriceps|fessiers|mollets|genou|cheville",7,65,[299],0,0],["Accélération|Sprint lancé|Sprint plat|Accélérations","ischios|fessiers|mollets|genou|cheville",7,0,[103],0,0],["Squat à la ceinture|Belt squat banc converti|Squat ceinture lestée","quadriceps|fessiers|genou|hanche",0,0,[311],0,0],["Leg curl excentrique|Leg curl allongé|Leg curl machine|Curl ischios à la machine","ischios",3,0,[],0,0],["Mobilité hanche en extension|Étirement du psoas|Hip flexor stretch|Couch stretch|Fente genou au sol","psoas|quadriceps|hanche",5,1,[],0,0],["Shrug sauté|Jump shrug barre|Shrug explosif","fessiers|trapèzes|hanche|genou",7,128,[],0,0],["High pull|Tirage haut depuis la suspension|Hang high pull barre","fessiers|trapèzes|deltoïdes|hanche|épaule",3,128,[],0,0],["Sphinx|Extension en appui sur les coudes|Procubitus sur les coudes|McKenzie extension coudes","spinaux|lombaire",5,1,[],0,0],["Flexion lombaire couchée|Genoux-poitrine|Genoux à la poitrine|McKenzie flexion couchée|Flexion en décubitus","spinaux|lombaire",5,1,[],0,0],["Rétraction-extension|Extension cervicale|McKenzie extension cervicale","cou|cervical",5,1,[],0,0],["Menton vers la poitrine|McKenzie flexion cervicale|Flexion de la nuque|Flexion cervicale avec les mains","cou|cervical",5,1,[],0,0],["Étirement des ischios|Hamstring stretch|Étirement talon sur un banc|Étirement des ischio-jambiers assis, deux jambes tendues|Étirement des ischio-jambiers assis, une jambe","ischios",5,1,[145],0,0],["Étirement du mollet au mur|Étirement du gastrocnémien|Calf stretch|Étirement du triceps sural","mollets|cheville",5,1,[148,238],0,0],["Étirement du fessier assis|Figure 4|Étirement du piriforme|Étirement du pyramidal|Cheville sur le genou|Étirement du fessier couché|Étirement des fessiers","fessiers|hanche",5,1,[],0,0],["Étirement des adducteurs en papillon|Papillon|Butterfly|Étirement des adducteurs assis","adducteurs|hanche",5,1,[],0,0],["Abduction de hanche couché sur le côté|Abduction couchée|Side-lying hip abduction|Moyen fessier couché","moyen fessier|hanche",4,65,[181,241,300],0,0],["Élévation auto-assistée|Flexion d'épaule au bâton|Auto-mobilisation de l'épaule|Élévation des bras au bâton, allongée","épaule",5,1,[],0,0],["Rotation externe à l'élastique, coude au corps|Rotation externe à l'élastique|Rotation externe debout|RE élastique debout|Rotateurs externes à l'élastique|Rotation externe élastique|RE élastique|Renforcement des rotateurs externes|Rotation externe, coude au corps","coiffe|épaule",10,65,[191,177,189,363],0,1],["Extension du dos à plat ventre|Superman à plat ventre|Relevé bras et jambes","spinaux|fessiers|lombaire",8,1,[],0,0],["Adduction glissée à l'élastique|Slider avec élastique|Adduction sur slider|Adducteurs glissés à l'élastique","adducteurs|hanche",4,65,[],0,1],["Fente latérale sur slider|Slider latéral|Lateral slide lunge","adducteurs|quadriceps|fessiers|hanche|genou",1,65,[],0,0],["Fente arrière sur slider|Reverse lunge slider","quadriceps|fessiers|genou|hanche",1,65,[],0,0],["Passage de kettlebell en appui unipodal|Contrôle de bassin avec kettlebell|Around the world|Tour de taille au kettlebell","fessiers|pied|hanche|lombaire",6,69,[],0,0],["Extension de hanche debout à l'élastique|Extension de hanche à l'élastique|Kickback à l'élastique|Donkey kick debout|Extension de hanche debout","fessiers|hanche",4,65,[270],0,1],["Mountain climber glissé|Mountain climber sur sliders|Grimpeur sur sliders|Montées de genou en planche","abdos|psoas|lombaire|hanche",8,1,[],0,0],["Planche glissée d'avant en arrière|Body saw|Planche sur sliders|Gainage glissé","abdos|lombaire",8,1,[],0,0],["Extension thoracique assis|Extension thoracique assise|Extension thoracique sur le dossier|McKenzie extension thoracique|Extension du haut du dos sur une chaise|Extension thoracique type MDT","thoracique",5,1,[],0,0],["Glider|Fente avant glissée (ischios)|Glissade avant|Askling glider|Fente jambe avant qui glisse","ischios",3,1,[],0,0],["Saut latéral depuis une marche, réception unipodale|Saut latéral depuis une marche, réception sur une jambe|Hop latéral de la marche|Réception unipodale latérale","moyen fessier|quadriceps|genou|cheville",7,64,[],0,0],["Développé à genou à la landmine|Développé landmine à genou|Landmine press|Développé landmine|Half-kneeling landmine press","deltoïdes|triceps|dentelé|épaule",9,2,[488],0,0],["Rotation landmine|Landmine rotation|Arc-en-ciel landmine|Rainbow landmine","obliques|lombaire|hanche",8,2,[490],0,0],["Squat landmine|Landmine squat","quadriceps|fessiers|genou|hanche",0,2,[492],0,0],["Étirement des ischios couché|Hamstring stretch à la sangle|Jambe tendue à la sangle","ischios",5,1,[],0,0],["Étirement du grand dorsal au banc|Prière au banc|Étirement du grand dorsal à genoux|Lat stretch au banc|Étirement du dos debout, mains sur un appui","dorsaux|épaule|thoracique",5,1,[],0,0],["Glissement du nerf sciatique, assis|Mobilisation neurale assise|Mobilisation neurale assise (slump)|Slump|Neurodynamique sciatique|Glissement neural sciatique|Mise en tension du nerf sciatique","lombaire|ischios",5,1,[266],0,0],["Talon qui descend|Étirement du triceps sural sur une marche|Calf stretch sur marche|Assouplissement cheville sur plan incliné","mollets|cheville",5,1,[],0,0],["Face pull|Tirage visage|Tirage menton à l'élastique","coiffe|trapèzes|épaule",10,1,[],1,1],["Montée latérale sur une marche|Lateral step-up|Montée de côté sur une marche","quadriceps|fessiers|moyen fessier|genou|hanche",1,65,[],0,0],["Single-leg squat|Assis-debout sur une jambe|Pistol partiel","quadriceps|fessiers|genou|hanche",1,65,[352,365],0,0],["Contraction du transverse à quatre pattes|Rentrer le ventre à quatre pattes|Vacuum|Aspiration du nombril","abdos|plancher pelvien|lombaire",8,1,[],0,0],["Bascule du bassin couché|Rétroversion du bassin|Bascule du bassin|Aplatir le bas du dos","abdos|lombaire",5,1,[],0,0],["Planche sur les genoux|Gainage sur les genoux|Planche genoux au sol","abdos|lombaire",8,1,[],0,0],["Dead bug post-partum|Abaissement d'un bras genoux relevés","abdos|lombaire",8,1,[],0,0],["Arraché|Arraché en squat|Squat snatch","fessiers|quadriceps|trapèzes|deltoïdes|genou|hanche|épaule",3,128,[],0,0],["Jeté|Épaulé-jeté|Split jerk|Jeté en fente","quadriceps|fessiers|deltoïdes|triceps|épaule|genou",9,128,[],1,0],["Développé poussé|Développé avec impulsion des jambes","deltoïdes|triceps|épaule|genou",9,128,[],0,0],["Squat barre au-dessus de la tête|OHS|Squat bras tendus","quadriceps|fessiers|deltoïdes|genou|hanche|épaule",0,128,[],0,0],["Deadlift|Soulevé de terre classique|Soulevé de terre barre|Soulevé de terre conventionnel","fessiers|ischios|spinaux|hanche|lombaire",3,128,[55],0,0],["Tirage d'arraché|Tirage large|Tirage d'arraché lourd","fessiers|trapèzes|hanche|ischios",3,128,[],0,0],["Curl biceps aux haltères|Flexion du coude haltère|Curl|Curl à la poulie basse","biceps|coude-poignet",10,1,[325,326],0,0],["Élévation frontale aux haltères|Front raise|Élévation antérieure","deltoïdes|épaule",9,1,[],0,0],["Oiseau, buste penché|Oiseau (élévation latérale buste penché)|Rear delt fly|Élévation latérale penché|Arrière d'épaule|Oiseau à un bras à la poulie basse","deltoïdes|trapèzes|épaule",10,1,[],0,0],["Haussement d'épaules aux haltères|Shrugs|Haussement d'épaules","trapèzes|épaule",10,1,[],0,0],["Hanging leg raise|Abdos à la barre|Hanging knee raise","abdos|psoas|lombaire|hanche",8,0,[329],0,0],["Ab wheel|Rollout|Roulette abdominale","abdos|lombaire",8,1,[],1,0],["Donkey kick|Coup de pied d'âne|Extension de hanche genou fléchi","fessiers|hanche",4,65,[],0,0],["Leg curl debout|Flexion du genou debout|Talon vers la fesse debout|Flexion de genou contre élastique","ischios",3,65,[313],0,1],["Serrage des omoplates|Scapular retraction|Rapprochement des omoplates|Rétraction des omoplates|Serrer les omoplates|Renforcement des stabilisateurs de la scapula","trapèzes|épaule",10,1,[],0,1],["Marche sur place genoux hauts|Montée de genoux|High knees|Marche genoux hauts","psoas|hanche|genou",6,1,[355],0,0],["Cercles de cheville|Rotation de cheville|Ankle circles|Mobilité de cheville en cercle","cheville",5,1,[],0,0],["Extension passive du genou, talon surélevé|Extension passive, talon surélevé|Talon sur rouleau|Heel prop|Genou dans le vide|Assis jambe tendue|Extension passive, jambe à plat","genou",5,1,[267],0,0],["McGill curl-up|Curl-up|Curl-up de McGill|Big 3 McGill","abdos|lombaire",8,1,[],0,0],["Charnière de hanche au bâton|Hip hinge|Hip hinge au bâton|Bâton dans le dos|Charnière de hanche","spinaux|lombaire|hanche",3,1,[3,350],0,0],["Extender|Extender (Askling)|Protocole L, extender|Askling extender|Extension du genou hanche fléchie","ischios",3,1,[],0,0],["Rotation externe couché sur le côté, haltère|Rotation externe de l'épaule couché sur le côté|RE haltère couché sur le côté|Rotateurs externes, couché|RE haltère|Rotateurs externes|Rotation externe de l'épaule","coiffe|épaule",10,65,[],0,0],["Chin tuck|Rentrer le menton|Double menton|McKenzie rétraction cervicale|Rétraction de la tête","cou|cervical",5,1,[122],0,0],["Éversion|Éversion de cheville|Éversion élastique|Fibulaires|Péroniers|Pied vers l'extérieur contre l'élastique","fibulaires|cheville",2,1,[],0,1],["Inversion|Inversion de cheville|Inversion élastique|Tibial postérieur|Pied vers l'intérieur contre l'élastique","pied|cheville",2,1,[],0,1],["Clamshell|Coquillage|Clamshell élastique|Clam|Rotation externe de hanche couché sur le côté|Huître","moyen fessier|hanche",4,65,[],0,1],["Avion|Avion de hanche|Rotation de bassin en appui unipodal|Hip airplane unipodal|Rotation de hanche en appui unipodal","moyen fessier|fessiers|hanche",4,65,[],1,0],["90/90, bascule des genoux|Mobilité hanche 90/90|Mobilité hanche 90-90|Rotation de hanche assis 90/90|Essuie-glace|Hip switch|Bascule des genoux 90/90|90/90 de hanches","hanche",5,1,[469,367],0,0],["Mobilité hanche 90/90, buste penché|90/90 penché en avant|90/90 penché sur la jambe arrière|Étirement 90/90|90/90 stretch","fessiers|hanche",5,1,[],0,0],["Y T W|Y-T-W|Élévations Y, T, W|Y-T-W au banc incliné|YTW haltères|YTW à plat ventre|Élévation en Y couché sur le ventre|Élévation en T couché sur le ventre|Élévation en W couché sur le ventre","trapèzes|coiffe|épaule",10,1,[337],0,0],["Rotation thoracique à quatre pattes|Mobilité thoracique en rotation|Mobilité thoracique rotation|Rotation thoracique en quadrupédie|Open book|Livre ouvert|Thread the needle","thoracique",5,1,[],0,0],["Squat développé|Squat to press|Thruster barre|Thruster kettlebell","quadriceps|fessiers|deltoïdes|genou|hanche|épaule",0,4,[],1,0],["Lancer rotatif au médecine-ball|Lancer rotatif de med ball|Med ball rotational throw|Lancer en rotation au mur|Lancer latéral de med ball|Rotational throw|Lancer rotatif au médecine-ball contre le mur","obliques|lombaire|hanche|thoracique",8,0,[],0,0],["Isométrique en rotation externe contre un mur|Isométrique RE contre un mur|Rotation externe isométrique au mur","coiffe|épaule",10,65,[317,307],0,0],["Isométrique en rotation interne contre un mur|Isométrique RI contre un mur|Rotation interne isométrique au mur","coiffe|épaule",10,65,[308],0,0],["RE 90/90 à l'élastique|Rotation externe à 90° d'abduction|Rotation externe à l'élastique, coude à 90° d'abduction en appui|Rotation externe en 90/90 assis|Rotation externe en 90/90","coiffe|épaule",10,65,[223],0,1],["Touches alternées en planche|Shoulder taps|Planche, touches d'épaule","abdos|obliques|épaule",8,1,[],0,0],["Lancer au médecine-ball contre un mur|Lancers au médecine-ball contre un mur|Lancers de med ball contre un mur|Med ball contre le mur","pectoraux|abdos|épaule",9,0,[341],0,0],["Pendulaire de Codman|Codman|Pendule","épaule",5,1,[],0,0],["Rotation externe au bâton|Rotation externe passive au bâton|Rotation latérale d'épaule au bâton, coude au corps","coiffe|épaule",5,1,[],0,0],["Étirement en rotation externe dans l'encadrement d'une porte|Étirement RE dans une porte","coiffe|pectoraux|épaule",5,1,[],0,0],["Rotation interne à la serviette|Serviette dans le dos","coiffe|épaule",5,1,[344],0,0],["Flexion cranio-cervicale allongé|Flexion cranio-cervicale allongé, un petit hochement menton rentré|Flexion cranio-cervicale|Fléchisseurs profonds du cou|Relevé de tête","cou|cervical",8,1,[358],0,0],["Cou isométrique à l'élastique|Isométriques de nuque à l'élastique|Isométriques de nuque à l'élastique, quatre directions|Isométriques cervicaux à l'élastique","cou|cervical",8,1,[],0,1],["Glissements du nerf médian|Glissements du nerf médian, sans mise en tension forte|Neurodynamique du nerf médian","avant-bras|cervical",5,1,[],0,0],["Pompage|Ankle pumps|Flexion-extension de cheville","mollets|cheville",5,1,[],0,0],["Alphabet de cheville|Écrire l'alphabet avec le pied|Ankle alphabet","pied|cheville",5,1,[],1,0],["Transfert d'appui debout|Transferts d'appui debout|Transfert d'appui|Transferts de poids debout|Weight shift","pied|cheville",6,1,[],0,0],["Repeated hops|Sauts unipodaux répétés|Sauts sur une jambe, répétés|Sauts sur une jambe|Sauts sur une jambe, progressifs|Pogo unipodal|Single leg hops|Cloche-pied","mollets|achille|cheville|genou",7,65,[206,481],0,0],["Montée sur pointes, serviette roulée sous les orteils|Montée sur pointes sur une jambe, serviette roulée sous les orteils|Montée sur pointes sur une jambe, serviette sous les orteils|Heel raise de Rathleff|Rathleff","mollets|pied|cheville",2,65,[],0,0],["Sauts latéraux unipodaux|Sauts latéraux sur une jambe|Sauts de part et d'autre d'une ligne","mollets|moyen fessier|cheville|genou",7,65,[221],0,0],["Reverse Nordic, amplitude partielle|Nordic inversé|Reverse Nordic curl","quadriceps|genou",0,1,[263,297],0,0],["Pull-through à la poulie|Pull-through câble|Pull-through au câble|Cable pull-through|Soulevé de terre roumain à la poulie basse|Pull-through","fessiers|ischios|hanche",3,0,[],0,0],["Extension du poignet isométrique, coude fléchi|Extension du poignet en isométrique, coude fléchi|Extension du poignet en isométrique|Isométrie des extenseurs du poignet|Isométrie des extenseurs, les autres jours","avant-bras|coude-poignet",10,1,[],0,0],["Abduction de hanche isométrique couché, élastique autour des genoux|Abduction isométrique couché, élastique autour des genoux|Abduction isométrique couché, ceinture autour des genoux|Abduction isométrique, couché sur le dos, ceinture autour des genoux|Abduction isométrique à l'élastique|Écartement des genoux contre un élastique|Abduction isométrique de hanche en décubitus, sangle autour des genoux","moyen fessier|hanche",4,1,[],0,1],["Side bend à la kettlebell|Inclinaison latérale chargée|Flexion latérale du tronc à la kettlebell","obliques|lombaire",8,5,[],0,0],["Jefferson curl|Flexion lombaire segmentaire à la kettlebell (Jefferson curl)|Flexion lombaire segmentaire à la kettlebell|Enroulé vertébral chargé|Flexion lombaire kettlebell|Flexion lombaire à la kettlebell","spinaux|ischios|lombaire",3,5,[],0,0],["Antéversion-rétroversion du bassin sur un ballon|Antéversion-rétroversion du bassin, assis sur un ballon|Bascule du bassin sur ballon|Antéversion-rétroversion assis sur un ballon|Pelvic tilt sur swiss ball","lombaire",5,1,[],0,0],["Rotation lombaire couché|Mobilité douce du bas du dos, dans l'amplitude qui ne fait pas descendre la douleur|Essuie-glace couché|Bascule des genoux couché|Rotation lombaire","lombaire",5,1,[],0,0],["Auto-MWM de cheville en fente à l'élastique|Auto-MWM de cheville en fente, à l'élastique|Mobilisation de cheville en fente avec élastique (auto-MWM)|Mobilisation de cheville en fente avec élastique|MWM de cheville à l'élastique|Auto-MWM de cheville en fente","cheville",5,1,[],0,1],["Rotations articulaires contrôlées de hanche (CARs)|Rotations contrôlées de la hanche|Hip CARs|CARs de hanche","hanche",5,1,[],0,0],["Rotations contrôlées de l'épaule (CARs)|Rotations contrôlées de l'épaule|Shoulder CARs","épaule",5,1,[],0,0],["Rotations contrôlées de la colonne (CARs segmentaires)|CARs segmentaires|Spine CARs","lombaire|thoracique",5,1,[],0,0],["Rotations contrôlées du cou (CARs)|Rotations contrôlées du cou|Neck CARs","cou|cervical",5,1,[],0,0],["Ischio-jambiers isométriques, genou à 90°|Isométrie des ischios genou fléchi à 90°|Isométrique des ischios à 90°|Heel dig à 90°|Isométrie des ischios, talon sur un banc","ischios",3,1,[],0,0],["Sauts croisés unipodaux|Sauts croisés sur une jambe|Sauts croisés sur une jambe (crossover hop)|Sauts en zigzag sur une jambe","mollets|moyen fessier|genou|cheville",7,65,[],0,0],["Position d'accélération contre le mur (wall drill)|Wall drill|Montées de genou au mur|Wall drive|Poussé avant isométrique","psoas|fessiers|hanche|genou",7,1,[248,301],0,0],["Lâcher-rattraper en 90/90 (ball drops)|Ball drops|Lâcher-rattraper d'une balle bras en 90/90","coiffe|épaule",10,0,[],0,0],["Kettlebell arm bar|Kettlebell armbar|Arm bar","coiffe|épaule",6,4,[342],0,0],["Squat puis jambes tendues, mains aux orteils","ischios|adducteurs|lombaire",5,1,[],0,0],["Leg swing d'avant en arrière|Balancés de jambe d'avant en arrière|Leg swings|Leg swing avant-arrière|Balancier de jambe|Balancés de jambe","ischios|psoas|hanche",5,1,[227],0,0],["Balancés de jambe sur le côté|Leg swings latéraux|Lateral leg swings|Balancier latéral de jambe","adducteurs|moyen fessier|hanche",5,1,[],0,0],["Chenille|Marche des mains|Marche en chenille|Walkout","ischios|mollets|abdos|épaule",5,1,[],1,0],["Stabilisation du regard (tête qui tourne, yeux sur une cible)|Stabilisation du regard, tête qui tourne|Gaze stabilization|Exercice VOR","cou|cervical",6,1,[],0,0],["Anti-rotation en appui unipodal, élastique à la main|Anti-rotation sur une jambe, élastique à la main|Anti-rotation sur une jambe, élastique à la taille|Pallof press sur une jambe|Anti-rotation sur une jambe|Anti-rotation unipodale|Pallof unipodal à la taille|Pallof sur un pied","obliques|abdos|moyen fessier|genou|hanche",8,65,[],0,1],["Rotations contrôlées du coude (CARs)|Rotations contrôlées du coude|Elbow CARs","coude-poignet",5,1,[],0,0],["Rotations contrôlées du genou (CARs)|Rotations contrôlées du genou|Knee CARs","genou",5,1,[],0,0],["Grenouille|Frog stretch|Étirement des adducteurs à quatre pattes","adducteurs|hanche",5,1,[],1,0],["Flexion lombaire assis|Flexion lombaire assise|Flexion en position assise (McKenzie)|Flexion assise McKenzie","spinaux|lombaire",5,1,[265],0,0],["Glissement du nerf fémoral, à plat ventre|Glissement du nerf fémoral, couché sur le ventre|Glissement du nerf fémoral, couché sur le côté|Glissements du nerf fémoral|Slider du nerf fémoral|Neurodynamique du nerf fémoral","quadriceps|lombaire|hanche",5,1,[],0,0],["Abduction d'épaule isométrique contre un mur|Isométrique en abduction contre un mur|Isométrique en abduction|Abduction isométrique de l'épaule au mur","deltoïdes|coiffe|épaule",10,65,[],0,0],["Pronosupination à la barre chargée d'un côté|Prono-supination avec un marteau|Prono-supination avec un marteau tenu par le manche|Prono-supination au marteau|Rotation de l'avant-bras au marteau|Pronosupination au marteau","avant-bras|coude-poignet",10,1,[291],0,0],["Étirement du soléaire|Étirement du mollet genou fléchi","soléaire|mollets|cheville",5,1,[],0,0],["Pont à long levier|Pont jambes tendues sur un banc|Long lever bridge","ischios|fessiers",4,1,[],0,0],["Adduction couché sur le côté, jambe du dessous|Adduction couché sur le côté|Adduction de la jambe du dessous","adducteurs|hanche",4,65,[],0,0],["Gainage latéral avec abduction de la jambe du dessus|Star plank|Gainage latéral avec abduction","obliques|moyen fessier|abdos|hanche|lombaire",4,65,[],0,0],["Ballon contre le mur, petits cercles bras tendu|Ballon contre le mur|Stabilisation de l'épaule au ballon contre le mur","coiffe|épaule",6,1,[],0,0],["Extension thoracique sur un ballon|Extension thoracique au rouleau|Foam roller thoracique|Extension thoracique sur rouleau|Extension thoracique au rouleau, mains derrière la tête","thoracique",5,1,[],0,0],["Coup de poing du dentelé, couché (serratus punch)|Serratus punch|Coup de poing du dentelé","dentelé|épaule",9,1,[],0,0],["Laser frontal|Suivi de tracé au laser","cou|cervical",6,0,[],0,0],["Descente excentrique au bord d'une marche|Descente excentrique au bord d'une marche (Alfredson)|Descente excentrique d'Alfredson|Alfredson|Excentrique du mollet sur une marche","mollets|achille|cheville",2,65,[],1,0],["Flexion active en fin de course|Flexion active en fin de course (lift-offs)|Lift-offs du genou|Flexion du genou tenue en fin de course|lift-offs","ischios|genou",3,1,[],0,0],["Flexion de hanche à l'élastique|Montée de genou à l'élastique","psoas|hanche",4,65,[258,271,306],0,1],["Pont avec marche (bridge march)|Bridge march|Pont alterné","fessiers|abdos|hanche|lombaire",4,1,[],0,0],["Rotation interne de hanche assis à l'élastique|Rotation interne de hanche assis, à l'élastique|Rotation interne de hanche à l'élastique|Rotation interne de hanche assis","fessiers|hanche",4,65,[327],0,1],["Bascule du bassin debout|Antéversion-rétroversion debout|Pelvic tilt debout|Bascule du bassin dos au mur","lombaire",5,5,[],0,0],["Squat sur plan incliné (decline squat)|Decline squat|Squat sur planche inclinée","quadriceps|genou",0,1,[],0,0],["Flexion du genou assis, pied qui recule sous la chaise|Flexion du genou assis|Gain de flexion assis","genou",5,1,[],0,0],["Copenhagen levier court|Copenhagen, appui au genou","adducteurs|obliques|hanche",4,65,[240],0,0],["Extension lombaire couchée avec surpression|Extension couchée avec surpression|Extension couchée avec ceinture","spinaux|lombaire",5,0,[],0,0],["Gainage creux|Hollow body|Position creuse|Hollow hold","abdos|lombaire",8,1,[],0,0],["Gainage latéral pieds surélevés","obliques|abdos|moyen fessier|lombaire|hanche",8,65,[],0,0],["Psoas march|Marche du psoas","psoas|abdos|hanche",4,1,[],0,0],["Montée sur pointes avec une balle entre les talons|Montée sur pointes balle entre les talons|Montée sur pointes, balle entre les talons","mollets|pied|cheville",2,1,[],0,0],["Pallof press à genou","obliques|abdos|lombaire",8,1,[],0,1],["Pogos genou fléchi","mollets|soléaire|achille|cheville|genou",7,1,[],0,0],["Flexion dorsale dos au mur|Relevés de pointes dos au mur|Toe raises au mur|Relevés de pointes","releveurs|cheville",2,1,[296],0,0],["Reverse Nordic à l'élastique","quadriceps|genou",0,0,[],0,1],["Fente latérale landmine","quadriceps|fessiers|adducteurs|hanche|genou",1,66,[],0,0],["Enroulement debout|Flexion en avant debout, mains vers les pieds","spinaux|lombaire",5,1,[],0,0],["Glissement du sciatique couché|Mobilisation du nerf sciatique couché","ischios|lombaire|hanche",5,1,[],0,0],["Extension passive chargée|Extension passive du genou avec charge","genou",5,1,[],0,0],["Abduction à la poulie|Abduction de hanche à la poulie","moyen fessier|hanche",4,64,[],0,0],["Adduction de hanche debout à la poulie basse|Adduction à la poulie|Adduction de hanche à la poulie","adducteurs|hanche",4,64,[],0,0],["Kickback à la poulie|Extension de hanche à la poulie|Cable kickback","fessiers|hanche",4,64,[],0,0],["Flexion de hanche debout à la kettlebell|Flexion de hanche à la poulie|Montée de genou à la poulie|Flexion de hanche debout à la poulie basse","psoas|hanche",4,68,[],0,0],["Élévation latérale à la poulie|Élévation latérale au câble","deltoïdes|épaule",9,64,[],0,0],["Lift bas-haut|Diagonale de bas en haut à la poulie","obliques|lombaire",8,0,[],1,0],["RI 90/90 à l'élastique|Rotation interne à 90° d'abduction|Rotation interne en 90/90","coiffe|épaule",10,64,[],0,1],["Étirement du trapèze|Étirement latéral du cou","trapèzes|cou|cervical",5,1,[],0,0],["Inclinaisons latérales actives du cou|Inclinaisons du cou|Inclinaisons cervicales actives","cou|cervical",5,1,[],0,0],["Rotation active du cou|Rotations actives du cou|Rotations du cou|Rotations cervicales actives|Rotations actives de chaque côté|Rotations actives","cou|cervical",5,1,[],0,0],["Étirement transversal, bras en travers de la poitrine|Étirement de l'arrière de l'épaule|Cross-body stretch","coiffe|épaule",5,1,[],0,0],["Wall angels|Glissements des bras au mur","trapèzes|dentelé|thoracique|épaule",5,1,[],0,0],["Cercles de l'omoplate|Cercles d'épaule","trapèzes|épaule",5,1,[],0,0],["Rock back|Rock-back à quatre pattes","fessiers|hanche|lombaire",5,1,[],1,0],["Glissement latéral contre le mur (side glide)|Side glide|Translation latérale du bassin au mur","lombaire",5,1,[],0,0],["Cercles du poignet","avant-bras|coude-poignet",5,1,[],0,0],["Étirement des extenseurs du poignet|Étirement de l'avant-bras","avant-bras|coude-poignet",5,1,[],0,0],["Étirement du quadriceps debout|Étirement de l'avant de la cuisse|Talon-fesse debout","quadriceps|genou|hanche",5,1,[],0,0],["Étirement du tenseur du fascia lata, debout|Étirement du TFL|Étirement de la bandelette ilio-tibiale","moyen fessier|hanche|genou",5,1,[],1,0],["Mobilisation patellaire|Glissements de la rotule","genou",5,1,[],1,0],["Étirement du fascia plantaire, assis|Étirement de la voûte plantaire|Étirement de l'aponévrose plantaire|Étirement du fascia plantaire, assis, orteils tirés vers soi|Étirement du fascia plantaire, poursuivi|Étirement de la plante du pied et des MTP","pied|cheville",5,1,[],0,0],["Massage de la voûte plantaire à la balle|Balle sous le pied","pied|cheville",5,1,[],0,0],["Étirement des fléchisseurs du poignet|Étirement de l'avant-bras, paume en avant","avant-bras|coude-poignet",5,1,[],0,0],["Pronosupination active|Rotation de l'avant-bras|Paume en haut, paume en bas","avant-bras|coude-poignet",5,1,[],0,0],["Contraction des fessiers|Serrer les fesses|Gluteal sets|Hanche : contraction des fessiers","fessiers|hanche",4,1,[],1,0],["Extension du poignet à l'haltère|Extension du poignet avec un haltère|Wrist extension|Extenseurs du poignet à l'haltère|Extension du poignet avec un haltère, lente|Extension du poignet lourde et lente|Extension du poignet lourde","avant-bras|coude-poignet",10,1,[319],0,0],["Préhension, pince serrée|Pince serrée|Pinch grip|Tenue d'un disque en pince","avant-bras|coude-poignet",10,0,[],0,0],["CMJ bipodal|Countermovement jump|Counter movement jump|CMJ bras libres|Saut avec contre-mouvement|CMJ à deux pieds","quadriceps|fessiers|mollets|genou|cheville",7,1,[113],0,0],["Relevé du pied à la tib bar, jambe tendue|Releveur à la tib bar|Tib bar|Tibialis raise|Tib raise","releveurs|cheville",2,0,[],0,0],["Reverse Nordic unipodal, kettlebell en contrepoids|Reverse Nordic sur un genou, kettlebell en contrepoids|Reverse Nordic sur un genou|Reverse Nordic unilatéral|Single-leg reverse Nordic|Reverse Nordic à la kettlebell","quadriceps|genou",0,69,[],0,0],["Pompes pliométriques en dépose|Plyo push-up|Drop push-up|Pompe sautée sur steps","pectoraux|triceps|épaule",9,0,[],0,0],["Saut unipodal avec élan|Saut sur un pied avec élan|Saut type lay-up|Saut d'impulsion sur un pied|Single-leg approach jump","quadriceps|fessiers|mollets|genou|cheville",7,65,[],0,0],["Hip hike|Hip hike sur une marche|Pelvic drop|Élévation du bassin sur une marche","moyen fessier|hanche",4,65,[],0,0],["Poussée latérale isométrique contre le mur|Poussée latérale contre le montant du rack|Lateral iso push|Lateral wall drive","moyen fessier|adducteurs|hanche|genou",7,1,[],0,0],["Ischio-jambiers isométriques, 90/90|Ischio-jambiers 90/90 au Tindeq|Isométrie des ischios 90/90 au Tindeq|Ischios 90/90 au Tindeq|Ischio-jambiers isométriques au Tindeq, 90/90","ischios",3,0,[],1,0],["Soléaire isométrique au Tindeq, assis|Mollet assis isométrique au Tindeq|Soléaire au Tindeq|Mollet isométrique genou fléchi","soléaire|cheville",2,0,[],0,0],["Adducteurs isométriques au Tindeq, long levier|Adduction isométrique au Tindeq|Adduction de hanche isométrique au Tindeq, long levier","adducteurs|hanche",4,0,[],1,0],["Abducteurs isométriques au Tindeq, long levier|Abduction isométrique au Tindeq|Abduction de hanche isométrique au Tindeq, long levier","moyen fessier|hanche",4,0,[],1,0],["Flexion de hanche isométrique au Tindeq, assis|Psoas isométrique au Tindeq|Flexion de hanche au Tindeq","psoas|hanche",4,0,[],0,0],["Rotation externe d'épaule au Tindeq, assis|Rotation externe isométrique au Tindeq|Rotateurs externes de l'épaule au Tindeq|Rotation externe isométrique au Tindeq, assis","coiffe|épaule",10,64,[],0,0],["Rotation interne d'épaule au Tindeq, assis|Rotation interne isométrique au Tindeq|Rotateurs internes de l'épaule au Tindeq|Rotation interne isométrique au Tindeq, assis","coiffe|épaule",10,64,[],0,0],["Cou isométrique, harnais|Force du cou au Tindeq, harnais|Cou au harnais, Tindeq|Isométrie du cou au Tindeq|Cou isométrique au Tindeq, harnais","cou|cervical",8,0,[],1,0],["IMTP|IMTP au Tindeq|Tirage isométrique à mi-cuisse au Tindeq|Isometric mid-thigh pull|Mid-thigh pull isométrique","quadriceps|fessiers|ischios|hanche|genou",3,0,[],0,0],["Belt squat isométrique au Tindeq|Belt squat iso au Tindeq|Squat à la ceinture isométrique au Tindeq","quadriceps|fessiers|genou|hanche",0,0,[],0,0],["Marche quotidienne|Marcher|Marche rapide|Promenade|Marche ou vélo|Marche quotidienne, durée croissante|Marche par courtes périodes, plusieurs fois par jour|Marche, vélo ou course, selon les feux|Marche, vélo ou natation","lombaire|hanche|genou|cheville",11,1,[],0,0],["Glissement du talon assis, à l'élastique|Glissement du talon en position assise|Flexion du genou assis contre élastique|Leg curl assis","ischios|genou",3,1,[72],0,1],["Saut genoux-poitrine|Saut groupé|Saut genoux à la poitrine","psoas|quadriceps|mollets|abdos|genou|cheville|hanche",7,1,[],0,0],["Sauts de haies|Sauts par-dessus des haies basses|Sauts de haies basses|Hurdle hops","quadriceps|fessiers|mollets|genou|cheville",7,0,[],0,0],["Lancer au médecine-ball par-dessus la tête|Lancer de med ball par-dessus la tête|Overhead med ball throw|Lancer au mur au-dessus de la tête","abdos|dorsaux|triceps|épaule|lombaire",9,0,[],0,0],["Rotation externe isométrique à 90/90|Isométrique en rotation externe à 90/90|Isométrique en rotation externe à 90/90, intention maximale|Isométrique RE à 90/90","coiffe|épaule",10,1,[],0,1],["Pallof press overhead|Pallof au-dessus de la tête|Pallof press à la verticale","obliques|abdos|deltoïdes|lombaire",8,1,[],0,0],["Flexion du poignet à l'haltère|Flexion du poignet avec un haltère|Wrist curl|Fléchisseurs du poignet à l'haltère","avant-bras|coude-poignet",10,1,[],0,0],["Cable fly|Écarté debout à la poulie|Pec fly à la poulie","pectoraux|deltoïdes|épaule",9,0,[],0,0],["Développé incliné|Incline dumbbell press|Développé incliné haltères","pectoraux|deltoïdes|triceps|épaule",9,0,[],0,0],["Dips au banc|Bench dips","triceps|pectoraux|épaule|coude-poignet",9,1,[],0,0],["Rowing un bras à l'haltère|Rowing unilatéral|One-arm dumbbell row|Tirage un bras à l'haltère|Rowing à un bras à la poulie basse|Rowing à un bras","dorsaux|trapèzes|biceps|épaule|thoracique",10,69,[487],0,0],["Straight-arm pulldown|Pull-over à la poulie|Tirage bras tendus","dorsaux|triceps|abdos|épaule|thoracique",10,0,[346],0,0],["Curl pupitre|Preacher curl|Curl Larry Scott|Curl au pupitre à la machine","biceps|coude-poignet",10,0,[],0,0],["Hammer curl|Curl prise neutre","biceps|avant-bras|coude-poignet",10,1,[],0,0],["Rotation externe de hanche assis, à l'élastique|Rotation externe de hanche assis|Rotation externe de hanche à l'élastique","fessiers|hanche",4,65,[],0,1],["Dead hang|Suspension passive|Pendu à la barre","avant-bras|dorsaux|épaule|coude-poignet",10,0,[],0,0],["Enroulement du bassin couché|Relevé du bassin couché|Reverse crunch|Crunch inversé","abdos|lombaire",8,1,[],0,0],["Rollout au swiss ball|Swiss ball rollout","abdos|dorsaux|lombaire|épaule",8,1,[],1,0],["Tirage aux sangles|Inverted row aux sangles|TRX row|Rowing aux sangles","dorsaux|trapèzes|biceps|épaule|thoracique",10,0,[],0,0],["TRX push-up|Pompe suspendue","pectoraux|triceps|abdos|dentelé|épaule",9,0,[],0,0],["TRX fallout|Roulé aux sangles|Fallout","abdos|dorsaux|lombaire|épaule",8,0,[],1,0],["TRX knee tuck|Tuck aux sangles|Genoux poitrine suspendu","abdos|psoas|lombaire|hanche",8,0,[],1,0],["TRX hamstring curl|Curl ischios aux sangles","ischios|fessiers",3,0,[],0,0],["Fente suspendue|TRX lunge|Squat bulgare aux sangles","quadriceps|fessiers|genou|hanche",1,64,[],0,0],["TRX Y|Élévation en Y aux sangles","trapèzes|coiffe|épaule|thoracique",10,0,[],0,0],["Sled tiré en marche arrière|Backward sled drag|Sled drag","quadriceps|genou",0,0,[],0,0],["Mollet à la presse, genou tendu|Calf press|Montée sur pointes à la presse","mollets|achille|cheville",2,0,[],0,0],["Kettlebell à l'envers|Bottoms-up kettlebell|Kettlebell fond en haut|Développé à l'envers","coiffe|avant-bras|deltoïdes|épaule|coude-poignet",9,4,[],0,0],["Wall ball shot|Squat et lancer au mur","quadriceps|fessiers|deltoïdes|genou|hanche|épaule",0,0,[],0,0],["Relevé turc|TGU|Get-up à la kettlebell","coiffe|abdos|obliques|fessiers|épaule|hanche|lombaire",8,4,[],0,0],["Pallof en fente|Pallof press split stance","obliques|abdos|lombaire|hanche",8,1,[],0,0],["Sleeper stretch|Étirement du dormeur|Étirement de la capsule postérieure","coiffe|épaule",5,1,[],0,0],["Porté bras tendu au-dessus de la tête|Overhead carry|Waiter carry|Marche bras tendu en haut","coiffe|deltoïdes|abdos|obliques|épaule|lombaire",8,4,[],0,0],["Pull-over à la kettlebell, couché|Pull-over couché|Pullover à la kettlebell","dorsaux|pectoraux|triceps|épaule|thoracique",10,5,[],0,0],["Planche latérale sur les genoux|Side plank sur les genoux","obliques|abdos|moyen fessier|lombaire|hanche",8,65,[],0,0],["Bear hold|Ours statique|Quadrupédie genoux décollés","abdos|deltoïdes|quadriceps|lombaire|épaule",8,1,[349],0,0],["Bear crawl|Marche à quatre pattes genoux décollés","abdos|deltoïdes|quadriceps|lombaire|épaule|hanche",8,1,[],0,0],["Kettlebell deadlift|Deadlift à la kettlebell","fessiers|ischios|spinaux|hanche|lombaire",3,5,[],0,0],["Sumo squat|Squat jambes écartées|Goblet squat sumo","adducteurs|fessiers|quadriceps|hanche|genou",0,5,[],0,0],["Skater squat|Squat unipodal genou arrière","quadriceps|fessiers|genou|hanche",1,65,[],0,0],["Short arc quad|Extension du genou en arc court|Quadriceps sur rouleau","quadriceps|genou",0,1,[],0,0],["Snap down|Réception en position athlétique","quadriceps|fessiers|genou|hanche|cheville",7,1,[],0,0],["Skipping A|A-skip|Skip A|Montée de genoux sautillée","psoas|mollets|hanche|cheville",7,1,[],0,0],["World's greatest stretch|Fente et rotation thoracique","psoas|adducteurs|ischios|hanche|thoracique",5,1,[],1,0],["Pigeon|Posture du pigeon|Étirement du piriforme en pigeon","fessiers|hanche",5,1,[],1,0],["Extension cervicale en quadrupédie|Extenseurs profonds du cou à quatre pattes","cou|cervical",8,1,[],0,0],["Tirage à un bras à la poulie, en fente|Tirage un bras à la poulie, en fente|Tirage unilatéral à la poulie en fente|Rowing un bras à la poulie","dorsaux|obliques|biceps|épaule|lombaire",10,64,[],0,0],["Rétro-course|Course à reculons|Backward running","quadriceps|mollets|genou",7,1,[],1,0],["Montée sur pointes genou fléchi, debout|Mollet genou fléchi debout|Soléaire debout|Montée sur pointes genoux pliés","soléaire|mollets|achille|cheville",2,1,[],0,0],["Planche sur swiss ball|Gainage sur ballon","abdos|lombaire",8,1,[],0,0],["Rotation externe à la poulie|RE à la poulie","coiffe|épaule",10,64,[],0,0],["Rotation interne à la poulie|RI à la poulie","coiffe|pectoraux|épaule",10,64,[],0,0],["Squat sur une jambe aux sangles|Pistol assisté aux sangles|TRX pistol","quadriceps|fessiers|genou|hanche",1,64,[],0,0],["Fente arrière et montée de genou|Reverse lunge to knee drive","quadriceps|fessiers|psoas|genou|hanche",1,65,[485],0,0],["Shin box au genou dressé|Shin box get-up","fessiers|adducteurs|hanche",5,1,[],0,0],["Gainage ventral, genou au coude|Planche, genou au coude|Spiderman plank|Planche avec genou au coude|Gainage genou au coude","abdos|obliques|psoas|lombaire|hanche",8,1,[],0,0],["Slam en rotation|Slam ball rotatif|Slam rotatif|Rotational slam|Side slam|Slam latéral","obliques|abdos|lombaire|thoracique|épaule",8,0,[],0,0],["Bascule arrière à quatre pattes, jambe tendue sur le côté|Adductor rock|Adductor rock-back|Rock back des adducteurs|Bascule des adducteurs à quatre pattes|Adducteurs en quadrupédie, jambe tendue sur le côté|Étirement des adducteurs à quatre pattes, jambe tendue","adducteurs|hanche",5,1,[],1,0],["Squat cosaque|Fente cosaque|Squat cosaque alterné","adducteurs|quadriceps|hanche|genou|cheville",5,5,[],0,0],["Fentes marchées aux haltères|Walking lunge|Fente marchée|Fente avant marchée|Fente marchée lestée","quadriceps|fessiers|genou|hanche",1,0,[],0,0],["Hack squat à la machine|Squat à la machine hack|Hack squat machine|Squat guidé incliné","quadriceps|fessiers|genou|hanche",0,0,[],1,0],["Squat sur box|Squat sur boîte|Box squat à la barre|Squat assis sur la box","quadriceps|fessiers|spinaux|genou|hanche",0,0,[],0,0],["Rowing barre|Bent-over row|Rowing à la barre|Tirage buste penché|Barbell row","dorsaux|trapèzes|biceps|spinaux|épaule|thoracique|lombaire",10,0,[],0,0],["Rowing sur banc incliné|Chest-supported row|Rowing haltères poitrine appuyée|Rowing incliné aux haltères|Seal row incliné","dorsaux|trapèzes|biceps|épaule|thoracique",10,0,[],0,0],["Rowing inversé|Inverted row|Tirage australien|Traction horizontale|Rowing australien","dorsaux|trapèzes|biceps|épaule|thoracique",10,0,[],0,0],["Développé debout à la barre|Développé militaire à la barre|Overhead press|Military press|Strict press","deltoïdes|triceps|épaule",9,0,[],0,0],["Dips aux barres parallèles|Dips aux barres|Dips barres parallèles|Répulsions aux barres parallèles|Parallel bar dips|Dips lestés","triceps|pectoraux|deltoïdes|épaule|coude-poignet",9,0,[],0,0],["Abduction de hanche à la machine, assis|Abduction à la machine|Machine à abducteurs|Abducteurs à la machine|Hip abduction machine|Abduction assise à la machine","moyen fessier|fessiers|hanche",4,0,[],0,0],["Adduction de hanche à la machine, assis|Adduction à la machine|Machine à adducteurs|Adducteurs à la machine|Hip adduction machine|Adduction assise à la machine","adducteurs|hanche",4,0,[],0,0],["Rameur d'intérieur|Ergomètre|Aviron indoor|Rowing machine|Cardio rameur","quadriceps|fessiers|dorsaux|genou|hanche|lombaire",11,0,[],0,0],["SkiErg|Ski ergomètre|Ergomètre de ski|Cardio ski-erg","dorsaux|triceps|abdos|épaule|lombaire|hanche",11,0,[],0,0],["Corde ondulatoire|Cordes ondulatoires|Battle ropes|Corde de combat|Vagues à la corde","deltoïdes|abdos|avant-bras|épaule|lombaire",11,0,[],1,0],["Tirage horizontal assis à la poulie, prise serrée|Rowing assis à la poulie|Seated cable row|Tirage horizontal à la poulie basse|Tirage assis prise serrée|Rowing poulie basse|Tirage assis à un bras","dorsaux|trapèzes|biceps|épaule|thoracique",10,0,[],0,0],["Pistol squat|Squat pistol|Squat unipodal complet","quadriceps|fessiers|genou|hanche",1,69,[],0,0],["Pallof press tall kneeling|Pallof press à deux genoux","obliques|abdos|lombaire",8,1,[],0,1],["Sprint en côte court|Côte 10 s","fessiers|mollets|genou|cheville|hanche",7,0,[],0,0],["Pompe genoux au sol|Push-up sur les genoux","pectoraux|triceps|abdos|épaule",9,1,[],0,0],["Heel-elevated squat|Squat talons sur cale","quadriceps|fessiers|adducteurs|genou|hanche",0,1,[],0,0],["Step-up knee drive|Montée sur box avec genou haut","quadriceps|fessiers|genou|hanche",1,65,[],0,0],["Fente avant pied avant surélevé|Deficit forward lunge","quadriceps|fessiers|genou|hanche",1,65,[],0,0],["Fente arrière pied avant surélevé|Deficit reverse lunge","quadriceps|fessiers|genou|hanche",1,65,[],0,0],["Leg press pieds hauts|Presse pieds en haut du plateau","quadriceps|fessiers|genou|hanche",0,0,[],1,0],["Psoas march debout|Psoas march debout à l'élastique","psoas|abdos|hanche",4,1,[],0,1],["Flexion de hanche isométrique en fin de course|Flexion de hanche tenue genou haut|End range hip flexion iso","psoas|hanche",4,65,[],0,0],["Pied court|Voûte active|Exercice du pied court|Renforcement des muscles intrinsèques du pied","pied|cheville",2,65,[],1,0],["SEBT en exercice|Star excursion au sol, huit directions|Star excursion balance","quadriceps|fessiers|pied|cheville|genou",6,65,[],0,0],["Sauts unipodaux d'avant en arrière sur une ligne|Sauts en ligne d'avant en arrière, un pied|Forward-backward line hop","mollets|moyen fessier|genou|cheville",7,65,[],0,0],["Sauts unipodaux en carré|Sauts en carré, un pied|Four square hop","mollets|moyen fessier|genou|cheville",7,65,[],1,0],["Side plank with rotation|Gainage latéral, le bras passe dessous","abdos|obliques|moyen fessier|lombaire",8,65,[],0,0],["Extension lombaire unipodale au banc à 45°|Hyperextension unipodale|Extension lombaire sur une jambe au banc à 45°","spinaux|lombaire",3,96,[],0,0],["Rotation du buste assis au bâton|Seated thoracic rotation","thoracique",5,1,[],0,0],["Inclinaison thoracique assis|Inclinaison thoracique assise|Inclinaison latérale du buste assis|Seated side bend","thoracique",5,1,[],0,0],["Prière à quatre pattes, mains sur un ballon|Prayer stretch au ballon|Étirement en prière, mains sur le ballon","dorsaux|épaule|thoracique",5,1,[],0,0],["Rotation du buste debout à l'élastique|Band thoracic rotation","obliques|abdos|lombaire",8,1,[],0,0],["Développé militaire assis à la barre|Seated barbell press","deltoïdes|triceps|épaule",9,0,[],0,0],["Neurodynamique radiale|Glissement neural radial","avant-bras|coude-poignet|cervical",5,1,[],0,0],["Farmer carry à pince|Pinch grip carry","abdos|obliques|avant-bras|trapèzes|coude-poignet|lombaire",8,0,[],0,0],["Lateral pogo|Pogos latéraux","mollets|achille|cheville|genou",7,1,[],0,0],["Forward-backward pogo|Pogos d'avant en arrière","mollets|achille|cheville|genou",7,1,[],0,0],["Drop landing unipodal|Réception unipodale depuis une box|Dépose-saut sur une jambe","quadriceps|fessiers|genou",7,65,[],0,0],["Drop jump unipodal|Drop jump sur une jambe","mollets|achille|quadriceps|genou|cheville",7,64,[],0,0],["Saut unipodal avec quart de tour|Single-leg 90° rotational hop|Saut sur une jambe avec quart de tour","quadriceps|fessiers|mollets|genou|cheville",7,65,[],0,0],["Rotational jump 90°|Saut avec quart de tour|Rotational jump 90","quadriceps|fessiers|mollets|genou|cheville",7,1,[],0,0],["Rotational jump 180°|Saut avec demi-tour|Rotational jump 180","quadriceps|fessiers|mollets|genou|cheville",7,1,[],0,0],["Drop jump enchaîné d'un broad jump|Drop jump puis saut en longueur|Drop jump suivi d'un saut horizontal","mollets|achille|quadriceps|genou|cheville",7,0,[],0,0],["Skip B|Gamme B","psoas|mollets|hanche|cheville",7,1,[],0,0],["Butt kicks|Talons fesses","psoas|mollets|hanche|cheville",7,1,[],0,0],["Accélération départ arrêté|Accélération sur 10 m|Départ arrêté","ischios|fessiers|mollets|genou|cheville",7,0,[],0,0],["Hurdle hops unipodaux|Sauts de haies sur une jambe","quadriceps|fessiers|mollets|genou|cheville",7,64,[],0,0],["6 m timed hop|Hop chronométré sur 6 m","quadriceps|fessiers|mollets|genou|cheville",7,65,[],0,0],["Lateral hop test|Saut latéral unipodal pour la distance","mollets|moyen fessier|cheville|genou",7,65,[],0,0],["Saut avec élan, appel deux pieds|Approach jump deux pieds","quadriceps|fessiers|mollets|genou|cheville",7,1,[],0,0],["Seated box jump|Box jump assis|Saut sur box depuis assis","quadriceps|fessiers|mollets|genou|cheville",7,0,[],0,0],["Saut depuis les genoux|Kneeling jump to squat","quadriceps|fessiers|mollets|genou|cheville",7,1,[],0,0],["Saut en fente sans changer de jambe","quadriceps|fessiers|genou|hanche",7,65,[],0,0],["Sauts en longueur enchaînés|Consecutive broad jumps","fessiers|quadriceps|mollets|genou|hanche",7,1,[],0,0],["Box jump unipodal|Saut sur box sur une jambe","quadriceps|fessiers|mollets|genou|cheville",7,64,[],0,0],["Rotation externe en 90/90, couché sur le ventre|Rotation externe couché sur le ventre, bras à 90°|Prone 90/90 external rotation","coiffe|épaule",10,65,[],0,0],["Saut latéral par-dessus une haie|Sauts latéraux de haie","quadriceps|fessiers|mollets|genou|cheville",7,0,[],0,0],["Rotation thoracique genou au sol, une main au sol","psoas|adducteurs|ischios|hanche|thoracique",5,1,[],0,0],["Neurodynamique ulnaire|Glissement neural ulnaire","avant-bras|coude-poignet|cervical",5,1,[],0,0],["Flexion latérale couché sur le côté au banc|Side bend au banc|Inclinaison latérale au GHD","spinaux|lombaire",3,80,[],1,0],["Crossover step-up|Montée croisée sur une marche","quadriceps|fessiers|moyen fessier|genou|hanche",1,65,[],0,0],["Triple hop test|Triple saut unipodal|Triple saut sur une jambe","quadriceps|fessiers|mollets|genou|cheville",7,65,[],0,0],["Extension thoracique à genoux, mains sur le banc|Bench T-spine extension","dorsaux|épaule|thoracique",5,1,[],0,0],["Développé assis à la machine|Chest press|Développé pectoraux à la machine|Presse pectoraux assis|Développé pectoraux assis","pectoraux|triceps|deltoïdes|épaule",9,0,[],0,0],["Butterfly à la machine|Pec deck|Écarté à la machine|Pec fly à la machine|Écarté","pectoraux|deltoïdes|épaule",9,0,[],0,0],["Reverse fly à la machine|Reverse pec deck|Écarté inversé à la machine","deltoïdes|trapèzes|épaule",10,0,[],0,0],["Étirement du triceps, coude derrière la tête|Étirement de l'arrière du bras","triceps|épaule",5,1,[],0,0],["Étirement debout, bras au-dessus de la tête|Étirement des grands dorsaux debout|Étirement bras tendus au-dessus de la tête|Grandir les bras au-dessus de la tête","dorsaux|épaule|thoracique",5,1,[],0,0],["Étirement latéral debout|Étirement du flanc debout|Inclinaison latérale du tronc, debout","obliques|dorsaux|thoracique|lombaire",5,1,[],0,0],["Torsion assise|Torsion assise jambe croisée|Étirement en torsion assis|Rotation du tronc assis au sol, jambe croisée","fessiers|obliques|hanche|lombaire|thoracique",5,1,[],0,0],["Kettlebell clean|Clean à la kettlebell|Épaulé à un bras à la kettlebell|Clean à un bras","fessiers|ischios|spinaux|hanche",3,68,[],1,0],["Kettlebell snatch|Snatch à la kettlebell|Arraché à un bras à la kettlebell|Snatch à un bras","fessiers|ischios|deltoïdes|hanche",3,68,[],1,0],["Kettlebell press|Développé à un bras à la kettlebell|Développé militaire à un bras|Développé à un bras","deltoïdes|triceps|obliques|épaule|coude-poignet",9,68,[],0,0],["Floor press à la kettlebell|Floor press à un bras|Développé couché au sol à la kettlebell|Développé au sol à un bras","pectoraux|triceps|épaule|coude-poignet",9,68,[],0,0],["Gorilla row|Rowing gorille|Tirage à un bras penché, deux kettlebells","dorsaux|trapèzes|épaule|thoracique",10,68,[],0,0],["Renegade row à la kettlebell|Renegade row|Rowing en planche|Tirage en planche sur kettlebells","abdos|obliques|dorsaux|épaule",8,68,[],0,0],["RDL au kBox|Soulevé de terre jambes tendues au kBox|RDL kBox","ischios|fessiers|spinaux|hanche",3,8,[],0,2],["Fente au kBox|Split squat kBox|Fente tenue au kBox","quadriceps|fessiers|genou|hanche",1,72,[],0,2],["Montée sur pointes au kBox|Calf raise au kBox","mollets|achille|cheville",2,8,[],0,2],["Dribble au mur, bras à 90/90|Dribbles à la balle lestée contre le mur|Wall dribble 90/90","coiffe|épaule",10,64,[],1,0],["Lancer à un bras contre le mur à 90/90|Lancer à un bras à 90/90|Lancer de balle lestée contre le mur, 90/90|Plyo ball throw 90/90","coiffe|épaule",10,64,[],1,0],["Glissements des tendons des doigts|Poing fermé puis doigts tendus|Ouverture et fermeture des doigts|Flexion et extension actives du doigt, dans l'orthèse|Tendon gliding|Ouverture et fermeture des doigts (glissements tendineux)","avant-bras|coude-poignet",5,1,[],1,0],["Serrer une serviette roulée|Serrer une serviette|Préhension de la serviette roulée|Serrage de la main sur une serviette","avant-bras|coude-poignet",10,1,[],0,0],["Ouverture allongé|Ouverture du livre|Rotation thoracique couché sur le côté|Ouverture thoracique couché sur le côté","dorsaux|obliques|thoracique",5,1,[],0,0],["Auto-grandissement axial|Se grandir|Grandissement axial|Élongation axiale active","cou|spinaux|cervical",8,1,[],1,0],["Étirement sous-occipital|Flexion haute du cou|Étirement de la base du crâne|Assouplissement des sous-occipitaux","cou|cervical",5,1,[],0,0],["Isométrie cervicale en flexion|Isométrie cervicale en extension|Isométrie cervicale contre la main|Isométriques du cou à la main","cou|cervical",8,1,[],0,0],["Isométrie du biceps|Isométrie du biceps, coude à 90°|Flexion du coude isométrique|Isométrie long biceps","biceps|coude-poignet",10,65,[],1,0],["Traction de hanche|Auto-traction de hanche|Décompression de hanche à la sangle","fessiers|ischios",5,65,[],0,0],["CARs thoraciques|Cars thoracique|CARs de la colonne thoracique, assis|Thoracic CARs","dorsaux|obliques|thoracique",5,1,[],0,0],["Cercles du bassin|CARs du bassin|CARs lombaires debout|Lumbar CARs","spinaux|abdos|lombaire",5,1,[],0,0],["CARs du doigt|Finger CARs|Cercles des doigts","avant-bras|coude-poignet",5,1,[],1,0],["Lift-off de l'ischio, jambe tendue|Lift-off jambe tendue, assis|Décollement de la jambe tendue, assis|Seated leg lift-off","psoas|quadriceps|ischios|hanche",5,65,[],0,0],["Lift-off du bras en élévation, à plat ventre|Lift-off du bras à plat ventre|Décollement du bras en élévation, couché sur le ventre|Prone arm lift-off","deltoïdes|trapèzes|épaule",5,65,[],0,0],["Lift-off de la hanche en rotation interne, en 90/90|Lift-off de la hanche en rotation interne|90/90 avec décollement du pied (lift-offs)|90/90, décollement du pied arrière|Hip IR lift-off","fessiers|moyen fessier|hanche",5,65,[],0,0],["Nageur|Prone swimmer|Nageur couché sur le ventre","deltoïdes|coiffe|trapèzes|épaule|thoracique",5,1,[],0,0],["Squat goblet tenu en bas|Squat profond|Accroupi tenu|Deep squat hold|Squat profond tenu, coudes aux genoux","adducteurs|fessiers|mollets|cheville|hanche|genou",5,5,[],0,0],["Hinge du genou|Knee hinge|Charnière du genou, à genoux|Hinges","quadriceps|genou",5,1,[],1,0],["Bear sit|Assis en ours, genoux écartés","adducteurs|fessiers|hanche",5,1,[],1,0],["Chemin en isométrie, du papillon au 90/90|Du papillon au 90/90|Chemin du papillon au 90/90|Butterfly to 90/90","adducteurs|fessiers|hanche",5,1,[],0,0],["Isométrie de hanche, 5 exercices statiques (abduction et adduction comprises)|Isométrie de hanche, 5 exercices statiques|Isométries de hanche|Isométrie de hanche|Isométrie de hanche couché","adducteurs|moyen fessier|fessiers|psoas|hanche",4,1,[],1,0],["Gainage abdominal croisé|Crunch isométrique croisé|Gainage croisé, main contre le genou opposé","abdos|obliques|lombaire",8,65,[],0,0],["Push élastique|Développé à l'élastique|Chest press à l'élastique|Poussée horizontale à l'élastique","pectoraux|triceps|deltoïdes|épaule",9,1,[],1,1],["Saut à la corde|Jump rope|Sauts à la corde","mollets|achille|cheville|genou",7,1,[],0,0],["Pieds raides|Course sur l'avant du pied","mollets|achille|cheville",7,1,[],0,0],["Bonds bas alternés|Foulées bondissantes basses|Low bounding","fessiers|ischios|mollets|cheville|hanche",7,0,[],0,0],["Cloche-pied délesté|Hop délesté sur une marche|Repeated hops délestés","mollets|achille|cheville|genou",7,65,[],0,0],["Pogo chargé|Pogo avec haltères|Weighted pogo","mollets|achille|cheville|genou",7,1,[],0,0],["Rotation externe pendante, à genoux au banc|Pendant rotation|Rotation latérale pendante|RE pendante|Rotation externe à genoux, bras sur un bloc","coiffe|épaule",10,65,[],0,0],["Fente à la landmine|Fente arrière landmine|Landmine reverse lunge|Reverse lunge à la landmine","quadriceps|fessiers|genou|hanche",1,66,[],0,0],["Fente arrière et montée de genou à la landmine|Fente arrière landmine avec montée de genou|Landmine reverse lunge to knee drive","quadriceps|fessiers|psoas|genou|hanche",1,66,[],0,0],["RDL unipodal à la landmine|RDL sur une jambe à la landmine|Landmine single-leg RDL|Single-leg RDL à la landmine","ischios|fessiers|hanche",3,66,[],0,0],["Rowing à une main à la landmine|Rowing Meadows|Meadows row|Landmine row|Rowing landmine à un bras|Tirage à un bras à la landmine","dorsaux|trapèzes|biceps|épaule|thoracique",10,66,[],0,0],["Développé à une main en fente à la landmine|Développé debout à la landmine|Développé landmine debout|Standing landmine press|Split-stance landmine press","deltoïdes|triceps|dentelé|épaule",9,66,[489],0,0],["Lancer de poing à la landmine|Lancer de poing|Développé en rotation à la landmine|Landmine punch|Rotational landmine press|Punch à la landmine|Développé rotatif","deltoïdes|obliques|triceps|épaule|lombaire|hanche",9,66,[],0,0],["Anti-rotation à la landmine|Landmine anti-rotation|Anti-rotation isométrique à la landmine|Anti-rotation landmine|Landmine anti-rotation hold","obliques|abdos|lombaire|hanche",8,2,[],0,0],["Thruster landmine|Landmine thruster|Squat développé à la landmine|Landmine squat to press","quadriceps|fessiers|deltoïdes|genou|hanche|épaule",0,2,[],1,0],["Squat sauté à la landmine|Squat jump landmine|Landmine squat jump|Landmine jump squat","quadriceps|fessiers|mollets|genou|hanche",7,2,[],0,0],["Montée sur marche à la landmine|Montée de marche à la landmine|Step-up landmine|Landmine step-up","quadriceps|fessiers|genou|hanche",1,66,[],0,0]],"S":{"abdos":["abdos"],"abdo":["abdos"],"abdominaux":["abdos"],"abdominal":["abdos"],"sangle abdominale":["abdos"],"ventre":["abdos"],"core":["abdos"],"transverse":["abdos"],"grand droit":["abdos"],"obliques":["obliques"],"oblique":["obliques"],"anti-rotation":["obliques"],"rotation du tronc":["obliques"],"spinaux":["spinaux"],"lombaires":["spinaux"],"erecteurs":["spinaux"],"extenseurs du dos":["spinaux"],"paravertebraux":["spinaux"],"fessiers":["fessiers"],"fessier":["fessiers"],"fesses":["fessiers"],"fesse":["fessiers"],"grand fessier":["fessiers"],"glutes":["fessiers"],"moyen fessier":["moyen fessier"],"abducteurs":["moyen fessier"],"abducteur":["moyen fessier"],"adducteurs":["adducteurs"],"adducteur":["adducteurs"],"aine":["adducteurs"],"psoas":["psoas"],"flechisseurs de hanche":["psoas"],"iliopsoas":["psoas"],"flexion de hanche":["psoas"],"quadriceps":["quadriceps"],"quadri":["quadriceps"],"quads":["quadriceps"],"avant de la cuisse":["quadriceps"],"ischios":["ischios"],"ischio":["ischios"],"ischio-jambiers":["ischios"],"hamstring":["ischios"],"hamstrings":["ischios"],"arriere de la cuisse":["ischios"],"mollets":["mollets"],"mollet":["mollets"],"triceps sural":["mollets"],"gastrocnemiens":["mollets"],"jumeaux":["mollets"],"soleaire":["soléaire"],"achille":["achille"],"tendon d'achille":["achille"],"releveurs":["releveurs"],"tibial anterieur":["releveurs"],"jambier":["releveurs"],"dorsiflexion":["releveurs"],"fibulaires":["fibulaires"],"peroniers":["fibulaires"],"eversion":["fibulaires"],"pied":["pied"],"pieds":["pied"],"voute plantaire":["pied"],"voute":["pied"],"orteils":["pied"],"plantaire":["pied"],"fascia plantaire":["pied"],"coiffe":["coiffe"],"coiffe des rotateurs":["coiffe"],"rotateurs":["coiffe"],"sus-epineux":["coiffe"],"infra-epineux":["coiffe"],"sous-scapulaire":["coiffe"],"deltoides":["deltoïdes"],"deltoide":["deltoïdes"],"deltos":["deltoïdes"],"dentele":["dentelé"],"serratus":["dentelé"],"trapezes":["trapèzes"],"trapeze":["trapèzes"],"rhomboides":["trapèzes"],"omoplates":["trapèzes"],"omoplate":["trapèzes"],"scapula":["trapèzes"],"haut du dos":["trapèzes"],"dorsaux":["dorsaux"],"grand dorsal":["dorsaux"],"dorsal":["dorsaux"],"lats":["dorsaux"],"pectoraux":["pectoraux"],"pecs":["pectoraux"],"pectoral":["pectoraux"],"poitrine":["pectoraux"],"triceps":["triceps"],"biceps":["biceps"],"avant-bras":["avant-bras"],"epicondyliens":["avant-bras"],"epitrochleens":["avant-bras"],"extenseurs du poignet":["avant-bras"],"flechisseurs du poignet":["avant-bras"],"prehension":["avant-bras"],"grip":["avant-bras"],"prise":["avant-bras"],"main":["avant-bras"],"cou":["cou","cervical"],"nuque":["cou","cervical"],"flechisseurs du cou":["cou"],"cervicaux":["cou"],"plancher pelvien":["plancher pelvien"],"perinee":["plancher pelvien"],"pelvien":["plancher pelvien"],"genou":["genou"],"genoux":["genou"],"rotule":["genou"],"cheville":["cheville"],"chevilles":["cheville"],"hanche":["hanche"],"hanches":["hanche"],"bassin":["hanche"],"epaule":["épaule"],"epaules":["épaule"],"coude-poignet":["coude-poignet"],"coude":["coude-poignet"],"coudes":["coude-poignet"],"poignet":["coude-poignet"],"poignets":["coude-poignet"],"lombaire":["lombaire"],"dos":["lombaire","thoracique"],"bas du dos":["lombaire"],"lombes":["lombaire"],"rachis":["lombaire"],"thoracique":["thoracique"],"thorax":["thoracique"],"cervical":["cervical"],"cervicales":["cervical"]}};
/* L352CE : fin de la table */
var l352ceOn = function () { try { return localStorage.getItem('kine-avant-352ce') !== '1' && typeof L352CE === 'object' && L352CE && L352CE.E && L352CE.E.length === L35TS_NOMS.length; } catch (z) { return false; } };
var L352CE_XR = 'kine-l352ce-xr', L352CE_MAXA = 20;
var L352CE_VIDES = ['de', 'du', 'des', 'la', 'le', 'les', 'a', 'au', 'aux', 'sur', 'en', 'avec', 'un', 'une', 'd', 'l', 'vers', 'puis', 'par', 'pour', 'qui', 'se', 'son', 'sa', 'sans', 'dans', 'et'];
var l352cePl = function (s) { return l27bPlat(s).replace(/[’']/g, ' ').replace(/[^a-z0-9°/ ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
var l352ceMots = function (s) { return l352cePl(s).split(' ').filter(Boolean); };
/* l'index : un exercice par numéro de la bibliothèque ; les retirés n'y sont pas ; « hors » : réuni ou devenu variante (lot BIB), proposé seulement sous son exercice */
var L352CE_IX = null;
function l352ceIx() { if (L352CE_IX) return L352CE_IX; var T = L352CE, I = [], par = {};
  T.E.forEach(function (x, i) { x[4].forEach(function (j) { (par[j] = par[j] || []).push(i); }); });
  T.E.forEach(function (x, i) { if (x[5]) return; var nom = L35TS_NOMS[i]; if (!nom) return;
    var tg = T.T.filter(function (t, k) { return x[3] & (1 << k); }), mus = x[1] ? x[1].split('|') : [];
    I[i] = {i: i, nom: nom, hors: L35TQ_HORS.indexOf(nom) >= 0, w: l352ceMots(nom), wa: l352ceMots(x[0].replace(/\|/g, ' ')), wc: l352ceMots([T.G[x[2]] || ''].concat(tg).join(' ')), mus: mus, g: x[2], t: x[3],
      v: x[4].filter(function (j) { return !T.E[j][5] && L35TS_NOMS[j]; }), par: (par[i] || []).filter(function (j) { return !T.E[j][5] && L35TQ_HORS.indexOf(L35TS_NOMS[j]) < 0; }) };
    I[i].ini = I[i].w.filter(function (w) { return L352CE_VIDES.indexOf(w) < 0; }).map(function (w) { return w[0]; }).join(''); });
  L352CE_IX = I; return I; }
/* un morceau tapé contre les mots de muscle et de région (RECH_SYN de l'appli) : les clés des mots qui commencent par lui (trois lettres au moins) */
function l352ceMus(t) { if (t.length < 3) return []; var S = L352CE.S, out = []; Object.keys(S).forEach(function (w) { if (l352cePl(w).indexOf(t) === 0) S[w].forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); }); return out; }
function l352ceScore(x, ts, mus) { var s = 0;
  for (var k = 0; k < ts.length; k++) { var t = ts[k], b = 0, deb = function (l) { return l.some(function (w) { return w.indexOf(t) === 0; }); };
    if (deb(x.w)) b = x.w[0].indexOf(t) === 0 ? 100 : 80;
    else if (deb(x.wa)) b = 50;
    else if (mus[k].length && x.mus.some(function (m) { return mus[k].indexOf(m) >= 0; })) b = 40;
    else if (t.length >= 2 && t.length <= 4 && x.ini.length >= 2 && x.ini.indexOf(t) === 0) b = 40;
    else if (deb(x.wc)) b = 30;
    if (!b) return 0; s += b; }
  return s / ts.length + (x.w.join(' ') === ts.join(' ') ? 50 : 0); }
/* le rang d'un exercice : son dossier d'abord (les trois listes du Mac), puis le classement du cabinet ; à résultat égal seulement */
function l352ceRang(e) { var o = e.o, r = {}, n = 0, aj = function (x) { if (typeof x === 'number' && r[x] == null) r[x] = n++; };
  (o.xt || []).concat(o.xp || [], o.xd || []).forEach(aj); n = 1000; l352ceXr().forEach(aj); return r; }
function l352ceXr() { try { var l = JSON.parse(localStorage.getItem(L352CE_XR) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return Number.isInteger(x) && x >= 0 && x < L35TS_NOMS.length; }) : []; } catch (z) { return []; } }
var l352ceLev1 = function (a, b) { if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
var L352CE_VOC = null;
function l352ceVoc() { if (!L352CE_VOC) { var v = {}; l352ceIx().forEach(function (x) { if (x) x.w.concat(x.wa).forEach(function (w) { if (w.length >= 4) v[w] = 1; }); }); L352CE_VOC = Object.keys(v); } return L352CE_VOC; }
/* chercher : les exercices trouvés, regroupés (une ligne par exercice, ses variantes trouvées dessous) ; corr : le mot corrigé, s'il a fallu */
function l352ceCherche(e, q, corr0) { var ts = l352ceMots(q).filter(function (t) { return L352CE_VIDES.indexOf(t) < 0; }); if (!ts.length) return {L: [], corr: ''};
  var mus = ts.map(l352ceMus), rg = l352ceRang(e), I = l352ceIx(), hits = [];
  I.forEach(function (x) { if (!x) return; var s = l352ceScore(x, ts, mus); if (s > 0) hits.push({x: x, s: s}); });
  hits.sort(function (a, b) { var ra = rg[a.x.i] != null ? rg[a.x.i] : 9999, rb = rg[b.x.i] != null ? rg[b.x.i] : 9999; return b.s - a.s || ra - rb || a.x.i - b.x.i; });
  var G = [], vu = {};
  hits.forEach(function (h) { var x = h.x;
    if (!x.hors || !x.par.length) { if (!vu[x.i]) { vu[x.i] = {x: x, vs: [], direct: true}; G.push(vu[x.i]); } else vu[x.i].direct = true; return; }
    x.par.forEach(function (p) { var o = vu[p]; if (!o) { o = vu[p] = {x: I[p], vs: [], direct: false}; G.push(o); } if (o.vs.indexOf(x.i) < 0) o.vs.push(x.i); }); });
  G = G.filter(function (o) { return o.x; });
  if (!G.length && !corr0) { var voc = l352ceVoc(), t2 = ts.map(function (t) { if (t.length < 5) return t; var m = null; voc.some(function (w) { if (l352ceLev1(t, w.slice(0, t.length)) || l352ceLev1(t, w.slice(0, t.length + 1)) || l352ceLev1(t, w.slice(0, t.length - 1))) { m = w; return true; } return false; }); return m || t; });
    if (t2.join(' ') !== ts.join(' ')) { var r = l352ceCherche(e, t2.join(' '), 1); if (r.L.length) return {L: r.L, corr: t2.join(' ')}; } }
  return {L: G, corr: ''}; }
/* les surlignages : le début de chaque mot qui commence par un morceau tapé */
function l352ceHi(nom, q) { var ts = l352ceMots(q); if (!ts.length) return esc(nom);
  return nom.split(/(\s+)/).map(function (w) { var p = l352cePl(w), t = ts.filter(function (t) { return p && p.indexOf(t) === 0; }).sort(function (a, b) { return b.length - a.length; })[0]; if (!t) return esc(w);
    var k = 0, c = 0; while (k < w.length && c < t.length) { c += l352cePl(w[k]).length || (/[’'\-]/.test(w[k]) ? 0 : 1); k++; } return '<mark>' + esc(w.slice(0, k)) + '</mark>' + esc(w.slice(k)); }).join(''); }
var l352ceImg = function (nom) { return l35p3Vign(nom) || '<span class="l352ce-v0" aria-hidden="true"></span>'; };
/* ce qui est dans la séance : la liste du Mac et les ajoutés ; « a » : le rang dans s.xa d'un ajouté (retirable) */
function l352ceDans(e, ref) { var nom = typeof ref === 'number' ? L35TS_NOMS[ref] : String(ref), k = l27bPlat(nom), r = null;
  l35tsLignes(e).forEach(function (x) { if (r == null && l27bPlat(l35tsNom(e.o, x.r)) === k) r = x.aj ? Number(x.k.slice(1)) : -1; }); return r; }
function l352ceRef(e, i) { return l35tsSigOk(e.o) || !(e.o.xe || []).length ? i : L35TS_NOMS[i]; }
/* ôter un ajouté : s.xa perd la ligne, les états des ajoutés suivants reculent d'un cran */
function l352ceOter(e, a) { var s = e.s || {}, xa = s.xa, st = s.ex || {}; if (!Array.isArray(xa) || a < 0 || a >= xa.length) return;
  xa.splice(a, 1); for (var j = a; j <= xa.length; j++) { if (st['a' + (j + 1)]) st['a' + j] = st['a' + (j + 1)]; else delete st['a' + j]; }
  if (!xa.length) delete s.xa; if (s.ex && !Object.keys(s.ex).length) delete s.ex; }
/* toucher un exercice : il entre (coché, fait) ou, déjà ajouté, il sort ; un exercice de la liste du Mac reste */
function l352ceBasculer(id, ref) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.xe) return;
  var d = l352ceDans(e, ref), s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, F = V.l352ce;
  if (d === -1) return;
  if (d != null) { l352ceOter(e, d); if (F) F.n = Math.max(0, F.n - 1); }
  else { var xa = s.xa = Array.isArray(s.xa) ? s.xa : []; if (xa.length >= L352CE_MAXA) return; if (!l35tsRefOk(ref)) return; xa.push(ref); var st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}; st['a' + (xa.length - 1)] = {f: 1}; if (F) F.n++;
    try { l352AjNoter(typeof ref === 'number' ? L35TS_NOMS[ref] : ref); } catch (z) { /* sans mémoire */ } }
  s.h = Date.now(); e.r = 0; l33tEcrire(J); }
/* la feuille */
function l352ceE() { var F = V.l352ce; if (!F) return null; return l33tLire().L.filter(function (x) { return x.id === F.id && l35gEstJ(x); })[0] || null; }
function l352ceLigne(e, x, vs, q) { var F = V.l352ce, ouv = F.ouv === x.i, d = l352ceDans(e, l352ceRef(e, x.i)), on = d != null, nv = x.v.length;
  var pris = x.v.filter(function (j) { return l352ceDans(e, l352ceRef(e, j)) != null; }).length;
  var h = '<div class="l352ce-lg"><button type="button" class="l352ce-r" data-l352ce="tog" data-i="' + x.i + '" aria-pressed="' + on + '"' + (d === -1 ? ' aria-disabled="true"' : '') + '>' + l352ceImg(x.nom)
    + '<span class="l352ce-n">' + l352ceHi(x.nom, q) + (d === -1 ? '<small>déjà dans la séance</small>' : !ouv && pris ? '<small>' + pris + ' variante' + (pris > 1 ? 's' : '') + ' dans la séance</small>' : '') + '</span><i class="l352ce-c" aria-hidden="true">' + (on ? COCHE : '') + '</i></button>'
    + (nv ? '<button type="button" class="l352ce-vb" data-l352ce="ouv" data-i="' + x.i + '" aria-expanded="' + ouv + '">' + nv + ' variante' + (nv > 1 ? 's' : '') + ' <i class="t9-dp" aria-hidden="true">›</i></button>' : '') + '</div>';
  var l = ouv ? x.v : (vs || []).slice(0, 3);
  l.forEach(function (j) { var nom = L35TS_NOMS[j], dj = l352ceDans(e, l352ceRef(e, j)), o = dj != null;
    h += '<div class="l352ce-lg l352ce-sv"><button type="button" class="l352ce-r" data-l352ce="tog" data-i="' + j + '" aria-pressed="' + o + '"' + (dj === -1 ? ' aria-disabled="true"' : '') + '>' + l352ceImg(nom) + '<span class="l352ce-n">' + (ouv ? esc(nom) : l352ceHi(nom, q)) + (dj === -1 ? '<small>déjà dans la séance</small>' : '') + '</span><i class="l352ce-c" aria-hidden="true">' + (o ? COCHE : '') + '</i></button></div>'; });
  if (!ouv && vs && vs.length > 3) h += '<div class="l352ce-lg l352ce-sv"><button type="button" class="l352ce-r l352ce-plusv" data-l352ce="ouv" data-i="' + x.i + '"><span class="l352ce-n">' + (vs.length - 3) + ' autres variantes ›</span></button></div>';
  return h; }
function l352ceTuile(e, i) { var nom = L35TS_NOMS[i], d = l352ceDans(e, l352ceRef(e, i)), on = d != null;
  return '<button type="button" class="l352ce-t" data-l352ce="tog" data-i="' + i + '" aria-pressed="' + on + '">' + l352ceImg(nom) + '<span>' + esc(nom) + '</span><i class="l352ce-c" aria-hidden="true">' + (on ? COCHE : '') + '</i></button>'; }
/* les propositions : chaque liste sans ce qui est déjà dans la séance (la liste du Mac), sans retiré, sans doublon */
function l352ceListes(e) { var o = e.o, I = l352ceIx(), ok = function (r) { return typeof r === 'number' && I[r] && l352ceDans(e, l352ceRef(e, r)) !== -1; };
  var net = function (l) { var vu = {}; return l.filter(function (r) { if (!ok(r) || vu[r]) return false; vu[r] = 1; return true; }).slice(0, 12); };
  var der = net((o.xt || []).concat(o.xd || [])), plan = net(o.xp || []), xr = l352ceXr(), loc = l352AjLire();
  var plus = net(xr.length ? xr : Object.keys(loc).sort(function (a, b) { return loc[b] - loc[a]; }).map(function (n) { return L35TS_NOMS.indexOf(n); }));
  return [['der', 'Dernières séances', der], ['plan', 'Son plan', plan], ['plus', 'Les plus mis', plus]].filter(function (x) { return x[2].length; }); }
function l352ceCorps(e) { var F = V.l352ce, q = F.q.trim(), I = l352ceIx(), T = L352CE;
  if (l352cePl(q).length >= 2) { var R = l352ceCherche(e, q), h = R.corr ? '<p class="l352ce-note">Rien pour « ' + esc(q) + ' » : voici « ' + esc(R.corr) + ' ».</p>' : '', q2 = R.corr || q, seul = l352ceMots(q2).length < 2;
    h += R.L.slice(0, 30).map(function (o) { return l352ceLigne(e, o.x, o.direct && seul ? [] : o.vs, q2); }).join('');
    var libre = txt(q, 40), dj = l352ceDans(e, libre) != null;
    return h + '<p class="l352ce-note">' + (R.L.length ? pl(R.L.length, 'exercice') : 'Aucun exercice de ce nom') + '</p><button type="button" class="l352ce-r l352ce-libre" data-l352ce="libre" aria-pressed="' + dj + '"><span class="l352ce-n">« ' + esc(libre) + ' » tel quel<small>sans dessin</small></span><i class="l352ce-c" aria-hidden="true">' + (dj ? COCHE : '') + '</i></button>'; }
  if (F.mv != null || F.tag != null) { var es = [];
    if (F.mv != null) I.forEach(function (x) { if (x && !x.hors && x.g === F.mv) es.push([x, []]); });
    else { var bit = 1 << F.tag, vu = {}; I.forEach(function (x) { if (!x || !(x.t & bit)) return; if (!x.hors) { if (!vu[x.i]) { vu[x.i] = [x, []]; es.push(vu[x.i]); } return; }
        x.par.forEach(function (p) { if (!vu[p]) { vu[p] = [I[p], []]; es.push(vu[p]); } vu[p][1].push(x.i); }); }); }
    var tit = F.mv != null ? T.G[F.mv] : T.T[F.tag];
    return '<button type="button" class="l352ce-retour" data-l352ce="retour">‹ Retour</button><p class="l352ce-k">' + esc(tit) + ' <em>' + pl(es.length, 'exercice') + '</em></p>' + es.map(function (y) { return l352ceLigne(e, y[0], y[1], ''); }).join(''); }
  var L = l352ceListes(e), c = L.filter(function (x) { return x[0] === F.on; })[0] || L[0], h = '';
  if (c) h += '<p class="l352ce-k">Pour ' + esc(String(e.o.n || '').split(' ')[0]) + '</p><div class="l352ce-ch" role="group" aria-label="Propositions">' + L.map(function (x) { return '<button type="button" class="l352ce-o" data-l352ce="on" data-v="' + x[0] + '" aria-pressed="' + (x === c) + '">' + x[1] + '</button>'; }).join('') + '</div><div class="l352ce-tu">' + c[2].map(function (i) { return l352ceTuile(e, i); }).join('') + '</div>';
  /* les mouvements : ceux de ses exercices d'abord, « Tous » pour le reste */
  var vus = {}, ses = []; (e.o.xt || []).concat(e.o.xp || [], e.o.xd || [], (e.o.xe || []).slice(1).map(function (y) { return y[0]; })).forEach(function (r) { var x = typeof r === 'number' && I[r]; if (x && !vus[x.g]) { vus[x.g] = 1; ses.push(x.g); } });
  var tous = T.G.map(function (g, k) { return k; }).filter(function (k) { return T.G[k] && I.some(function (x) { return x && !x.hors && x.g === k; }); });
  var mv = F.tousMv || ses.length < 2 ? ses.concat(tous.filter(function (k) { return ses.indexOf(k) < 0; })) : ses;
  h += '<p class="l352ce-k">Par mouvement</p><div class="l352ce-ch">' + mv.map(function (k) { return '<button type="button" class="l352ce-o" data-l352ce="mv" data-v="' + k + '">' + esc(T.G[k]) + '</button>'; }).join('')
    + (mv.length < tous.length ? '<button type="button" class="l352ce-o l352ce-tous" data-l352ce="tousmv">Tous (' + tous.length + ') ›</button>' : '') + '</div>';
  h += '<p class="l352ce-k">Par matériel</p><div class="l352ce-ch">' + T.T.map(function (t, k) { return I.some(function (x) { return x && x.t & (1 << k); }) ? '<button type="button" class="l352ce-o" data-l352ce="tag" data-v="' + k + '">' + esc(t) + '</button>' : ''; }).join('') + '</div>';
  return h; }
function l352ceFeuille() { var F = V.l352ce, e = l352ceE(), el = document.getElementById('l352ce'); if (!F || !e) { if (el) el.remove(); document.documentElement.classList.remove('l352ce-ouv'); return; }
  var h = '<div class="l352ce-tete"><h2>Ajouter un exercice<small>' + esc(e.o.n || '') + '</small></h2><button type="button" class="l352ce-fin" id="l352ce-fin" data-l352ce="fin">Terminé' + (F.n > 0 ? ' · ' + F.n : '') + '</button></div>'
    + '<div class="l352ce-q"><input id="l352ce-q" type="search" placeholder="Chercher : nom, muscle, matériel" aria-label="Chercher un exercice" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="' + esc(F.q) + '">'
    + '<button type="button" class="l352ce-x" data-l352ce="effacer" aria-label="Effacer la recherche"' + (F.q ? '' : ' hidden') + '>×</button></div><div class="l352ce-corps" id="l352ce-corps">' + l352ceCorps(e) + '</div>';
  if (!el) { el = document.createElement('div'); el.id = 'l352ce'; el.className = 'l352ce'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Ajouter un exercice'); document.body.appendChild(el); }
  el.innerHTML = h; document.documentElement.classList.add('l352ce-ouv'); }
function l352ceCorpsMaj() { var e = l352ceE(), c = document.getElementById('l352ce-corps'), F = V.l352ce; if (!e || !c) return l352ceFeuille(); var y = c.scrollTop; c.innerHTML = l352ceCorps(e); c.scrollTop = y;
  var f = document.getElementById('l352ce-fin'); if (f) f.textContent = 'Terminé' + (F.n > 0 ? ' · ' + F.n : ''); var x = document.querySelector('#l352ce .l352ce-x'); if (x) x.hidden = !F.q; }
function l352ceOuvrir(id) { V.l352ce = {id: id, q: '', on: '', mv: null, tag: null, tousMv: 0, ouv: -1, n: 0}; V.l35tsQ = null; l352ceFeuille(); }
function l352ceFermer() { var F = V.l352ce; V.l352ce = null; l352ceFeuille(); if (F) l35tsRedessiner(F.id); }
document.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l352ce]') : null, F = V.l352ce; if (!el || !F || !document.getElementById('l352ce') || !document.getElementById('l352ce').contains(el)) return;
  var a = el.dataset.l352ce, v = el.dataset.v;
  if (a === 'fin') return l352ceFermer();
  if (a === 'tog') { var e = l352ceE(); if (!e) return; l352ceBasculer(F.id, l352ceRef(e, Number(el.dataset.i))); }
  else if (a === 'libre') { var t = txt(F.q, 40); if (t) l352ceBasculer(F.id, t); }
  else if (a === 'ouv') { var i = Number(el.dataset.i); F.ouv = F.ouv === i ? -1 : i; }
  else if (a === 'on') F.on = v;
  else if (a === 'mv') { F.mv = Number(v); F.tag = null; F.ouv = -1; }
  else if (a === 'tag') { F.tag = Number(v); F.mv = null; F.ouv = -1; }
  else if (a === 'tousmv') F.tousMv = 1;
  else if (a === 'retour') { F.mv = null; F.tag = null; F.ouv = -1; }
  else if (a === 'effacer') { F.q = ''; F.ouv = -1; var q = document.getElementById('l352ce-q'); if (q) q.value = ''; }
  else return;
  l352ceCorpsMaj(); if (a === 'mv' || a === 'tag' || a === 'retour') { var c = document.getElementById('l352ce-corps'); if (c) c.scrollTop = 0; } });
document.addEventListener('input', function (ev) { var t = ev.target, F = V.l352ce; if (!t || t.id !== 'l352ce-q' || !F) return; F.q = String(t.value).slice(0, 40); F.ouv = -1; l352ceCorpsMaj(); var c = document.getElementById('l352ce-corps'); if (c) c.scrollTop = 0; });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && V.l352ce) l352ceFermer(); else if (ev.key === 'Enter' && ev.target && ev.target.id === 'l352ce-q') { try { ev.target.blur(); } catch (z) { /* rien */ } } });
/* « + Exercice » ouvre la feuille (l'ancien comportement derrière kine-avant-352ce) */
l35tsClic = (function (f) { return function (el) { if (el.dataset.l35tsX === 'plus' && l352ceOn()) { l352ceOuvrir(el.dataset.id); return; } return f.apply(this, arguments); }; })(l35tsClic);
/* les listes du Mac : xt (les trois dernières séances), xp (son plan), comme xd ; xr (le classement du cabinet, une fois par lien), gardé sur ce téléphone */
function l352ceLireL(b, o) { ['xt', 'xp'].forEach(function (k) { if (Array.isArray(b[k])) { var D = b[k].slice(0, 12).filter(function (r) { return typeof r === 'number' && l35tsRefOk(r); }); if (D.length) o[k] = D; } }); return o; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl) l352ceLireL(b, o); } catch (z) { /* sans les listes */ } return o; }; })(l35gEntree);
l33tFusion = (function (f) { return function (o) { try { var xr = null; (Array.isArray(o && o.J) ? o.J : []).forEach(function (b) { if (b && Array.isArray(b.xr)) xr = b.xr; });
    if (xr) { xr = xr.slice(0, 30).filter(function (x) { return Number.isInteger(x) && x >= 0 && x < 2000; }); localStorage.setItem(L352CE_XR, JSON.stringify(xr)); } } catch (z) { /* sans classement */ }
  return f.apply(this, arguments); }; })(l33tFusion);
(function () { var st = document.createElement('style'); st.textContent = '.l352ce{position:fixed;inset:0;z-index:60;background:var(--carte);color:var(--encre);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}'
  + 'html.l352ce-ouv,html.l352ce-ouv body{overflow:hidden}'
  + '.l352ce-tete{display:flex;align-items:center;gap:12px;padding:12px 16px 8px;flex:none}.l352ce-tete h2{flex:1;min-width:0;margin:0;font-size:20px;font-weight:700}.l352ce-tete h2 small{margin-left:8px;font-size:14px;font-weight:400;color:var(--gris)}'
  + '.l352ce-fin{min-height:48px;padding:0 16px;border:0;border-radius:10px;background:var(--accent);color:var(--onaccent);font:inherit;font-weight:600;font-size:16px;white-space:nowrap}'
  + '.l352ce-q{position:relative;margin:4px 16px 8px;flex:none}.l352ce-q input{width:100%;height:48px;box-sizing:border-box;border:1px solid var(--filet);border-radius:10px;padding:0 48px 0 12px;background:var(--fond);color:var(--encre);font:inherit;font-size:18px;-webkit-appearance:none;appearance:none}'
  + '.l352ce-q input::-webkit-search-cancel-button{display:none}.l352ce-x{position:absolute;right:0;top:0;width:48px;height:48px;border:0;background:none;color:var(--gris);font-size:22px}'
  + '.l352ce-corps{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 16px calc(16px + env(safe-area-inset-bottom))}'
  + '.l352ce-k{margin:16px 0 8px;font-size:14px;font-weight:700;color:var(--gris)}.l352ce-k em{font-style:normal;text-transform:none;letter-spacing:0;font-weight:400;font-size:14px;margin-left:6px}'
  + '.l352ce-ch{display:flex;flex-wrap:wrap;gap:8px}.l352ce-o{min-height:48px;padding:0 12px;border:1px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:16px}.l352ce-o[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--onaccent)}.l352ce-tous{color:var(--gris)}'
  + '.l352ce-tu{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:8px}.l352ce-t{display:flex;align-items:center;gap:8px;min-height:56px;padding:4px 8px 4px 4px;border:1px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:14px;line-height:1.15;text-align:left}.l352ce-t span:not([class]){flex:1;min-width:0}'
  + '.l352ce-t[aria-pressed=true]{border-color:var(--ok);background:var(--okbg);box-shadow:inset 0 0 0 1px var(--ok)}'
  + '.l352ce-lg{display:flex;align-items:stretch;border-bottom:1px solid var(--filet2)}.l352ce-r{flex:1;min-width:0;display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 4px;border:0;border-radius:8px;background:none;color:var(--encre);font:inherit;text-align:left}'
  + '.l352ce-r[aria-pressed=true]{background:var(--okbg)}.l352ce-r[aria-disabled=true]{color:var(--gris)}.l352ce-n{flex:1;min-width:0;font-size:16px;line-height:1.15}.l352ce-n small{display:block;margin-top:2px;font-size:14px;color:var(--gris)}'
  + '.l352ce-n mark{background:var(--prepbg);color:inherit;border-radius:3px;padding:0 1px}.l352ce-c{flex:0 0 20px;width:20px;height:20px;color:var(--ok)}.l352ce-c svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}'
  + '.l352ce-vb{align-self:center;flex:none;min-height:48px;margin-left:6px;padding:0 10px;border:1px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:14px;white-space:nowrap}.l352ce-vb[aria-expanded=true]{background:var(--wash)}'
  + '.l352ce-sv{padding-left:40px}.l352ce-sv .l352ce-r{min-height:48px}.l352ce-sv .l352ce-n{font-size:16px}.l352ce-plusv .l352ce-n{font-size:14px;color:var(--gris)}'
  + '.l352ce-v0{flex:0 0 44px;width:44px;height:44px;border-radius:8px;background:var(--wash);display:block}'
  + '.l352ce-note{margin:8px 0;font-size:14px;color:var(--gris)}.l352ce-libre{width:100%;border-top:1px solid var(--filet2)}.l352ce-retour{min-height:48px;padding:0;border:0;background:none;color:var(--gris);font:inherit;font-size:16px;text-decoration:underline}';
  document.head.appendChild(st); })();
/* ===== fin du lot CE de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test4, lot RB (l352rb), retour d'Antoine du 21/12 (« Pb interface tel ») : sur la fiche d'un bilan à terminer, quand la fiche n'a pas la ligne
   « Bilan à terminer, au Mac », la carte « Terminer le bilan » se posait devant « Fait », dans la barre du bas : la barre prenait un tiers de l'écran et cachait
   « Ses mots ». La carte va dans « Pendant la séance », en première ligne (ou avant « À la fin », ou en fin de page), jamais dans la barre. ===== */
function l352rbFixe(el) { for (var x = el; x && x !== document.body && x !== app; x = x.parentElement) { var p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; }
l35gRendreFiche = (function (f) { return function () { var r = f.apply(this, arguments); try { var c = document.getElementById('tb-carte'); if (!c || !app.contains(c)) return r;
  var fa = document.getElementById('l35g-fait'), dans = l352rbFixe(c) || (fa && c.nextElementSibling === fa && l352rbFixe(fa)); if (!dans) return r;
  var pc = app.querySelector('#l35ft-pen .l35ft-c'), fin = document.getElementById('l35ft-fin'), rv = document.getElementById('l35g-renvoyer');
  if (pc) { c.classList.add('l35ft-r'); pc.insertBefore(c, pc.firstChild); } else if (fin) app.insertBefore(c, fin); else if (rv && !l352rbFixe(rv)) rv.parentNode.insertBefore(c, rv); else app.appendChild(c);
  } catch (z) { /* la fiche telle quelle */ } return r; }; })(l35gRendreFiche);
/* ===== fin du lot RB de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test4, lot RS (l352rs), retour d'Antoine du 21/12 (« Veut pas dire grand chose squat tout court » ; « Vérifier les autres test ») : une ligne de
   réévaluation notée de 0 à 10 dit ce qu'elle note quand son nom ne le dit pas (« Squat » : « Sa douleur pendant le geste, de 0 à 10 », la valeur « douleur 4 sur 10 ») ;
   la capacité de la PSFS de même. Les tests notés en douleur disent « douleur sur 10 », un chiffre compté dit « fois » (praticien version 28). ===== */
var l352rsDit = function (n) { return /douleur|\beva\b|psfs|sur 10|g[eê]ne|sympt|capacit/i.test(String(n || '')); };
valTxtR = (function (f) { return function (x, v) { var t = f.apply(this, arguments); try { if (x && x.y === 'eva' && v !== 'mac' && !l352rsDit(x.n)) return (x.s > 0 ? 'capacité ' : 'douleur ') + t; } catch (z) { /* le texte d'avant */ } return t; }; })(valTxtR);
corpsR = (function (f) { return function (x) { var h = f.apply(this, arguments); try { if (x && x.y === 'eva' && !l352rsDit(x.n)) return '<p class="petit l352rs-q">' + (x.s > 0 ? 'Ce qu’il arrive à faire, de 0 à 10' : 'Sa douleur pendant le geste, de 0 à 10') + '</p>' + h; } catch (z) { /* la carte d'avant */ } return h; }; })(corpsR);
/* ===== fin du lot RS de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test4, lot OP (l352op), retour d'Antoine du 21/12 (« Normalement j'ai des séances ODC avec cette patiente, je voudrais la remplir depuis le tel ») :
   la carte « Ondes de choc » dans « Pendant la séance », pour un patient qui en a eu (l'entrée porte oc : [n, p, zones], chaque zone [nom, pression,
   fréquence, coups] de la dernière séance qui les avait). Les réglages repris, des touches − / + (0,1 bar, 1 Hz, 100 coups) ; toucher un réglage coche
   « Faites aujourd'hui ». Gardé sur ce téléphone, dans e.s.oc : {f, z : [[bar, Hz, coups], …]} ; « Renvoyer au Mac » les porte (r.oc), le Mac les écrit
   dans la note du jour (praticien version 28). ===== */
var L352OP = [['bar', 'Pression', 'bar', 0.1], ['hz', 'Fréquence', 'Hz', 1], ['coups', 'Coups', 'coups', 100]];
var l352opNb = function (v) { var n = typeof v === 'number' ? v : NaN; return Number.isFinite(n) && n >= 0 && n <= 99999 ? Math.round(n * 10) / 10 : null; };
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl && Array.isArray(b.oc) && Array.isArray(b.oc[2])) {
    var Z = b.oc[2].slice(0, 2).map(function (z) { return Array.isArray(z) ? [txt(z[0], 40)].concat(L352OP.map(function (d, j) { return l352opNb(z[j + 1]); })) : null; }).filter(Boolean);
    var n = Math.round(Number(b.oc[0])), p = Math.round(Number(b.oc[1])); if (Z.length) o.oc = [n >= 1 && n <= 99 ? n : 0, p >= 1 && p <= 30 ? p : 0, Z]; } } catch (z) { /* sans les ondes de choc */ } return o; }; })(l35gEntree);
function l352opVal(e, i, j) { var s = e.s || {}, z = s.oc && Array.isArray(s.oc.z) && Array.isArray(s.oc.z[i]) ? s.oc.z[i] : null; return z && z[j] != null ? z[j] : e.o.oc[2][i][j + 1]; }
function l352opTxt(v, j) { return v == null ? '–' : (j === 0 ? String(Math.round(v * 10) / 10).replace('.', ',') : String(Math.round(v))); }
function l352opHtml(e) { var o = e.o, id = esc(e.id), oc = o.oc, f = !!((e.s || {}).oc || {}).f, deux = oc[2].length > 1;
  var h = '<p class="petit l352op-s">' + (oc[0] && oc[1] ? (oc[0] > oc[1] ? 'Séance ' + oc[0] + ' · ' + oc[1] + ' prévues' : 'Séance ' + oc[0] + ' sur ' + oc[1]) + ' · ' : '') + 'les réglages de la dernière fois</p>';
  oc[2].forEach(function (z, i) { if (deux || z[0]) h += '<p class="l352op-z"><b>' + (deux ? 'Zone ' + (i + 1) + (z[0] ? ' · ' : '') : '') + esc(z[0] || '') + '</b></p>';
    h += L352OP.map(function (d, j) { var v = l352opVal(e, i, j), nl = (deux ? 'Zone ' + (i + 1) + ', ' : '') + d[1].toLowerCase();
      return '<div class="l352op-l"><span>' + d[1] + '</span><button type="button" class="l352op-b" data-l352op-x="m" data-id="' + id + '" data-i="' + i + '" data-j="' + j + '" aria-label="' + esc(nl + ', moins') + '"' + (v == null || v <= 0 ? ' disabled' : '') + '>−</button>'
        + '<b class="l352op-v">' + l352opTxt(v, j) + ' <small>' + d[2] + '</small></b><button type="button" class="l352op-b" data-l352op-x="p" data-id="' + id + '" data-i="' + i + '" data-j="' + j + '" aria-label="' + esc(nl + ', plus') + '">+</button></div>'; }).join(''); });
  var non = !f && !!((e.s || {}).oc || {}).non;   /* 3.5.2-test9, lot 12 : deux boutons, chacun dit ce qu'il montre ; « Pas aujourd'hui » compte comme répondu et n'envoie rien */
  return h + '<div class="l352op-duo" role="group" aria-label="Ondes de choc">' + [['f', '✓ Faites', f], ['non', 'Pas aujourd’hui', non]].map(function (b) { return '<button type="button" class="btn ' + (!b[2] ? 'sec ' : b[0] === 'f' ? 'okb ' : '') + 'l352op-f" id="l352op-' + b[0] + '" data-l352op-x="' + b[0] + '" data-id="' + id + '" aria-pressed="' + (b[2] ? 'true' : 'false') + '">' + b[1] + '</button>'; }).join('') + '</div>'; }
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || !e.o.oc || V.l35gFiche !== id) return r;
  var c = document.createElement('section'); c.className = 'carte l352op l35ft-r'; c.id = 'l352op'; c.innerHTML = l352opHtml(e);
  var pc = app.querySelector('#l35ft-pen .l35ft-c'), fin = document.getElementById('l35ft-fin'), fa = document.getElementById('l35g-fait'), rv = document.getElementById('l35g-renvoyer');
  if (!pc) { var g = document.createElement('div'); g.className = 'l35ft-m'; g.id = 'l35ft-pen'; g.innerHTML = '<div class="gt l35ft-gt"><span>Pendant la séance</span></div><div class="carte l35ft-c"></div>'; pc = g.querySelector('.l35ft-c');
    var ref = fin || (fa && !l352rbFixe(fa) ? fa : null) || (rv && !l352rbFixe(rv) ? rv : null); if (ref) ref.parentNode.insertBefore(g, ref); else app.appendChild(g); }
  try { var q = l35ftQ('Ondes de choc'); q.classList.add('l352op-q'); c.insertBefore(q, c.firstChild); } catch (z) { /* le titre seul */ }
  pc.appendChild(c); } catch (z) { /* la fiche sans les ondes de choc */ } return r; }; })(l35gRendreFiche);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l352op-x]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0;
  var id = el.dataset.id, a = el.dataset.l352opX, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !e.o.tl || !e.o.oc) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, oc = s.oc = s.oc && typeof s.oc === 'object' ? s.oc : {}; if (!Array.isArray(oc.z)) oc.z = [];
  if (a === 'f' && oc.f && oc.a) delete oc.a;   /* 3.6.2-test13 : un réglage a déjà coché « Faites » ; la toucher ensuite confirme, sans décocher */
  else if (a === 'f' || a === 'non') { delete oc.a; delete oc[a === 'f' ? 'non' : 'f']; if (oc[a]) delete oc[a]; else oc[a] = 1; if (!oc.f && !oc.non && !oc.z.length) delete s.oc; }
  else { var i = Number(el.dataset.i), j = Number(el.dataset.j), d = L352OP[j]; if (!d || !e.o.oc[2][i]) return; var b0 = l352opVal(e, i, j), sens = a === 'p' ? 1 : -1; if (b0 == null && sens < 0) return;
    if (!Array.isArray(oc.z[i])) oc.z[i] = [null, null, null]; oc.z[i][j] = Math.max(0, Math.round(((b0 == null ? 0 : b0) + sens * d[3]) * 10) / 10); if (!oc.f) oc.a = 1; oc.f = 1; delete oc.non; }
  s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); });
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); try { if (e.o.tl && e.o.oc) { c.N++; if (((e.s || {}).oc || {}).f) { c.n++; c.note = true; } else if (((e.s || {}).oc || {}).non) c.n++; } } catch (z) { /* rien */ } return c; }; })(l35tlCompte);
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { if (r && e.o.tl && e.o.oc && ((e.s || {}).oc || {}).f) r.oc = e.o.oc[2].map(function (z, i) { return L352OP.map(function (d, j) { return l352opVal(e, i, j); }); }); } catch (z) { /* sans les ondes de choc */ } return r; }; })(l35tlRetourJ);
(function () { var st = document.createElement('style'); st.textContent = '.l352op .l352op-s{margin:2px 0 8px}.l352op .l352op-z{margin:10px 0 2px}'
  + '.l352op .l352op-l{display:flex;align-items:center;gap:10px;min-height:48px}.l352op .l352op-l>span{flex:1}'
  + '.l352op .l352op-b{width:48px;height:44px;border-radius:10px;border:1px solid var(--filet);background:var(--carte);font-size:22px;line-height:1;color:inherit}.l352op .l352op-b:disabled{opacity:.35}'
  + '.l352op .l352op-v{min-width:92px;text-align:center;font-variant-numeric:tabular-nums}.l352op .l352op-v small{font-weight:400;opacity:.7}'
  + '.l352op .l352op-duo{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.l352op .l352op-f{margin:0;min-height:48px;min-width:0;padding:0 6px}';
  document.head.appendChild(st); })();
/* ===== fin du lot OP de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test6, lot TV (l352tv), praticien version 29 : la variante dans la séance (Antoine le 20/12, point 10, sur la recommandation ; la démo
   « rangée Variante dans la séance » pour modèle). Dans le panneau de la charge d'un exercice de la séance (« kg » touché), une rangée « Variante » :
   l'exercice de base et ses variantes (la table L352CE du lot CE) en pastilles, celle en cours marquée ; un toucher remplace l'exercice par la variante
   choisie, la charge saisie et la coche gardées ; toucher l'exercice d'origine revient à lui. Pas de variante (ou un exercice tel quel) : pas de rangée.
   Une variante déjà sur une autre ligne de la séance est grisée. Gardé sur ce téléphone : s.ex[k].v (le numéro de la variante prise, ou son nom sans la
   signature de la bibliothèque) ; la ligne du Mac et s.xa ne changent pas. Le retour porte la variante à la place de l'exercice, avec sa charge en kilos
   (sans la charge d'avant, qui était celle de l'exercice d'origine). « kine-avant-352ce » (l'ancien « + Exercice ») ôte aussi la rangée. ===== */
/* les lignes : une variante prise remplace l'exercice de la ligne (r) ; r0 garde celui d'origine */
l35tsLignes = (function (f) { return function (e) { var l = f.apply(this, arguments); try { l.forEach(function (x) { var v = x.st && x.st.v; if (v != null && l35tsRefOk(v)) { x.r0 = x.r; x.r = typeof v === 'string' ? txt(v, 40) : v; } }); } catch (z) { /* les lignes d'avant */ } return l; }; })(l35tsLignes);
/* la famille d'un exercice de la ligne : {i : lui, l : l'exercice de base puis ses variantes}, ou null (pas de variante, pas dans la bibliothèque) */
function l352tvFam(e, r) { if (!l352ceOn()) return null; var I = l352ceIx(), i = typeof r === 'number' ? (l35tsSigOk(e.o) ? r : -1) : L35TS_NOMS.indexOf(String(r || '')), x = I[i]; if (!x) return null;
  var b = x.v.length ? i : x.par.length ? x.par[0] : i, xb = I[b]; if (!xb || !xb.v.length) return null;
  var l = [b]; xb.v.forEach(function (j) { if (l.indexOf(j) < 0 && I[j]) l.push(j); }); if (l.indexOf(i) < 0) l.push(i);
  return l.length > 1 ? {i: i, l: l} : null; }
function l352tvHtml(e, x) { var F = l352tvFam(e, x.r); if (!F) return ''; var o = e.o, id = e.id, nom = l35tsNom(o, x.r) || '—';
  var autres = l35tsLignes(e).filter(function (z) { return z.k !== x.k; }).map(function (z) { return l27bPlat(l35tsNom(o, z.r)); });
  return '<div class="l352tv" id="l352tv" role="group" aria-label="' + esc('Variante de ' + nom) + '"><p class="l352tv-k">Variante</p><div class="l352tv-ch">' + F.l.map(function (j) { var n = L35TS_NOMS[j], on = j === F.i, pris = !on && autres.indexOf(l27bPlat(n)) >= 0;
      return '<button type="button" class="l352tv-o" data-l352tv="v" data-id="' + esc(id) + '" data-k="' + x.k + '" data-i="' + j + '" aria-pressed="' + on + '"' + (pris ? ' aria-disabled="true" title="déjà dans la séance"' : '') + '>' + esc(n) + '</button>'; }).join('') + '</div></div>'; }
/* la rangée entre dans le panneau ouvert, sous la charge et sa ligne « prévus » */
l35tsExHtml = (function (f) { return function (e) { var h = f.apply(this, arguments); try { var K = V.l35tsKg, p = e.id + '|'; if (!K || K.indexOf(p) !== 0) return h; var k = K.slice(p.length);
    var x = l35tsLignes(e).filter(function (z) { return z.k === k; })[0], m = h.indexOf('data-l35ts-pan="' + k + '"'); if (!x || m < 0) return h;
    var fin = h.indexOf('</li>', m), r = l352tvHtml(e, x); if (fin < 0 || !r) return h; return h.slice(0, fin) + r + h.slice(fin); } catch (z) { return h; } }; })(l35tsExHtml);
/* un toucher : la variante prend la ligne (la charge et la coche restent) ; l'exercice d'origine efface la variante */
function l352tvChoisir(el) { var id = el.dataset.id, k = el.dataset.k, j = Number(el.dataset.i), J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0];
  if (!e || !e.o.tl || !e.o.xe || el.getAttribute('aria-disabled') === 'true' || !L35TS_NOMS[j]) return;
  var x = l35tsLignes(e).filter(function (z) { return z.k === k; })[0], F = x && l352tvFam(e, x.r); if (!F || F.l.indexOf(j) < 0 || j === F.i) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}, r0 = x.r0 != null ? x.r0 : x.r;
  st[k] = Object.assign({}, st[k] || {}, {f: 1});   /* 3.5.2-test9, lot 12 : choisir une variante coche la ligne, comme les kilos */
  if (l27bPlat(l35tsNom(e.o, r0)) === l27bPlat(L35TS_NOMS[j])) delete st[k].v; else st[k].v = l352ceRef(e, j);
  if (!Object.keys(st[k]).length) delete st[k]; if (!Object.keys(st).length) delete s.ex;
  s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l352tv]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l352tvChoisir(el); });
/* le retour : une ligne changée de variante part sous le nom de la variante, avec sa charge et l'exercice d'origine (l35tsRendre, 3.5.2-test9) */
(function () { var st = document.createElement('style'); st.textContent = '.l352tv{margin:0 0 10px 40px}.l352tv-k{margin:4px 0 6px;font-size:14px;font-weight:700;color:var(--gris)}'
  + '.l352tv-ch{display:flex;flex-wrap:wrap;gap:8px}.l352tv-o{min-height:48px;padding:4px 12px;border:1.5px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:16px;line-height:1.15;text-align:left}'
  + '.l352tv-o[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--onaccent);font-weight:600}.l352tv-o[aria-disabled=true]{opacity:.45}';
  document.head.appendChild(st); })();
/* ===== fin du lot TV de la 3.5.2 (praticien) ===== */
/* ===== 3.5.2-test8, lot C (l3528c), praticien version 30 (22/12 : « ce qui est tapé reste », lignes 8, 10 et 11 de donnees-perdues.md).
   1. « Bilan de 5 minutes » et « Terminer le bilan » s'écrivent à chaque toucher, à chaque lettre et à chaque mot dicté, dans l'entrée du patient, sous la clé
      br {n : le nouveau problème commencé, 0 à 2 : un problème gardé que l'on revoit, tb : « Terminer le bilan »}. br ne part jamais au Mac, ne compte pas
      comme noté et ne touche ni à e.s ni à e.r. Rouvrir rend tel quel ; la fiche, la liste et « Tout renvoyer » disent « commencé » ; « Garder pour le Mac »
      reste ce qui envoie, et enlève le brouillon. Un bilan commencé que la fiche n'ouvre plus (le Mac n'a plus rien à terminer) s'y lit en entier, avec « Effacer » ; br.tb
      porte pour cela le nom des signes (sn) et du plan (pn). Le bouton du bas, qui ne jette plus rien, dit « Plus tard » ; un nouveau problème commencé s'efface depuis la
      fiche. L'effacement du lendemain garde un patient qui a un bilan commencé.
   2. Le retest chiffré dans une unité (rc) : un seul côté compte comme noté et part, l'autre vide (null).
   3. Une longue dictée garde ce que le Mac sait lire : « Ce qu'il raconte » et « Diagnostic » 2 000 caractères, « En ses mots » 4 000, « Note » 1 000. Une fois
      la case pleine, le micro s'arrête et la case le dit. ===== */
function brDire(id, max) { var z = document.getElementById(id), k = 'br-pl-' + id, m = document.getElementById(k), r = z && (z.closest('.rnote') || z), oui = !!(z && max && String(z.value || '').length >= max); if (!oui) { if (m) m.remove(); return; }
  if (m || !r || !r.parentNode) return; m = document.createElement('p'); m.id = k; m.className = 'petit br-plein'; m.setAttribute('role', 'status'); m.textContent = 'C’est plein : ' + String(max).replace(/(\d)(\d{3})$/, '$1 $2') + ' caractères. La suite n’est pas gardée ici.'; r.parentNode.insertBefore(m, r.nextSibling); }
/* le texte dicté, coupé à ce que la case garde ; pleine, l'écoute s'arrête */
function brPlein(id, v, max, rec) { v = String(v || ''); if (v.length < max) return v; setTimeout(function () { brDire(id, max); }, 0); if (rec && !rec.brFini) { rec.brFini = 1; try { rec.stop(); } catch (z) { /* déjà arrêtée */ } } return v.slice(0, max); }
l352Zone = (function (f) { return function (t) { var id = t.id, max = Number(t.getAttribute('maxlength')) || 0, r = f.apply(this, arguments); brDire(id, max); return r; }; })(l352Zone);   /* la case redessinée pleine le dit encore */
app.addEventListener('input', function (ev) { var t = ev.target, max = t && t.id ? Number((t.dataset && t.dataset.max) || (t.getAttribute && t.getAttribute('maxlength'))) || 0 : 0; if (max >= 200) brDire(t.id, max); });
var brA = function (e) { return !!(e && e.br && typeof e.br === 'object' && Object.keys(e.br).length); };
function brE(id) { return l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0] || null; }
/* un bilan commencé que la fiche n'ouvre plus : « Terminer le bilan » quand le Mac n'a plus rien à terminer, un nouveau problème quand le retour ne peut plus partir */
function brBloque(e, k) { return k === 'tb' ? !tbPeut(e) : !b5Peut(e) || (k === 'n' ? b5Gardes(e).length >= 3 : !b5Gardes(e)[Number(k)]); }
var brBloques = function (e) { return brA(e) ? Object.keys(e.br).filter(function (k) { return e.br[k] && typeof e.br[k] === 'object' && brBloque(e, k); }) : []; };
/* ce qui y est tapé, en clair : [ce que c'est, le texte] */
function brMots(e, k) { var z = e.br[k], rg = k === 'tb' ? e.o.rg : z.rg, l = [], v = function (t, x) { x = String(x == null ? '' : x).trim(); if (x) l.push([t, x]); }, a = function (x) { return Array.isArray(x) ? x : []; }, m = {oui: 'Oui', non: 'Non', pm: '±', cen: 'Centralise', per: 'Périphéralise', sans: 'Sans effet'}, sig = B5_SIG[rg] || B5_SIG0;
  v('Ce qui aggrave', a(z.ag).join(', ')); v('Ce qui soulage', a(z.so).join(', ')); v('En ses mots', z.mo); v('Marqueurs', a(z.mq).filter(function (q) { return q && (q.n || q.g != null); }).map(function (q) { return (q.n || 'Sans nom') + (q.g != null ? ' ' + q.g + '/10' : ''); }).join(', '));
  v('Examen', Object.keys(z.sg && typeof z.sg === 'object' ? z.sg : {}).filter(function (i) { return m[z.sg[i]]; }).map(function (i) { return (z.sn && z.sn[i] || sig[i] || 'Test ' + (Number(i) + 1)) + ' : ' + m[z.sg[i]]; }).concat(a(z.sx).filter(function (x) { return x && (x.n || x.v); }).map(function (x) { return (x.n || 'Sans nom') + (m[x.v] ? ' : ' + m[x.v] : ''); })).join(', '));
  v('Drapeaux rouges', z.dr === 'voir' ? 'à voir' : z.dr === 'rien' ? 'rien d’inquiétant' : ''); v('Diagnostic', z.dg); v('Plan de soin', z.pn || z.pl); v('Note', z.no); return l; }
function brBase(e, k) { var c = function (o) { return JSON.parse(JSON.stringify(o)); }; if (k === 'tb') { var t = Object.assign(tbVide(), c(tbS(e) || {})); delete t.f; if (!t.mq.length) t.mq = [{n: '', g: null}]; return t; }
  var g = k === 'n' ? null : b5Gardes(e)[Number(k)]; return Object.assign(b5Vide(), g ? c(g) : {}); }
function brLire(id, k) { try { var e = brE(id), z = e && brA(e) ? e.br[k] : null; if (!z || typeof z !== 'object') return null; var o = Object.assign(brBase(e, k), JSON.parse(JSON.stringify(z))); delete o.sn; delete o.pn;
  if (!Array.isArray(o.ag) || !Array.isArray(o.so) || !Array.isArray(o.mq) || !Array.isArray(o.sx) || !o.sg || typeof o.sg !== 'object') return null; return o; } catch (z) { return null; } }
function brPoser(id, k, z) { try { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e) return; var b = e.br && typeof e.br === 'object' ? e.br : {}, t = z ? JSON.stringify(z) : '';
  if (!t || t === JSON.stringify(brBase(e, k))) { if (!(k in b)) return; delete b[k]; } else { if (k === 'tb' && tbPeut(e)) { z = JSON.parse(t); z.sn = tbSig(e); if (z.pl) z.pn = (e.o.tb.pl.filter(function (p) { return p[0] === z.pl; })[0] || [])[1] || ''; t = JSON.stringify(z); }   /* les noms des signes et du plan : lisibles même quand le Mac ne les envoie plus */
    if (JSON.stringify(b[k]) === t) return; b[k] = JSON.parse(t); }
  if (Object.keys(b).length) e.br = b; else delete e.br; l33tEcrire(J); } catch (z2) { /* stockage refusé : la page garde encore */ } }
/* ce qui est à l'écran, écrit tout de suite */
function brNote() { if (V.b5 && V.b5Ouvert && V.b5Id) brPoser(V.b5Id, V.b5I == null ? 'n' : String(V.b5I), V.b5); if (V.tb && V.tb.id) brPoser(V.tb.id, 'tb', V.tb.z); }
b5Redessiner = (function (f) { return function () { brNote(); return f.apply(this, arguments); }; })(b5Redessiner);
tbRedessiner = (function (f) { return function () { brNote(); return f.apply(this, arguments); }; })(tbRedessiner);
b5DicFin = (function (f) { return function () { var r = f.apply(this, arguments); brNote(); return r; }; })(b5DicFin);
tbDicFin = (function (f) { return function () { var r = f.apply(this, arguments); brNote(); return r; }; })(tbDicFin);
app.addEventListener('input', function (ev) { var t = ev.target; if (B || !t || !((V.b5 && V.b5Ouvert) || V.tb)) return; if (/^(b5-(mo|no)-t|tb-dg-t)$/.test(t.id || '') || (t.dataset && (t.dataset.b5in || t.dataset.tbin))) brNote(); });
/* « ‹ » et « Plus tard » gardent ; « Garder pour le Mac » enlève le brouillon */
b5Fermer = (function (f) { return function (id) { if (V.brSans) brPoser(id, V.b5I == null ? 'n' : String(V.b5I), null); else brNote(); return f.apply(this, arguments); }; })(b5Fermer);
b5Garder = (function (f) { return function () { V.brSans = 1; try { return f.apply(this, arguments); } finally { V.brSans = 0; } }; })(b5Garder);
tbFermer = (function (f) { return function () { if (V.tb) { if (V.brSans) brPoser(V.tb.id, 'tb', null); else brNote(); } return f.apply(this, arguments); }; })(tbFermer);
tbGarder = (function (f) { return function () { V.brSans = 1; try { return f.apply(this, arguments); } finally { V.brSans = 0; } }; })(tbGarder);
/* la fiche dit « commencé » */
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { var e = brE(id); if (!e || !brA(e) || V.l35gFiche !== id || (V.b5 && V.b5Ouvert && V.b5Id === id) || (V.tb && V.tb.id === id)) return r;
  var n = brLire(id, 'n'), b = document.getElementById('b5-np'), l = app.querySelectorAll('.b5-np-g'), m = document.getElementById('tb-manque');
  b5Gardes(e).forEach(function (z, i) { var s = l[i] && l[i].querySelector('small'); if (s && brLire(id, String(i))) s.textContent = 'gardé · des changements commencés, pas encore gardés'; });
  if (n && b) b.outerHTML = '<div class="carte b5-np-c" id="br-b5"><div class="l35ft-r"><div class="b5-np-l"><span><b>' + esc((n.rg ? 'Nouveau problème · ' : '') + b5Titre(n)) + '</b><br><small>commencé, pas encore gardé pour le Mac</small></span><button type="button" class="l35tl-plus" id="b5-np" data-b5="ouvrir">Reprendre</button></div>'
    + '<button type="button" class="br-eff" id="br-eff" data-br="effacer">Effacer</button></div></div>';
  if (m && brLire(id, 'tb')) m.textContent = tbGarde(e) ? 'Gardé · des changements commencés, pas encore gardés' : 'Commencé, pas encore gardé pour le Mac';
  brBloques(e).forEach(function (k) { var h = '<div class="carte b5-np-c br-bl" data-br-k="' + k + '"><div class="b5-np-l"><span><b>' + esc(k === 'tb' ? 'Terminer le bilan' : 'Nouveau problème' + (e.br[k].rg ? ' · ' + b5Titre(e.br[k]) : '')) + '</b><br><small>commencé ici, ' + (k === 'tb' ? 'mais le Mac n’a plus rien à terminer' : 'mais il ne peut plus partir') + ' : relis, puis efface</small></span></div>'
    + brMots(e, k).map(function (x) { return '<p class="br-lu"><small>' + esc(x[0]) + '</small>' + esc(x[1]) + '</p>'; }).join('') + '<button type="button" class="br-eff" data-br="effacer" data-k="' + k + '">Effacer</button></div>';
    var c = document.getElementById('b5-np-z') || app.querySelector('.l35ft-m') || document.getElementById('l35g-fait'); if (c) c.insertAdjacentHTML('beforebegin', h); else app.insertAdjacentHTML('beforeend', h); }); } catch (z) { /* la fiche telle quelle */ } return r; }; })(l35gRendreFiche);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-br=effacer]') : null, id = V.l35gFiche; if (!el || B || !id) return;
  if (!el.dataset.sur) { el.dataset.sur = '1'; el.textContent = 'Toucher encore pour effacer ce bilan commencé'; return; } brPoser(id, el.dataset.k || 'n', null); l35gRendreFiche(id); });
/* la liste et « Tout renvoyer » le disent */
l35tsLigneJ = (function (f) { return function (L, e) { var h = f.apply(this, arguments); return typeof h === 'string' && brA(e) ? h.replace(/<\/span><\/button>/, function (m) { return '<small class="br-l">Bilan commencé, pas gardé</small>' + m; }) : h; }; })(l35tsLigneJ);
l33tFeuilleTout = (function (f) { return function () { var h = f.apply(this, arguments); try { var l = l33tListe().filter(function (e) { return l35gEstJ(e) && brA(e) && brBloques(e).length < Object.keys(e.br).length; }).map(function (e) { return e.o.n; });
  return l.length ? h + '<p class="petit" id="br-tout">' + esc('Ne part pas, commencé mais pas gardé : le bilan de ' + l.join(', ').replace(/\.$/, '') + '. « Garder pour le Mac » dans sa fiche, puis renvoie.') + '</p>' : h; } catch (z) { return h; } }; })(l33tFeuilleTout);
(function () { var st = document.createElement('style'); st.textContent = '.br-l{display:block;color:var(--prep);font-weight:600}#br-b5 #b5-np{flex:none;width:auto;padding-left:18px;padding-right:18px}.br-eff{min-height:48px;padding:4px 0;border:0;background:none;color:var(--gris);font:inherit;font-size:16px;text-align:left;text-decoration:underline}.br-lu{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}.br-lu small{display:block;color:var(--gris)}'; document.head.appendChild(st); })();
/* ===== fin du lot C de la 3.5.2-test8 (praticien) ===== */
/* ===== 3.5.2-test9, lot 4 (version 31) : les noms des tests comme au Mac, le mouvement d'abord, l'éponyme en petit ; à l'affichage seulement, le retour garde
   le nom du billet. La table est celle de l'appli (NOM_AFFICHE), le contrôle vérifie qu'elle la suit. ===== */
var L352N = {"Fulcrum":["Levier fémoral","Fulcrum"],"Biering-Sørensen":["Extenseurs du tronc tenus","Biering-Sørensen"],"CMJ":["Saut vertical contre-mouvement","CMJ"],"Drop jump":["Saut en contrebas, rebond","Drop jump"],"Drop jump, hauteur de chute":["Saut en contrebas, hauteur","Drop jump"],"Drop jump, temps de contact":["Saut en contrebas, contact","Drop jump"],"Force relative, IMTP divisé par le poids":["Tirage mi-cuisse, par kilo","IMTP relatif"],"IMTP":["Tirage isométrique mi-cuisse","IMTP"],"Squat jump":["Saut vertical sans élan","Squat jump"],"10-5 hop":["Rebonds sur place, 10 sauts","10-5 hop"],"6 m chronométré":["6 m à cloche-pied, chronométrés","6 m timed hop"],"ASLR":["Jambe tendue levée, active","ASLR"],"Bent knee fall out":["Ouverture des genoux fléchis","Bent knee fall out"],"CMJ unipodal":["Saut vertical unipodal","CMJ unipodal"],"Crossover hop":["Triple saut croisé","Crossover hop"],"Heel raise":["Montées sur pointe, une jambe","Heel raise"],"LESS en temps réel":["Réception de saut, erreurs","LESS"],"Side hop":["Sauts latéraux sur une jambe","Side hop"],"Single hop":["Saut unipodal en longueur","Single hop"],"Triple hop":["Triple saut unipodal","Triple hop"],"Y-balance antérieur":["Portée avant unipodale","Y-balance"],"Y-balance du membre supérieur":["Portées sur une main","Y-balance MS"],"Arm squeeze test":["Pression du milieu du bras","Arm squeeze"],"EAST (Roos), 3 minutes":["Mains ouvertes-fermées, 3 min","EAST, Roos"],"Flexion-rotation test":["Rotation en flexion du cou","Flexion-rotation"],"Spurling":["Compression foraminale du cou","Spurling"],"Tinel sus-claviculaire":["Percussion sus-claviculaire","Tinel"],"ULNT1 (médian)":["Tension du nerf médian, 1","ULNT1"],"ULNT2a (médian)":["Tension du nerf médian, 2","ULNT2a"],"ULNT3 (ulnaire)":["Tension du nerf ulnaire","ULNT3"],"Arc sign":["Nodule d’Achille mobile","Arc sign"],"Matles":["Position des pieds à plat ventre","Matles"],"Rotation externe (Kleiger)":["Rotation externe du pied","Kleiger"],"Royal London Hospital test":["Point d’Achille, flexion dorsale","Royal London"],"Squeeze test (syndesmose)":["Compression tibia-fibula","Squeeze test"],"Talar tilt":["Varus forcé de la cheville","Talar tilt"],"Thompson (compression du mollet)":["Compression du mollet","Thompson"],"Clic de Mulder":["Avant-pied serré, clic","Mulder"],"Conflit antéro-latéral (Molloy)":["Conflit antéro-latéral","Molloy"],"Chair test":["Se soulever d’une chaise","Chair test"],"Cozen":["Extension du poignet résistée","Cozen"],"Maudsley":["Extension du majeur résistée","Maudsley"],"Mill":["Étirement des épicondyliens","Mill"],"Moving valgus":["Valgus en mouvement","Moving valgus"],"Push-up test du coude":["Pompe au sol, paumes en haut","Push-up test"],"ULNT2b (radial)":["Tension du nerf radial","ULNT2b"],"Test d’Elson":["Extension de l’IPP résistée","Elson"],"AKE (extension active du genou)":["Extension active du genou","AKE"],"Bent-knee stretch":["Extension lente du genou fléchi","Bent-knee stretch"],"Ely":["Genou fléchi, bassin qui se lève","Ely"],"H-test d’Askling":["Jambe tendue levée vite, active","H-test, Askling"],"Modified bent-knee stretch":["Extension vive du genou fléchi","Modified bent-knee stretch"],"Puranen-Orava":["Étirement actif des ischios","Puranen-Orava"],"SLR passif":["Jambe tendue levée, souplesse","SLR passif"],"Taking off the shoe":["Chaussure retirée au pied","Taking off the shoe"],"Décline squat 25°":["Squat unipodal incliné","Decline squat"],"Extensor lag":["Défaut d’extension active","Extensor lag"],"Knee-to-wall":["Genou au mur, en fente","Knee-to-wall"],"Lachman":["Tiroir antérieur à 20°","Lachman"],"Lever sign":["Levier sous le mollet","Lever sign, Lelli"],"MPP test (plica médiale)":["Pression de la plica médiale","MPP test"],"McMurray":["Rotation en extension du genou","McMurray"],"Noble":["Pression de la bandelette","Noble"],"Ober":["Adduction de hanche, sur le côté","Ober"],"Pivot shift":["Ressaut rotatoire","Pivot shift"],"Quadriceps active test":["Quadriceps contracté à 90°","Quadriceps active test"],"Renne":["Appui unipodal, genou à 30°","Renne"],"Signe de Foucher":["Kyste poplité","Foucher"],"Step-down":["Descente de marche","Step-down"],"Test de Garrick":["Rotation interne tibia résistée","Garrick"],"Test de Hoffa":["Pression du coussinet graisseux","Hoffa"],"Thessaly":["Rotations en appui unipodal","Thessaly"],"Thomas":["Flessum de hanche","Thomas"],"AB-HEER":["Abduction-extension-RE","AB-HEER"],"FABER":["Flexion-abduction-RE","FABER, Patrick"],"FADER-R":["RI résistée en flexion-adduction","FADER-R"],"HEER":["Hyperextension-RE","HEER"],"Prone instability test de la hanche":["RE à plat ventre","Prone instability"],"Squeeze test":["Poing serré entre les genoux","Squeeze test"],"TUG":["Se lever, marcher, se rasseoir","TUG"],"Trendelenburg":["Bascule du bassin unipodal","Trendelenburg"],"FADIR":["Flexion-adduction-RI","FADIR"],"Fémoral croisé":["Genou fléchi, côté sain","Fémoral croisé"],"Gaenslen":["Torsion du bassin","Gaenslen"],"Lasègue croisé":["Jambe saine tendue levée","Lasègue croisé"],"PKB":["Genou fléchi à plat ventre","PKB, Léri"],"SLR":["Jambe tendue levée","SLR, Lasègue"],"Sacral thrust":["Poussée sur le sacrum","Sacral thrust"],"Slump":["Mise en tension neurale, assis","Slump"],"Thigh thrust":["Poussée du fémur vers la table","Thigh thrust, P4"],"Windlass":["Gros orteil relevé en charge","Windlass, Jack"],"Bowstring des poulies":["Corde d’arc des poulies","Bowstring"],"Durkan":["Pression du canal carpien","Durkan"],"Finkelstein":["Inclinaison ulnaire, pouce tenu","Finkelstein"],"Phalen":["Flexion des poignets, 1 min","Phalen"],"Press test":["Se soulever sur les poignets","Press test"],"Tinel au canal carpien":["Percussion du médian au poignet","Tinel"],"Watson":["Poussée sur le scaphoïde","Watson"],"Main sur la tête (Bakody)":["Main sur la tête, soulagement","Bakody"],"mBESS":["Équilibre, erreurs comptées","mBESS"],"Belly press":["Main appuyée sur le ventre","Belly press, Napoléon"],"Biceps load II":["Flexion du coude résistée à 120°","Biceps load II"],"CKCUEST":["Touches en planche, 15 s","CKCUEST"],"Cluster acromio-claviculaire (Cadogan)":["Signes acromio-claviculaires","Cadogan"],"Drop arm":["Descente lente du bras","Drop arm"],"Hawkins-Kennedy":["Rotation interne à 90°","Hawkins-Kennedy"],"Hyperabduction de Gagey":["Abduction, omoplate bloquée","Gagey"],"Jerk test":["Poussée postérieure du bras","Jerk test"],"Jobe":["Abduction résistée, pouce en bas","Jobe"],"Kim test":["Poussée postéro-inférieure","Kim test"],"Lag sign en rotation externe":["RE tenue après lâcher","Lag sign"],"Lift-off":["Main décollée du dos","Lift-off, Gerber"],"Neer":["Élévation passive en RI","Neer"],"O’Brien":["Flexion résistée, pouce en bas","O’Brien"],"Release":["Appréhension, pression relâchée","Release"],"Relocation":["Appréhension, tête repoussée","Relocation"],"Signe du clairon (hornblower)":["RE active à 90° d’abduction","Clairon, hornblower"],"Speed":["Flexion d’épaule résistée","Speed"],"Sulcus":["Bras tiré vers le bas","Sulcus"],"Upper cut":["Coup de poing montant résisté","Upper cut"],"10/5":["Rebonds sur place, 10 sauts","10/5"],"Side hop cheville":["Sauts latéraux, cheville","Side hop"],"Side hop genou":["Sauts latéraux, genou","Side hop"],"Side hop 30 s":["Sauts latéraux, 30 s","Side hop"],"SEBT":["Portées en étoile","SEBT"],"Heel raise unipodal":["Montées sur pointe, une jambe","Heel raise"],"Heel raise sur une marche":["Montées sur pointe, marche","Heel raise"],"Heel raise sur la planche inclinée":["Montées sur pointe, planche","Heel raise"],"ASH test I":["Poussée bras tendu, en I","ASH test"],"ASH test Y":["Poussée bras tendu, en Y","ASH test"],"ASH test T":["Poussée bras tendu, en T","ASH test"],"Squeeze des adducteurs à 0°":["Adducteurs serrés, à 0°","Squeeze"],"Squeeze des adducteurs à 45°":["Adducteurs serrés, à 45°","Squeeze"],"Squeeze des adducteurs à 90°":["Adducteurs serrés, à 90°","Squeeze"],"Squeeze adducteurs":["Adducteurs serrés","Squeeze"],"Squeeze long levier":["Adducteurs serrés, long levier","Squeeze"]};
var L352N_DE = {}, L352N_RE = null;
function l352nMin(s) { return /^[A-ZÉ][a-zéè]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
function l352nMots(n) { var a = L352N[n]; return a ? n + ' ' + a[0] : n; }
(function () { var k = Object.keys(L352N), l = []; k.forEach(function (x) { L352N_DE[x] = x; L352N_DE[l352nMin(x)] = L352N_DE[l352nMin(x)] || x; }); l = Object.keys(L352N_DE).sort(function (a, b) { return b.length - a.length; }).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
  L352N_RE = new RegExp('^([✓+] )?(' + l.join('|') + ')(?=$|, | [DG](?:$|[ ,])| · | : | [≥≤<>] | [+−-](?:$|[ ,]))'); })();
function l352nPeindre(r) { if (!r || r.nodeType !== 1 || r.closest('textarea,script,style,input,svg,[contenteditable],.l352n')) return; var w = document.createTreeWalker(r, 4), T = [], n;
  while ((n = w.nextNode())) { var t = n.nodeValue.trim(), m = t.length > 2 ? L352N_RE.exec(t) : null; if (m && n.parentElement && !n.parentElement.closest('textarea,script,style,svg,option,[contenteditable],.l352n')) T.push([n, m, t]); }
  T.forEach(function (x) { var m = x[1], k = L352N_DE[m[2]], a = L352N[k], v = x[0].nodeValue, s = document.createElement('span'), p = x[0].parentNode, f = document.createDocumentFragment(); s.className = 'l352n'; s.textContent = m[2] === k ? a[0] : l352nMin(a[0]);
    if (a[1]) { var e = document.createElement('small'); e.className = 'l352n-p'; e.textContent = ' · ' + a[1]; s.appendChild(e); }
    f.appendChild(document.createTextNode(/^\s*/.exec(v)[0] + (m[1] || ''))); f.appendChild(s); f.appendChild(document.createTextNode(x[2].slice(m[0].length) + /\s*$/.exec(v)[0])); if (/flex|grid/.test(getComputedStyle(p).display)) { var u = document.createElement('span'); u.appendChild(f); f = u; } p.replaceChild(f, x[0]); }); }
(function () { try { var st = document.createElement('style'); st.textContent = '.l352n-p{font-size:14px;font-weight:400;color:var(--gris)}'; document.head.appendChild(st);
  new MutationObserver(function (l) { l.forEach(function (m) { [].forEach.call(m.addedNodes, function (x) { var r = x.nodeType === 1 ? x : x.parentElement; if (r && r.isConnected) l352nPeindre(r); }); }); }).observe(document.body, {childList: true, subtree: true}); } catch (e) {} })();
/* ===== fin du lot 4 de la 3.5.2-test9 (praticien) ===== */
/* ===== 3.6, lot 8 (version 33) : un effort noté sans rien cocher coche les exercices prévus ; une fiche dont le début est noté se rouvre sur « Pendant » ;
   « + Nouveau problème » en lien au pied de « Au début ». Rien de neuf dans le billet ni dans le retour : s.exT ne quitte pas ce téléphone (1, ces coches viennent de l'effort et
   repartent avec lui ; 2, il y a touché, plus rien ne se coche seul). ===== */
function l368Entree(id) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; return e && e.s && typeof e.s === 'object' ? {J: J, e: e} : null; }
/* les exercices préparés pour aujourd'hui, quand la liste les nomme tous ; une préparation d'un autre jour ne se coche pas seule */
function l368Exos(e) { var o = e.o, L = o.tl && Array.isArray(o.xe) && o.xe[0] === 0 ? l35tsLignes(e) : []; return !L.some(function (x) { return typeof x.r === 'number'; }) || l35tsSigOk(o) ? L : []; }
l35tlClic = (function (f) { return function (el) { var r = f.apply(this, arguments); if (el.dataset.l35tl !== 'rpe') return r;
  try { var z = l368Entree(el.dataset.id), s = z && z.e.s, L = z ? l368Exos(z.e) : []; if (!L.length) return r; var st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}, ch = 0;
    if (s.rpe && !s.exT && !L.some(function (x) { return x.st.f; })) { L.forEach(function (x) { st[x.k] = Object.assign(st[x.k] || {}, {f: 1}); }); s.exT = 1; ch = 1; }
    else if (!s.rpe && s.exT === 1) { L.forEach(function (x) { if (!st[x.k]) return; delete st[x.k].f; if (!Object.keys(st[x.k]).length) delete st[x.k]; }); delete s.exT; ch = 1; }   /* touché par erreur, retiré : tout revient */
    if (!Object.keys(st).length) delete s.ex; if (ch) { l33tEcrire(z.J); l35tlRedessiner(z.e.id); } } catch (x) { /* l'effort est noté, les coches restent à la main */ } return r; }; })(l35tlClic);
function l368Touche(id) { try { var z = l368Entree(id); if (z && z.e.s.exT === 1) { z.e.s.exT = 2; l33tEcrire(z.J); } } catch (x) { /* rien */ } }
l35tsClic = (function (f) { return function (el) { var a = el.dataset.l35tsX; if (a !== 'plus' && a !== 'kg') l368Touche(el.dataset.id); return f.apply(this, arguments); }; })(l35tsClic);
app.addEventListener('input', function (ev) { var t = ev.target; if (t && t.dataset && t.dataset.l35tsIn === 'kg' && !B) l368Touche(t.dataset.id); });
/* l'onglet choisi (ou celui de la fiche rouverte) reste souligné tant que la page n'a pas défilé (48 px) : une ligne qui grandit quand on coche ne le change plus */
l35ftSuivre = (function (f) { return function () { var r = f.apply(this, arguments), y = Math.round(window.scrollY || 0), v = V.l35ftVise, nav = document.getElementById('l35ft-nav'); if (!v || !nav) { V.l368V = null; return r; }
  if (V.l368V !== v) { V.l368V = v; V.l368Y = y; } else if (Math.abs(V.l368Y - y) > 48) return r;
  var l = [].slice.call(nav.querySelectorAll('button')); if (l.some(function (b) { return b.getAttribute('data-m') === v; })) l.forEach(function (b) { var on = b.getAttribute('data-m') === v; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'true' : 'false'); }); return r; }; })(l35ftSuivre);
/* rouverte par la liste, par les flèches ou au retour d'une grille ; au premier passage, toujours en haut. Le début est noté quand sa pastille l'est */
l35gRendreFiche = (function (f) { return function (id) { var neuf = V.l35gFiche !== id || !document.getElementById('l35g-nom'), y = V.l35tsY != null ? V.l35tsY : V.l35tlY, r; if (neuf) V.l35ftVise = null; r = f.apply(this, arguments); try {
  if (V.l35gFiche !== id || (V.b5 && V.b5Ouvert && V.b5Id === id) || (V.tb && V.tb.id === id)) return r;
  var b = document.getElementById('b5-np'), z = document.getElementById('b5-np-z'), c = document.querySelector('#l35ft-deb .l35ft-c');
  if (b && z && c && b.parentNode === z) { var g = document.createElement('div'); g.className = 'l35ft-r l368-np'; b.classList.add('l35ts-plus'); g.appendChild(b); c.appendChild(g); if (!z.firstChild) z.parentNode.removeChild(z);
    if (y != null && Math.abs((window.scrollY || 0) - y) > 1) { window.scrollTo(0, y); l35ftSuivre(); } }   /* le bouton déplacé après coup : la page garde sa hauteur et ne saute pas quand on coche */
  if (!neuf) return r; var L = l33tListe(), e = L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0], p = document.getElementById('l35ft-pen');
  if (!e || !p || !document.getElementById('l35ft-deb') || !(l35gBilan(L, e).cr || []).some(function (k) { return k.k === 'dem' && k.on; })) return r;
  V.l368V = null; V.l35ftVise = 'l35ft-pen'; p.scrollIntoView({block: 'start'}); l35ftSuivre(); } catch (x) { /* la fiche telle quelle */ } return r; }; })(l35gRendreFiche);
/* ===== fin du lot 8 de la 3.6 (praticien) ===== */
/* ===== 3.6, lot 10 (version 33) : la batterie de tests, un test par écran, côté sain d'abord, la douleur et le repos. Le billet porte ba : [côté atteint, [[sorte, [tests]]], box] ;
   gardé sur ce téléphone à chaque chiffre (e.s.ba) ; le retour porte ba : [[sorte, [[test, [gauche ou seul], [droite], douleur]]]]. Le téléphone ne mesure rien ; « Terminer » se fait au Mac. ===== */
/* la table des tests, la même au Mac (L3610_T), on ajoute à la fin : nom, unité, cases, deux côtés, repos en s (pliométrie, puis force et membre supérieur) */
var L3610T = [['CMJ', 'cm', 3, 0, 60, 60], ['Squat jump', 'cm', 3, 0, 60, 60], ['CMJ unipodal', 'cm', 3, 1, 60, 60], ['Heel raise sur la planche inclinée', 'rép.', 1, 1, 60, 120], ['Drop jump', 'RSI', 3, 0, 60, 60], ['10/5', 'RSI', 1, 0, 60, 60], ['Side hop cheville', 's', 2, 1, 60, 60],
  ['Mollet, harnais et Tindeq', 'kg', 3, 1, 60, 60], ['Leg extension', '', ['kg', 'RIR', '1RM'], 1, 60, 60], ['Ischio-jambiers 90/90', 'kg', 3, 1, 60, 30], ['Side hop genou', '', ['Contacts', 'Erreurs'], 1, 180, 180], ['IMTP', 'kg', 3, 0, 60, 60], ['Adducteurs, long levier', 'kg', 3, 1, 60, 30], ['Abducteurs, long levier', 'kg', 3, 1, 60, 30], ['Isométrie soléaire', 'kg', 3, 1, 60, 60],
  ['Lancer de medecine-ball assis', 'cm', 3, 0, 60, 30], ['ASH test I', 'kg', 3, 1, 60, 30], ['ASH test Y', 'kg', 3, 1, 60, 30], ['ASH test T', 'kg', 3, 1, 60, 30], ['Rotation externe d’épaule, assis', 'kg', 3, 1, 60, 30], ['Rotation interne d’épaule, assis', 'kg', 3, 1, 60, 30], ['CKCUEST', 'touches', 3, 0, 60, 45], ['Y-balance du membre supérieur', 'cm', ['Méd.', 'Inf.-lat.', 'Sup.-lat.'], 1, 60, 30], ['Isométrie quadriceps 60°', 'kg', 3, 1, 60, 60],
  ['Squeeze à deux jambes', 'kg', 3, 0, 60, 60], ['Abducteurs à deux jambes', 'kg', 3, 0, 60, 60]];
var L3610N = ['Pliométrie', 'Force', 'Membre supérieur'], L3610 = null, L3610H = null;
function l3610Nb(v) { v = String(v == null ? '' : v).trim(); return /^\d{1,4}([.,]\d{1,2})?$/.test(v) ? Number(v.replace(',', '.')) : null; }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.k && Array.isArray(b.ba) && Array.isArray(b.ba[1])) {
    var l = b.ba[1].slice(0, 3).map(function (z) { if (!Array.isArray(z) || !L3610N[z[0]] || !Array.isArray(z[1])) return null; var t = z[1].filter(function (i, k, a) { return Number.isInteger(i) && L3610T[i] && a.indexOf(i) === k; }).slice(0, 30); return t.length ? [z[0], t] : null; }).filter(Boolean), bx = Number(b.ba[2]);
    if (l.length) o.ba = [b.ba[0] === 'G' || b.ba[0] === 'D' ? b.ba[0] : '', l, bx > 0 && bx < 100 ? bx : 0]; } } catch (z) { /* sans la batterie */ } return o; }; })(l35gEntree);
function l3610E(id) { return l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0] || null; }
function l3610S(e, so) { var a = e && e.s && e.s.ba && typeof e.s.ba === 'object' ? e.s.ba[so] : null; return a && typeof a === 'object' ? a : {}; }
function l3610Cotes(e, i) { return L3610T[i][3] ? (e.o.ba[0] === 'G' ? ['D', 'G'] : ['G', 'D']) : ['']; }
function l3610Fait(z, i) { return ['', 'G', 'D'].some(function (c) { return ((z.v || {})[i + c] || []).some(function (v) { return l3610Nb(v) != null; }); }); }
function l3610Ecrire(f) { var F = L3610, J = l33tLire(), e = F && J.L.filter(function (x) { return x.id === F.id && l35gEstJ(x); })[0]; if (!e || !e.o.ba) return; var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}; if (!s.ba || typeof s.ba !== 'object') s.ba = {}; var z = s.ba[F.so] = s.ba[F.so] && typeof s.ba[F.so] === 'object' ? s.ba[F.so] : {}; ['v', 'd', 'x'].forEach(function (k) { if (!z[k] || typeof z[k] !== 'object') z[k] = {}; }); f(z); s.h = Date.now(); e.r = 0; l33tEcrire(J); }
function l3610Lot(e, so) { return ((e.o.ba[1].filter(function (z) { return z[0] === so; })[0]) || [0, []])[1]; }
function l3610Html() { var F = L3610, e = l3610E(F.id), T = l3610Lot(e, F.so), i = T[F.i], t = L3610T[i], z = l3610S(e, F.so), v = z.v || {}, d = (z.d || {})[i], cs = Array.isArray(t[2]) ? t[2] : null, n = cs ? cs.length : t[2], sl = t[4 + (F.so ? 1 : 0)], h = '';
  if (i === 10 && F.so) { cs = null; n = 1; }
  var u = i === 10 && F.so ? 'sauts' : t[1], sous = [u, i === 4 && e.o.ba[2] ? 'box ' + e.o.ba[2] + ' cm' : '', !F.so && [0, 1, 2, 4, 5].indexOf(i) >= 0 ? 'mains sur les hanches' : ''].filter(Boolean).join(', ');
  h += '<div class="l3610-t"><button type="button" class="l26e1-ret" data-l3610="fermer" aria-label="Revenir à la fiche">' + L26E1_CHEV + '</button><h2>' + esc(e.o.n || '') + '<small>' + L3610N[F.so] + ' · ' + (F.i + 1) + ' sur ' + T.length + '</small></h2></div><div class="l3610-pr" aria-hidden="true"><i style="width:' + Math.round((F.i + 1) / T.length * 100) + '%"></i></div>';
  h += '<div class="l3610-c"><div class="l3610-n"><b>' + esc(t[0]) + '</b>' + (sous ? ' <span>· ' + esc(sous) + '</span>' : '') + '</div>' + (cs ? '<div class="l3610-l l3610-e"><span></span>' + cs.map(function (x) { return '<small>' + esc(x) + '</small>'; }).join('') + '</div>' : '');
  l3610Cotes(e, i).forEach(function (c) { var nom = c === 'G' ? 'Gauche' : c === 'D' ? 'Droite' : 'Essais', a = v[i + c] || []; h += '<div class="l3610-l"><b>' + (n === 1 && !c ? 'Résultat' : nom) + '</b>'; for (var j = 0; j < n; j++) h += '<input inputmode="decimal" autocomplete="off" maxlength="7" data-l3610v="' + i + c + '" data-j="' + j + '" value="' + esc(a[j] == null ? '' : a[j]) + '" aria-label="' + esc(t[0] + ', ' + nom.toLowerCase() + ', ' + (cs ? cs[j] : 'essai ' + (j + 1))) + '">'; h += '</div>'; });
  h += '<div class="l3610-q">Douleur</div><div class="l35tl-cur l35tl-onze l3610-d" role="group" aria-label="Douleur, de 0 à 10">'; for (var k = 0; k <= 10; k++) h += '<button type="button" data-l3610="d" data-v="' + k + '" aria-pressed="' + (d === k) + '">' + k + '</button>'; h += '</div>' + (d > 3 ? '<p class="petit">Au-delà de 3, ce test s’arrête.</p>' : '');
  h += '<button type="button" class="btn sec l3610-re" id="l3610-re" data-l3610="repos" data-s="' + sl + '">' + l3610Repos(sl) + '</button></div>';
  if (T.length > 1) h += '<div class="l3610-c l3610-a">' + T.map(function (x, q) { return q === F.i ? '' : '<button type="button" data-l3610="aller" data-v="' + q + '"><b>' + esc(L3610T[x][0]) + '</b><span>' + ((z.x || {})[x] ? 'pas fait' : l3610Fait(z, x) ? '✓' : L3610T[x][3] ? '2 côtés' : '') + '</span></button>'; }).join('') + '</div>';
  return '<div class="l3610-z">' + h + '</div><div class="l3610-b"><button type="button" class="btn sec" data-l3610="non" aria-pressed="' + !!(z.x || {})[i] + '">Pas fait</button><button type="button" class="btn" data-l3610="suite">' + (F.i < T.length - 1 ? 'Test suivant' : 'Fini') + '</button></div>'; }
function l3610Repos(s) { var r = L3610 && L3610.fin ? Math.ceil((L3610.fin - Date.now()) / 1000) : 0; if (r > 0) return 'Repos : ' + (r >= 60 ? Math.floor(r / 60) + ' min ' + String(r % 60).padStart(2, '0') : r + ' s'); return 'Repos ' + (s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + s % 60 : '') : s + ' s'); }
function l3610Stop() { if (L3610H) { clearInterval(L3610H); L3610H = null; } if (L3610) L3610.fin = 0; }
function l3610Peindre(haut) { var el = document.getElementById('l3610'); if (!L3610 || !l3610E(L3610.id)) { l3610Fermer(); return; } if (!el) { el = document.createElement('div'); el.id = 'l3610'; el.className = 'l3610'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Batterie de tests'); document.body.appendChild(el); }
  var z0 = el.querySelector('.l3610-z'), y = z0 && !haut ? z0.scrollTop : 0; el.innerHTML = l3610Html(); el.querySelector('.l3610-z').scrollTop = y; document.documentElement.classList.add('l352ce-ouv'); }
function l3610Fermer() { var el = document.getElementById('l3610'), id = L3610 && L3610.id; l3610Stop(); L3610 = null; if (el) el.remove(); document.documentElement.classList.remove('l352ce-ouv'); if (id && V.l35gFiche === id) l35tsRedessiner(id); }
document.addEventListener('click', function (ev) { var b = ev.target.closest ? ev.target.closest('[data-l3610]') : null, a = b && b.dataset.l3610, F = L3610; if (!b) return;
  if (a === 'ouvrir') { var e = l3610E(b.dataset.id), so = Number(b.dataset.v); if (!e || !e.o.ba || B) return; var T = l3610Lot(e, so), z = l3610S(e, so), i = T.findIndex(function (x) { return !l3610Fait(z, x) && !(z.x || {})[x]; }); if (!T.length) return; L3610 = {id: e.id, so: so, i: i < 0 ? 0 : i, fin: 0}; l3610Peindre(1); return; }
  if (!F) return; var e2 = l3610E(F.id), L = e2 ? l3610Lot(e2, F.so) : [], cur = L[F.i], suite = function () { l3610Stop(); if (F.i < L.length - 1) { F.i++; l3610Peindre(1); } else l3610Fermer(); };
  if (a === 'fermer' || !e2) l3610Fermer(); else if (a === 'suite') suite(); else if (a === 'aller') { l3610Stop(); F.i = Math.max(0, Math.min(L.length - 1, Number(b.dataset.v) || 0)); l3610Peindre(1); }
  else if (a === 'non') { var on = false; l3610Ecrire(function (z) { if (z.x[cur]) delete z.x[cur]; else { z.x[cur] = 1; on = true; } }); if (on) suite(); else l3610Peindre(); }
  else if (a === 'd') { var v = Number(b.dataset.v); l3610Ecrire(function (z) { if (z.d[cur] === v) delete z.d[cur]; else z.d[cur] = v; }); l3610Peindre(); }
  else if (a === 'repos') { if (F.fin) { l3610Stop(); b.textContent = l3610Repos(Number(b.dataset.s)); return; } F.fin = Date.now() + Number(b.dataset.s) * 1000; b.textContent = l3610Repos(Number(b.dataset.s)); L3610H = setInterval(function () { var x = document.getElementById('l3610-re'), fini = !L3610 || !L3610.fin || L3610.fin <= Date.now(); if (fini) { l3610Stop(); try { if (navigator.vibrate) navigator.vibrate(300); } catch (z) { /* sans vibration */ } } if (x) x.textContent = fini ? 'Repos fini' : l3610Repos(Number(x.dataset.s)); }, 250); } });
document.addEventListener('input', function (ev) { var t = ev.target; if (!t.dataset || t.dataset.l3610v == null || !L3610) return; var k = t.dataset.l3610v, j = Number(t.dataset.j), v = t.value.trim(); t.setAttribute('aria-invalid', String(!!v && l3610Nb(v) == null)); l3610Ecrire(function (z) { var a = z.v[k] = Array.isArray(z.v[k]) ? z.v[k] : []; while (a.length < j) a.push(''); a[j] = v; delete z.x[parseInt(k, 10)]; if (!a.some(Boolean)) delete z.v[k]; }); });
document.addEventListener('keydown', function (ev) { var t = ev.target; if (ev.key !== 'Enter' || !t.dataset || t.dataset.l3610v == null) return; ev.preventDefault(); var l = [].slice.call(document.querySelectorAll('#l3610 [data-l3610v]')), n = l[l.indexOf(t) + 1]; if (n) n.focus(); else t.blur(); });
/* la fiche : une rangée dans « Pendant la séance », au-dessous des exercices */
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { var e = l3610E(id), pc = app.querySelector('#l35ft-pen .l35ft-c'); if (!e || !e.o.ba || !pc || V.l35gFiche !== id || document.getElementById('l3610-f')) return r; var c = document.createElement('section'); c.className = 'carte l35ft-r l3610-f'; c.id = 'l3610-f';
    c.innerHTML = '<div class="l35tl-ch' + (e.o.ba[1].length < 3 ? ' l35ft-eq' : '') + '">' + e.o.ba[1].map(function (z) { var s = l3610S(e, z[0]), n = z[1].filter(function (i) { return l3610Fait(s, i) || (s.x || {})[i]; }).length; return '<button type="button" data-l3610="ouvrir" data-id="' + esc(e.id) + '" data-v="' + z[0] + '">' + L3610N[z[0]] + (n ? ' · ' + n + '/' + z[1].length : '') + ' ›</button>'; }).join('') + '</div>'; c.insertBefore(l35ftQ('Batterie de tests'), c.firstChild); pc.appendChild(c); } catch (z) { /* la fiche sans la batterie */ } return r; }; })(l35gRendreFiche);
function l3610Retour(e) { if (!e.o.ba) return []; return e.o.ba[1].map(function (b) { var z = l3610S(e, b[0]), T = []; b[1].forEach(function (i) { if ((z.x || {})[i] || !l3610Fait(z, i)) return; var li = function (c) { return ((z.v || {})[i + c] || []).map(l3610Nb); }, d = (z.d || {})[i], y = L3610T[i][3] ? [i, li('G'), li('D')] : [i, li(''), []]; if (Number.isInteger(d)) y.push(d); T.push(y); }); return T.length ? [b[0], T] : null; }).filter(Boolean); }
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var l = r ? l3610Retour(e) : []; if (l.length) r.ba = l; } catch (z) { /* sans la batterie */ } return r; }; })(l35tlRetourJ);
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); try { if (l3610Retour(e).length) c.note = true; } catch (z) { /* rien */ } return c; }; })(l35tlCompte);
(function () { var st = document.createElement('style'); st.textContent = '.l3610{position:fixed;inset:0;z-index:60;background:var(--fond);color:var(--encre);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}.l3610-z{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding-bottom:16px}'
  + '.l3610-t{display:flex;align-items:center;gap:8px;padding:8px 16px}.l3610-t h2{margin:0;font-size:20px;flex:1}.l3610-t small{display:block;font-size:14px;font-weight:400;color:var(--gris)}.l3610-r{width:44px;height:44px;border:0;background:none;color:inherit;font-size:28px;line-height:1}.l3610-pr{height:4px;background:var(--filet)}.l3610-pr i{display:block;height:4px;background:var(--encre)}'
  + '.l3610-c{background:var(--carte);border:1px solid var(--filet);border-radius:10px;margin:16px;padding:16px}.l3610-n b{font-size:18px}.l3610-n > span:not(.l352n),.l3610-a button > span{color:var(--gris);font-size:14px}.l3610-l{display:grid;grid-template-columns:72px repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;align-items:center;margin-top:14px}.l3610-l{grid-template-columns:72px}.l3610-e{margin-top:10px}.l3610-e small{text-align:center;color:var(--gris);font-size:14px}'
  + '.l3610-l input{height:56px;width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--filet);border-radius:10px;background:var(--carte);color:inherit;text-align:center;font-family:inherit;font-size:20px;font-weight:600;line-height:1;padding:0 2px}.l3610-l input[aria-invalid=true]{border-color:var(--alerte,#B3261E)}.l3610-q{font-weight:600;margin:18px 0 8px}.l3610-re{margin-top:18px;width:100%;font-variant-numeric:tabular-nums}'
  + '.l3610-a{padding:4px 16px}.l3610-a button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:48px;border:0;border-top:1px solid var(--filet);background:none;color:inherit;font:inherit;text-align:left;padding:8px 0}.l3610-a button:first-child{border-top:0}.l3610-a b{font-weight:600}.l3610-a button > span{flex:none}'
  + '.l3610-b{display:grid;grid-template-columns:1fr 1.4fr;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--filet);background:var(--fond)}.l3610-b .btn{margin:0;min-height:50px}'; document.head.appendChild(st); })();
/* ===== fin du lot 10 de la 3.6 (praticien) ===== */
/* ===== 3.7, lot 10 (l37te), page du praticien : Testing, pour n'importe quel patient de la journée. L'entrée porte tg = [la personne, le testing] (outils/testing/compact.js) ; la fiche
   ouvre testing.html, qui range ce qui est noté dans l'entrée (s.tg) ; le retour de la journée le porte (tg). Effacer un patient efface aussi son testing. ===== */
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.k && Array.isArray(b.tg) && b.tg[0] && typeof b.tg[0] === 'object' && b.tg[1] && /^[A-Za-z0-9]{6,40}$/.test(String(b.tg[1].i || ''))) o.tg = [b.tg[0], b.tg[1]]; } catch (z) { /* sans Testing */ } return o; }; })(l35gEntree);
function l37teNote(e) { var t = e && e.s && e.s.tg; return t && typeof t === 'object' && t.s && typeof t.s === 'object' ? t : null; }
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments), t = l37teNote(e); if (r && t) r.tg = t; return r; }; })(l35tlRetourJ);
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); if (l37teNote(e)) c.note = true; return c; }; })(l35tlCompte);
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { var e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0], pc = app.querySelector('#l35ft-pen .l35ft-c'); if (!e || !e.o.tg || !pc || V.l35gFiche !== id || document.getElementById('l37te-f')) return r;
    var t = l37teNote(e), a = e.o.tg[1], n = t ? Object.keys(t.s).length : a.s ? Object.keys(a.s).length : 0, fin = t ? t.f : a.f, c = document.createElement('section'); c.className = 'carte l35ft-r l3610-f'; c.id = 'l37te-f';
    c.innerHTML = '<div class="l35tl-ch l35ft-eq"><button type="button" data-l37te="' + esc(e.id) + '">Testing' + (n ? ' · ' + pl(n, 'test') + (fin === 1 ? '' : ', à finir') : '') + ' ›</button></div>'; c.insertBefore(l35ftQ('Testing'), c.firstChild); pc.appendChild(c); } catch (z) { /* la fiche sans Testing */ } return r; }; })(l35gRendreFiche);
app.addEventListener('click', function (ev) { var b = ev.target.closest ? ev.target.closest('[data-l37te]') : null; if (b && !B) location.href = 'testing.html#j=' + b.dataset.l37te; });
l33tOter = (function (f) { return function (id) { try { var e = l33tListe().filter(function (x) { return x.id === id; })[0], t = e && e.o && e.o.tg && e.o.tg[1]; if (t) localStorage.removeItem('tg:' + t.i); } catch (z) { /* rien */ } return f.apply(this, arguments); }; })(l33tOter);
/* au retour de Testing : la fiche du patient, pas la liste ; le retour du navigateur peut rendre la page telle qu'elle était */
function l37teRevenir() { var id = ''; try { id = sessionStorage.getItem('l37te-retour') || ''; sessionStorage.removeItem('l37te-retour'); } catch (z) { /* rien */ } if (id && !B && l33tListe().some(function (x) { return x.id === id; })) l33tOuvrirId(id); }
window.addEventListener('pageshow', function (ev) { if (ev.persisted && !B && V.l35gFiche && document.getElementById('l35g-fait')) l35gRendreFiche(V.l35gFiche); l37teRevenir(); });
/* ===== fin du lot 10 de la 3.7 (praticien) ===== */
/* ===== 3.6.2, lot VT (l36vt), page du praticien (demande d'Antoine du 23/12 : « Pouvoir sélectionner comme note manuel renfo et autre et faire apparaître
   exercice que avec renforcement », « S'inspirer de note dans l'appli ») : dans « Pendant la séance », « Séance de » Renfo, Manuelle, Autre, plusieurs
   possibles, les mots et les listes de « Noter » au Mac. Les exercices et l'effort viennent avec Renfo, les techniques avec Manuelle, le reste avec Autre.
   L'entrée porte vo (le type que le Mac propose, d'après le lieu ou la note du jour), vc (ce qui est déjà coché au Mac), vh (les techniques cachées dans
   Réglages). Sans vo (un lien d'avant) : la fiche d'avant. Gardé sur ce téléphone : s.vo (le type choisi), s.vt {clé : 1 cochée, 0 retirée}, s.vp (1 : déjà
   parti une fois, une correction repart toujours). Le retour porte vd (le type proposé), vo (choisi ici), vt (cochées), vr (retirées, le Mac les avait).
   Rien ne se perd : Renfo retiré, des exercices préparés pour aujourd'hui ou déjà cochés restent sur une ligne, « Voir › » les rouvre ; les cochés partent. ===== */
var L36VT_VO = [['renfo', 'Renfo'], ['manuelle', 'Manuelle'], ['autre', 'Autre']];
var L36VT_MA = [['mobilisation', 'Mobilisation'], ['mulligan', 'Mulligan'], ['mdt', 'McKenzie'], ['massage', 'Massage'], ['etirements', 'Étirements'], ['levees-tension', 'Levées de tension'], ['choc', 'Ondes de choc'], ['bfr', 'BFR'], ['electro', 'Électro']];
var L36VT_AU = [['reevaluation', 'Réévaluation'], ['education', 'Éducation'], ['motivationnel', 'Entretien motivationnel'], ['programme', 'Mise en place du programme'], ['tests-jour', 'Tests du jour']];
function l36vtCles(l, T) { return T.map(function (x) { return x[0]; }).filter(function (k) { return Array.isArray(l) && l.indexOf(k) >= 0; }); }
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments); try { if (o && o.tl && o.xe && Array.isArray(b.vo)) { o.vo = l36vtCles(b.vo, L36VT_VO);
    var c = l36vtCles(b.vc, L36VT_MA.concat(L36VT_AU)), h = l36vtCles(b.vh, L36VT_MA); if (c.length) o.vc = c; if (h.length) o.vh = h; } } catch (z) { /* la fiche sans le type */ } return o; }; })(l35gEntree);
/* le type proposé (null : un lien d'avant, pas de choix ; un patient ajouté ici : rien de proposé), puis le type à l'écran */
function l36vtDefaut(o) { return !o || !o.tl || !o.xe ? null : Array.isArray(o.vo) ? o.vo : o.hj ? [] : null; }
function l36vtChoix(o, s) { var d = l36vtDefaut(o); return d && s && Array.isArray(s.vo) ? s.vo : d; }
function l36vtCoches(s) { var x = (s && s.ex) || {}; return Object.keys(x).filter(function (k) { return x[k] && x[k].f; }).length; }
function l36vtCache(e) { var c = l36vtChoix(e.o, e.s); return !!c && c.indexOf('renfo') < 0; }
function l36vtTouche(s) { return !!s && (Array.isArray(s.vo) || !!s.vp || !!(s.vt && Object.keys(s.vt).length)); }
function l36vtOn(e, k) { var t = (e.s || {}).vt || {}; return t[k] != null ? !!t[k] : (e.o.vc || []).indexOf(k) >= 0; }
/* les cases d'un type ; les ondes de choc ont déjà leur carte (réglages compris) quand le patient en a */
function l36vtListe(e, t) { var o = e.o; return t === 'autre' ? L36VT_AU : t === 'manuelle' ? L36VT_MA.filter(function (x) { return !(x[0] === 'choc' && o.oc) && ((o.vh || []).indexOf(x[0]) < 0 || l36vtOn(e, x[0])); }) : []; }
/* l'effort garde sa règle du 15/12 (des exercices préparés ou cochés) et part avec Renfo ; un effort déjà noté ou des exercices cochés le gardent */
l35ft2Renfo = (function (f) { return function (o, s) { var c = l36vtChoix(o, s); return f.apply(this, arguments) && (!c || c.indexOf('renfo') >= 0 || !!(s && s.rpe) || l36vtCoches(s) > 0); }; })(l35ft2Renfo);
function l36vtB(e, a, k, on, lab) { return '<button type="button" data-l36vt="' + a + '" data-id="' + esc(e.id) + '" data-k="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(lab) + '</button>'; }
function l36vtLigne(e) { var d = e.o.xe[0] === 0 ? e.o.xe.length - 1 : 0, n = l36vtCoches(e.s); if (!d && !n) return '';
  var t = [d ? d + (d > 1 ? ' exercices préparés' : ' exercice préparé') : '', n ? n + (d ? '' : n > 1 ? ' exercices' : ' exercice') + (n > 1 ? ' cochés, gardés' : ' coché, gardé') : ''].filter(Boolean).join(' · ');
  return '<button type="button" class="l36vt-ex" id="l36vt-ex" data-l36vt="voir" data-id="' + esc(e.id) + '" data-k="renfo"><span>' + t + '</span><b>Voir ›</b></button>'; }
function l36vtHtml(e) { var c = l36vtChoix(e.o, e.s), h = '<div class="l35tl-ch l35ft-eq" role="group" aria-label="Séance de, plusieurs possibles">' + L36VT_VO.map(function (x) { return l36vtB(e, 'vo', x[0], c.indexOf(x[0]) >= 0, x[1]); }).join('') + '</div>';
  if (c.indexOf('renfo') < 0) h += l36vtLigne(e);
  [['manuelle', 'Techniques'], ['autre', 'Autre']].forEach(function (t) { if (c.indexOf(t[0]) < 0) return;
    h += '<div class="l35tl-q l35tl-q2">' + t[1] + '</div><div class="l35tl-ch l36vt-l" role="group" aria-label="' + t[1] + '">' + l36vtListe(e, t[0]).map(function (x) { return l36vtB(e, 'vt', x[0], l36vtOn(e, x[0]), x[1]); }).join('') + '</div>'; });
  return h; }
l35ftRanger = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var x = document.querySelector('#l35ft-pen #l35ts-ex'); if (!x || !l36vtChoix(e.o, e.s) || document.getElementById('l36vt')) return r;
  var s = document.createElement('section'), q = l35ftQ('Séance de', 'plusieurs possibles'), ca = l36vtCache(e); s.className = 'l35ft-r l36vt'; s.id = 'l36vt'; s.innerHTML = l36vtHtml(e); if (ca && l36vtTouche(e.s)) q.appendChild(l35ftPz());
  s.insertBefore(q, s.firstChild); x.parentNode.insertBefore(s, x); if (ca) x.parentNode.removeChild(x); } catch (z) { /* la fiche avec ses exercices, sans le choix */ } return r; }; })(l35ftRanger);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l36vt]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0;
  var a = el.dataset.l36vt, k = el.dataset.k, id = el.dataset.id, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0], d = e && l36vtDefaut(e.o); if (!d) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}; if (e.r) s.vp = 1;
  if (a === 'vt') { var t = s.vt = s.vt && typeof s.vt === 'object' ? s.vt : {}, on = !l36vtOn(e, k); if (on === ((e.o.vc || []).indexOf(k) >= 0)) delete t[k]; else t[k] = on ? 1 : 0; if (!Object.keys(t).length) delete s.vt; }
  else { var c = l36vtChoix(e.o, s).slice(), i = c.indexOf(k); if (i < 0) c.push(k); else if (a === 'vo') c.splice(i, 1); c = l36vtCles(c, L36VT_VO); if (c.join() === d.join()) delete s.vo; else s.vo = c; }
  s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); });
/* ce qui compte : sans Renfo, la question des exercices devient celle de la séance, notée dès qu'on touche le type ou une case */
l35tlCompte = (function (f) { return function (e) { if (!l36vtChoix(e.o, e.s)) return f.apply(this, arguments); var ca = l36vtCache(e) && !l36vtCoches(e.s), t = l36vtTouche(e.s), c = f.call(this, ca ? Object.assign({}, e, {o: Object.assign({}, e.o, {xe: undefined, vo: [], hj: 0})}) : e);
  if (ca) { c.N++; if (t) c.n++; } if (t) c.note = true; return c; }; })(l35tlCompte);
l35tsCrans = (function (f) { return function (L, e) { var c = f.apply(this, arguments); try { if (l36vtChoix(e.o, e.s) && l36vtCache(e) && l36vtTouche(e.s)) c.forEach(function (x) { if (x.k === 'ex') x.on = true; }); } catch (z) { /* les crans d'avant */ } return c; }; })(l35tsCrans);
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var d = l36vtDefaut(e.o), s = e.s || {}; if (!r || !d) return r;
  if (!l36vtTouche(s) && !Object.keys(r).some(function (k) { return ['e', 't', 'pv', 'm', 'd', 'h', 'tg', 'np'].indexOf(k) < 0; })) return r;   /* l43at */
  var c = l36vtChoix(e.o, s), T = [], R = []; ['manuelle', 'autre'].forEach(function (t) { if (c.indexOf(t) < 0) return; l36vtListe(e, t).forEach(function (x) { var av = (e.o.vc || []).indexOf(x[0]) >= 0, on = l36vtOn(e, x[0]); if (on && !av) T.push(x[0]); else if (!on && av) R.push(x[0]); }); });
  r.vd = d; if (Array.isArray(s.vo) || s.vp) r.vo = c; if (T.length) r.vt = T; if (R.length) r.vr = R; } catch (z) { /* le retour sans le type */ } return r; }; })(l35tlRetourJ);
(function () { var st = document.createElement('style'); st.textContent = '.l36vt-ex{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:48px;margin-top:8px;padding:4px 0;border:0;background:none;color:var(--encre);font:inherit;font-size:16px;text-align:left}.l36vt-ex b{flex:none;font-weight:600}'; document.head.appendChild(st); })();
/* ===== fin du lot VT de la 3.6.2 (praticien) ===== */
/* ===== 3.6.2, lot NT (l36nt), page du praticien (demande d'Antoine du 23/12 : « vois tu d'autre choses a rajouter pour rapprocher al prise de note de séance
   du téléphone avec celle de l'ordinateur ? », puis « Oui pour tout »). Se pose sur le lot VT.
   1. « Note de séance » dans « À la fin » : tapée ou dictée, et « + Phrase » déplie les huit phrases du Mac. Elle ne compte pas comme une question à remplir.
   2. « Comme le JJ/MM » en tête de « Pendant » : type, techniques, exercices et effort de la dernière séance ; un second appui rend tout, tant que rien n'a changé.
   3. « Prévu » : une ligne au-dessus, seulement si une suite avait été notée ; trop longue, un appui la déplie.
   4 et 5. Réévaluation rapide et « À faire » : une valeur tapée compte tout de suite, sans « C'est noté » ; « C'est noté » sans valeur n'écrit plus rien (la
   dernière valeur se lit en gris dans la case).
   L'entrée porte np (les phrases, une fois par lien ; celles de départ par leur rang dans L36NT_DEF, le même tableau au Mac), ck [jours, types, cases, effort], sv [suite, jours]. Sans eux (un lien d'avant) : la fiche d'avant.
   Gardé sur ce téléphone : s.no (la note), s.nv (1 : déjà partie), s.ck {a : avant, p : après}. Le retour porte no (la note, vide si elle est effacée après un
   envoi) et ck (1 : « Comme le » touché, le Mac reprend aussi les réglages des techniques). ===== */
var L36NT_DEF = ['Pas de douleur pendant la séance', 'Douleur du lendemain revenue à la normale', 'Charge augmentée, bien tolérée', 'Exercices maîtrisés', 'Programme maison ajusté', 'Consignes de reprise données', 'RAS'];
l33tFusion = (function (f) { return function (o) { var P = null; (Array.isArray(o && o.J) ? o.J : []).forEach(function (b) { if (b && Array.isArray(b.np)) P = b.np; }); V.l36ntP = P && P.slice(0, 8).map(function (x) { return typeof x === 'number' ? L36NT_DEF[x] || '' : txt(x, 140); }).filter(Boolean);
  try { return f.apply(this, arguments); } finally { V.l36ntP = null; } }; })(l33tFusion);
l35gEntree = (function (f) { return function (b) { var o = f.apply(this, arguments), j = function (n) { return Number.isInteger(n) && n > 0 && n < 4000; }; try { if (!o || !Array.isArray(o.vo)) return o; if (V.l36ntP) o.np = V.l36ntP;
    if (txt(b.dm, 160)) o.dm = txt(b.dm, 160);
    if (Array.isArray(b.sv) && txt(b.sv[0], 200) && j(b.sv[1])) o.sv = [txt(b.sv[0], 200), b.sv[1]];
    if (Array.isArray(b.ck) && j(b.ck[0])) o.ck = [b.ck[0], l36vtCles(b.ck[1], L36VT_VO), l36vtCles(b.ck[2], L36VT_MA.concat(L36VT_AU)), Number.isInteger(b.ck[3]) && b.ck[3] >= 1 && b.ck[3] <= 10 ? b.ck[3] : 0]; } catch (z) { /* la fiche d'avant */ } return o; }; })(l35gEntree);
if (typeof L352_ZONES !== 'undefined') L352_ZONES.push('l36nt-no');
function l36ntOk(o) { return !!(o && o.np && l36vtDefaut(o)); }
var l36ntDate = function (e, n) { return l33tDfr(l35tsJmoins(e.j || auj(), n)); };
function l36ntNote(s) { return s && typeof s.no === 'string' ? s.no.trim() : ''; }
/* --- 1. la note --- */
function l36ntFinHtml(e) { var id = esc(e.id), t = l36ntNote(e.s), ouv = V.l36ntPh === e.id;
  return '<div class="rnote l35tl-mo l35ft-mots"><textarea id="l36nt-no" data-l36nt-in="no" data-id="' + id + '" rows="1" maxlength="2000" placeholder="Dictée ou tapée, sans nom" aria-label="Note de séance">' + esc((e.s || {}).no || '') + '</textarea>'
    + '<button type="button" class="micb" data-l36nt="dic" data-id="' + id + '">' + MICRO + '</button></div>'
    + '<button type="button" class="l36nt-plus" id="l36nt-plus" data-l36nt="plus" data-id="' + id + '" aria-expanded="' + ouv + '">' + (ouv ? 'Fermer les phrases' : '+ Phrase') + '</button>'
    + (ouv ? '<div class="l36nt-ph" role="group" aria-label="Phrases rapides">' + e.o.np.map(function (p, i) { return '<button type="button" data-l36nt="ph" data-id="' + id + '" data-k="' + i + '" aria-pressed="' + (t.indexOf(p) >= 0) + '">' + esc(p) + '</button>'; }).join('') + '</div>' : ''); }
/* comme au Mac : un point avant s'il manque, un point après ; une phrase déjà là s'enlève */
function l36ntPhrase(t, p) { t = String(t || ''); var i = t.indexOf(p); if (i >= 0) { var n = i + p.length; if (t.charAt(n) === '.') n++; return (t.slice(0, i) + t.slice(n).replace(/^\s+/, '')).replace(/\s+$/, ''); }
  t = t.replace(/\s+$/, ''); if (t && !/[.!?…:;]$/.test(t)) t += '.'; return ((t ? t + ' ' : '') + p + (/[.!?…]$/.test(p) ? '' : '.')).slice(0, 2000); }
function l36ntPoser(id, v) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !l36ntOk(e.o)) return null; var s = e.s = e.s && typeof e.s === 'object' ? e.s : {};
  v = String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, 2000); if (e.r && l36ntNote(s)) s.nv = 1; if (v.trim()) s.no = v; else delete s.no; s.h = Date.now(); e.r = 0; l33tEcrire(J); return e; }
/* lot NS : une note tapée ou dictée, sans rien d'autre, ouvre tout de suite « Renvoyer au Mac » (« Ses mots » aussi : avant, le bouton restait gris jusqu'à la réouverture) */
function l36ntRenvoi(id) { var b = document.getElementById('l35g-renvoyer'), L = l33tLire().L, e = L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!b || !e || b.dataset.id !== id) return;
  var x = l35gBilan(L, e); b.disabled = !(x.notes && (e.o.k || e.o.hj || x.G.length)); }
l36ntPoser = (function (f) { return function (id) { var r = f.apply(this, arguments); l36ntRenvoi(id); return r; }; })(l36ntPoser);
l35tlEcrireIn = (function (f) { return function (id) { var r = f.apply(this, arguments); l36ntRenvoi(id); return r; }; })(l35tlEcrireIn);
/* les deux micros se partagent l'écoute : chacun montre la sienne */
function l36ntMic() { var d = V.l35tlDic, no = !!(d && d.no); [['[data-l36nt=dic]', no, 'la note de séance'], ['[data-l35tl=dicter]', !!d && !no, 'ses mots']].forEach(function (x) { var b = app.querySelector(x[0]); if (!b) return;
  b.setAttribute('aria-pressed', String(x[1])); b.classList.toggle('l27b-ecoute', x[1]); b.setAttribute('aria-label', x[1] ? 'Arrêter la dictée' : 'Dicter ' + x[2]); }); }
function l36ntDicter(id) { var t = document.getElementById('l36nt-no'), SR = l27bSR(), rec; if (!t) return; if (V.l35tlDic) { try { V.l35tlDic.rec.stop(); } catch (z) { /* déjà arrêtée */ } return; }
  try { rec = SR ? new SR() : null; } catch (z) { V.l27bSans = 1; } if (!rec) { l27bClavier('l36nt-no'); return; }
  var d = V.l35tlDic = {rec: rec, no: 1, base: String(t.value || '').replace(/\s+$/, ''), fin: ''}, fini = function () { if (V.l35tlDic === d) V.l35tlDic = null; l36ntMic(); }; rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = function (ev) { if (V.l35tlDic !== d || !ev || !ev.results) return; var prov = ''; for (var i = ev.resultIndex || 0; i < ev.results.length; i++) { var r = ev.results[i], x = r && r[0] ? String(r[0].transcript || '') : ''; if (r && r.isFinal) d.fin += x; else prov += x; }
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(), v = brPlein('l36nt-no', d.base && neuf ? d.base + ' ' + neuf : d.base || neuf, 2000, d.rec), z = document.getElementById('l36nt-no'); if (z && V.l35gFiche === id) z.value = v; l36ntPoser(id, v); };
  rec.onend = fini; rec.onerror = fini; try { rec.start(); } catch (z) { V.l35tlDic = null; l27bClavier('l36nt-no'); } l36ntMic(); }
/* --- 2. « Comme le JJ/MM » : l'état d'avant et celui d'après se gardent, le bouton reste allumé tant que la fiche est encore « comme » --- */
var L36NT_CK = ['vo', 'vt', 'ex', 'rpe', 'exT', 'oc'];
function l36ntEtat(s) { return JSON.stringify(L36NT_CK.map(function (k) { return s && s[k] != null ? s[k] : null; })); }
function l36ntComme(s) { return !!(s && s.ck && s.ck.p === l36ntEtat(s)); }
function l36ntReprendre(e) { var o = e.o, s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, ck = o.ck, d = l36vtDefaut(o); if (!ck || !d) return; if (e.r) s.vp = 1;
  if (l36ntComme(s)) { var a = JSON.parse(s.ck.a); L36NT_CK.forEach(function (k, i) { if (a[i] == null) delete s[k]; else s[k] = a[i]; }); delete s.ck; return; }
  var av = l36ntEtat(s), prep = o.xe[0] === 0 && o.xe.length > 1, c = l36vtCles((Array.isArray(s.vo) ? s.vo : []).concat(ck[1], prep ? ['renfo'] : []), L36VT_VO), t = s.vt = s.vt && typeof s.vt === 'object' ? s.vt : {};
  if (c.length) { if (c.join() === d.join()) delete s.vo; else s.vo = c; }
  ck[2].forEach(function (k) { if (k === 'choc' && o.oc) { s.oc = Object.assign({z: []}, s.oc, {f: 1}); delete s.oc.non; return; }   /* les ondes de choc ont leur carte, avec ses réglages */
    if ((o.vc || []).indexOf(k) >= 0) delete t[k]; else t[k] = 1; }); if (!Object.keys(t).length) delete s.vt;
  /* les exercices : ceux préparés pour aujourd'hui, sinon ceux de ce jour-là ; la liste d'un jour plus ancien ne se coche pas */
  if (prep || (o.xe[0] === ck[0] && c.indexOf('renfo') >= 0)) { var st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}; l35tsLignes(e).forEach(function (x) { st[x.k] = Object.assign(st[x.k] || {}, {f: 1}); }); }
  if (!s.rpe && ck[3] && l35ft2Effort(o, s)) s.rpe = String(ck[3]);
  s.ck = {a: av, p: l36ntEtat(s)}; }
/* --- la fiche --- */
l35ftRanger = (function (f) { return function (e) { var ok = l36ntOk(e.o) && !app.querySelector('.l35ft-m'), id = esc(e.id), x; if (ok && !document.getElementById('l35tl-fin')) { x = document.createElement('section'); x.id = 'l35tl-fin'; x.className = 'carte l35tl-c l35tl-fin'; app.appendChild(x); }
  var r = f.apply(this, arguments); if (!ok) return r; try { var fin = document.querySelector('#l35ft-fin #l35tl-fin'), pen = document.querySelector('#l35ft-pen .l35ft-c'), h = '';
    if (fin) { var n = document.createElement('div'); n.id = 'l36nt-f'; n.className = 'l36nt-f'; n.innerHTML = l36ntFinHtml(e); var q = l35ftQ('Note de séance'); if (l36ntNote(e.s)) q.appendChild(l35ftPz()); n.insertBefore(q, n.firstChild); fin.appendChild(n); }
    if (e.o.dm) h += '<button type="button" class="l36nt-pv" id="l36nt-dm" data-l36nt="pv" data-id="' + id + '" aria-expanded="false"><b>Déjà au Mac</b> ' + esc(e.o.dm) + '</button>';
    if (e.o.sv) h += '<button type="button" class="l36nt-pv" id="l36nt-pv" data-l36nt="pv" data-id="' + id + '" aria-expanded="false" aria-label="' + esc('Prévu, noté le ' + l36ntDate(e, e.o.sv[1]) + ' : ' + e.o.sv[0]) + '"><b>Prévu</b> ' + esc(e.o.sv[0]) + '</button>';
    if (e.o.ck) h += '<div class="l35tl-ch"><button type="button" id="l36nt-ck" data-l36nt="ck" data-id="' + id + '" aria-pressed="' + l36ntComme(e.s) + '">Comme le ' + l36ntDate(e, e.o.ck[0]) + '</button></div>';
    if (pen && h) { var g = document.createElement('section'); g.className = 'l35ft-r l36nt-t'; g.id = 'l36nt-t'; g.innerHTML = h; pen.insertBefore(g, pen.firstChild); }
    l36ntMic(); if (V.l35ftVise == null) l35ftSuivre(); } catch (z) { /* la fiche sans ces ajouts */ } return r; }; })(l35ftRanger);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l36nt]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; var a = el.dataset.l36nt, id = el.dataset.id;
  if (a === 'pv') { el.setAttribute('aria-expanded', String(el.getAttribute('aria-expanded') !== 'true')); return; }
  if (a === 'dic') { l36ntDicter(id); return; }
  if (a === 'plus') V.l36ntPh = V.l36ntPh === id ? null : id;
  else { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e || !l36ntOk(e.o)) return;
    if (a === 'ph') { if (V.l35tlDic && V.l35tlDic.no) { try { V.l35tlDic.rec.abort(); } catch (z) { /* déjà arrêtée */ } V.l35tlDic = null; } l36ntPoser(id, l36ntPhrase((e.s || {}).no, e.o.np[Number(el.dataset.k)])); }
    else if (a === 'ck') { l36ntReprendre(e); e.s.h = Date.now(); e.r = 0; l33tEcrire(J); } else return; }
  l35tsRedessiner(id); });
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || t.dataset.l36ntIn !== 'no' || B) return; var d = V.l35tlDic; if (d && d.no) { try { d.rec.abort(); } catch (z) { /* déjà arrêtée */ } V.l35tlDic = null; l36ntMic(); }
  var e = l36ntPoser(t.dataset.id, t.value), n = l36ntNote(e && e.s); [].forEach.call(app.querySelectorAll('[data-l36nt=ph]'), function (b) { b.setAttribute('aria-pressed', String(n.indexOf(b.textContent) >= 0)); }); });
/* ce qui compte : la note rend la fiche « notée » sans devenir une question de plus */
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments); if (l36ntOk(e.o) && (l36ntNote(e.s) || (e.s || {}).nv)) c.note = true; return c; }; })(l35tlCompte);
l35tsCrans = (function (f) { return function (L, e) { var c = f.apply(this, arguments); if (l36ntOk(e.o) && l36ntNote(e.s) && !c.some(function (x) { return x.k === 'fin'; })) c.push({k: 'fin', on: true}); return c; }; })(l35tsCrans);
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var s = e.s || {}, n = l36ntNote(s), d = l36vtDefaut(e.o); if (!r || !l36ntOk(e.o)) return r; if (n || s.nv) { r.no = n; if (!r.vd) r.vd = d; } if (s.ck && r.vt) r.ck = 1; } catch (z) { /* le retour sans la note */ } return r; }; })(l35tlRetourJ);
/* --- 4 et 5. la valeur d'une carte : écrite dès qu'elle est tapée, jamais écrite d'office --- */
function l36ntBon(x, n) { return x.y === 'num' ? Number.isFinite(n) && Math.abs(n) < 10000 : Number.isFinite(n) && n < 10000 && (n > 0 || (n === 0 && l27bErr(x))); }
function l36ntVals(x, t) { var o = {}; cotesR(x).forEach(function (c) { if (t && t[c] != null && t[c] !== '' && l36ntBon(x, Number(t[c]))) o[c] = Math.round(Number(t[c]) * (x.y === 'num' ? 10 : 100)) / (x.y === 'num' ? 10 : 100); }); return o; }
function l36ntVif(k) { var x = B && B.m === 'r' && B.R[k], t = V.tmp[k]; if (!x || !t) return; var v = x.y === 'txt' ? txt(String(t.t || ''), 200) : x.y === 'num' || x.y === 'mes' ? l36ntVals(x, t) : null; if (v == null) return;
  if (typeof v === 'object' ? Object.keys(v).length : v) S.r[k] = v; else if (S.r[k] !== 'mac') delete S.r[k]; V.ouvre = k; garder(); majComptes(); var n = document.getElementById('pr-n'); if (n) n.textContent = comptesR().n; }
/* un côté qui manque : la carte reste ouverte et le pied le dit ; une mesure chiffrée part quand même avec le côté noté */
function l36ntManque(k) { var x = B.R[k], v = S.r[k]; return !!x && (x.y === 'num' || x.y === 'mes') && !!v && typeof v === 'object' && Object.keys(v).length > 0 && cotesR(x).some(function (c) { return v[c] == null; }); }
faiteR = (function (f) { return function (k) { return f.apply(this, arguments) || (B.R[k] && B.R[k].y === 'num' && l36ntManque(k)); }; })(faiteR);
carteR = (function (f) { return function (x, k) { var o = V.ouvre, m = x && l36ntManque(k); if (m) V.ouvre = k; try { return f.apply(this, arguments); } finally { if (m) V.ouvre = o; } }; })(carteR);
valTxtR = (function (f) { return function (x, v) { if (x && x.y === 'num' && v && typeof v === 'object' && cotesR(x).some(function (c) { return v[c] == null; })) return cotesR(x).filter(function (c) { return v[c] != null; }).map(function (c) { return c.toUpperCase() + ' ' + nf1(v[c]) + uniteR(x); }).join(' · ') + ', un seul côté'; return f.apply(this, arguments); }; })(valTxtR);
piedR = (function (f) { return function () { var h = f.apply(this, arguments), m = B.R.filter(function (x, k) { return l36ntManque(k); }); return m.length ? h.replace(/(<span id="pr-p2">)[^<]*/, function (z, a) { return a + 'Il manque un côté : ' + esc(m[0].n) + (m.length > 1 ? ' et ' + (m.length - 1) + ' autre' + (m.length > 2 ? 's' : '') : '') + '.'; }) : h; }; })(piedR);
corpsR = (function (f) { return function (x, k) { if (!x || x.y !== 'num') return f.apply(this, arguments); var v = S.r[k], cs = cotesR(x), t = V.tmp[k]; if (!t) { t = V.tmp[k] = {}; cs.forEach(function (c) { t[c] = v && typeof v === 'object' && v[c] != null ? v[c] : null; }); }
  var h = f.apply(this, arguments); cs.forEach(function (c) { if (t[c] != null || typeof h !== 'string') return; var a = x.av[c] != null ? x.av[c] : x.a; h = h.replace(new RegExp('(id="pr-r-' + k + '-' + c + '"[^>]*?) value="[^"]*"'), function (z, d) { return d + ' value="" placeholder="' + (a != null ? nf1(a) : '—') + '"'; }); }); return h; }; })(corpsR);
clicR = (function (f) { return function (a, el) { var k = Number(el.dataset.k), x = B.R[k], c = el.dataset.c, t = V.tmp[k];
  if (x && t && x.y === 'num' && a === 'r-pas' && cotesR(x).indexOf(c) >= 0) { var p = Number(el.dataset.v) * (x.u === 'cm' || x.u === 'kg' ? 0.5 : 1), av = x.av[c] != null ? x.av[c] : x.a; t[c] = t[c] != null || av != null ? Math.round(((t[c] != null ? t[c] : av) + p) * 10) / 10 : Math.max(0, p);   /* RET-784 : − et + partent de la dernière valeur */
    var o = document.getElementById('pr-r-' + k + '-' + c); if (o) { o.value = nf1(t[c]); o.classList.remove('l27b-manque'); } l36ntVif(k); return true; }
  if (x && t && x.y === 'num' && a === 'r-ok') { var w = l36ntVals(x, t); if (Object.keys(w).length) { choisirR(k, w); return true; } var z = document.getElementById('pr-r-' + k + '-' + cotesR(x)[0]); if (z) { z.focus(); z.classList.add('l27b-manque'); } return true; }
  var r = f.apply(this, arguments); if (a === 'r-pas' && x && x.y === 'mes') l36ntVif(k); return r; }; })(clicR);
garderIncR = function () { var d = V.inc, x = d && B.R[d.i]; if (!x || d.ang == null) return; (V.tmp[d.i] = V.tmp[d.i] || {})[d.c] = Math.round(d.ang); l36ntVif(d.i); incFermer(); };
l27bEcrire = (function (f) { return function (id) { var r = f.apply(this, arguments), t = document.getElementById(id); if (t && t.dataset.s === 'rt') l36ntVif(Number(t.dataset.k)); return r; }; })(l27bEcrire);
app.addEventListener('input', function (ev) { var t = ev.target; if (!B || B.m !== 'r' || !t || !t.dataset || (t.dataset.s !== 'r' && t.dataset.s !== 'rt')) return; var k = Number(t.dataset.k), x = B.R[k];
  if (x && x.y === 'num' && V.tmp[k] && String(t.value).trim() === '') V.tmp[k][t.dataset.c] = null; t.classList.remove('l27b-manque'); l36ntVif(k); });
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l27r3c=plus]') : null; if (el && B && B.m === 'r') l36ntVif(Number(el.dataset.k)); });
(function () { var st = document.createElement('style'); st.textContent = '.l36nt-pv{display:block;width:100%;min-height:48px;padding:4px 0;border:0;background:none;color:var(--encre);font:inherit;font-size:16px;line-height:1.35;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.l36nt-pv[aria-expanded=true]{white-space:normal}.l36nt-pv b{font-weight:600;margin-right:4px}'
  + '.l36nt-plus{display:block;min-height:48px;padding:4px 2px;border:0;background:none;color:var(--encre);font:inherit;font-size:16px;font-weight:600;text-decoration:underline;text-underline-offset:3px}.l36nt-f:not(:first-child){margin-top:14px}.l36nt-ph{display:grid;gap:8px}.l36nt-ph button{min-height:48px;border:1.5px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:16px;text-align:left;padding:6px 12px}.l36nt-ph button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--onaccent)}'; document.head.appendChild(st); })();
/* ===== fin du lot NT de la 3.6.2 (praticien) ===== */
/* ===== 3.6.2, lot GL (l36gl) : glisser sur un exercice (Antoine, 23/12 : « Pouvoir glisser sur un exercice pour supprimer ou autre option d'un côté et de l'autre »).
   Dans « Exercices » : à gauche, « Retirer » de cette séance, avec « Annuler » à la place de la ligne ; à droite, « Remplacer » : la feuille d'exercices s'ouvre, le choix prend la ligne.
   Le doigt part à plus de 28 px du bord gauche (le geste retour de Safari) et de 16 px du bord droit ; un mouvement plus vertical qu'horizontal fait défiler, comme avant.
   Gardé sur ce téléphone : s.gl {l0 : l'exercice retiré} (la liste du Mac), s.glx [les ajoutés retirés] ; s.ex[k].v et s.ex[k].nc (remplacé : la charge de l'ancien ne suit pas).
   Le retour porte xo [exercices retirés] (à part de rt, les retests) ; au Mac, ils sortent de la séance du jour, jamais du programme maison ni du dossier. ===== */
var L36GL_DROITE = 'rem';   /* 'rem' : Remplacer ; 'mod' : Modifier (le panneau de la charge) */
var L36GL = null, L36GL_T = 0;
function l36glE(J, id) { return J.L.filter(function (x) { return x.id === id && l35gEstJ(x) && x.o.tl && x.o.xe; })[0] || null; }
l35tsLignes = (function (f) { return function (e) { var l = f.apply(this, arguments), g = (e.s || {}).gl; try { l.forEach(function (x) { if (x.r0 != null && x.st.nc) x.c0 = null; });
  if (g) l = l.filter(function (x) { return g[x.k] == null || g[x.k] !== (x.r0 != null ? x.r0 : x.r); }); } catch (z) { /* les lignes d'avant */ } return l; }; })(l35tsLignes);
function l36glRetirer(id, k) { var J = l33tLire(), e = l36glE(J, id), L = e ? l35tsLignes(e) : [], i = -1; L.forEach(function (x, n) { if (x.k === k) i = n; }); if (i < 0) return; var x = L[i], s = e.s = e.s && typeof e.s === 'object' ? e.s : {};
  V.l36gl = {id: id, i: i, nom: l35tsNom(e.o, x.r) || 'Exercice', av: JSON.stringify([s.ex || null, s.xa || null, s.gl || null, s.glx || null])}; V.l35tsKg = null;
  if (x.aj) { (s.glx = Array.isArray(s.glx) ? s.glx : []).push(x.r); l352ceOter(e, Number(k.slice(1))); }
  else { (s.gl = s.gl && typeof s.gl === 'object' ? s.gl : {})[k] = x.r0 != null ? x.r0 : x.r; if (s.ex) { delete s.ex[k]; if (!Object.keys(s.ex).length) delete s.ex; } }
  s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(id); }
function l36glAnnuler() { var u = V.l36gl, J = l33tLire(), e = u && l36glE(J, u.id); V.l36gl = null; if (!e) return; var s = e.s = e.s || {}, a = JSON.parse(u.av);
  ['ex', 'xa', 'gl', 'glx'].forEach(function (c, i) { if (a[i]) s[c] = a[i]; else delete s[c]; }); s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tsRedessiner(u.id); }
/* « Annuler » prend la place de la ligne, jusqu'au geste d'après sur un exercice ou au patient suivant */
l35tsExHtml = (function (f) { return function (e) { var h = f.apply(this, arguments), u = V.l36gl; try { if (((e.s || {}).gl || (e.s || {}).glx) && !l35tsLignes(e).length) h = h.replace(/<p class="petit" id="l35ts-aucun">[^<]*<\/p>/, u && u.id === e.id ? '<ul class="l35ts-exl" id="l35ts-exl"></ul>' : '');
  if (!u || u.id !== e.id) return h; var li = '<li class="l36gl-u" id="l36gl-u" role="status"><span>Retiré : <b>' + esc(u.nom) + '</b></span><button type="button" data-l36gl="annuler">Annuler</button></li>', p = -1, n = 0;
  while (n <= u.i) { p = h.indexOf('<li class="l35ts-exi', p + 1); if (p < 0) break; n++; } if (p < 0) p = h.indexOf('</ul>', h.indexOf('id="l35ts-exl"')); return p < 0 ? h : h.slice(0, p) + li + h.slice(p); } catch (z) { return h; } }; })(l35tsExHtml);
l35tsClic = (function (f) { return function () { V.l36gl = null; return f.apply(this, arguments); }; })(l35tsClic);
l35gRendreFiche = (function (f) { return function (id) { if (V.l36gl && V.l36gl.id !== id) V.l36gl = null; return f.apply(this, arguments); }; })(l35gRendreFiche);
l33tRendreListe = (function (f) { return function () { V.l36gl = null; return f.apply(this, arguments); }; })(l33tRendreListe);
/* la feuille d'exercices : « Remplacer », et un retiré qu'on choisit revient à sa place */
l352ceBasculer = (function (f) { return function (id, ref) { var F = V.l352ce, J = l33tLire(), e = l36glE(J, id), s = e && e.s, n = e ? l27bPlat(l35tsNom(e.o, ref)) : ''; if (!e) return f.apply(this, arguments);
  if (F && F.rem) { var x = l35tsLignes(e).filter(function (z) { return z.k === F.rem; })[0]; if (!x || l352ceDans(e, ref) != null || !l35tsRefOk(ref)) return; s = e.s = s && typeof s === 'object' ? s : {}; var st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {};
    if (x.aj) { (s.glx = Array.isArray(s.glx) ? s.glx : []).push(x.r); s.xa[Number(x.k.slice(1))] = ref; st[x.k] = {f: 1}; } else st[x.k] = l27bPlat(l35tsNom(e.o, x.r0 != null ? x.r0 : x.r)) === n ? {f: 1} : {f: 1, v: ref, nc: 1};
    s.h = Date.now(); e.r = 0; l33tEcrire(J); try { l352AjNoter(l35tsNom(e.o, ref)); } catch (z) { /* sans mémoire */ } l352ceFermer(); return; }
  var g = (s && s.gl) || {}, k = Object.keys(g).filter(function (y) { return l27bPlat(l35tsNom(e.o, g[y])) === n; })[0], rv = F && (F.rv = F.rv || {});
  if (k && l352ceDans(e, ref) == null) { delete g[k]; if (!Object.keys(g).length) delete s.gl; (s.ex = s.ex || {})[k] = {f: 1}; if (F) { F.n++; rv[n] = k; } }
  else if (rv && rv[n] && l352ceDans(e, ref) === -1) { (s.gl = s.gl || {})[rv[n]] = l35tsLignes(e).filter(function (z) { return z.k === rv[n]; })[0].r; delete s.ex[rv[n]]; if (!Object.keys(s.ex).length) delete s.ex; delete rv[n]; F.n = Math.max(0, F.n - 1); }
  else return f.apply(this, arguments);
  s.h = Date.now(); e.r = 0; l33tEcrire(J); }; })(l352ceBasculer);
l352ceFeuille = (function (f) { return function () { var r = f.apply(this, arguments), F = V.l352ce, el = document.getElementById('l352ce'); if (F && F.rem && el) { el.setAttribute('aria-label', 'Remplacer ' + F.remN); var t = el.querySelector('h2'), b = el.querySelector('#l352ce-fin'); if (t) t.innerHTML = 'Remplacer<small>' + esc(F.remN) + '</small>'; if (b) b.textContent = 'Annuler'; } return r; }; })(l352ceFeuille);
l352ceCorpsMaj = (function (f) { return function () { var r = f.apply(this, arguments), b = document.getElementById('l352ce-fin'); if (V.l352ce && V.l352ce.rem && b) b.textContent = 'Annuler'; return r; }; })(l352ceCorpsMaj);
/* en tête de « Remplacer » : les variantes de l'exercice, sans celles déjà dans la séance */
l352ceCorps = (function (f) { return function (e) { var h = f.apply(this, arguments), F = V.l352ce; try { if (!F || !F.rem || F.q.trim().length >= 2 || F.mv != null || F.tag != null) return h; var x = l35tsLignes(e).filter(function (z) { return z.k === F.rem; })[0], v = x && l352tvFam(e, x.r);
  var l = v ? v.l.filter(function (i) { return l352ceDans(e, l352ceRef(e, i)) == null; }).slice(0, 8) : []; return (l.length ? '<p class="l352ce-k">Ses variantes</p><div class="l352ce-tu">' + l.map(function (i) { return l352ceTuile(e, i); }).join('') + '</div>' : '') + h; } catch (z) { return h; } }; })(l352ceCorps);
function l36glDroite(id, k) { V.l36gl = null; var e = l36glE(l33tLire(), id), x = e && l35tsLignes(e).filter(function (z) { return z.k === k; })[0]; if (!x) return;
  if (L36GL_DROITE === 'mod' || !l352ceOn()) { V.l35tsKg = id + '|' + k; l35tsRedessiner(id); return; } l352ceOuvrir(id); V.l352ce.rem = k; V.l352ce.remN = l35tsNom(e.o, x.r) || 'Exercice'; l352ceFeuille(); }
/* le geste */
function l36glFin(faire) { var G = L36GL; L36GL = null; if (!G || !G.h) return; L36GL_T = Date.now(); var d = G.dx, ok = faire && Math.abs(d) >= G.seuil;
  var net = function () { G.li.classList.remove('l36gl-go', 'l36gl-rend', 'l36gl-ok'); G.r.style.transform = ''; if (G.fond) G.fond.remove(); };
  if (ok) { net(); if (d < 0) l36glRetirer(G.id, G.k); else l36glDroite(G.id, G.k); return; }
  G.li.classList.add('l36gl-rend'); G.r.style.transform = ''; setTimeout(net, 170); }
app.addEventListener('touchstart', function (ev) { if (L36GL) l36glFin(false); var t = ev.touches[0], r = ev.target.closest ? ev.target.closest('.l35ts-exr') : null, b = r && r.querySelector('.l35ts-exb'); if (!b || B || ev.touches.length !== 1 || t.clientX < 28 || t.clientX > window.innerWidth - 16) return;
  L36GL = {x: t.clientX, y: t.clientY, dx: 0, h: 0, r: r, li: r.parentNode, id: b.dataset.id, k: b.dataset.k, seuil: Math.min(120, Math.max(88, r.offsetWidth * 0.28))}; }, {passive: true});
app.addEventListener('touchmove', function (ev) { var G = L36GL; if (!G) return; if (ev.touches.length !== 1) return l36glFin(false); var t = ev.touches[0], dx = t.clientX - G.x, dy = t.clientY - G.y;
  if (!G.h) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { L36GL = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    G.h = 1; G.x += dx > 0 ? 12 : -12; dx = t.clientX - G.x; G.fond = document.createElement('div'); G.fond.className = 'l36gl-f'; G.fond.setAttribute('aria-hidden', 'true'); G.fond.style.height = G.r.offsetHeight + 'px'; G.li.insertBefore(G.fond, G.r); G.li.classList.remove('l36gl-rend'); G.li.classList.add('l36gl-go'); }
  if (ev.cancelable) ev.preventDefault(); G.dx = dx; var g = dx < 0, m = g ? 'Retirer' : L36GL_DROITE === 'mod' ? 'Modifier' : 'Remplacer'; if (G.fond.textContent !== m) { G.fond.textContent = m; G.fond.className = 'l36gl-f ' + (g ? 'l36gl-g' : 'l36gl-d'); }
  G.li.classList.toggle('l36gl-ok', Math.abs(dx) >= G.seuil); G.r.style.transform = 'translateX(' + Math.round(dx) + 'px)'; }, {passive: false});
app.addEventListener('touchend', function () { l36glFin(true); }); app.addEventListener('touchcancel', function () { l36glFin(false); });
/* la fin d'un glissement n'est pas un appui */
app.addEventListener('click', function (ev) { if (Date.now() - L36GL_T < 350 && ev.target.closest && ev.target.closest('#l35ts-ex')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
app.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('[data-l36gl=annuler]') && !B) l36glAnnuler(); });
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var s = e.s || {}, g = s.gl || {}, la = {}; if (r && (s.gl || s.glx)) { l35tsLignes(e).forEach(function (x) { la[l27bPlat(l35tsNom(e.o, x.r))] = 1; });
  var rt = (e.o.xe || []).slice(1).filter(function (y, i) { return g['l' + i] != null && g['l' + i] === y[0]; }).map(function (y) { return y[0]; }).concat(s.glx || []).filter(function (y) { return !la[l27bPlat(l35tsNom(e.o, y))]; }); if (rt.length) r.xo = rt.slice(0, 32); } } catch (z) { /* sans les retirés */ } return r; }; })(l35tlRetourJ);
(function () { var st = document.createElement('style'); st.textContent = '.l35ts-exi{position:relative}.l35ts-exr{touch-action:pan-y;-webkit-user-select:none;user-select:none}.l35ts-exr *{touch-action:pan-y}'
  + '.l36gl-go{overflow:hidden}.l36gl-go .l35ts-exr{position:relative;background:var(--carte);will-change:transform}.l36gl-rend .l35ts-exr{transition:transform .15s ease-out}'
  + '.l36gl-f{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;padding:0 14px;font-size:16px;font-weight:600;background:var(--wash)}.l36gl-g{justify-content:flex-end}'
  + '#app .l36gl-g{color:var(--alerte)!important}#app .l36gl-d{color:var(--prep)!important}.l36gl-ok .l36gl-g{background:var(--alerte)}.l36gl-ok .l36gl-d{background:var(--prep)}#app .l36gl-ok .l36gl-f{color:var(--onplein)!important}'
  + '.l36gl-u{display:flex;align-items:center;gap:8px;min-height:52px;border-top:1px solid var(--filet2);font-size:16px}.l36gl-u span{flex:1;min-width:0}.l36gl-u b{font-weight:600}.l36gl-u button{min-width:72px;min-height:48px;border:0;background:none;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;text-align:right;padding:0 2px}'
  + '@media (prefers-reduced-motion:reduce){.l36gl-rend .l35ts-exr{transition:none}}'; document.head.appendChild(st); })();
/* ===== fin du lot GL de la 3.6.2 (praticien) ===== */
/* ===== 3.6.2, lot PM (l362pm) : l'essai à la maison (Antoine, 23/12 : « rajouter un plan modulation », second tour, point 10). Sous « Programme maison », une ligne par geste à l'essai :
   Continuer, Changer, Arrêter ; un second toucher annule. L'entrée du jour porte es [[l'exercice, son nom court]…], seulement quand un essai court ; gardé sur ce téléphone dans
   s.es {l'exercice : 'c' | 'x' | 'a'} ; le retour porte es [[l'exercice, la décision]…], et la décision rejoint la note du jour au Mac. ===== */
var L362PM_V = [['c', 'Continuer'], ['x', 'Changer'], ['a', 'Arrêter']];
/* 3.8-test13 : dit, ce que le patient a coché depuis la dernière séance, en texte court */
l35tlLire = (function (f) { return function (b, o) { var r = f.apply(this, arguments); if (r && r.tl && Array.isArray(b.dit)) { var l = b.dit.slice(0, 5).map(function (t) { return typeof t === 'string' ? t.slice(0, 60) : ''; }).filter(Boolean); if (l.length) r.dit = l; } return r; }; })(l35tlLire);
var l362pmNote = function (e) { var d = (e.s || {}).es || {}; return (e.o.es || []).filter(function (y) { return d[y[0]]; }).length; };
l35tlLire = (function (f) { return function (b, o) { var r = f.apply(this, arguments); if (r && r.tl && Array.isArray(b.es)) { var l = b.es.slice(0, 3).filter(Array.isArray).map(function (y) { return [typeof y[0] === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(y[0]) ? y[0] : '', txt(y[1], 60)]; }).filter(function (y) { return y[0] && y[1]; }); if (l.length) r.es = l; } return r; }; })(l35tlLire);
l35tlCompte = (function (f) { return function (e) { var c = f.apply(this, arguments), n = l362pmNote(e); if (e.o.es) { c.N += e.o.es.length; c.n += n; if (n) c.note = true; } return c; }; })(l35tlCompte);
l35tsCrans = (function (f) { return function (L, e) { var c = f.apply(this, arguments), n = l362pmNote(e), d = c.filter(function (x) { return x.k === 'dem'; })[0]; if (e.o.es && d) { if (n) d.on = true; } else if (e.o.es) c.unshift({k: 'dem', on: n > 0}); return c; }; })(l35tsCrans);
l35tlHtml = (function (f) { return function (e) { var h = f.apply(this, arguments), d = (e.s || {}).es || {}, i = h.indexOf('id="l35tl-mh"'); if (!e.o.es) return h;
  var s = e.o.es.map(function (y) { return '<section class="carte l35tl-c" id="l35tl-es-' + esc(y[0]) + '"><div class="l35tl-q">Essai à la maison<small> · ' + esc(lc0(y[1])) + '</small></div>' + l35tlPuces(e.id, 'es', y[0], L362PM_V, d[y[0]] || '', 'Essai à la maison : ' + y[1]) + '</section>'; }).join('');
  /* sous « Programme maison » ; quand cette question n'est pas posée (le patient note sur son téléphone), à sa place : devant ce qui la suit */
  if (i >= 0) i = h.indexOf('</section>', i) + 10; else { ['dp', 'sp', 'at', 'mots', 'fin'].some(function (k) { var j = h.indexOf('id="l35tl-' + k + '"'); i = j < 0 ? -1 : h.lastIndexOf('<section', j); return i >= 0; }); if (i < 0) i = h.length; }
  return h.slice(0, i) + s + h.slice(i); }; })(l35tlHtml);
l35tlClic = (function (f) { return function (el) { if (el.dataset.l35tl !== 'es') return f.apply(this, arguments); var J = l33tLire(), e = J.L.filter(function (x) { return x.id === el.dataset.id && l35gEstJ(x); })[0], c = el.dataset.c, v = el.dataset.v; if (!e || !(e.o.es || []).some(function (y) { return y[0] === c; })) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, d = s.es = s.es && typeof s.es === 'object' ? s.es : {}; if (d[c] === v) delete d[c]; else d[c] = v; if (!Object.keys(d).length) delete s.es; s.h = Date.now(); e.r = 0; l33tEcrire(J); l35tlRedessiner(e.id); }; })(l35tlClic);
l35tlRetourJ = (function (f) { return function (e) { var r = f.apply(this, arguments), d = (e.s || {}).es || {}, l = (e.o.es || []).filter(function (y) { return /^[cxa]$/.test(d[y[0]]); }).map(function (y) { return [y[0], d[y[0]]]; }); if (r && l.length) r.es = l; return r; }; })(l35tlRetourJ);
/* ===== fin du lot PM de la 3.6.2 (praticien) ===== */
/* FL-G5. La charge sous le pouce : le doigt tenu sur la charge, puis il monte (plus lourd) ou il descend, de 2,5 kg en 2,5 kg, comme la roue de Préparer au Mac ; la valeur se lit au-dessus du doigt. Un toucher court ouvre toujours − 2,5 et + 2,5. Au lâcher, « Annuler » reste six secondes */
var L36FL = null, L36FL_T = 0, L36FL_DUREE = 380, L36FL_CRAN = 14;
function l36flLigne(id, k) { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; return e && {J: J, e: e, x: l35tsLignes(e).filter(function (z) { return z.k === k; })[0]}; }
function l36flEcrire(id, k, n) { var q = l36flLigne(id, k); if (!q || !q.x) return; var s = q.e.s = q.e.s && typeof q.e.s === 'object' ? q.e.s : {}, st = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {};
  if (n && typeof n === 'object') { if (Object.keys(n).length) st[k] = n; else delete st[k]; } else { st[k] = Object.assign(st[k] || {}, {f: 1}); if (n === q.x.c0) delete st[k].c; else st[k].c = n; }
  if (!Object.keys(st).length) delete s.ex; s.h = Date.now(); q.e.r = 0; l33tEcrire(q.J); l35tsRedessiner(id); }
function l36flBulle(txt, y) { var b = document.getElementById('l36fl-b'); if (!b) { b = document.createElement('div'); b.id = 'l36fl-b'; b.setAttribute('aria-hidden', 'true'); document.body.appendChild(b); } b.textContent = txt; b.style.top = Math.round(Math.max(60, y - 76)) + 'px'; return b; }
function l36flStop() { var G = L36FL; L36FL = null; if (!G) return null; clearTimeout(G.t); var b = document.getElementById('l36fl-b'); if (b) b.remove(); if (G.el) G.el.classList.remove('l36fl-tenu'); return G; }
app.addEventListener('touchstart', function (ev) { if (L36FL) l36flStop(); var el = ev.target.closest ? ev.target.closest('.l35ts-kg') : null; if (!el || B || ev.touches.length !== 1) return; var q = l36flLigne(el.dataset.id, el.dataset.k), v = q && q.x && l35tsSorte(q.x) === 'kg' ? l35tsVue(q.x) : null; if (typeof v !== 'number') return;
  var p = ev.touches[0]; L36FL = {id: el.dataset.id, k: el.dataset.k, el: el, x: p.clientX, y: p.clientY, y0: 0, v0: v, v: v, on: 0, av: Object.assign({}, q.x.st)};
  L36FL.t = setTimeout(function () { var G = L36FL; if (!G) return; G.on = 1; G.y0 = G.yc || G.y; L36GL = null; G.el.classList.add('l36fl-tenu'); l36flBulle(l35tsKgTxt(G.v), G.el.getBoundingClientRect().top + 20); }, L36FL_DUREE); }, {passive: true});
app.addEventListener('touchmove', function (ev) { var G = L36FL; if (!G) return; if (ev.touches.length !== 1) return void l36flStop(); var p = ev.touches[0]; G.yc = p.clientY;
  if (!G.on) { if (Math.abs(p.clientY - G.y) > 8 || Math.abs(p.clientX - G.x) > 8) l36flStop(); return; }
  if (ev.cancelable) ev.preventDefault(); ev.stopPropagation(); if (Math.abs(G.y0 - p.clientY) > 100) return void l36flStop();   /* au-delà de 100 px (sept crans), il défilait : rien ne change */
  var n = Math.trunc((G.y0 - p.clientY) / L36FL_CRAN), v = Math.max(0, Math.min(999, Math.round((G.v0 + n * L35TS_PAS) * 100) / 100)); if (v !== G.v) { G.v = v; l36flBulle(l35tsKgTxt(v), G.el.getBoundingClientRect().top + 20); } }, {passive: false, capture: true});
app.addEventListener('touchend', function (ev) { var G = l36flStop(); if (!G || !G.on) return; if (G.v === G.v0) return; if (ev.cancelable) ev.preventDefault(); L36FL_T = Date.now(); V.l36flU = {id: G.id, k: G.k, st: G.av, v0: G.v0, v: G.v, t: Date.now()}; l36flEcrire(G.id, G.k, G.v);
  setTimeout(function () { if (V.l36flU && Date.now() - V.l36flU.t >= 5900) { V.l36flU = null; var a = document.getElementById('l36fl-u'); if (a) a.remove(); } }, 6000); }, {passive: false, capture: true});
app.addEventListener('touchcancel', function () { l36flStop(); }, true);
app.addEventListener('contextmenu', function (ev) { if (ev.target.closest && ev.target.closest('.l35ts-kg')) ev.preventDefault(); });
app.addEventListener('click', function (ev) { if (!ev.target.closest) return; if (ev.target.closest('#l36fl-u button')) { ev.stopPropagation(); var u = V.l36flU; V.l36flU = null; if (u) l36flEcrire(u.id, u.k, u.st); return; } if (Date.now() - L36FL_T < 350 && ev.target.closest('#l35ts-ex')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
/* « Back squat : 70 → 75 kg · Annuler », au-dessus de la barre du bas, six secondes : rien ne bouge sous le doigt */
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments), u = V.l36flU, a = document.getElementById('l36fl-u'); if (a) a.remove(); try { if (!u || u.id !== id || V.l35gFiche !== id || Date.now() - u.t > 5900) return r; var q = l36flLigne(id, u.k); if (!q || !q.x) return r;
    a = document.createElement('div'); a.id = 'l36fl-u'; a.setAttribute('role', 'status'); a.innerHTML = '<span><b>' + esc(l35tsNom(q.e.o, q.x.r) || 'Charge') + '</b> ' + esc(String(u.v0).replace('.', ',') + ' → ' + l35tsKgTxt(u.v)) + '</span><button type="button">Annuler</button>'; app.appendChild(a); } catch (z) { /* sans « Annuler » : la charge se corrige au clic */ } return r; }; })(l35gRendreFiche);
(function () { var st = document.createElement('style'); st.textContent = '.l35ts-kg{-webkit-touch-callout:none}.l35ts-kg.l36fl-tenu{background:var(--encre)!important;border-radius:8px}#app .l35ts-kg.l36fl-tenu{color:var(--carte)!important}'
  + '#l36fl-b{position:fixed;left:50%;transform:translateX(-50%);z-index:30;padding:10px 20px;border-radius:14px;background:var(--encre);color:var(--carte);font-size:30px;font-weight:700;line-height:1.2;pointer-events:none;white-space:nowrap}'
  + '#l36fl-u{position:fixed;left:16px;right:16px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:7;display:flex;align-items:center;gap:8px;min-height:52px;padding:0 4px 0 14px;border:1px solid var(--filet);border-radius:12px;background:var(--carte);box-shadow:0 8px 20px rgba(0,0,0,.16);font-size:16px}#l36fl-u span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#l36fl-u button{min-width:80px;min-height:48px;border:0;background:none;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px}'; document.head.appendChild(st); })();
/* FL-G4. Le résumé « i » dans la fiche, à droite du nom : le même encart que « Ma journée », posé par-dessus ; la fiche ne bouge pas. Un toucher ailleurs le referme et compte */
l35ftRanger = (function (f) { return function (e) { var r = f.apply(this, arguments); try { var hp = app.querySelector('.l35ft-fiche .hp') || (app.classList.contains('l35ft-fiche') ? app.querySelector('.hp') : null); if (!hp || !e || !e.o || !Array.isArray(e.o.rs) || !e.o.rs.length || hp.querySelector('.l36fl-i')) return r;
    if (V.l36flI && V.l36flI !== e.id) V.l36flI = ''; var on = V.l36flI === e.id;
    hp.insertAdjacentHTML('beforeend', '<button type="button" class="l35rs-rond l36fl-i" data-l36fl="i" data-id="' + esc(e.id) + '" aria-expanded="' + on + '" aria-controls="l36fl-res" aria-label="' + esc('Résumé de ' + e.o.n) + '"><span class="l35rs-o" aria-hidden="true">i</span></button>');
    if (on) l36flMontrer(e); } catch (z) { /* la fiche sans le rond */ } return r; }; })(l35ftRanger);
function l36flMontrer(e) { var x = document.getElementById('l36fl-res'); if (x) x.remove(); var nav = document.getElementById('l35ft-nav') || app.querySelector('.hp'), d = document.createElement('div'); d.id = 'l36fl-res'; d.innerHTML = l35rsEncart(e, true).replace(/ id="l35rs-[^"]*"/, '');
  d.style.top = Math.round(nav.getBoundingClientRect().bottom) + 'px'; app.appendChild(d); }
function l36flFermer() { V.l36flI = ''; var x = document.getElementById('l36fl-res'), b = app.querySelector('.l36fl-i'); if (x) x.remove(); if (b) b.setAttribute('aria-expanded', 'false'); }
app.addEventListener('click', function (ev) { var t = ev.target; if (!t.closest) return; var b = t.closest('.l36fl-i'); if (b) { ev.stopPropagation(); if (V.l36flI) return l36flFermer(); var e = l33tListe().filter(function (x) { return x.id === b.dataset.id && l35gEstJ(x); })[0]; if (!e) return; V.l36flI = e.id; b.setAttribute('aria-expanded', 'true'); l36flMontrer(e); return; }
  if (V.l36flI && !t.closest('#l36fl-res')) l36flFermer(); }, true);
(function () { var st = document.createElement('style'); st.textContent = '.l35ft-fiche .hp .l36fl-i{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:0 -8px 0 auto;padding:0;border:0;border-radius:50%;background:none}#app .l36fl-i[aria-expanded=true] .l35rs-o{color:var(--carte)!important}'
  + '#l36fl-res{position:fixed;left:0;right:0;z-index:6;max-height:calc(100vh - 220px);overflow:auto;background:var(--carte);border-bottom:1px solid var(--filet);box-shadow:0 10px 24px rgba(0,0,0,.14)}#l36fl-res .l35rs-enc{margin:0;max-width:none;border:0;border-radius:0;background:none;padding:12px 16px 16px}'; document.head.appendChild(st); })();
/* ===== 3.6.2, lot TT (l36tt), praticien : trois infos de plus (grande page du 24/12). ===== */
/* A. Dans la charge ouverte, à droite de « 72,5 kg prévus » : « Crans et OVR ». Un toucher ouvre une rangée : Crochets, Sécurités, OVR en m/s ; tout est facultatif, un second toucher la referme.
   L'entrée du jour porte xk [[l'exercice, « 9/4v barre haute »]…] (o.xk). Gardé sur ce téléphone, dans s.ex[k] : kc et ks (les crans changés ici, '' : effacé), ov (la vitesse ; '' : effacée après un envoi).
   Le retour : v et k, dans la quatrième case de l'exercice. Une variante repart sans les crans de l'exercice d'origine. */
var L36TT_RE = /^(?:(\d{0,2})\/(\d{0,2}))?(v?)(?: (.{1,80}))?$/;
function l36ttDe(o, r) { var y = (o.xk || []).filter(function (z) { return String(z[0]) === String(r); })[0]; return y ? y[1] : ''; }
function l36ttCr(x) { var m = x.cr ? L36TT_RE.exec(x.cr) : null, a = x.r0 != null; return m ? {rack: m[1] != null, c: a ? '' : m[1] || '', s: a ? '' : m[2] || '', v: !!m[3], t: a ? '' : m[4] || ''} : null; }
function l36ttAvant(e, x, y, nom, p) { var R = y === 'kg' ? l36ttCr(x) : null; if (!R || (!R.rack && !R.v && !R.t)) return p; var id = e.id, st = x.st, ouv = V.l36tt === id + '|' + x.k;
  var mot = [R.rack ? 'Crans' : R.t ? 'Réglage' : '', R.v ? 'OVR' : ''].filter(Boolean).join(' et ');
  var c = function (n, lab, v, mode, max, dire) { return '<label><span>' + lab + '</span><input type="text" inputmode="' + mode + '" maxlength="' + max + '" data-l36tt-in="' + n + '" data-id="' + esc(id) + '" data-k="' + x.k + '" value="' + esc(v) + '" placeholder="—" aria-label="' + esc(nom + ', ' + dire) + '" autocomplete="off"></label>'; };
  return '<div class="l36tt-l">' + p + '<button type="button" class="l36tt-b" data-l36tt="' + x.k + '" data-id="' + esc(id) + '" aria-expanded="' + ouv + '" aria-label="' + esc(nom + ', ' + lc0(mot)) + '">' + mot + '</button></div>'
    + (ouv ? '<div class="l36tt-c" role="group" aria-label="' + esc(nom + ', ' + lc0(mot)) + '">' + (R.rack ? c('kc', 'Crochets', st.kc != null ? st.kc : R.c, 'numeric', 2, 'crochets') + c('ks', 'Sécurités', st.ks != null ? st.ks : R.s, 'numeric', 2, 'sécurités') : '')
      + (R.v ? c('ov', 'OVR, m/s', typeof st.ov === 'number' ? String(st.ov).replace('.', ',') : '', 'decimal', 4, 'vitesse à l’OVR en mètres par seconde') : '') + '</div>' + (R.t ? '<p class="petit l36tt-t">' + esc(R.t) + '</p>' : '') : ''); }
function l36ttRendre(x, m) { var R = l36ttCr(x), st = x.st; if (!R) return; if (R.v && st.ov != null) m.v = st.ov === '' ? 0 : st.ov; if (R.rack && (st.kc != null || st.ks != null)) m.k = (st.kc != null ? st.kc : R.c) + '/' + (st.ks != null ? st.ks : R.s); }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l36tt]') : null; if (!el || B) return; var K = el.dataset.id + '|' + el.dataset.l36tt; V.l36tt = V.l36tt === K ? '' : K; l35tsRedessiner(el.dataset.id); });
/* taper coche la ligne, comme les kilos ; un cran revenu à celui du Mac, ou une vitesse effacée avant tout envoi, ne laisse rien */
app.addEventListener('input', function (ev) { var z = ev.target, n = z && z.dataset ? z.dataset.l36ttIn : ''; if (!n || B) return; var J = l33tLire(), e = J.L.filter(function (q) { return q.id === z.dataset.id && l35gEstJ(q); })[0], x = e && e.o.xe ? l35tsLignes(e).filter(function (q) { return q.k === z.dataset.k; })[0] : null, R = x && l36ttCr(x); if (!R) return;
  var s = e.s = e.s && typeof e.s === 'object' ? e.s : {}, ex = s.ex = s.ex && typeof s.ex === 'object' ? s.ex : {}, st = ex[x.k] = Object.assign(ex[x.k] || {}, {f: 1}), v = String(z.value).trim();
  if (n === 'ov') { var a = Number(v.replace(',', '.')); if (v === '') { if (e.hh) st.ov = ''; else delete st.ov; } else if (Number.isFinite(a) && a > 0 && a < 5) st.ov = Math.round(a * 100) / 100; else return; }
  else { if (v !== '' && !/^(?:[1-9]|[1-3]\d|40)$/.test(v)) return; if (v === (n === 'kc' ? R.c : R.s)) delete st[n]; else st[n] = v; }
  s.h = Date.now(); e.r = 0; l33tEcrire(J); });
/* B. « Ne pas faire » : « + 4 » ouvre toute la liste, dessous ; un toucher sur l'encadré la referme. Un lien d'avant, sans nn, garde le compte seul. */
function l36ttPlus(e, n) { var l = e.o.nn || []; if (!(n > 0)) return ''; if (!l.length) return '<span class="l35pd-plus"> + ' + n + '</span>';
  return ' <button type="button" class="l35pd-plus l36tt-plus" aria-expanded="false" aria-label="' + esc(n + ' de plus : ' + l.join(' ; ')) + '">+ ' + n + '</button><span class="l36tt-np" hidden>' + l.map(function (y) { return '<span>' + l43atSigne(y) + esc(y) + '</span>'; }).join('') + (n > l.length ? '<span>et ' + (n - l.length) + ' de plus, au Mac</span>' : '') + '</span>'; }
app.addEventListener('click', function (ev) { var p = ev.target.closest ? ev.target.closest('.l35pd-np') : null, b = p && p.querySelector('.l36tt-plus'), l = p && p.querySelector('.l36tt-np'); if (!b || !l) return; l.hidden = !l.hidden; b.hidden = !l.hidden; b.setAttribute('aria-expanded', String(!l.hidden)); });
(function () { var st = document.createElement('style'); st.textContent = '.l36tt-l{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 4px}.l36tt-l .l35ts-avant{margin:0 0 0 40px}'
  + '.l36tt-b{flex:none;min-height:44px;padding:0 2px;border:0;background:none;color:var(--gris);font:inherit;font-size:16px;text-align:right}.l36tt-b[aria-expanded=true]{color:var(--encre);font-weight:600}'
  + '.l36tt-c{display:flex;gap:8px;margin:0 0 10px 40px}.l36tt-c label{flex:1;min-width:0}.l36tt-c label span{display:block;margin:0 0 4px;color:var(--gris);font-size:14px;font-weight:700;white-space:nowrap}'
  + '.l36tt-c input{box-sizing:border-box;width:100%;min-width:0;min-height:48px;border:1.5px solid var(--filet);border-radius:10px;background:var(--carte);color:var(--encre);font:inherit;font-size:18px;font-weight:700;text-align:center}.l36tt-t{margin:0 0 10px 40px}'
  + '.l36tt-plus{min-height:32px;margin:-6px 0;padding:0 8px;border:0;background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}.l36tt-np > span{display:block;margin:6px 0 0}'; document.head.appendChild(st); })();
/* ===== fin du lot TT (praticien) ===== */
/* ===== page du réveil, le 24/12 : un code copié n'est pas un code reçu. Les codes chiffrés des sept derniers jours restent, sans nom ni clé, et se recopient ; l'effacement du lendemain (J8) ne change pas ===== */
var L36RV = 'kine-praticien-renvois';
function l36rvLire() { try { var l = JSON.parse(localStorage.getItem(L36RV) || '[]'), j = new Date(auj() + 'T12:00'); j.setDate(j.getDate() - 7); return Array.isArray(l) ? l.filter(function (x) { return x && x.j && x.c && new Date(x.j + 'T12:00') >= j; }) : []; } catch (z) { return []; } }
function l36rvGarder(codes) { var J = {}, l = l36rvLire(), t = auj(), id = function (c) { var m = /^KINE1\.([^.]+)\.[cd]/.exec(c); return m ? m[1] : ''; };
  String(codes || '').split('\n').forEach(function (c) { if (id(c)) J[id(c)] = c; }); l = l.filter(function (x) { return !J[id(x.c)]; }); Object.keys(J).forEach(function (k) { l.push({j: t, c: J[k]}); }); try { localStorage.setItem(L36RV, JSON.stringify(l)); } catch (z) { /* plein : comme avant */ } }
function l36rvBouton() { try { if (B || document.getElementById('l36rv')) return; var l = l36rvLire().filter(function (x) { return x.j < auj(); }); if (!l.length) return; var j = l[l.length - 1].j, n = l.filter(function (x) { return x.j === j; }).length;
  app.insertAdjacentHTML('beforeend', '<button class="btn sec" id="l36rv" data-j="' + esc(j) + '">Recopier le renvoi du ' + j.slice(8) + '/' + j.slice(5, 7) + ' (' + pl(n, 'patient') + ')</button>'); } catch (z) { /* rien */ } }
l33tRendreListe = (function (f) { return function () { var r = f.apply(this, arguments); l36rvBouton(); return r; }; })(l33tRendreListe);
ouvrir = (function (f) { return function () { var r = f.apply(this, arguments); l36rvBouton(); return r; }; })(ouvrir);
app.addEventListener('click', function (ev) { var b = ev.target.closest ? ev.target.closest('#l36rv') : null; if (!b) return; var c = l36rvLire().filter(function (x) { return x.j === b.dataset.j; }).map(function (x) { return x.c; }).join('\n');
  navigator.clipboard.writeText(c).then(function () { b.textContent = '✓ Copié, puis ⌘V au Mac'; }, function () { b.textContent = 'La copie n’a pas marché : touche encore'; }); });
/* ===== fin du renvoi gardé ===== */
/* ===== de quel téléphone vient le retour : un numéro tiré au hasard, gardé sur l'appareil, sans aucun nom ===== */
function dtTel() { try { var n = localStorage.getItem('kine-praticien-tel'); if (!n) { n = Math.random().toString(36).slice(2, 8); localStorage.setItem('kine-praticien-tel', n); } return n; } catch (z) { return ''; } }
l35tlRetourJ = (function (f) { return function () { var r = f.apply(this, arguments), n = dtTel(); if (r && n) r.tp = n; return r; }; })(l35tlRetourJ);
/* ===== fin du téléphone du retour ===== */
/* ===== 3.7, « tests-absents » (l37ta), praticien : la tension se tape en deux cases, « 142 / 85 ». Le second chiffre part à côté du premier (w) ; un Mac d'avant garde le premier ===== */
function l37taEst(n) { return l34r5Plat(n) === 'tension arterielle'; }
var l37taN = function (x) { return x > 0 && x < 30 ? Math.round(x * 10) : x; };   /* 14/8 se lit 140/80, comme au Mac */
(function () { var f0 = l33tRecueilH; l33tRecueilH = function (rc, k, cs, o, nom) { if (rc !== 'ch' || !l37taEst(nom)) return f0.apply(this, arguments);
  var c = cs[0], s = (o || {})[c] || {}, ca = function (f, att, lab) { return '<input class="nb" inputmode="decimal" ' + att + ' data-k="' + k + '" data-c="' + c + '" value="' + (s[f] != null ? esc(String(s[f]).replace('.', ',')) : '') + '" aria-label="' + esc(nom + ', ' + lab) + '">'; };
  return '<div class="l33t-saut l34r5-n"><span class="l33t-cm">' + ca('v', 'data-l34r5-in="n"', 'le premier chiffre') + '<i>/</i>' + ca('w', 'data-l37ta="w"', 'le second chiffre') + '<i>mmHg</i></span></div>'; }; })();
(function () { var f0 = l34r5CoteTxt; l34r5CoteTxt = function (rc, s, nom) { return rc !== 'ch' || !s || s.v == null || !l37taEst(nom) ? f0.apply(this, arguments) : l37taN(s.v) + (s.w != null ? '/' + l37taN(s.w) : ''); }; })();
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || t.dataset.l37ta !== 'w' || !B || (B.m && B.m !== 'r')) return; var k = Number(t.dataset.k), c = t.dataset.c, r = B.m === 'r', x = l34r5X(k), sx = l33tSx(); if (!x || x.rc !== 'ch' || l33tCotes(x).indexOf(c) < 0) return;
  var o = sx[k] = sx[k] || {}, s = o[c] = o[c] || {}, raw = String(t.value).trim().replace(',', '.'), n = Number(raw); if (raw === '' || !Number.isFinite(n) || n <= 0 || n > 400) delete s.w; else s.w = Math.round(n * 10) / 10;
  if (!Object.keys(s).length) delete o[c]; delete o.ga; if (!Object.keys(o).length) delete sx[k]; if (!r) V.l27bT = k; garder(); majComptes(); });
/* ===== fin de « tests-absents » (praticien) ===== */
/* ===== 3.7, « couche-debout » (l37ct), praticien : un test « couché, puis debout » a deux relevés, chacun sur sa ligne. Le second part à côté du premier (v2, w2) ; un Mac d'avant garde le premier chiffre ===== */
function l37ctEst(n) { var s = l34r5Plat(n); return s === 'tension arterielle couche, puis debout' ? 2 : s === 'frequence cardiaque couche, puis debout' ? 1 : 0; }
(function () { var f0 = l33tRecueilH; l33tRecueilH = function (rc, k, cs, o, nom) { var N = rc === 'ch' ? l37ctEst(nom) : 0; if (!N) return f0.apply(this, arguments);
  var c = cs[0], s = (o || {})[c] || {}, ca = function (f, lab) { return '<input class="nb" inputmode="decimal" ' + (f === 'v' ? 'data-l34r5-in="n"' : 'data-l37ct="' + f + '"') + ' data-k="' + k + '" data-c="' + c + '" value="' + (s[f] != null ? esc(String(s[f]).replace('.', ',')) : '') + '" aria-label="' + esc(nom + ' : ' + lab) + '">'; };
  return [['Couché', 'v', 'w'], ['Debout', 'v2', 'w2']].map(function (q) { var l = q[0].toLowerCase(); return '<div class="l33t-saut l34r5-n"' + (l === 'debout' ? ' style="margin-top:8px"' : '') + '><span class="l33t-cm"><em style="min-width:3.6em">' + q[0] + '</em>' + ca(q[1], l + (N === 2 ? ', le premier chiffre' : ''))
    + (N === 2 ? '<i>/</i>' + ca(q[2], l + ', le second chiffre') + '<i>mmHg</i>' : '<i>bpm</i>') + '</span></div>'; }).join(''); }; })();
(function () { var f0 = l34r5CoteTxt; l34r5CoteTxt = function (rc, s, nom) { var N = rc === 'ch' && s ? l37ctEst(nom) : 0; if (!N) return f0.apply(this, arguments);
  var un = function (a, b) { return a == null ? '' : N === 2 ? l37taN(a) + (b != null ? '/' + l37taN(b) : '') : String(a).replace('.', ','); }, a = un(s.v, s.w), b = un(s.v2, s.w2); return a && b ? a + ' puis ' + b : a || (b ? 'debout ' + b : ''); }; })();
app.addEventListener('input', function (ev) { var t = ev.target, f = t && t.dataset ? t.dataset.l37ct : ''; if (['w', 'v2', 'w2'].indexOf(f) < 0 || !B || (B.m && B.m !== 'r')) return; var k = Number(t.dataset.k), c = t.dataset.c, r = B.m === 'r', x = l34r5X(k), sx = l33tSx(); if (!x || x.rc !== 'ch' || l33tCotes(x).indexOf(c) < 0) return;
  var o = sx[k] = sx[k] || {}, s = o[c] = o[c] || {}, raw = String(t.value).trim().replace(',', '.'), n = Number(raw); if (raw === '' || !Number.isFinite(n) || n <= 0 || n > 400) delete s[f]; else s[f] = Math.round(n * 10) / 10;
  if (!Object.keys(s).length) delete o[c]; delete o.ga; if (!Object.keys(o).length) delete sx[k]; if (!r) V.l27bT = k; garder(); majComptes(); });
/* ===== fin de « couche-debout » (praticien) ===== */
/* ===== 3.7, lot 5 (l37af), praticien : « Douleur, 0 à 10 », facultative, sous un test dont le plan lit la douleur (x.pd, écrit par le Mac : le squat sur un pied d'une
   tendinopathie rotulienne ou d'une apophysite). Vide, elle ne vaut jamais 0 : rien ne part. Elle part dans l'élément x du côté : {G:{q, p, ev}} ===== */
(function () { var f0 = l27bLigne; l27bLigne = function (x) { var l = f0.apply(this, arguments); if (l && x && x.pd === 1 && l.rc === 'sd') l.pd = 1; return l; }; })();
lireBillet = (function (f) { return function (o) { var b = f.apply(this, arguments); if (!b || !o || b.m) return b;
  try { var l = (Array.isArray(o.T) ? o.T : []).slice(0, MAX_T).filter(function (x) { return x && typeof x === 'object' && txt(x.n); }); b.T.forEach(function (x, i) { if (l[i] && l[i].pd === 1 && x.rc === 'sd') x.pd = 1; }); } catch (z) { /* le billet d'avant */ }
  return b; }; })(lireBillet);
function l37afLigne(k) { return B && (B.m === 'r' ? B.R[k] : !B.m ? B.T[k] : null); }
(function () { var f0 = l33tRecueilH; l33tRecueilH = function (rc, k, cs, o, nom) { var h = f0.apply(this, arguments), x = l37afLigne(k); if (rc !== 'sd' || !x || x.pd !== 1) return h; o = o || {};
  return h + '<div class="l33t-saut l34r5-n l37af-d"><span class="petit">Douleur, 0 à 10</span>' + cs.map(function (c) { var v = (o[c] || {}).ev; return '<label class="l33t-cm">' + (cs.length > 1 ? '<em>' + c + '</em>' : '') + '<input class="nb" inputmode="decimal" data-l37af-in="ev" data-k="' + k + '" data-c="' + c + '" value="' + (v != null ? esc(String(v).replace('.', ',')) : '') + '" aria-label="' + esc(nom + (cs.length > 1 ? ', ' + libCote(c) : '') + ', douleur de 0 à 10, facultative') + '"></label>'; }).join('') + '</div>'; }; })();
(function () { var f0 = l33tCoteTxt; l33tCoteTxt = function (rc, s) { var t = f0.apply(this, arguments); return rc === 'sd' && s && s.ev != null ? [t, 'douleur ' + String(s.ev).replace('.', ',') + '/10'].filter(Boolean).join(' · ') : t; }; })();
(function () { var f0 = l33tX; l33tX = function (rc, cs, o) { var x = f0.apply(this, arguments); if (rc !== 'sd' || !o || typeof o !== 'object') return x;
  cs.forEach(function (c) { var n = (o[c] || {}).ev; if (x && x[c]) delete x[c].ev; if (typeof n !== 'number') return; x = x || {}; (x[c] = x[c] || {}).ev = n; });
  if (x) cs.forEach(function (c) { if (x[c] && !Object.keys(x[c]).length) delete x[c]; }); return x && Object.keys(x).length ? x : null; }; })();
app.addEventListener('input', function (ev) { var t = ev.target; if (!t || !t.dataset || t.dataset.l37afIn !== 'ev' || !B || (B.m && B.m !== 'r')) return; var k = Number(t.dataset.k), c = t.dataset.c, r = B.m === 'r', x = l37afLigne(k), sx = l33tSx(); if (!x || x.pd !== 1 || l33tCotes(x).indexOf(c) < 0) return;
  var o = sx[k] = sx[k] || {}, s = o[c] = o[c] || {}, raw = String(t.value).trim().replace(',', '.'), n = Number(raw); if (raw === '' || !Number.isFinite(n) || n < 0 || n > 10) delete s.ev; else s.ev = Math.round(n * 10) / 10;
  if (!Object.keys(s).length) delete o[c]; delete o.ga; if (!Object.keys(o).length) delete sx[k]; if (!r) V.l27bT = k; garder(); majComptes(); });
/* ===== fin du lot 5 de la 3.7 (praticien) ===== */
/* ===== 3.8-test9, lot DS (l38t9) : la fiche et « Ma journée » raccourcies (page « Début de séance » du 28/12, partie A). Après toutes les façons de dessiner la fiche : une seule
   question au début, « + Mal le lendemain » dessous, les titres courts, une explication au toucher. Rien n'est écrit ici, sauf le tri d'un lien d'avant, au premier dessin. ===== */
/* une journée reçue avant cette page : ce qui ne se demande plus s'en va, sauf ce qui est déjà noté */
(function () { if (!L38T9) return; try { var J = l33tLire(), n = 0; J.L.forEach(function (e) { if (!l35gEstJ(e) || !e.o || !e.o.tl) return; var o = e.o, s = e.s || {};
  if (o.w != null && s.dw == null && !s.dwp) { delete o.w; n++; } if (o.h && !s.mh) { delete o.h; n++; }
  if (o.c !== 'r' && Array.isArray(o.p)) o.p.forEach(function (y, i) { if (y[3] && !(((s.pb || {})[i]) || {}).dp) { y[3] = 0; n++; } }); }); if (n) l33tEcrire(J); } catch (z) { /* telle quelle */ } })();
function l38t9Ph(z, mot) { if (z) ['data-ph', 'placeholder', 'data-vide'].forEach(function (a) { if (z.hasAttribute(a)) z.setAttribute(a, mot); }); }
function l38t9Oter(z) { if (z && z.parentNode) z.parentNode.removeChild(z); }
function l38t9Rang(d, t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'l38t9-row'; b.innerHTML = t + '<em aria-hidden="true">›</em>'; if (d) b.dataset.l38t9 = d; return b; }
function l38t9Fiche(id) { if (!L38T9) return; var $ = function (i) { return document.getElementById(i); }, e = l33tListe().filter(function (x) { return x.id === id && l35gEstJ(x); })[0], x, q; if (!e || !app.classList.contains('l35ft-fiche')) return; app.classList.add('l38t9'); var o = e.o, s = e.s || {};
  /* au début */
  var ld = $('l35g-ld'), btP = ld ? ld.querySelector('[data-v="pas"]') : null, mots = $('l35tl-mots'), np = $('b5-np'), deb = $('l35ft-deb'), c = deb && deb.querySelector('.l35ft-c');
  [].forEach.call(app.querySelectorAll('.l35tl-mq .l35tl-q small'), l38t9Oter);
  var pire = Object.keys(s.pb || {}).some(function (i) { return l35tlPire((s.pb[i] || {}).ev); }), rang = document.createElement('div'); rang.className = 'l38t9-plus';
  if (btP && o.tl && (!pire || s.ld === 'pas')) { btP.textContent = btP.getAttribute('aria-pressed') === 'true' ? 'Mal le lendemain' : '+ Mal le lendemain'; rang.appendChild(btP); }
  if (np && np.textContent.charAt(0) === '+') { var npr = np.closest('.l35ft-r'); np.className = ''; rang.appendChild(np); if (npr && !npr.querySelector('button,textarea,input')) l38t9Oter(npr); }
  if (o.tl) l38t9Oter(ld);
  if (rang.children.length && c) { if ($('l35tl-ev')) $('l35tl-ev').appendChild(rang); else { var r9 = document.createElement('div'); r9.className = 'l35ft-r l38t9-pr'; r9.appendChild(rang); c.insertBefore(r9, mots && mots.parentNode === c ? mots : null); } }
  if (c && Array.isArray(o.dit)) { var dt = document.createElement('p'); dt.id = 'l38z-dit'; dt.className = 'l38z-dit'; dt.innerHTML = 'Selon le patient : ' + o.dit.map(function (t, i) { return '<span>' + esc(t) + (i < o.dit.length - 1 ? ',' : '') + '</span>'; }).join(' '); if ($('l35tl-ev')) $('l35tl-ev').appendChild(dt); else c.insertBefore(dt, mots && mots.parentNode === c ? mots : null); }   /* 3.8-test13 */
  if (mots) { l38t9Oter(mots.querySelector('.l35tl-q')); l38t9Ph(mots.querySelector('[data-ph],[placeholder],.l352z'), 'Ses mots, sans nom'); }
  /* pendant */
  var pen = $('l35ft-pen'), gt = pen && pen.querySelector('.l35ft-gt'); if (gt && (q = gt.querySelector('span'))) q.textContent = 'Pendant';
  var nt = $('l36nt-t'); if (nt && gt) { var com = nt.querySelector('.l35tl-ch'); if (com) { [].slice.call(com.children).forEach(function (b) { b.className = 'l38t9-gl'; gt.appendChild(b); }); l38t9Oter(com); } if (!nt.querySelector('button')) l38t9Oter(nt); }
  if ((x = $('l35tl-sp'))) { l38t9Oter(x.querySelector('.l35tl-q')); [].forEach.call(x.querySelectorAll('.l35tl-sp > span'), function (z) { z.innerHTML = esc(z.textContent) + '<small> · la semaine passée</small>'; }); x.classList.add('l38t9-l'); }
  if ((x = $('l36vt'))) l38t9Oter(x.querySelector('small'));
  if ((x = $('l35g-sans')) && x.querySelector('b') && $('l35g-af')) { var sec = $('l35g-af'); l38t9Oter(x); sec.className = 'l35ft-r l38t9-l'; sec.appendChild(l38t9Rang('reev', esc(o.q || 'Réévaluation') + '<small> · ses tests sont au Mac</small>')); }
  if ((x = $('l35ts-ex'))) { var pl9 = $('l35ts-plus'), t9 = x.querySelector('.l35ts-ex-t'); if (pl9) pl9.textContent = '+ Ajouter'; if (!x.querySelector('.l35ts-exi') && t9 && pl9) { x.classList.add('l38t9-vide'); [].forEach.call(x.children, function (z) { if (z !== t9 && z !== pl9) z.style.display = 'none'; }); t9.appendChild(pl9); } }
  if ((x = $('l35ts-bi'))) { var n = $('l35ts-bi-n'), b9 = x.querySelector('button'); if (n && b9) { x.className = 'l35ts-bi l35ft-r l38t9-l'; b9.className = 'l38t9-row l35ts-bi-t'; b9.innerHTML = 'Bilan à compléter<small id="l35ts-bi-n"> · ' + esc(n.textContent.replace(/ points?/, '')) + '</small><em aria-hidden="true">›</em>'; } }
  if ((x = $('l37te-f'))) { var bt = x.querySelectorAll('button'); if (bt.length === 1) { x.classList.add('l38t9-l'); bt = bt[0]; bt.className = 'l38t9-row'; { var ts = bt.textContent.replace(/^Testing( · )?/, '').replace(/\s*›$/, ''); bt.innerHTML = 'Testing' + (ts ? '<small> · ' + esc(ts) + '</small>' : '') + '<em aria-hidden="true">›</em>'; } l38t9Oter(x.querySelector('.l35tl-q')); var ch = bt.parentNode; if (ch !== x) { x.appendChild(bt); l38t9Oter(ch); } } }
  /* à la fin */
  var fin = $('l35ft-fin'), gf = fin && fin.querySelector('.l35ft-gt'), pp = $('l36nt-plus'); if (gf && pp) { pp.className = 'l38t9-gl'; gf.appendChild(pp); }
  l38t9Ph(document.querySelector('#l36nt-f .l352z,#l36nt-f textarea'), 'Note de séance, sans nom');
  if ((x = app.querySelector('.l35ft2-rpe'))) { x.textContent = 'Effort ressenti'; var pe = x.nextElementSibling; if (pe && pe.classList.contains('petit')) l38t9Oter(pe); } }
l35gRendreFiche = (function (f) { return function (id) { var y = V.l35tsY != null ? V.l35tsY : V.l35tlY; app.classList.remove('l38t9'); var r = f.apply(this, arguments);
  try { if (V.l35gFiche === id) { l38t9Fiche(id); if (y != null) window.scrollTo(0, y); l35ftSuivre(); } } catch (z) { console.error('3.8-test9, lot DS : la fiche', z); } return r; }; })(l35gRendreFiche);
if (L38T9) document.documentElement.classList.add('l38t9-j');
/* l'explication, au toucher seulement */
app.addEventListener('click', function (ev) { var b = ev.target.closest ? ev.target.closest('[data-l38t9="reev"]') : null; if (!b) return; var p = b.nextElementSibling; if (p && p.className === 'l38t9-aide') { l38t9Oter(p); b.setAttribute('aria-expanded', 'false'); return; }
  b.setAttribute('aria-expanded', 'true'); b.insertAdjacentHTML('afterend', '<p class="l38t9-aide">Au Mac : « Sur mon téléphone », puis « Copier la journée complète ».</p>'); });
/* ===== fin du lot DS de la 3.8-test9 (praticien) ===== */
/* JT-A : « Fait », « ‹ Ma journée », un patient touché dans la liste, un lien : le micro s'arrête d'abord */
l33tRendreListe = (function (f) { return function () { dicQuitter(); return f.apply(this, arguments); }; })(l33tRendreListe);
l33tOuvrirId = (function (f) { return function () { dicQuitter(); return f.apply(this, arguments); }; })(l33tOuvrirId);
/* JT-C : revenue à l'écran un autre jour, la page refait « Ma journée » ; un examen, un bilan ou un formulaire ouvert n'est pas touché */
var JT_JOUR = auj();
function jtJour() { if (document.visibilityState === 'hidden' || auj() === JT_JOUR || B || V.b5 || V.tb || V.l35ppForm || !l33tListe().length) return; JT_JOUR = auj(); dicQuitter(); l33tLendemain(); if (l33tListe().length) l33tRendreListe(); else ouvrir(); window.scrollTo(0, 0); }
document.addEventListener('visibilitychange', jtJour); window.addEventListener('pageshow', jtJour);
/* ===== 3.8-test28 (l43po), praticien version 56 : la question sous le pouce, glisser pour revenir, reprendre la fiche (Antoine, 29/12, 21 h 18) ===== */
/* JT-G : tant que « Depuis le … » n'a pas de réponse, ses cinq touches sont juste au-dessus de « Fait », sous le pouce ; répondue, elles reprennent leur place */
var JTG = document.createElement('style'); JTG.textContent = '#jt-q{position:fixed;left:0;right:0;z-index:5;background:var(--carte);border-top:1px solid var(--filet);padding:8px max(12px, calc((100% - 536px) / 2)) 10px}#jt-q .l35tl-q{margin:0 0 6px}#jt-q .l35tl-cur{margin:0}'; document.head.appendChild(JTG);
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments), a = document.getElementById('jt-q'); if (a) a.remove(); app.style.paddingBottom = ''; try {
  if (V.l35gFiche !== id || V.b5Ouvert || V.tb || B) return r; var g = [].filter.call(app.querySelectorAll('.l35tl-cur'), function (x) { return x.querySelector('[data-l35tl=ev]') && !x.querySelector('[aria-pressed=true]'); })[0], fa = document.getElementById('l35g-fait'), bas = fa && fa.closest('nav,.l35ft-bas,div');
  while (bas && bas !== app && getComputedStyle(bas).position !== 'fixed') bas = bas.parentElement; if (!g || !bas || bas === app) return r;
  var q = document.createElement('div'), t = g.previousElementSibling; q.id = 'jt-q'; if (t && t.classList.contains('l35tl-q')) q.appendChild(t.cloneNode(true)); q.appendChild(g.cloneNode(true)); q.style.bottom = Math.round(window.innerHeight - bas.getBoundingClientRect().top) + 'px'; g.style.display = 'none'; if (t && t.classList.contains('l35tl-q')) t.style.display = 'none'; var pa = g.parentNode; if (pa && pa !== app && ![].some.call(pa.children, function (x) { return x.offsetHeight > 0; })) pa.style.display = 'none'; app.appendChild(q); app.style.paddingBottom = (bas.offsetHeight + q.offsetHeight + 12) + 'px'; } catch (z) { /* la fiche d'avant */ } return r; }; })(l35gRendreFiche);
/* JT-H : glisser depuis le bord gauche (le retour du navigateur) ramène à « Ma journée » ; dans un examen ou un bilan ouvert, il ne fait rien */
function jtEtat() { try { return !!(history.state && history.state.jt); } catch (z) { return false; } }
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { if (V.l35gFiche === id && !jtEtat()) history.pushState({jt: 1}, ''); } catch (z) { /* sans le geste */ } return r; }; })(l35gRendreFiche);
l33tVersListe = (function (f) { return function () { var h = jtEtat() && !location.hash; if (h) { V.jtRetour = 1; history.back(); } if (!h) return f.apply(this, arguments); if (V.dic) dicQuitter(); window.removeEventListener('deviceorientation', surOrientation); V.l33tO = null; l33tRendreListe(); }; })(l33tVersListe);
window.addEventListener('popstate', function () { if (V.jtRetour) { V.jtRetour = 0; return; } if (B || V.b5Ouvert || V.tb) { history.pushState({jt: 1}, ''); return; } if (V.l35gFiche && !jtEtat()) l33tRendreListe(); });
/* JT-I : l'appli fermée par le téléphone sur la fiche d'un patient se rouvre sur cette fiche, pendant trente minutes */
var JTI = 'kine-praticien-ici';
l35gRendreFiche = (function (f) { return function (id) { var r = f.apply(this, arguments); try { if (V.l35gFiche === id) localStorage.setItem(JTI, JSON.stringify({id: id, t: Date.now()})); } catch (z) { /* rien */ } return r; }; })(l35gRendreFiche);
l33tRendreListe = (function (f) { return function () { if (V.jtPret) try { localStorage.removeItem(JTI); } catch (z) { /* rien */ } return f.apply(this, arguments); }; })(l33tRendreListe);
setTimeout(function () { V.jtPret = 1; try { var x = JSON.parse(localStorage.getItem(JTI) || 'null'); if (!x || B || V.l35gFiche || (location.hash && location.hash !== '#') || !(Date.now() - x.t < 1800000) || Date.now() < x.t) return; if (l33tListe().some(function (e) { return e.id === x.id; })) l33tOuvrirId(x.id); } catch (z) { /* la liste */ } }, 0);
/* ===== fin du lot l43po (praticien) ===== */
ouvrir();
})();
