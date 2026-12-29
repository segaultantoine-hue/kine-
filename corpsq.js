/* Lecteur « Mon kiné » : le corps à toucher dans un questionnaire. C'est le dessin de l'appli (corps-q.js : mêmes zones, mêmes codes), devant et derrière.
   Le premier appui approche l'endroit, les suivants le précisent. Le dessin (137 Ko) n'est demandé qu'à la première question qui en a besoin (charger), à
   côté de la page, comme ses autres fichiers ; sans lui, chaque question garde sa liste ou son champ. Les listes suivent l'appli : outils/telephone_corps.py
   dit ce qui en diffère. */
var CorpsQ = (function () {
'use strict';
var NS = 'http://www.w3.org/2000/svg', AX = {face: 390, dos: 902}, HAUT = 12, BAS = 1154, DEMI = 222, JEU = 6;
/* les mots de l'appli (MOTS_ZONES) ; seule différence voulue : la colonne, « creux du dos » et « bas du dos » à la place des lombaires */
var MOTS = {"face:tete":"Tête","face:cou":"Cou","face:epaule":"Épaule","face:thorax":"Poitrine","face:abdomen":"Ventre","face:hanche":"Aine","face:hanche_ext":"Extérieur de la hanche","face:cuisse_av":"Devant de la cuisse","face:cuisse_int":"Intérieur de la cuisse","face:genou_av":"Devant du genou","face:genou_int":"Intérieur du genou","face:genou_ext":"Extérieur du genou","face:jambe_int":"Intérieur de la jambe","face:jambe_ext":"Extérieur de la jambe","face:cheville_int":"Intérieur de la cheville","face:cheville_ext":"Extérieur de la cheville","face:pied":"Dessus du pied","face:bras":"Devant du bras","face:coude_int":"Intérieur du coude","face:coude_ext":"Extérieur du coude","face:avbras":"Avant-bras","face:poignet":"Poignet","face:main":"Main","dos:crane":"Arrière de la tête","dos:nuque":"Nuque","dos:trapeze":"Haut de l’épaule","dos:epaule":"Arrière de l’épaule","dos:omoplate":"Omoplate","dos:dorsal":"Milieu du dos","dos:lombaire":"Bas du dos","dos:sacrum":"Sacrum","dos:sacroiliaque":"Bas du dos, sur le côté","dos:fesse":"Fesse","dos:cuisse":"Arrière de la cuisse","dos:genou":"Derrière du genou","dos:jambe":"Mollet","dos:cheville":"Tendon d’Achille","dos:pied":"Talon","dos:bras":"Arrière du bras","dos:coude":"Pointe du coude","dos:avbras":"Arrière de l’avant-bras","dos:poignet":"Poignet","dos:main":"Dos de la main","face:front":"Front","face:tempe":"Tempe","face:visage":"Visage","dos:sommet":"Haut de la tête","dos:occiput":"Arrière de la tête","dos:rachis_cervical":"Colonne, au cou","dos:rachis_dorsal_haut":"Colonne, haut du dos","dos:rachis_dorsal_bas":"Colonne, milieu du dos","dos:rachis_lombaire_haut":"Colonne, creux du dos","dos:rachis_lombaire_bas":"Colonne, bas du dos"};
/* la région de chaque endroit : le code « z » du questionnaire de l'athlète (L37CQ_REG dans l'appli) */
var REG = {tete: 'front tempe visage sommet occiput', cou: 'cou nuque rachis_cervical trapeze', hautdos: 'omoplate dorsal rachis_dorsal_haut rachis_dorsal_bas', basdos: 'rachis_lombaire_haut rachis_lombaire_bas lombaire sacrum sacroiliaque',
  epaule: 'epaule', bras: 'bras', coude: 'coude coude_int coude_ext', avbras: 'avbras', poignet: 'poignet main', thorax: 'thorax', ventre: 'abdomen', hanche: 'hanche hanche_ext fesse', cuisse: 'cuisse cuisse_av cuisse_int',
  genou: 'genou genou_av genou_int genou_ext', jambe: 'jambe jambe_int jambe_ext', cheville: 'cheville cheville_int cheville_ext', pied: 'pied'};
/* ce que l'endroit prépare. APPLI : la région de l'appli (ses clés) ; AGG : « Qu'est-ce qui augmente la douleur ? », les facteurs de l'Entretien par région, dans l'ordre de l'appli,
   avec les mots du patient ; SOUL : ce qui la calme, en plus de la liste commune ; QUOI : « Ce qui s'est passé », au questionnaire de l'athlète.
   Le premier mot de chaque paire est celui de l'appli : il revient tel quel au Mac. */
var APPLI = {tete: 'cervical', cou: 'cervical', hautdos: 'thoracique', thorax: 'thoracique', basdos: 'lombaire', ventre: '', epaule: 'epaule', bras: 'epaule', coude: 'coude', avbras: 'coude', poignet: 'poignet', hanche: 'hanche', cuisse: 'cuisse', genou: 'genou', jambe: 'jambe', cheville: 'cheville', pied: 'pied'};
var AGG = {
  cervical: [['Écran', 'Les écrans'], ['Conduite', 'Conduire'], ['Regarder en l’air', 'Regarder en l’air'], ['Tourner la tête', 'Tourner la tête'], ['Sommeil et oreiller', 'Dormir'], ['Port de charge', 'Porter lourd'], ['Stress', 'Le stress'], ['Couché', 'M’allonger'], ['Immobilité', 'Rester sans bouger']],
  thoracique: [['Inspiration profonde', 'Respirer à fond'], ['Rotation du tronc', 'Me tourner'], ['Assis prolongé', 'Rester assis'], ['Port de charge', 'Porter lourd'], ['Couché sur le dos', 'M’allonger sur le dos']],
  lombaire: [['Assis prolongé', 'Rester assis'], ['Se pencher en avant', 'Me pencher en avant'], ['Se relever d’une chaise', 'Me relever d’une chaise'], ['Port de charge', 'Porter lourd'], ['Debout prolongé', 'Rester debout'], ['Marche', 'Marcher'], ['Toux ou éternuement', 'Tousser, éternuer'], ['Matin au réveil', 'Le matin au réveil'], ['Conduite', 'Conduire'], ['Piétinement', 'Piétiner'], ['Immobilité', 'Rester sans bouger']],
  epaule: [['Bras au-dessus de la tête', 'Lever le bras au-dessus de la tête'], ['Main dans le dos', 'Mettre la main dans le dos'], ['Dormir sur l’épaule', 'Dormir dessus'], ['Porter bras tendu', 'Porter à bout de bras'], ['Lancer', 'Lancer'], ['Nager', 'Nager']],
  coude: [['Serrer ou saisir', 'Serrer, attraper'], ['Souris et clavier', 'La souris, le clavier'], ['Porter un sac', 'Porter un sac'], ['Visser, tourner une clé', 'Visser, tourner une clé'], ['Raquette', 'Jouer avec une raquette'], ['Appui sur le coude', 'M’appuyer sur le coude'], ['Écriture', 'Écrire']],
  poignet: [['Appui sur la main', 'M’appuyer sur la main'], ['Saisir ou serrer', 'Serrer, attraper'], ['Tordre (ouvrir un bocal)', 'Ouvrir un bocal'], ['Clavier ou téléphone', 'Le clavier, le téléphone'], ['Port de charge', 'Porter lourd'], ['Écriture', 'Écrire'], ['Verser', 'Verser de l’eau']],
  hanche: [['Assis prolongé', 'Rester assis'], ['Sortir de voiture', 'Sortir de voiture'], ['Croiser les jambes', 'Croiser les jambes'], ['Marche', 'Marcher'], ['Course', 'Courir'], ['Escaliers', 'Les escaliers'], ['Couché sur le côté', 'Dormir sur le côté'], ['Mettre ses chaussettes', 'Mettre mes chaussettes'], ['Accroupissement', 'M’accroupir'], ['Debout sur une jambe', 'Tenir sur une jambe'], ['Changements de direction', 'Changer de direction'], ['Frappe de balle', 'Frapper dans un ballon'], ['Toux ou éternuement', 'Tousser, éternuer']],
  cuisse: [['Sprint', 'Sprinter'], ['Accélération', 'Accélérer'], ['Frappe de balle', 'Frapper dans un ballon'], ['Étirement', 'M’étirer'], ['Course en côte', 'Courir en montée'], ['Assis prolongé', 'Rester assis']],
  genou: [['Descente d’escaliers', 'Descendre les escaliers'], ['Accroupissement', 'M’accroupir'], ['Assis genoux pliés', 'Rester assis, genoux pliés'], ['Course', 'Courir'], ['Sauts', 'Sauter'], ['Pivot', 'Pivoter sur la jambe'], ['À genoux', 'Me mettre à genoux'], ['Descente en trail', 'Courir en descente']],
  jambe: [['Course', 'Courir'], ['Sauts', 'Sauter'], ['Marche rapide', 'Marcher vite'], ['Côte', 'Monter une côte'], ['Hausse du volume', 'En faire plus que d’habitude']],
  cheville: [['Terrain irrégulier', 'Un sol irrégulier'], ['Course', 'Courir'], ['Sauts', 'Sauter'], ['Montée sur pointes', 'Monter sur la pointe des pieds'], ['Premiers pas du matin', 'Les premiers pas du matin'], ['Changements de direction', 'Changer de direction']],
  pied: [['Premiers pas du matin', 'Les premiers pas du matin'], ['Debout prolongé', 'Rester debout'], ['Marche pieds nus', 'Marcher pieds nus'], ['Course', 'Courir'], ['Chaussures', 'Certaines chaussures'], ['Montée sur pointes', 'Monter sur la pointe des pieds']]};
var SOUL = {lombaire: [['Marche', 'Marcher'], ['Flexion', 'Me pencher en avant ou m’asseoir'], ['Extension', 'Me redresser, me cambrer']]};
/* SUITES : la question que l'endroit appelle, une par endroit, avec les mots de l'appli (« Pour départager », « Symptômes et vigilance », « Voir plus tôt »).
   al et msg : la réponse qui envoie vers un médecin, et ce que la page dit alors */
var RIEN = ['rien', 'Rien de tout ça'], MED = 'Voyez un médecin aujourd’hui, et prévenez votre kiné.', PLUS = ' Plusieurs réponses possibles.', DESCEND = [['fourmis', 'Des fourmillements'], ['endormi', 'Une zone engourdie'], ['brulure', 'Une brûlure']];
var SUITES = {
  poitrine: {t: 'choix', q: 'La douleur vient-elle à l’effort, avec un essoufflement, ou part-elle vers le bras ou la mâchoire ?', o: [['non', 'Non'], ['oui', 'Oui']], al: ['oui'], msg: 'Appelez le 15 si la douleur est là en ce moment. Sinon, voyez un médecin aujourd’hui, et prévenez votre kiné.'},
  mollet: {t: 'choix', q: 'Le mollet est-il devenu chaud ou gonflé, sans coup ?', o: [['non', 'Non'], ['oui', 'Oui']], al: ['oui'], msg: MED + ' Ne massez pas ce mollet.'},
  jambe: {t: 'multi', q: 'Dans la jambe, avez-vous aussi…' + PLUS, o: DESCEND.concat([['faible', 'Une faiblesse nouvelle : le pied accroche, la jambe lâche'], RIEN]), ex: ['rien'], al: ['faible'], msg: MED},
  bras: {t: 'multi', q: 'Dans le bras, avez-vous aussi…' + PLUS, o: DESCEND.concat([['faible', 'Une faiblesse nouvelle du bras ou de la main'], RIEN]), ex: ['rien'], al: ['faible'], msg: MED},
  genou: {t: 'multi', q: 'Et votre genou, depuis le début ?' + PLUS, o: [['gonfle', 'Il a gonflé en moins de deux heures'], ['bloque', 'Il se bloque par moments'], ['derobe', 'Il se dérobe par moments'], ['rotule', 'La rotule s’est déboîtée'], RIEN], ex: ['rien']},
  epaule: {t: 'multi', q: 'Et votre épaule, depuis le début ?' + PLUS, o: [['raide', 'Elle reste bloquée, même si quelqu’un m’aide à lever le bras'], ['sortie', 'Elle est déjà sortie, ou j’ai peur qu’elle sorte'], RIEN], ex: ['rien']},
  pied: {t: 'choix', q: 'Où exactement, dans le pied ?', o: [['talon', 'Sous le talon'], ['arriere', 'À l’arrière du talon'], ['avant', 'Sous l’avant du pied'], ['dessus', 'Sur le dessus'], ['cote', 'Sur un côté']]}};
/* au questionnaire de l'athlète : « Ce qui s'est passé » et « Ce que ça vous empêche de faire », selon l'endroit ; sans liste (la tête, le ventre), le champ seul */
var PEU = 'Venue peu à peu', CHOC = 'Choc ou chute';
var QUOI = {cou: ['Torticolis', 'Coup du lapin', CHOC, PEU], hautdos: ['Faux mouvement', CHOC, PEU], basdos: ['Lumbago', 'Sciatique', CHOC, PEU], thorax: ['Côte cassée ou fêlée', 'Faux mouvement', CHOC, PEU], epaule: ['Tendinite', 'Luxation', 'Entorse', CHOC, PEU], bras: ['Claquage', 'Fracture', CHOC, PEU],
  coude: ['Tendinite', 'Entorse', 'Luxation', 'Fracture', PEU], avbras: ['Tendinite', 'Fracture', CHOC, PEU], poignet: ['Entorse', 'Fracture', 'Tendinite', PEU], hanche: ['Pubalgie', 'Claquage', 'Tendinite', CHOC, PEU], cuisse: ['Claquage', 'Contracture', CHOC, PEU], genou: ['Entorse', 'Ligament croisé', 'Ménisque', 'Tendinite', PEU],
  jambe: ['Claquage', 'Contracture', 'Périostite', 'Fracture de fatigue', PEU], cheville: ['Entorse', 'Tendinite', 'Fracture', PEU], pied: ['Aponévrosite', 'Fracture de fatigue', 'Fracture', 'Entorse', PEU]};
var EMP = {cou: ['Tourner la tête', 'Regarder en l’air', 'Porter lourd', 'Courir'], hautdos: ['Se tourner', 'Respirer à fond', 'Porter lourd', 'Courir'], thorax: ['Respirer à fond', 'Se tourner', 'Porter lourd', 'Courir'], basdos: ['Se pencher en avant', 'Rester assis', 'Porter lourd', 'Courir', 'Sauter'],
  epaule: ['Lever le bras au-dessus de la tête', 'Lancer ou servir', 'Nager', 'Pousser ou tirer', 'Porter lourd', 'Dormir dessus'], bras: ['Lever le bras au-dessus de la tête', 'Lancer ou servir', 'Pousser ou tirer', 'Porter lourd'], coude: ['Serrer ou attraper', 'Jouer avec une raquette', 'Lancer ou servir', 'Pousser ou tirer', 'Porter lourd'], avbras: ['Serrer ou attraper', 'Jouer avec une raquette', 'Pousser ou tirer', 'Porter lourd'], poignet: ['S’appuyer sur la main', 'Serrer ou attraper', 'Pousser ou tirer', 'Porter lourd'],
  hanche: ['Courir', 'Sprinter', 'Changer de direction', 'Monter une côte', 'Lever la jambe', 'Rester assis'], cuisse: ['Courir', 'Sprinter', 'Accélérer', 'Sauter', 'Frapper dans un ballon'], genou: ['Courir', 'Descendre', 'Sauter', 'S’accroupir', 'Pivoter sur la jambe'],
  jambe: ['Courir', 'Sauter', 'Monter une côte', 'Marcher vite'], cheville: ['Courir', 'Sauter', 'Monter une côte', 'Changer de direction', 'Monter sur la pointe des pieds'], pied: ['Courir', 'Sauter', 'Marcher pieds nus', 'Rester debout']};
/* le cadre de près : un membre se montre devant et derrière, du côté touché (écart à l'axe du corps, largeur vue) ; le tronc et le cou se montrent en entier, sur la face touchée (largeur vue) */
var MEMBRE = {tete: [0, 150], epaule: [104, 140], bras: [136, 130], coude: [150, 112], avbras: [163, 125], poignet: [188, 100], hanche: [62, 130], cuisse: [62, 140], genou: [55, 122], jambe: [59, 125], cheville: [55, 100], pied: [58, 100]};
var TRONC = {cou: 290, hautdos: 300, basdos: 262, thorax: 290, ventre: 290};
var Z = null, C = null, n = 0, COL = 'Colonne, ', charge = 0;
/* le dessin à la demande : charge 0 pas demandé, 1 en route, 2 là, 3 pas venu. Quatre secondes au plus : ensuite la question montre sa liste, et ne bouge plus sous le doigt */
function charger(fini) { if (pret() || charge) return; charge = 1; var t = setTimeout(function () { if (charge === 1) { charge = 3; fini(); } }, 4000), e = document.createElement('script'); e.src = 'corps-q.js';
  e.onload = e.onerror = function () { clearTimeout(t); var tot = charge === 1; charge = pret() ? 2 : 3; if (tot) fini(); }; document.head.appendChild(e); }
function attend() { return charge === 1; }

function lisD(d) { return d.split(/(?=M)/).filter(function (s) { return s.trim(); }).map(function (s) { var v = s.match(/-?\d+(\.\d+)?/g).map(Number), p = []; for (var i = 0; i + 1 < v.length; i += 2) p.push([v[i], v[i + 1]]); return p; }); }
function centre(P) { var A = 0, x = 0, y = 0; P.forEach(function (p) { for (var i = 0; i < p.length; i++) { var u = p[i], v = p[(i + 1) % p.length], k = u[0] * v[1] - v[0] * u[1]; A += k; x += (u[0] + v[0]) * k; y += (u[1] + v[1]) * k; } }); return [x / (3 * A), y / (3 * A)]; }
function base(k) { return k.replace(/^(face|dos):/, '').replace(/_(g|d)$/, ''); }
function cote(k) { return /_g$/.test(k) ? 'G' : /_d$/.test(k) ? 'D' : ''; }
function region(k) { var b = base(k); for (var r in REG) if ((' ' + REG[r] + ' ').indexOf(' ' + b + ' ') >= 0) return r; return ''; }
function autre(k, c) { return cote(k) ? k.replace(/_(g|d)$/, c === 'G' ? '_g' : '_d') : k; }
function mot(k) { return MOTS[k.replace(/_(g|d)$/, '')] || ''; }
function pret() { if (Z) return true; C = window.CorpsTouche; if (!C || !Array.isArray(C.zones)) return false;
  Z = {}; C.zones.forEach(function (x) { var P = lisD(x[1]), b = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (p) { p.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); }); Z[x[0]] = {k: x[0], v: x[0].split(':')[0], d: x[1], P: P, b: b, c: centre(P.slice(0, 1))}; });
  return true; }

/* l'endroit sous le doigt : celui qui contient le point, sinon le plus proche */
function dedans(P, x, y) { var c = false; P.forEach(function (p) { for (var i = 0, j = p.length - 1; i < p.length; j = i++) { var a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } }); return c; }
function loin(P, x, y) { var m = 1e9; P.forEach(function (p) { for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0, ex = a[0] + t * dx - x, ey = a[1] + t * dy - y; m = Math.min(m, ex * ex + ey * ey); } }); return Math.sqrt(m); }
function sous(vue, x, y, max) { var m = max, r = ''; for (var k in Z) { var z = Z[k]; if (z.v !== vue || x < z.b[0] - max || x > z.b[2] + max || y < z.b[1] - max || y > z.b[3] + max) continue; var d = dedans(z.P, x, y) ? 0 : loin(z.P, x, y); if (d < m || (d === 0 && r === '')) { m = d; r = k; if (d === 0) break; } } return r; }

/* le cadre : [x, y, largeur, hauteur] pour chaque face, et la part de la largeur que chacune occupe */
function entier() { return {face: [AX.face - DEMI, HAUT, 2 * DEMI, BAS - HAUT], dos: [AX.dos - DEMI, HAUT, 2 * DEMI, BAS - HAUT], part: .5}; }
function pres(k, y, W, H) { var r = region(k), c = cote(k), vue = Z[k].v, w, h, yy, o = {};
  if (y == null) y = Z[k].c[1];
  if (TRONC[r]) { w = TRONC[r]; h = w * H / W; yy = bornes(y, h); o = {face: [AX.face - w / 2, yy, w, h], dos: [AX.dos - w / 2, yy, w, h], part: vue === 'face' ? 1 : 0}; }
  else { var m = MEMBRE[r], e = c === 'G' ? m[0] : c === 'D' ? -m[0] : 0; w = m[1]; h = w * H / ((W - JEU) / 2); yy = bornes(y, h); o = {face: [AX.face + e - w / 2, yy, w, h], dos: [AX.dos - e - w / 2, yy, w, h], part: .5}; }
  return o; }
function bornes(y, h) { return Math.max(HAUT - 8, Math.min(BAS + 6 - h, y - h / 2)); }

function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
/* le dessin d'une face, une fois pour toutes : le corps, ses traits, et un calque pour les endroits touchés */
function dessin(vue) { var s = el('svg', {'class': 'cq-s', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', focusable: 'false'}), id = 'cq-c' + (++n), d = el('defs', {}, s), cp = el('clipPath', {id: id}, d), x = vue === 'face' ? 0 : 646; el('path', {d: C.sil[vue]}, cp);
  var g = el('g', {'clip-path': 'url(#' + id + ')'}, s); el('rect', {'class': 'cq-fond', x: x, y: 0, width: 650, height: 1216}, g); el('image', {'class': 'cq-img', href: C.img, x: 0, y: 0, width: 1296, height: 1216, preserveAspectRatio: 'none'}, g);
  var z = el('g', {}, g); el('path', {'class': 'cq-lim', d: C.lim[vue]}, g); el('path', {'class': 'cq-bord', d: C.sil[vue]}, s); return {s: s, z: z}; }

/* un corps à l'écran : creer(boite, options) ; options : codes, deja, de (« entier » ou « pres »), touche(codes, de), reduit */
function creer(boite, o) { var F = {}, cadre = null, anim = 0, moi, w = document.createElement('div'), lg = document.createElement('div');
  boite.classList.add('cq'); boite.innerHTML = ''; w.className = 'cq-w'; lg.className = 'cq-l'; lg.setAttribute('aria-hidden', 'true'); boite.appendChild(w); boite.appendChild(lg);
  ['face', 'dos'].forEach(function (v) { var f = document.createElement('div'); f.className = 'cq-f'; f.dataset.vue = v; F[v] = {f: f, d: dessin(v)}; f.appendChild(F[v].d.s); w.appendChild(f); f.addEventListener('click', function (e) { e.stopPropagation(); toucher(v, e); }); });
  w.insertAdjacentHTML('beforeend', '<span class="cq-c" aria-hidden="true"><i>droite</i><i>gauche</i><i>droite</i></span>');
  function ec(p) { return JEU * (1 - Math.abs(2 * p - 1)); }   /* le blanc entre les deux faces, rien quand une seule se montre */
  function proche() { return o.de === 'pres' && !!(o.codes && o.codes.length); }
  function haut(pr) { return pr ? Math.max(212, Math.round(w.clientWidth * .6)) : Math.round((w.clientWidth - JEU) / 2 * (BAS - HAUT) / (2 * DEMI)); }
  function pose(c) { cadre = c; ['face', 'dos'].forEach(function (v) { var p = v === 'face' ? c.part : 1 - c.part; F[v].d.s.setAttribute('viewBox', c[v].map(function (x) { return x.toFixed(2); }).join(' ')); F[v].f.style.width = 'calc(' + (p * 100).toFixed(3) + '% - ' + ec(c.part) / 2 + 'px)'; }); F.dos.f.style.marginLeft = ec(c.part) + 'px'; }
  function peindre() { ['face', 'dos'].forEach(function (v) { var z = F[v].d.z; z.textContent = ''; [[o.deja, 'cq-deja'], [o.codes, 'cq-ici']].forEach(function (x) { (x[0] || []).forEach(function (k) { if (Z[k] && Z[k].v === v) el('path', {'class': x[1], d: Z[k].d, 'fill-rule': 'evenodd'}, z); }); }); }); }
  function vers(c, h) { cancelAnimationFrame(anim); boite.style.minHeight = h + 22 + 'px'; var h0 = w.clientHeight, c0 = cadre, t0 = 0, D = 320; if (o.reduit || !c0) { w.style.height = h + 'px'; pose(c); return; }
    (function pas(t) { if (!t0) t0 = t; var u = t ? Math.min(1, (t - t0) / D) : 0, e = 1 - Math.pow(1 - u, 3), mix = function (a, b) { return a + (b - a) * e; }, mixe = function (v) { return c0[v].map(function (x, i) { return mix(x, c[v][i]); }); };
      w.style.height = mix(h0, h) + 'px'; pose({face: mixe('face'), dos: mixe('dos'), part: mix(c0.part, c.part)}); if (u < 1) anim = requestAnimationFrame(pas); })(0); }
  function montrer(anime) { var pr = proche(), k = pr && o.codes[0], seul = pr && TRONC[region(k)] ? Z[k].v : ''; boite.classList.toggle('cq-pres', pr); lg.innerHTML = (seul ? [seul] : ['face', 'dos']).map(function (v) { return '<span>' + (v === 'face' ? 'Devant' : 'Derrière') + '</span>'; }).join('');
    if (!anime) cadre = null; vers(pr ? pres(k, o.y, w.clientWidth, haut(true)) : entier(), haut(pr)); }
  function toucher(v, e) { var m = F[v].d.s.getScreenCTM(); if (!m) return; var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), pr = proche(), k = sous(v, p.x, p.y, pr ? 26 : 64); if (k) o.touche(k, pr, p.y); }
  moi = {maj: function (x, anime) { for (var k in x) o[k] = x[k]; peindre(); if (anime != null) montrer(anime); }, haut: function () { return haut(proche()); }, boite: boite, etat: o};
  peindre(); montrer(false); return moi; }
/* ---------- un lieu : {p: les endroits touchés (quatre au plus, le premier donne la région), cote: 'G', 'D', '2' ou ''} ---------- */
function plusieurs(L) { return L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0] || ''; }
/* « Intérieur du genou », « Devant et intérieur du genou », « Bas du dos et fesse » */
function nom(L) { var m = []; L.forEach(function (k) { var z = mot(k); if (m.indexOf(z) < 0) m.push(z); });
  /* la colonne et ce qui la borde : « Bas du dos » dit les deux ; deux niveaux de la colonne : le mot « Colonne » une fois */
  m = m.filter(function (z) { return z.indexOf(COL) !== 0 || !m.some(function (y) { return y.toLowerCase() === z.slice(COL.length); }); }).map(function (z, i, l) { return i && l[0].indexOf(COL) === 0 && z.indexOf(COL) === 0 ? z.slice(COL.length) : z; });
  var c = m.map(function (z) { return z.match(/^(.*?) (du |de la |de l’)(.*)$/) || [z, z, '', '']; }), fin = c[0][2] + c[0][3], bas = function (z) { return z.charAt(0).toLowerCase() + z.slice(1); };
  if (m.length > 1 && fin && c.every(function (z) { return z[2] + z[3] === fin; })) return plusieurs(c.map(function (z, i) { return i ? bas(z[1]) : z[1]; })) + ' ' + fin; return plusieurs(m.map(function (z, i) { return i ? bas(z) : z; })); }
/* les endroits du dessin : « Les deux » prend aussi l'endroit d'en face */
function codes(x) { var L = []; (x.p || []).forEach(function (k) { (cote(k) && x.cote === '2' && !TRONC[region(k)] ? [autre(k, 'D'), autre(k, 'G')] : [k]).forEach(function (q) { if (L.indexOf(q) < 0) L.push(q); }); }); return L; }
/* les côtés touchés : 'G', 'D', '2' (les deux), '' (au milieu) ; et la même chose en mots */
function cotes(x) { var g = 0, d = 0; codes(x).forEach(function (k) { if (cote(k) === 'G') g = 1; if (cote(k) === 'D') d = 1; }); return g && d ? '2' : g ? 'G' : d ? 'D' : ''; }
function dit(x) { return nom(x.p) + {G: ', à gauche', D: ', à droite', '2': ', des deux côtés', '': ''}[cotes(x)]; }
function court(x, max) { var t = dit(x); return t.length <= max ? t : dit({p: x.p.slice(0, 1), cote: x.cote}).slice(0, max); }
/* un appui. De loin : l'endroit sous le doigt. De près : le premier appui le corrige (neuf), les suivants ajoutent ou retirent, jamais le dernier. Rend ce que vaut « neuf » ensuite */
function geste(x, k, pr, neuf) { var L = x.p || []; if (!pr) { x.p = [k]; neuf = true; }
  else { if (!TRONC[region(L[0])] && cote(k) && cote(L[0])) k = autre(k, cote(L[0]));
    if (neuf) { x.p = [k]; neuf = false; } else if (L.indexOf(k) >= 0) { if (L.length > 1) x.p = L.filter(function (z) { return z !== k; }); } else if (L.length < 4) x.p = L.concat([k]); }
  if (TRONC[region(x.p[0])]) { x.cote = ''; x.cote = cotes(x); } else if (!pr || x.cote !== '2') x.cote = cote(x.p[0]); return neuf; }
/* « Côté » corrigé à la main : le dessin se retourne */
function tourner(x, c) { x.cote = c; if (c !== '2') x.p = x.p.map(function (k) { return autre(k, c); }); }
/* ce que disent ensemble les endroits touchés : r, les régions de l'appli, la plus parlante d'abord ; bas, le dos avec la jambe ; haut, le cou avec le bras */
function sens(L) { var z = {}, r = [], fesse = false, bas, haut; (L || []).forEach(function (x) { (x.p || []).forEach(function (k) { var g = region(k), q = APPLI[g]; z[g] = 1; if (base(k) === 'fesse') fesse = true; if (q && r.indexOf(q) < 0) r.push(q); }); });
  bas = !!((z.basdos || fesse) && (z.cuisse || z.genou || z.jambe || z.cheville || z.pied)); haut = !!(z.cou && (z.bras || z.coude || z.avbras || z.poignet));
  if (bas) r = ['lombaire'].concat(r.filter(function (k) { return ['lombaire', 'hanche', 'cuisse', 'genou', 'jambe', 'cheville', 'pied'].indexOf(k) < 0; }));
  if (haut) r = ['cervical'].concat(r.filter(function (k) { return ['cervical', 'epaule', 'coude', 'poignet'].indexOf(k) < 0; })); return {r: r, z: z, bas: bas, haut: haut}; }
/* les questions que ces endroits appellent, deux au plus : d'abord ce qui peut envoyer vers un médecin */
function suites(L) { var s = sens(L), r = [], mollet = (L || []).some(function (x) { return (x.p || []).some(function (k) { return k.indexOf('dos:jambe') === 0; }); }), met = function (k) { if (r.indexOf(k) < 0) r.push(k); };
  if (s.z.thorax) met('poitrine'); if (mollet && !s.bas) met('mollet'); if (s.bas) met('jambe'); if (s.haut) met('bras');
  (L || []).forEach(function (x) { var g = region((x.p || [''])[0]); if (((g === 'genou' || g === 'pied') && !s.bas) || (g === 'epaule' && !s.haut)) met(g); }); return r.slice(0, 2); }
/* les cases d'une ou deux régions, sans doublon */
function cases(T, r) { var L = [], vu = {}; (r || []).slice(0, 2).forEach(function (k) { (T[k] || []).forEach(function (c) { if (!vu[c[0]]) { vu[c[0]] = 1; L.push(c); } }); }); return L; }
return {charger: charger, attend: attend, suites: suites, suite: function (k) { return SUITES[k] || null; }, quoi: function (z) { return QUOI[z] || []; }, emp: function (z) { return EMP[z] || []; }, agg: function (r) { return cases(AGG, r); }, soul: function (r) { return cases(SOUL, r); }, sens: sens, appli: function (z) { return APPLI[z] || ''; }, pret: pret, creer: creer, mot: mot, region: region, cote: cote, autre: autre, base: base, nom: nom, codes: codes, cotes: cotes, dit: dit, court: court, geste: geste, tourner: tourner, zone: function (k) { return Z && Z[k]; }, tronc: function (r) { return !!TRONC[r]; },
  listes: {mots: MOTS, reg: REG, appli: APPLI, agg: AGG, soul: SOUL, suites: SUITES, quoi: QUOI, emp: EMP}, essai: {sous: sous, pres: pres, entier: entier}};
})();
