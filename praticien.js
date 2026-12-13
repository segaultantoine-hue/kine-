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
  if (!B.T.length) return '<h1>Tests</h1><p class="petit" id="pr-sans-tests">Aucun test dans cet examen : passez aux amplitudes ou à la note.</p><button class="btn sec" data-a="ecran" data-v="2">Amplitudes et chrono ›</button>';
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
  var h = '<h1>Inclinomètre</h1><p class="gros"><b>' + esc(x.n) + '</b>. Posez le téléphone sur le segment, au départ du mouvement : <b>Zéro</b>. Puis allez au bout du mouvement.</p>';
  if (cs.length > 1) h += '<div class="cibles" id="pr-inc-cote">' + cs.map(function (c) { return '<button data-a="inc-cote" data-v="' + c + '" aria-pressed="' + (d.c === c) + '">' + (c === 'g' ? 'Gauche' : 'Droite') + '</button>'; }).join('') + '</div>';
  if (d.etat === 'refuse' || d.etat === 'absent') h += '<p class="err" id="pr-inc-repli" role="status">' + (d.etat === 'refuse' ? 'Le capteur de mouvement est refusé sur ce téléphone.' : 'Ce téléphone ne donne pas son inclinaison.') + '</p><p class="gros">Écrivez la valeur au pouce :</p>'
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
  h += r.qr ? '<div class="qr" id="pr-qr">' + r.qr + '</div>' : '<p class="petit" id="pr-qr-long">Trop long pour un QR code : copiez le code.</p>';
  h += '<button class="btn" id="pr-copier" data-a="copier">' + (V.msg === 'copie' ? COCHE + 'Code copié' : 'Copier le code') + '</button>';
  var plus = []; if (navigator.share) plus.push('<button class="btn sec" data-a="partager">Partager (AirDrop…)</button>'); if (B.mel) plus.push('<a class="btn sec" id="pr-mail" href="mailto:' + encodeURIComponent(B.mel) + '?subject=' + encodeURIComponent('Retour KINÉ · ' + (B.m === 'r' ? 'réévaluation' : 'examen')) + '&body=' + encodeURIComponent(r.code) + '">Mail à moi-même</a>');
  if (plus.length) h += '<div class="' + (plus.length > 1 ? 'duo' : '') + '">' + plus.join('') + '</div>';
  h += '<textarea class="code" id="pr-code" readonly aria-label="Le code à coller dans KINÉ">' + esc(r.code) + '</textarea>';
  h += '<p class="petit">' + (r.chiffre ? 'Code chiffré, sans nom : seul ton Mac sait le lire.' : 'Ce téléphone ne chiffre pas : le code part en clair, sans nom.') + ' Une fois rangé au Mac, effacez ce téléphone.</p>';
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
var HYP_R = [['inchangee', 'Elle tient', 'rien ne la contredit'], ['revue', 'À revoir', 'au Mac, réévaluation complète']];
var OBJ_R = [['atteint', 'Atteint'], ['partiel', 'En partie'], ['non', 'Non']];
function lireLignesR(o, b) { b.m = 'r'; b.bl = txt(o.bl, 80); b.ph = txt(o.ph, 60); b.ti = txt(o.ti, 40); b.sd = o.sd ? 1 : 0; b.R = [];   /* ti, sd : les points de « À faire » (titre, sans décision) */
  (Array.isArray(o.R) ? o.R : []).slice(0, MAX_R).forEach(function (x, i) { var l = l27bLigne(x, i); if (l) b.R.push(l); });
  l27bLireX(o, b);   /* 2.7, lot B, ERG-235 point 6 : ce qui peut s'ajouter */
  return b; }
function l27bLigne(x, i) { if (!x || typeof x !== 'object' || !txt(x.n) || SORTES_R.indexOf(x.y) < 0) return null;
    var c = ['G', 'D', 'A', 'N', 'GD', 'g', 'd', 'v', 'gd'].indexOf(x.c) >= 0 ? x.c : '', a = Number(x.a);
    return {i: i, y: x.y, n: txt(x.n), f: txt(x.f, 60), b: txt(String(x.b == null ? '' : x.b), 40), d: txt(String(x.d == null ? '' : x.d), 40), j: /^\d\d\/\d\d$/.test(String(x.j || '')) ? x.j : '',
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
function comptesR() { var m = 0, a = 0; B.R.forEach(function (x, k) { if (faiteR(k)) { if (l27bLoin(x, S.r[k])) a++; else m++; } }); return {m: m, a: a, n: m + a, tot: B.R.length}; }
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
  return [!x.s ? 'neutre' : (d > 0) === (x.s > 0) ? 'mieux' : 'pire', t]; }
function avantR(x) { var l = [];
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
function piedR() { var c = comptesR(), reste = c.tot - c.n, rien = !c.n && !S.dec && !S.n.trim();
  return '<footer class="rpied" id="pr-pied"><p><b id="pr-p1">' + (c.n ? pl(c.m, 'mesurée') + (c.a ? ' · ' + c.a + ' pour plus tard' : '') : 'Rien de noté') + '</b><span id="pr-p2">' + (!c.n ? 'Ce que tu ne touches pas reste comme avant.' : reste ? reste + ' pas touchée' + (reste > 1 ? 's' : '') + ' : comme avant.' : 'Tout est passé en revue.') + '</span></p>'
    + '<button class="btn" id="pr-renvoyer" data-a="renvoyer"' + (rien ? ' disabled' : '') + '>Renvoyer au Mac</button></footer>'; }
function rendreR(garde) { var y = window.scrollY, c = comptesR(), f0 = null, h = '';
  B.R.forEach(function (x, k) { if (x.f !== f0) { f0 = x.f; h += '<div class="gt rf">' + esc(x.f) + '</div>'; } h += carteR(x, k); });
  h += l27bPlusHtml();   /* 2.7, lot B, ERG-235 point 6 */
  if (!B.sd) h += '<div class="gt rf">Et maintenant</div><section class="rc rdec" id="pr-dec"><h2>On fait quoi ?</h2>' + (B.ph ? '<div class="rav"><span>' + esc(B.ph) + '</span></div>' : '')
    + '<div class="rchoix">' + DEC_R.map(function (o) { return '<button data-a="r-dec" data-v="' + o[0] + '" aria-pressed="' + (S.dec === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'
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
  var h = '<h1>Inclinomètre</h1><p class="gros"><b>' + esc(x.n) + '</b>. Posez le téléphone sur le segment, au départ du mouvement : <b>Zéro</b>. Puis allez au bout du mouvement.</p>';
  if (cs.length > 1) h += '<div class="cibles" id="pr-inc-cote">' + cs.map(function (c) { return '<button data-a="inc-cote" data-v="' + c + '" aria-pressed="' + (d.c === c) + '">' + (c === 'g' ? 'Gauche' : 'Droite') + '</button>'; }).join('') + '</div>';
  if (d.etat === 'refuse' || d.etat === 'absent') return h + '<p class="err" id="pr-inc-repli" role="status">' + (d.etat === 'refuse' ? 'Le capteur de mouvement est refusé sur ce téléphone.' : 'Ce téléphone ne donne pas son inclinaison.') + '</p><p class="gros">Réglez la valeur avec − et + sur la carte.</p><button class="btn" data-a="inc-fermer">Terminé</button>';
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
function l27bListe() { var q = l27bPlat(V.l27bQ).trim(), pris = S.x || [], l = (B.X || []).filter(function (x) { return pris.indexOf(x.j) < 0 && (q ? l27bPlat(x.n).indexOf(q) >= 0 : x.of); }), n = l.length; l = l.slice(0, q ? 12 : 24);
  if (!l.length) return '<p class="petit" id="l27b-rien">' + (q ? 'Rien à ce nom dans ce que le Mac a envoyé : ajoutez-le au Mac.' : 'Tout ce que la région et le bilan proposent est déjà dans la liste : cherchez un autre test.') + '</p>';
  return l.map(function (x) { return '<button class="l27b-c" data-a="l27b-ajouter" data-j="' + x.j + '"><span><b>' + esc(x.n) + '</b><small>' + esc([L27B_TYPE[x.tt] || '', l27bFacon(x)].filter(Boolean).join(' · ')) + '</small></span><i aria-hidden="true">+</i></button>'; }).join('')
    + (n > l.length ? '<p class="petit" id="l27b-suite">' + (n - l.length) + ' de plus : ' + (q ? 'précisez le nom.' : 'cherchez par le nom.') + '</p>' : ''); }
function l27bPlusHtml() { if (B.sd || !B.X || !B.X.length) return '';
  if (!V.l27bAj) return '<button class="btn sec l27b-plus" id="l27b-plus" data-a="l27b-plus">+ Ajouter un test ou une mesure</button>';
  return '<section class="rc l27b-aj" id="l27b-aj"><h2>Ajouter un test ou une mesure</h2><input class="l27b-q" id="l27b-q" data-s="l27b-q" type="search" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="Chercher un test, une mesure, un score" aria-label="Chercher un test, une mesure ou un score" value="' + esc(V.l27bQ || '') + '">'
    + '<p class="petit">' + (l27bPlat(V.l27bQ).trim() ? '' : 'De la région et du bilan, pas encore dans cette réévaluation :') + '</p><div class="l27b-liste" id="l27b-liste">' + l27bListe() + '</div><button class="lien" data-a="l27b-plus">Fermer</button></section>'; }
/* --- ERG-235 : les trois sortes neuves --- */
var l27bLoin = function (x, v) { return aillR(x) || v === 'mac'; };
function l27bSym(x, v) { if (x.y !== 'mes' || x.ns || x.c !== 'gd' || !v || typeof v !== 'object') return null; var g = Number(v.g), d = Number(v.d); if (v.g == null || v.d == null || !(g > 0) || !(d > 0)) return null; if (x.inv) { var t = g; g = d; d = t; }
  return Math.round((x.op === 'G' ? g / d : x.op === 'D' ? d / g : Math.min(g, d) / Math.max(g, d)) * 1000) / 10; }
function l27bSymHtml(x, v) { var s = l27bSym(x, v); return 'Symétrie' + (x.op ? ' (' + x.op + ' sur ' + (x.op === 'G' ? 'D' : 'G') + ')' : '') + ' : <b>' + (s == null ? '—' : nf1(s) + ' %') + '</b>' + (x.a != null ? ' · dernière fois ' + nf1(x.a) + ' %' : ''); }
function l27bSymMaj(k) { var p = document.getElementById('l27b-sym-' + k); if (p && B.R[k] && V.tmp[k]) p.innerHTML = l27bSymHtml(B.R[k], V.tmp[k]); }
function l27bValTxt(x, v) { var cs = cotesR(x);
  if (x.y === 'mes') { if (!v || typeof v !== 'object') return ''; var s = l27bSym(x, v); return cs.map(function (c) { return (cs.length > 1 ? c.toUpperCase() + ' ' : '') + l27bNf(Number(v[c])); }).join(' · ') + uniteR(x) + (s != null ? ' · ' + nf1(s) + ' %' : ''); }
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
  if (x.y === 'mes') { var cs = cotesR(x), manque = cs.filter(function (c) { return t[c] == null || !(Number(t[c]) > 0) || !(Number(t[c]) < 10000); })[0];
    if (manque) { var z = document.getElementById('pr-r-' + k + '-' + manque); if (z) { z.focus(); z.classList.add('l27b-manque'); } return; }
    var o = {}; cs.forEach(function (c) { o[c] = Math.round(Number(t[c]) * 100) / 100; }); choisirR(k, o); return; }
  var s = txt(String(t.t || ''), 200); if (!s) { var a = document.getElementById('l27b-t-' + k); if (a) a.focus(); return; }
  l27bDicStop(); choisirR(k, s); }
/* --- ERG-237 : la dictée de la page --- */
function l27bSR() { if (V.l27bSans) return null; try { return window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (z) { return null; } }
function l27bMicro(id, lab) { var on = !!(V.dic && V.dic.id === id); return '<button class="micb' + (on ? ' l27b-ecoute' : '') + '" data-a="dicter" data-c="' + id + '" data-l="' + esc(lab) + '" aria-pressed="' + on + '" aria-label="' + esc(on ? 'Arrêter la dictée' : lab) + '">' + MICRO + '</button>'; }
function l27bMicTxt(id) { return V.dic && V.dic.id === id ? 'J’écoute… touche pour arrêter' : l27bSR() ? 'Touche pour dicter, touche pour arrêter' : 'Touchez, puis le micro du clavier pour dicter'; }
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
    var neuf = (d.fin + prov).replace(/\s+/g, ' ').trim(); l27bEcrire(id, d.base && neuf ? d.base + ' ' + neuf : d.base || neuf); };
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
  else if (a === 'partager') { if (V.code && V.code.code && navigator.share) navigator.share({text: V.code.code}).catch(function () {}); }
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
  if (!h || h === '#') { dire('Le téléphone du praticien', 'Cette page s’ouvre depuis KINÉ, au Mac : dans le dossier, « ⋯ » puis « Sur mon téléphone », et visez le QR code. Elle ne garde rien.'); return; }
  Codec.lireAller(h).then(function (o) { var b = lireBillet(o);
    if (!b) { dire('Ce lien n’est pas un examen', 'Reprenez le QR code au Mac : dossier, « ⋯ », « Sur mon téléphone ».'); return; }
    if (Number(o.pv) > VERSION_PRATICIEN) { dire('Cette page doit être mise à jour', 'Le Mac envoie un examen plus récent que cette page : recharge-la, ou redépose le dossier telephone/ de KINÉ.'); return; }
    B = b; V.tmp = {}; V.ouvre = null; V.l27bT = null; V.l27bAj = 0; V.l27bQ = ''; S = relire(); l27bPoser(); V.ecran = 1; V.l25jVue = 'ex'; rendre(); },
  function (z) { dire(z && z.message === 'ancien' ? 'Téléphone trop ancien' : 'Lien illisible', z && z.message === 'ancien' ? 'Ce navigateur ne sait pas ouvrir ce lien : mettez le téléphone à jour.' : 'Le lien est abîmé ou incomplet : reprenez le QR code au Mac.'); }); }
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
    ['p', 'f'].forEach(function (k) { if (typeof x[k] === 'string' && /^[a-z0-9-]{1,80}$/.test(x[k])) y[k] = x[k]; }); if (txt(x.c, 300)) y.c = txt(x.c, 300);
    if (x.co === 1 || x.co === 'G' || x.co === 'D') y.co = x.co; else if (x.cq === 1) y.cq = 1;
    if (x.incr === 1) y.incr = 1; if (Number.isInteger(x.inc) && Math.abs(x.inc) <= 90) y.inc = x.inc; b.C.push(y); });
  (Array.isArray(o.X0) ? o.X0 : []).forEach(function (i) { if (Number.isInteger(i) && b.C[i] && b.X0.indexOf(i) < 0) b.X0.push(i); });
  var g = o.g && typeof o.g === 'object' ? o.g : {}; b.g = {e: /^[A-Za-z0-9-]{0,40}$/.test(String(g.e || '')) ? String(g.e || '') : '', lv: Number.isInteger(g.lv) && g.lv >= 1 && g.lv <= 99 ? g.lv : 6, cab: txt(g.cab, 200), mel: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(g.mel || '')) ? String(g.mel) : '',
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
function l28tLien() { var g = B.g, o = {v: 1, id: S.g.id, k: S.g.k, e: g.e, z: 1}; if (g.cab) o.cab = g.cab; if (g.mel) o.mel = g.mel; o.t = 'g'; var c = l28tCorps(); Object.keys(c).forEach(function (k) { o[k] = c[k]; });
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
var L33T_JOUR = 'kine-praticien-jour', L33T_MAXJ = 40;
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
function l33tFusion(o) { var j = l33tDate(o.j) || auj(), X = o.X && typeof o.X === 'object' ? o.X : {}, n = 0;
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
function l33tLendemain() { var t = auj(); l33tListe().forEach(function (e) { if ((e.j || '') >= t) return; var s = l33tEtat(e); if (!s.note || s.etat === 'renvoye') l33tOter(e.id); }); }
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
  var h = '<div class="l26e1-ft"><button class="l26e1-ret" data-l33t-j="fermer" aria-label="Retour">' + L26E1_CHEV + '</button><h1>Tout renvoyer au Mac</h1></div>';
  if (!d.codes) return h + '<p class="gros" id="l33t-prep">Préparation des codes…</p>';
  if (d.err) return h + '<p class="err" id="l33t-err">' + esc(d.err) + '</p>';
  return h + '<p class="gros">Au Mac, dans KINÉ : ⌘V sur n’importe quel écran. Chaque code va dans son dossier.</p>'
    + '<button class="btn" id="l33t-copier" data-l33t-j="copier">' + (d.copie ? COCHE + pl(d.n, 'code') + ' copié' + (d.n > 1 ? 's' : '') : 'Copier les ' + pl(d.n, 'code')) + '</button>'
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
function l33tApres() { if (!B || V.l33tSans) return; try { var J = l33tLire(), e = J.L.filter(function (x) { return x.id === B.id; })[0];
    if (!e && V.l33tO && V.l33tO.id === B.id) { l33tAjouter(V.l33tO, auj()); J = l33tLire(); e = J.L.filter(function (x) { return x.id === B.id; })[0]; }
    if (e && V.feuille === 'retour' && V.msg === 'copie' && !e.r) { e.r = Date.now(); l33tEcrire(J); }
    var hp = app.querySelector('.hp'); if (hp && !hp.querySelector('.l33t-ret') && (J.L.length > 1 || V.l33tDeListe)) hp.insertAdjacentHTML('afterbegin', '<button class="l26e1-ret l33t-ret" id="l33t-ret" data-l33t-j="liste" aria-label="Ma journée">' + L26E1_CHEV + '</button>'); } catch (z) { /* rien */ } }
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
    var p = app.querySelector('#pr-msg + p'); if (p) p.textContent = 'Au Mac, dans « La journée » : « Sur mon téléphone », puis « Copier la journée » ; ici, « Coller la journée ». Pour un seul patient : dans son dossier, « ⋯ » puis « Sur mon téléphone », et vise le QR code.';
    app.insertAdjacentHTML('beforeend', '<button class="btn" id="l33t-coller" data-l33t-j="coller">Coller la journée</button>' + (V.l33tColle ? '<div class="carte l33t-colle"><textarea id="l33t-colle" rows="3" placeholder="Colle ici le lien de la journée" aria-label="Le lien de la journée"></textarea><button class="btn sec" data-l33t-j="lire">Ouvrir ce lien</button></div>' : ''));
    return r; }
  var a = arguments, moi = this; Codec.lireAller(h).then(function (o) { if (o && o.v === 2 && Array.isArray(o.P)) { var n = l33tFusion(o); try { history.replaceState(null, '', location.pathname + location.search); } catch (z) { /* rien */ } l33tRendreListe(n ? pl(n, 'patient') + ' sur ' + l25jIci() : ''); } else f.apply(moi, a); }, function () { f.apply(moi, a); }); }; })(ouvrir);
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l33t-j]') : null; if (!el) return; var a = el.dataset.l33tJ;
  if (a !== 'effacer' && V.l33tEff) V.l33tEff = 0;
  if (a === 'liste') { l33tVersListe(); }
  else if (a === 'ouvrir') l33tOuvrirId(el.dataset.id);
  else if (a === 'tout') l33tTout();
  else if (a === 'fermer') { V.l33tTout = null; l33tRendreListe(); }
  else if (a === 'copier') { var d = V.l33tTout; if (!d || !d.codes) return; var ok = function () { d.copie = 1; l33tRendreListe(); }; try { navigator.clipboard.writeText(d.codes).then(ok, function () { var t = document.getElementById('l33t-codes'); if (t) { t.focus(); t.select(); } }); } catch (z) { /* le texte reste à sélectionner */ } }
  else if (a === 'coller') { var lu = function (t) { l33tColler(t); }, non = function () { V.l33tColle = 1; if (B) return; l33tRendreListe('Le presse-papiers n’est pas lisible ici : colle le lien ci-dessous.'); }; try { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(lu, non); else non(); } catch (z) { non(); } }
  else if (a === 'lire') { var t = document.getElementById('l33t-colle'); l33tColler(t ? t.value : ''); }
  else if (a === 'effacer') { if (!V.l33tEff) { V.l33tEff = 1; l33tRendreListe(); setTimeout(function () { if (V.l33tEff === 1 && !B) { V.l33tEff = 0; l33tRendreListe(); } }, 4000); return; }
    V.l33tEff = 0; l33tListe().forEach(function (e) { l33tOter(e.id); }); try { localStorage.removeItem(CLE); } catch (z) { /* rien */ } l33tRendreListe('Tout est effacé de ' + l25jIci() + '.'); } });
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
var L34R5_NOTER = {"adduction horizontale":{"c":"ou","r":[["au dessus acromio claviculaire","Au-dessus (acromio-claviculaire)"],["posterieure","Postérieure"],["indolore","Indolore"]]},"adduction resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"apprehension (epaule)":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"apprehension rotulienne":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"arc douloureux":{"c":"ou","r":[["arc moyen","Arc moyen"],["fin d elevation","Fin d’élévation"],["indolore","Indolore"]]},"cozen":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"depistage cervical (mouvements repetes)":{"c":"eff"},"depistage lombaire (mouvements repetes)":{"c":"eff"},"distraction cervicale":{"c":"eff"},"douleur a l interligne":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"extension du genou resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"faber":{"c":"ou","r":[["aine","Aine"],["lateral","Latéral"],["fesse ou sacro iliaque","Fesse ou sacro-iliaque"],["indolore","Indolore"]]},"flexion du poignet resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"flexion forcee":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["posterieur","Postérieur"],["indolore","Indolore"]]},"flexion du genou resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"hyperextension forcee":{"c":"ou","r":[["anterieur","Antérieur"],["posterieur medial","Postérieur médial"],["posterieur central","Postérieur central"],["posterieur lateral","Postérieur latéral"],["indolore","Indolore"]]},"jobe":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"laxite de la mp du pouce en valgus":{"c":"ard"},"laxite de l ipp en valgus et en varus":{"c":"ard"},"maudsley":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"mcmurray":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"o brien":{"c":"ou","r":[["profonde","Profonde"],["au dessus acromio claviculaire","Au-dessus (acromio-claviculaire)"],["indolore","Indolore"]]},"palpation du tendon d achille":{"c":"ou","r":[["corps","Corps"],["insertion","Insertion"],["indolore","Indolore"]]},"palpation des facettes rotuliennes":{"c":"ou","r":[["mediale","Médiale"],["laterale","Latérale"],["indolore","Indolore"]]},"palpation des scalenes et du petit pectoral":{"c":"ou","r":[["scalenes","Scalènes"],["petit pectoral","Petit pectoral"],["indolore","Indolore"]]},"pronation resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"relever du sol":{"c":"li","r":[["seul","Seul"],["avec un appui","Avec un appui"],["n y arrive pas","N’y arrive pas"]]},"relocation":{"c":"eff"},"rotation externe resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"talar tilt":{"c":"ard"},"thessaly":{"c":"ou","r":[["medial","Médial"],["lateral","Latéral"],["indolore","Indolore"]]},"tiroir anterieur de la cheville":{"c":"ard"},"valgus force du coude":{"c":"ard"},"valgus force a 0°":{"c":"ard"},"valgus force a 30°":{"c":"ard"},"varus force a 0°":{"c":"ard"},"varus force a 30°":{"c":"ard"},"jerk test":{"c":"li","r":[["ressaut douloureux","Ressaut douloureux"],["ressaut indolore","Ressaut indolore"],["rien","Rien"]]},"abdominaux resistes":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"main sur la tete (bakody)":{"c":"eff"},"inhibition du quadriceps (ami)":{"c":"li","r":[["aucune","Aucune"],["grade 1","Grade 1"],["grade 2","Grade 2"],["grade 3","Grade 3"]],"p":[["resiste aux exercices simples","Résiste aux exercices simples"]]},"toux (paroi abdominale)":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"valsalva (paroi abdominale)":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"extension du coude resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"palpation de l olecrane et du tendon du triceps":{"c":"ou","r":[["olecrane","Olécrâne"],["tendon du triceps","Tendon du triceps"],["indolore","Indolore"]]},"apprehension":{"c":"li","r":[["apprehension","Appréhension"],["douleur seule","Douleur seule"],["rien","Rien"]]},"extension resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"flexion resistee":{"c":"li","r":[["pareil indolore","Pareil, indolore"],["pareil douloureux","Pareil, douloureux"],["moins fort douloureux","Moins fort, douloureux"],["moins fort indolore","Moins fort, indolore"]]},"palpation (corps ou insertion)":{"c":"ou","r":[["corps","Corps"],["insertion","Insertion"],["indolore","Indolore"]]},"valgus force":{"c":"ard"},"toux : voussure, fuite ou douleur":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1},"valsalva : voussure, fuite ou douleur":{"c":"li","r":[["voussure","Voussure"],["fuite","Fuite"],["douleur","Douleur"],["rien","Rien"]],"m":1}};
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
  if (rc === 'dl' || rc === 'ch') { var x = l34r5X(k), u = rc === 'dl' ? 'sur 10' : x && x.u && x.u !== 'val' ? x.u : '';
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
function l35gEntree(b) { if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !/^[A-Za-z0-9]{4,12}$/.test(b.id) || !txt(b.n, 24)) return null;
  var o = {t: 'j', id: b.id, n: txt(b.n, 24)}; if (typeof b.k === 'string' && b.k) { o.k = b.k.slice(0, 64); o.e = txt(b.e, 24); }
  if (txt(b.rg, 40)) o.rg = txt(b.rg, 40); if (o.k && l33tDate(b.ld)) o.ld = l33tDate(b.ld); if (txt(b.q, 40)) { o.q = txt(b.q, 40); o.c = b.c === 'r' || b.c === 'p' || b.c === 'b' ? b.c : ''; }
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
      : '<p class="gros" id="l33t-rien">Au Mac, dans « La journée » : « Sur mon téléphone », puis vise le code avec l’appareil photo. Avec des tests à emporter : « Copier la journée complète » au Mac, puis ici « Coller la journée ».</p>')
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
  else if (!b.G.length && o.q) af = '<p class="gros" id="l35g-info"><b>' + esc(o.q) + '</b>, au Mac.</p>';
  if (af) h += '<section class="carte" id="l35g-af"><div class="gt">À faire aujourd’hui</div>' + af + '</section>';
  if (!o.ld && !af) h += '<p class="gros" id="l35g-rien">Rien à demander ni à tester aujourd’hui.</p>';
  h += '<button class="btn sec" id="l35g-fait" data-l35g="fait" data-id="' + esc(id) + '" data-de="fiche">' + (b.fait ? 'Rouvrir ce patient' : 'Fait') + '</button>'
    + '<button class="btn" id="l35g-renvoyer" data-l35g="renvoyer" data-id="' + esc(id) + '"' + (b.notes && (o.k || b.G.length) ? '' : ' disabled') + '>Renvoyer au Mac</button>';
  app.className = 'l33t-jm l35g-fiche'; app.innerHTML = h; window.scrollTo(0, 0); }
var lc0 = function (s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); };
l33tOuvrirId = (function (f) { return function (id) { var e = l33tListe().filter(function (x) { return x.id === id; })[0]; if (e && l35gEstJ(e)) { V.l33tTout = null; V.l33tEff = 0; l35gRendreFiche(id); return; } return f.apply(this, arguments); }; })(l33tOuvrirId);
/* J7 revu : « Tout renvoyer au Mac » : les codes des patients notés, lendemains compris ; un envoi déjà renvoyé et pas retouché garde l'heure de son code */
l33tTout = function () { var seul = V.l35gSeul || ''; V.l35gSeul = ''; var sv = {B: B, S: S, V: V.l33tO, cle: CLE, sans: V.l33tSans}, l = [], hs = {}, J = l33tLire(), code = function (r) { return r.code; };
  J.L.forEach(function (e) { if (seul && e.id !== seul && !(e.o && e.o.de === seul)) return; if (!l33tEtat(e).note) return;
    if (l35gEstJ(e)) { if (!e.o.k) return; var h = Number(e.s.h) || Date.now(); hs[e.id] = h;
      try { l.push(Codec.retour(e.id, e.o.k, {e: e.o.e || '', t: 'x', pv: VERSION_PRATICIEN, m: 'j', d: auj(), h: h, ld: e.s.ld}, 1).then(code)); } catch (z) { delete hs[e.id]; } return; }
    try { V.l33tSans = 1; var b = lireBillet(e.o); if (!b) return; CLE = l33tBrouillon(e.id); B = b; S = relire(); l27bPoser(); var o = objetRetour(); if (e.r && e.hh) o.h = e.hh; hs[e.id] = o.h; l.push(Codec.retour(b.id, b.k, o, b.z).then(code)); }
    catch (z) { /* ce patient reste à renvoyer seul */ } finally { B = sv.B; S = sv.S; V.l33tO = sv.V; CLE = sv.cle; V.l33tSans = sv.sans; } });
  var d = V.l33tTout = {n: l.length, codes: ''}, p = Promise.all(l).then(function (c) { d.codes = c.join('\n'); return d.codes; });
  var fini = function () { var J2 = l33tLire(), t = Date.now(); J2.L.forEach(function (e) { if (hs[e.id] == null) return; if (!e.r) e.r = t; e.hh = hs[e.id]; }); l33tEcrire(J2); };
  p.then(function () { fini(); if (V.l33tTout === d) l33tRendreListe(); }, function () { d.err = 'Les codes n’ont pas pu être préparés sur ce téléphone.'; if (V.l33tTout === d) l33tRendreListe(); });
  try { if (typeof ClipboardItem === 'function' && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({'text/plain': p.then(function (t) { return new Blob([t], {type: 'text/plain'}); })})]).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {});
    else if (navigator.clipboard) p.then(function (t) { return navigator.clipboard.writeText(t); }).then(function () { d.copie = 1; if (V.l33tTout === d) l33tRendreListe(); }, function () {}); } catch (z) { /* « Copier les codes » reste */ }
  l33tRendreListe(); };
function l35gClic(el) { var a = el.dataset.l35g, id = el.dataset.id, J = l33tLire(), e = J.L.filter(function (x) { return x.id === id && l35gEstJ(x); })[0]; if (!e) return;
  if (a === 'ld') { var v = el.dataset.v === 'pas' ? 'pas' : 'normale'; if (!e.o.ld) return;
    if (e.s && e.s.ld === v) { delete e.s; e.r = 0; l33tEcrire(J); l35gRendreFiche(id); return; }
    e.s = {ld: v, h: Date.now()}; e.r = 0; l33tEcrire(J);
    if (!l35gGrilles(J.L, id).length) { l33tRendreListe(e.o.n + ' : lendemain noté.'); return; }   /* rien d'autre à faire : retour à la journée, la ligne réduite */
    l35gRendreFiche(id); }
  else if (a === 'fait') { var b = l35gBilan(J.L, e); e.f = b.fait ? -1 : 1; l33tEcrire(J); if (el.dataset.de === 'fiche' && e.f === -1) l35gRendreFiche(id); else l33tRendreListe(); }   /* f : 1 fait à la main, -1 rouvert à la main ; sans f, fait quand tout est noté */
  else if (a === 'renvoyer') { V.l35gSeul = id; l33tTout(); } }
app.addEventListener('click', function (ev) { var el = ev.target.closest ? ev.target.closest('[data-l35g]') : null; if (!el || B) return; if (V.l33tEff) V.l33tEff = 0; l35gClic(el); });
/* ===== fin du lot G de la 3.5 (praticien) ===== */
ouvrir();
})();
