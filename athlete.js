/* Lecteur « Mon kiné » : le questionnaire de l'athlète avant le premier rendez-vous (3.5.2-test9, lot 14), dix parties au plus, une par écran. Les questions
   suivent les réponses (les sports, la saison, l'âge). Écrit comme la page, sans rien lui demander d'autre que monter({…}) ; aucun appel réseau, aucun nom.
   Les réponses sont gardées et rendues en codes ; les mots viennent des listes ci-dessous, tirées de l'appli. Ses touches portent data-ath. */
var AthQ = (function () {
'use strict';
/* LISTES : fabriquées par outils/telephone_athlete.py depuis l'appli, ne pas modifier à la main */
var T = {"v":2,"sports":[["foot","Football"],["basket","Basket"],["route","Course sur route"],["trail","Trail"],["rando","Randonnée"],["velo","Vélo"],["nat","Natation"],["muscu","Musculation"]],"aucun":["aucun","Aucun en ce moment"],"poste":{"foot":["Votre poste",[["gar","Gardien"],["dc","Défenseur central"],["lat","Latéral"],["mil","Milieu"],["ail","Ailier"],["att","Avant-centre"]]],"basket":["Votre poste",[["men","Meneur"],["arr","Arrière"],["ail","Ailier"],["af","Ailier fort"],["piv","Pivot"]]],"route":["Votre distance",[["d10","10 km et moins"],["semi","Semi"],["mar","Marathon"]]],"trail":["Votre distance",[["d42","Moins de 42 km"],["d80","42 à 80 km"],["d81","Plus de 80 km"]]]},"cote":{"foot":["frappe","Votre pied de frappe"],"basket":["appui","Dernier appui du double pas"]},"gd":[["G","Gauche"],["D","Droit"]],"niveau":[["loisir","Loisir"],["regional","Compétition régionale"],["national","Compétition nationale"],["haut","Haut niveau"]],"buts":[["compet","Compétition"],["forme","Plaisir, forme"],["autres","Pour mes autres sports"],["prev","Éviter les blessures"]],"saison":[["cours","En cours"],["prep","En préparation"],["entre","Entre deux saisons"]],"muscu":[["jamais","Non"],["moins1","Oui, depuis moins d’un an"],["plus1","Oui, depuis plus d’un an, régulièrement"]],"charges":[["squat","Squat"],["sdt","Soulevé de terre"],["dc","Développé couché"]],"durees":[[30,"30 min"],[45,"45 min"],[60,"1 h"],[90,"1 h 30"],[120,"2 h"],[180,"3 h et plus"]],"genres":[["facile","Footing"],["fractionne","Fractionné ou côtes"],["longue","Sortie longue"]],"moments":[["matin","Matin"],["midi","Midi"],["soir","Soir"]],"creneaux":[[20,"20 min"],[30,"30 min"],[45,"45 min"],[60,"1 h"]],"voulu":[["1","1"],["2","2"],["3","3"],["4","4 et plus"]],"materiel":[["barre","Barre et disques"],["halteres","Haltères ou kettlebells"],["elastiques","Élastiques"],["banc","Banc"],["traction","Barre de traction"],["box","Box ou marche haute"],["batons","Bâtons"],["tapis","Tapis de course"],["velo","Vélo ou home-trainer"],["cotes","Côtes ou escaliers proches"],["piste","Piste d’athlétisme"]],"zones":[["cou","Cou"],["hautdos","Haut du dos"],["basdos","Bas du dos"],["epaule","Épaule"],["coude","Coude"],["poignet","Poignet ou main"],["hanche","Hanche ou aine"],["cuisse","Cuisse"],["genou","Genou"],["jambe","Jambe ou mollet"],["cheville","Cheville"],["pied","Pied"]],"sansCote":["cou","hautdos","basdos"],"face":[["dev","Devant"],["der","Derrière"],["int","Intérieur"]],"coteBlessure":[["G","Gauche"],["D","Droit"],["2","Les deux"]],"sportAuj":[["avant","Comme avant"],["reduit","Réduit"],["arrete","Arrêté"]],"deja":[["lig","Un ligament rompu"],["lux","Une épaule ou une rotule déboîtée"],["os","Un os cassé"],["ff","Une fracture de fatigue"],["dech","Une déchirure musculaire"],["ent","Des entorses à répétition"],["comm","Une commotion (choc à la tête, puis vertiges, maux de tête ou trou de mémoire)"],["op","Une opération"],["rien","Rien de tout ça"]],"opere":[["non","Non"],["oui","Oui"],["recent","Oui, il y a moins d’un an"]],"operable":["lig","lux","os"],"grossesse":[["non","Non"],["enceinte","Enceinte"],["accouche","Accouché"]],"reeduc":[["faite","Faite"],["cours","En cours"],["pas","Pas encore"]],"typeCourse":[["route","Route"],["trail","Trail"],["piste","Piste"]],"distances":{"route":[["5","5 km"],["10","10 km"],["21.1","Semi"],["42.2","Marathon"],["x","Autre"]],"piste":[["3","3 000 m"],["5","5 000 m"],["10","10 000 m"],["x","Autre"]]},"causes":[["blessure","Blessure ou douleur"],["estomac","Estomac, nausées"],["jambes","Jambes"],["barriere","Barrière horaire"],["temps","Chaud ou froid"],["autre","Autre"]],"qualites":[["vite","Courir plus vite"],["tenir","Tenir plus longtemps"],["montees","Les montées"],["descentes","Les descentes"],["jours","Tenir plusieurs jours"],["equilibre","L’équilibre"],["sauter","Sauter plus haut"],["fort","Être plus fort"],["muscle","Prendre du muscle"],["souple","Être plus souple"],["forme","Retrouver la forme"],["mal","Avoir moins mal"],["blesser","Me blesser moins"],["reprendre","Reprendre après un arrêt"]],"qualitesPour":{"rando":["montees","descentes","jours","equilibre","fort","souple","mal","reprendre"],"trail":["vite","tenir","montees","descentes","fort","souple","blesser","reprendre"],"course":["vite","tenir","fort","souple","blesser","reprendre"],"equipe":["vite","sauter","fort","muscle","tenir","souple","blesser","reprendre"],"aucun":["forme","fort","tenir","souple","mal"],"autre":["fort","muscle","tenir","souple","blesser","reprendre"]},"suivi":[["coach","Mon club ou un coach"],["appli","Une appli"],["kine","Un kiné"],["medecin","Un médecin"],["personne","Personne"]],"travail":[["assis","Assis"],["debout","Debout, en mouvement"],["efforts","Avec des efforts ou du port de charges"],["route","Sur la route"],["nuit","En horaires décalés ou de nuit"],["aucun","Je ne travaille pas"]],"priorites":[["A","principal"],["B","important"],["C","préparation"]]};
/* FIN DES LISTES */
/* ---------- petits outils ---------- */
var J = [['lundi', 'Lundi', 'L'], ['mardi', 'Mardi', 'M'], ['mercredi', 'Mercredi', 'M'], ['jeudi', 'Jeudi', 'J'], ['vendredi', 'Vendredi', 'V'], ['samedi', 'Samedi', 'S'], ['dimanche', 'Dimanche', 'D']];
var MOISN = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
var EQ = /foot|basket|hand|rugby|hockey|volley|water/i, RA = /rando|trek/i, DOUX = /rando|trek|march|aqua|yoga|pilates|fitness/i;
var NO = [['non', 'Non'], ['oui', 'Oui']], AUCUN = T.aucun[0], AVANT = 'avant';
var C = null;   /* ce que la page donne : etat(), lien(), V, app, sauver(), rendre(), auj(), reduit */
var U = {id: ''}, dernier = 0;   /* U : ce qui n'est qu'à l'écran (le jour ouvert, la carte ouverte, « Autre sport… », le message d'oubli) */
function neuf() { return {sports: [], princ: '', poste: {}, niveau: '', paye: '', ans: {}, buts: {}, cote: {}, dernier: {sport: '', ans: ''}, marche: '',
  heures: '', km: '', dplus: '', longue: {km: '', h: '', m: ''}, saison: '', matchs: '', tdj: '', entrEq: '', muscu: '', connait: '', charges: {}, evite: '', eviteQuoi: '',
  rando: {h: '', km: '', dplus: '', sac: ''}, projet: {nom: '', per: '', jours: '', dplus: '', sac: ''}, repr: {eq: '', match: '', sans: '', per: ''}, ech: '', echs: [], sem: {}, semChange: '', semQuoi: '', voulu: '', salle: '', sjours: [], mat: [], matAjout: '', matAutre: '',
  bless: '', blesses: [], sportAuj: '', deja: [], dejaQuoi: {}, opere: {}, opRecente: '', coeur1: '', coeur2: '', trait: '', traitQuoi: '', gross: '', accMois: '', reeduc: '', tps: '', courses: [],
  quali: [], objectif: '', suiviPar: [], travail: [], autre: '', accord: ''}; }
/* l'état vit dans ETAT.qa, relu à chaque geste : sauver() peut remplacer ETAT (un autre onglet a écrit) */
function Q() { var e = C.etat(), q = e.qa; if (!q || typeof q !== 'object' || Array.isArray(q)) q = e.qa = {S: neuf(), T: {}, k: 'sport'};
  if (!q.S || typeof q.S !== 'object') q.S = {}; if (!q.T || typeof q.T !== 'object') q.T = {}; if (!q.k) q.k = 'sport';
  if (!q.S.repr) { var n = neuf(); Object.keys(n).forEach(function (k) { if (q.S[k] == null) q.S[k] = n[k]; }); }
  if (U.id !== C.lien().id) { U = {id: C.lien().id, jour: '', manque: '', ajout: false, ouv: {}, vus: {}, k: ''}; dernier = Date.now(); } return q; }
function S() { return Q().S; }
function nb1(s) { return String(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
function att(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
function esc(s) { return att(nb1(s == null ? '' : s)); }
/* un chemin « blesses/0/quoi » ; un sport écrit à la main y est encodé */
function enc(c) { return encodeURIComponent(c); }
function morceaux(p) { return p.split('/').map(decodeURIComponent); }
function lis(p) { return morceaux(p).reduce(function (o, k) { return o == null ? o : o[k]; }, S()); }
function mets(p, v) { var k = morceaux(p), d = k.pop(); k.reduce(function (o, x) { return o[x] != null ? o[x] : (o[x] = {}); }, S())[d] = v; }
function plein(v) { return Array.isArray(v) ? v.some(plein) : v && typeof v === 'object' ? Object.keys(v).some(function (k) { return plein(v[k]); }) : v !== '' && v != null && v !== false; }
function num(v) { var s = String(v == null ? '' : v).trim().replace(',', '.'), n = Number(s); return s !== '' && isFinite(n) && n >= 0 ? n : null; }
function mot(l, c) { for (var i = 0; i < l.length; i++) if (String(l[i][0]) === String(c)) return l[i][1]; return ''; }
function a(l, c) { return Array.isArray(l) && l.indexOf(c) >= 0; }
function nom(c) { return c === 'match' ? 'Match' : c === 'autre' ? 'Autre…' : c === AUCUN ? T.aucun[1] : String(c).charAt(0) === '=' ? c.slice(1) : mot(T.sports, c); }
function aucun() { return a(S().sports, AUCUN); }
function vrais() { return S().sports.filter(function (s) { return s !== AUCUN; }); }
function qa() { return C.lien().qa || {}; }
function acc(m, f) { return qa().g === 'F' ? f : m; }
function mineur() { return qa().m === 1; }
function femme() { return qa().gr === 1; }
function un1(re) { return vrais().some(function (s) { return re.test(nom(s)); }); }
function trail() { return a(S().sports, 'trail'); }
function coureur() { return trail() || a(S().sports, 'route'); }
function equipe() { return un1(EQ); }
function rando() { return un1(RA); }
function horsSaison() { return equipe() && S().saison === 'entre'; }
function saisonFinie() { return equipe() && !!S().saison && S().saison !== 'cours'; }
function princ() { var L = vrais(); return L.length === 1 ? L[0] : a(L, S().princ) ? S().princ : ''; }
function muscle() { return a(S().sports, 'muscu') || (!!S().muscu && S().muscu !== 'jamais'); }
function qualites() { var P = princ(), n = nom(P); return T.qualitesPour[aucun() ? 'aucun' : RA.test(n) ? 'rando' : P === 'trail' ? 'trail' : P === 'route' ? 'course' : EQ.test(n) ? 'equipe' : 'autre']; }
function aDeja(k) { return a(S().deja, k); }
function cesar() { return femme() && S().gross === 'accouche' && /c[ée]sar/i.test(S().dejaQuoi.op || ''); }
function opereRecent() { return (aDeja('op') && S().opRecente === 'oui' && !cesar()) || T.operable.some(function (k) { return aDeja(k) && S().opere[k] === 'recent'; }); }
function geneEncore() { return S().bless === 'oui' && S().blesses.some(function (x) { return x.zone && x.gene === 'oui'; }); }
function deuxCh(n) { return (n < 10 ? '0' : '') + n; }
function MOIS() { var d = C.auj().split('-'), l = []; for (var i = 0; i < 13; i++) { var x = new Date(+d[0], +d[1] - 1 - i, 1); l.push([x.getFullYear() + '-' + deuxCh(x.getMonth() + 1), MOISN[x.getMonth()] + ' ' + x.getFullYear()]); } return l; }
function moisDit(v) { if (v === AVANT) return 'il y a plus d’un an'; var m = /^(\d{4})-(\d\d)$/.exec(v || ''); return m ? MOISN[+m[2] - 1] + ' ' + m[1] : ''; }
function dateDite(v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? +m[3] + ' ' + MOISN[+m[2] - 1] + ' ' + m[1] : v; }
function secT(t) { return t ? (num(t.h) || 0) * 3600 + (num(t.m) || 0) * 60 + (num(t.s) || 0) : 0; }
function kmDe(c) { return num(c.type === 'trail' || c.dist === 'x' ? c.kmx : c.dist) || 0; }
function compte(c) { return c && (c.type === 'route' || c.type === 'piste') && secT(c.tps) >= 420 && kmDe(c) > 0; }
function dureeDite(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60); return (h ? h + ' h ' + deuxCh(m) : m + ' min') + (x ? (h ? ' min ' : ' ') + deuxCh(x) + ' s' : ''); }

/* ---------- les composants ---------- */
function bouton(p, o, on, x) { return '<button type="button" class="o" data-ath="o" data-p="' + att(p) + '" data-v="' + att(o[0]) + '" aria-pressed="' + !!on + '"' + (x || '') + '>' + (o[2] ? '<b>' + esc(o[1]) + '</b><small>' + esc(o[2]) + '</small>' : esc(o[1])) + '</button>'; }
function un(p, L, cl, nomG) { var v = lis(p); return '<div class="' + (cl || 'ch') + '" role="group"' + (nomG ? ' aria-label="' + att(nomG) + '"' : '') + '>' + L.map(function (o) { return bouton(p, o, v != null && v !== '' && String(v) === String(o[0])); }).join('') + '</div>'; }
function des(p, L, o) { var v = lis(p) || [], c = o.max && v.length >= o.max; return '<div class="' + (o.cl || 'ch') + '" role="group" data-des data-max="' + (o.max || 0) + '" data-excl="' + att(o.excl || '') + '"' + (o.nom ? ' aria-label="' + att(o.nom) + '"' : '') + '>'
  + L.map(function (x) { return bouton(p, x, a(v, x[0]), c && !a(v, x[0]) ? ' disabled' : ''); }).join('') + (o.fin || '') + '</div>'; }
function l(t, s) { return '<p class="l">' + esc(t) + (s ? '&ensp;<small>' + esc(s) + '</small>' : '') + '</p>'; }
function b(id, h) { return '<div class="b" data-b="' + att(id) + '">' + h + '</div>'; }
function chiffre(p, n, u, cl, max) { return '<input class="f c ' + (cl || '') + '" type="text" inputmode="' + (/km|charge/.test(p) ? 'decimal' : 'numeric') + '" maxlength="' + (max || 5) + '" autocomplete="off" data-t="nombre" data-p="' + att(p) + '" value="' + att(lis(p)) + '" aria-label="' + att(n) + '">' + (u == null ? '' : '<em>' + u + '</em>'); }
function nombre(p, n, u) { return '<div class="n"><span class="nl">' + esc(n) + '</span><span class="nd">' + chiffre(p, n, u) + '</span></div>'; }
function pas(p, n) { return '<div class="n"><span class="nl">' + esc(n) + '</span><span class="nd"><button type="button" class="pas" data-ath="pas" data-d="-1" data-p="' + att(p) + '" aria-label="Un an de moins">−</button>' + chiffre(p, n, null, 's', 2) + '<button type="button" class="pas" data-ath="pas" data-d="1" data-p="' + att(p) + '" aria-label="Un an de plus">+</button><em>ans</em></span></div>'; }
function texte(p, n, ph, lg) { return '<input class="f" type="text" maxlength="' + (lg || 120) + '" autocomplete="off" data-t="texte" data-p="' + att(p) + '" value="' + att(lis(p)) + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(n) + '">'; }
function long(p, n, ph) { return '<textarea class="f" rows="2" maxlength="300" autocomplete="off" data-t="texte" data-p="' + att(p) + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(n) + '">' + att(lis(p)) + '</textarea>'; }
function mois(p, n, plus) { var v = lis(p), L = MOIS(); if (v && v !== AVANT && !mot(L, v)) L.push([v, moisDit(v)]);
  return '<select class="f" autocomplete="off" data-t="mois" data-p="' + att(p) + '" aria-label="' + esc(n) + '"><option value="">Choisir le mois</option>' + L.map(function (m) { return '<option value="' + m[0] + '"' + (v === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + (plus ? '<option value="' + AVANT + '"' + (v === AVANT ? ' selected' : '') + '>Il y a plus d’un an</option>' : '') + '</select>'; }
function jourExact(p, n) { return '<input class="f" type="date" autocomplete="off" data-t="date" data-p="' + att(p) + '" value="' + att(lis(p)) + '" min="' + C.auj() + '" aria-label="' + esc(n) + '">'; }
function temps(p) { return '<div class="nd">' + chiffre(p + '/h', 'Heures', 'h', 's', 2) + chiffre(p + '/m', 'Minutes', 'min', 's', 2) + chiffre(p + '/s', 'Secondes', 's', 's', 2) + '</div>'; }
function lien(act, x, t) { return '<button type="button" class="lien" data-ath="' + act + '"' + x + '>' + t + '</button>'; }

/* ---------- les dix parties ---------- */
function pSport() { var s = S(), L = vrais(), P = princ(), h = '', libres = L.filter(function (x) { return x.charAt(0) === '='; }).map(function (x) { return [x, nom(x)]; });
  h += b('sports', l('Vos sports', 'et celui que vous préparez') + des('sports', T.sports.concat(libres), {nom: 'Vos sports', excl: AUCUN, max: 8, fin: (L.length < 8 ? '<button type="button" class="o" data-ath="autre-sport" aria-expanded="' + !!U.ajout + '">Autre sport…</button>' : '') + bouton('sports', T.aucun, aucun())})
    + (U.ajout ? '<div class="aj"><input class="f" id="ath-sport" type="text" maxlength="40" autocomplete="off" placeholder="Lequel ?" aria-label="Autre sport"><button type="button" class="o" data-ath="sport-ajouter">Ajouter</button></div>' : ''));
  if (aucun()) return h + '<div class="k" data-b="carte-aucun">' + b('dernier', l('Le dernier sport que vous avez aimé', 'facultatif') + texte('dernier/sport', 'Le dernier sport que vous avez aimé')) + b('depuis', pas('dernier/ans', acc('Arrêté depuis', 'Arrêtée depuis')))
    + b('marche', l('Marchez-vous 30 minutes d’affilée, au moins trois fois par semaine ?') + un('marche', NO, 'g2', 'Marche')) + '</div>';
  if (L.length > 1) h += b('princ', l('Votre sport principal') + un('princ', L.map(function (x) { return [x, nom(x)]; }), 'ch', 'Votre sport principal'));
  if (P) { var po = T.poste[P], co = T.cote[P], n = nom(P), simple = RA.test(n);
    h += '<div class="k" data-b="carte-' + att(P) + '"><p class="kt">' + esc(n) + (L.length > 1 ? ' <small>sport principal</small>' : '') + '</p>'
      + (DOUX.test(n) ? '' : b('poste', po ? l(po[0]) + un('poste/' + enc(P), po[1], 'ch', po[0]) : l('Votre poste ou votre spécialité', 'facultatif') + texte('poste/' + enc(P), 'Votre poste ou votre spécialité')))
      + (co ? b('cote', l(co[1]) + un('cote/' + enc(P), T.gd, 'g2', co[1])) : '')
      + (simple ? '' : b('niveau', l('Niveau') + un('niveau', T.niveau, 'g2', 'Niveau')) + (s.niveau === 'national' || s.niveau === 'haut' ? b('paye', l('Êtes-vous ' + acc('payé', 'payée') + ' pour jouer, ou ' + acc('inscrit', 'inscrite') + ' sur une liste de haut niveau ?') + un('paye', NO, 'g2', 'Sportif payé ou de haut niveau')) : ''))
      + b('ans-' + P, pas('ans/' + enc(P), 'Années de pratique')) + '</div>';
    L.filter(function (x) { return x !== P; }).forEach(function (x) { h += '<div class="k" data-b="carte-' + att(x) + '"><p class="kt">' + esc(nom(x)) + '</p>' + b('ans-' + x, pas('ans/' + enc(x), 'Années de pratique'))
      + b('but-' + x, l('Dans quel but ?', 'plusieurs possibles') + des('buts/' + enc(x), T.buts, {nom: 'Dans quel but ? ' + nom(x)})) + '</div>'; }); }
  return h; }
function pEntr() { var s = S(), h = '<p class="intro">En moyenne par semaine, sur le dernier mois.</p>';
  h += b('heures', nombre('heures', 'Heures de sport, tous sports compris', 'h'));
  if (coureur()) h += b('km', nombre('km', 'Kilomètres de course', 'km') + (trail() ? nombre('dplus', 'Dénivelé positif', 'm') : ''))
    + b('longue', l('Votre plus longue sortie des 30 derniers jours') + '<div class="nd">' + chiffre('longue/km', 'Kilomètres', 'km', 's') + chiffre('longue/h', 'Heures', 'h', 's', 2) + chiffre('longue/m', 'Minutes', 'min', 's', 2) + '</div>');
  if (equipe()) { var f = saisonFinie(); h += b('saison', l('Votre saison en équipe') + un('saison', T.saison, 'ch', 'Votre saison en équipe'));
    if (s.saison) h += b('matchs', (f ? l('La saison dernière') : '') + nombre('matchs', 'Matchs par mois', '') + nombre('tdj', 'Temps de jeu par match', 'min') + (f ? nombre('entrEq', 'Entraînements en équipe par semaine', '') : '')); }
  if (rando()) h += b('rando', l('Votre plus longue randonnée de l’année') + nombre('rando/h', 'Durée', 'h') + nombre('rando/km', 'Distance', 'km') + nombre('rando/dplus', 'Dénivelé positif', 'm') + nombre('rando/sac', 'Poids du sac', 'kg'));
  if (!a(s.sports, 'muscu')) h += b('muscu', l('Faites-vous de la musculation (salle, charges) ?') + un('muscu', T.muscu, 'li', 'Musculation'));
  if (muscle()) { h += b('connait', l('Connaissez-vous vos charges (squat, soulevé de terre, développé couché) ?') + un('connait', NO, 'g2', 'Vos charges'));
    if (s.connait === 'oui') h += b('charges', T.charges.map(function (x) { return '<div class="n"><span class="nl">' + x[1] + '</span><span class="nd">' + chiffre('charges/' + x[0] + 'kg', x[1] + ', charge en kilos', 'kg ×', 's') + chiffre('charges/' + x[0] + 'r', x[1] + ', répétitions', 'rép.', 's', 2) + '</span></div>'; }).join(''));
    h += b('evite', l('Un exercice qui vous fait mal, ou que vous évitez ?') + un('evite', NO, 'g2', 'Exercice évité'));
    if (s.evite === 'oui') h += b('evite-quoi', '<div class="aj">' + texte('eviteQuoi', 'Lequel ?', 'Lequel ?') + '</div>'); }
  return h; }
function pEch() { var s = S(), R = RA.test(nom(princ())), av = R || rando() || saisonFinie(), h = '';
  if (rando()) h += b('projet', l('Votre projet de randonnée') + texte('projet/nom', 'Itinéraire ou projet', 'Itinéraire ou projet') + '<div style="height:8px"></div>' + texte('projet/per', 'Date ou période', 'Date ou période') + nombre('projet/jours', 'Nombre de jours', 'j') + nombre('projet/dplus', 'Dénivelé par jour', 'm') + nombre('projet/sac', 'Poids du sac prévu', 'kg'));
  if (saisonFinie()) h += b('repr', l(horsSaison() ? 'Votre reprise' : 'Votre premier match') + (s.repr.sans ? texte('repr/per', 'Période', 'ex. équipe mi-août, premier match mi-septembre') : (horsSaison() ? '<p class="sl">Avec l’équipe</p>' + jourExact('repr/eq', 'Reprise avec l’équipe') + '<p class="sl">Premier match</p>' : '') + jourExact('repr/match', 'Premier match'))
    + lien('repr-sans', ' aria-pressed="' + !!s.repr.sans + '"', s.repr.sans ? 'Je connais les dates' : 'Dates pas encore fixées'));
  if (R) return h;
  h += b('ech', l(av ? 'Une autre date à préparer ?' : 'Une date à préparer ?', coureur() ? 'course, voyage' : 'compétition, voyage, concours') + un('ech', NO, 'g2', 'Une date à préparer'));
  if (s.ech !== 'oui') return h; var quoi = coureur() ? ['Course', trail() ? 'avec sa distance et son dénivelé' : 'avec sa distance'] : ['Ce que vous préparez', ''];
  s.echs.forEach(function (x, i) { var p = 'echs/' + i; if (!ouverte('echs', i)) { h += pliee('echs', i, x.nom || 'Date ' + (i + 1), [x.sans === 'oui' ? x.per : x.date ? dateDite(x.date) : '', x.prio].filter(Boolean).join(' · ') || 'à compléter'); return; }
    h += '<div class="k" data-b="ech-' + i + '">' + b('ech-' + i + '-q', (s.echs.length > 1 ? tete('echs', i, 'Date ' + (i + 1)) : '') + l(quoi[0], quoi[1]) + texte(p + '/nom', quoi[0], coureur() ? '' : 'ex. tournoi, concours')
      + (x.sans === 'oui' ? l('Période') + texte(p + '/per', 'Période', 'ex. mi-mai') : l('Date') + jourExact(p + '/date', 'Date'))
      + lien('sans-date', ' data-i="' + i + '"', x.sans === 'oui' ? 'Je connais la date' : 'Date pas encore fixée')
      + l('Priorité') + un(p + '/prio', T.priorites.map(function (q) { return [q[0], q[0], q[1]]; }), 'g3', 'Priorité')) + '</div>'; });
  return h + (s.echs.length < 5 ? plusB('echs', 'Ajouter une date') : ''); }
function ouverte(L, i) { var n = S()[L].length, o = U.ouv[L]; return (o != null && o < n ? o : n - 1) === i; }
function plusB(L, t) { return '<button type="button" class="ath-plus" data-ath="plus" data-l="' + L + '">' + t + '</button>'; }
function pliee(L, i, g, d) { return '<div class="b" data-b="pli-' + L + '-' + i + '"><button type="button" class="y plus" data-ath="ouvrir" data-l="' + L + '" data-i="' + i + '" aria-expanded="false"><b>' + esc(g) + '</b><span>' + esc(d) + '</span></button></div>'; }
function tete(L, i, t) { return '<div class="kh"><b>' + esc(t) + '</b>' + lien('moins', ' data-l="' + L + '" data-i="' + i + '"', 'Retirer') + '</div>'; }
function activites() { return vrais().concat(equipe() && !horsSaison() ? ['match'] : [], ['autre']); }
function actsDe(d) { var A = activites(); return aucun() || !d ? [] : (d.a || []).filter(function (x) { return a(A, x); }); }
function jourPlein(k) { var d = S().sem[k]; return !!d && (actsDe(d).length > 0 || !!d.cr); }
function jourDit(k) { var d = S().sem[k], deux = a(S().sports, 'route') && trail(); if (!d) return '';
  var o = actsDe(d).map(function (x) { var g = (d.g || {})[x], du = mot(T.durees, (d.d || {})[x]); g = g ? mot(T.genres, g) : ''; return x === 'match' ? 'Match' : [x === 'autre' ? d.autre || 'Autre' : g && !deux ? g : nom(x), g && deux ? g.toLowerCase() : '', du].filter(Boolean).join(' '); });
  if (d.cr) o.push('libre le ' + mot(T.moments, d.cr).toLowerCase() + (d.du ? ', ' + mot(T.creneaux, d.du) : '')); return o.join(' · '); }
function pSem() { var s = S(), au = aucun(), h = '<p class="intro">' + (au ? 'Touchez chaque jour où vous pouvez vous entraîner.' : 'Touchez un jour pour le remplir. Laissez vide un jour de repos.') + '</p><div class="ys">';
  J.forEach(function (j) { var k = j[0], on = U.jour === k, d = s.sem[k] || {}, p = 'sem/' + k, dit = jourDit(k), t = '<button type="button" class="y" data-ath="jour" data-v="' + k + '" aria-expanded="' + on + '"><b>' + j[1] + '</b><span>' + (dit ? esc(dit) : '—') + '</span></button>';
    if (!on) { h += dit ? '<div class="b" data-b="j-' + k + '">' + t + '</div>' : t; return; }
    var comme = jourPlein(k) ? [] : J.filter(function (x) { return x[0] !== k && jourPlein(x[0]); }).filter(function (x, i, A) { for (var z = 0; z < i; z++) if (jourDit(A[z][0]) === jourDit(x[0])) return false; return true; }).slice(-2);
    h += '<div class="yo b" data-b="j-' + k + '">' + t + (comme.length ? '<div class="ch p" data-b="comme">' + comme.map(function (x) { return '<button type="button" class="o" data-ath="comme" data-v="' + x[0] + '">Comme ' + x[1].toLowerCase() + '</button>'; }).join('') + '</div>' : '')
      + (au ? '' : l('Ce que vous faites') + '<div class="p">' + des(p + '/a', activites().map(function (x) { return [x, nom(x)]; }), {nom: 'Ce que vous faites'}) + '</div>')
      + actsDe(d).filter(function (x) { return x !== 'match'; }).map(function (x) { return '<div data-b="' + k + '-' + att(x) + '">' + (x === 'autre' ? '<div class="aj">' + texte(p + '/autre', 'Quoi ?', 'Quoi ?', 40) + '</div>' : '')
        + (x === 'route' || x === 'trail' ? l(nom(x) + ' : quel genre ?') + '<div class="p">' + un(p + '/g/' + enc(x), T.genres, 'ch', nom(x) + ' : quel genre ?') + '</div>' : '')
        + l(x === 'autre' ? 'Combien de temps ?' : nom(x) + ' : combien de temps ?') + '<div class="p">' + un(p + '/d/' + enc(x), T.durees, 'ch', 'Combien de temps ?') + '</div></div>'; }).join('')
      + l(au ? 'Quand ?' : 'Créneau libre pour le renforcement') + '<div class="p">' + un(p + '/cr', T.moments, 'g3', 'Créneau libre') + '</div>'
      + (d.cr ? '<div data-b="' + k + '-du">' + l('Combien de temps ?') + '<div class="p">' + un(p + '/du', T.creneaux, 'g4', 'Combien de temps ?') + '</div></div>' : '') + '</div>'; });
  return h + '</div>' + b('change', lien('sem-change', ' aria-pressed="' + !!s.semChange + '"', 'Mes semaines changent') + (s.semChange ? texte('semQuoi', 'Ce qui change', 'ex. de nuit une semaine sur deux') : '')) + b('voulu', l('Combien de séances de renforcement pouvez-vous tenir par semaine ?') + un('voulu', T.voulu, 'g4', 'Séances voulues')); }
function pLieu() { var s = S(), h = b('salle', l('Avez-vous accès à une salle de musculation ?') + un('salle', NO, 'g2', 'Salle de musculation'));
  if (s.salle === 'oui') h += b('sjours', l('Quels jours ?') + des('sjours', J.map(function (x) { return [x[0], x[2]]; }), {cl: 'g7', nom: 'Quels jours ?'}) + lien('tous-jours', '', 'Tous les jours'));
  var bat = rando() || trail() || a(s.mat, 'batons'), M = T.materiel.filter(function (x) { return x[0] !== 'batons' || bat; });
  return h + b('mat', l('Votre matériel à la maison', 'plusieurs possibles') + des('mat', M, {nom: 'Matériel', fin: '<button type="button" class="o" data-ath="autre-mat" aria-pressed="' + !!s.matAjout + '">Autre…</button>'}) + (s.matAjout ? '<div class="aj">' + texte('matAutre', 'Autre matériel', 'Lequel ?') + '</div>' : '')); }
function dejaLib(k) { var m = mot(T.deja, k).replace(/ \(.*/, '').replace(/^(Une?|Des) /, ''); return m.charAt(0).toUpperCase() + m.slice(1); }
function pBless() { var s = S(), au = aucun(), h = b('bless', l('Une blessure ou une douleur ces 12 derniers mois' + (au ? ' ?' : ', même sans arrêt du sport ?')) + un('bless', NO, 'g2', 'Blessure ou douleur'));
  if (s.bless === 'oui') { s.blesses.forEach(function (x, i) { var p = 'blesses/' + i, z = mot(T.zones, x.zone), sans = a(T.sansCote, x.zone);
      if (!ouverte('blesses', i)) { h += pliee('blesses', i, z ? z + (x.cote && !sans ? (x.cote === '2' ? ', des deux côtés' : ', ' + mot(T.gd, x.cote).toLowerCase()) : '') : 'Blessure ' + (i + 1), [x.quoi, x.mois ? moisDit(x.mois) : ''].filter(Boolean).join(', ') || 'à compléter'); return; }
      h += '<div class="k" data-b="bl-' + i + '">' + b('bl-' + i + '-q', (s.blesses.length > 1 ? tete('blesses', i, 'Blessure ' + (i + 1)) : '') + l('Où ?') + '<div class="p">' + un(p + '/zone', T.zones, 'ch', 'Où ?') + '</div>'
        + (x.zone === 'cuisse' ? '<div data-b="cui-' + i + '">' + l('Quel côté de la cuisse ?') + '<div class="p">' + un(p + '/face', T.face, 'g3', 'Quel côté de la cuisse ?') + '</div></div>' : '')
        + (x.zone ? '<div data-b="suite-' + i + '">' + (sans ? '' : l('Côté') + '<div class="p">' + un(p + '/cote', T.coteBlessure, 'g3', 'Côté') + '</div>')
          + l('Ce qui s’est passé') + texte(p + '/quoi', 'Ce qui s’est passé', 'ex. entorse, claquage, douleur peu à peu') + l('Quand ?') + mois(p + '/mois', 'Quand ?', true)
          + (au ? '' : nombre(p + '/arret', 'Jours d’arrêt du sport', 'j')) + l('Ça vous gêne encore ?') + un(p + '/gene', NO, 'g2', 'Ça vous gêne encore ?') + '</div>' : '')) + '</div>'; });
    if (s.blesses.length < 6) h += plusB('blesses', 'Ajouter une blessure ou une douleur'); }
  h += b('deja', l('Avez-vous déjà eu, même il y a longtemps…', 'plusieurs possibles') + des('deja', T.deja, {excl: 'rien', nom: 'Avez-vous déjà eu'}));
  var op = acc('Opéré ?', 'Opérée ?'), dejaOp = T.operable.some(function (k) { return aDeja(k) && s.opere[k] && s.opere[k] !== 'non'; });
  T.deja.forEach(function (x) { var k = x[0]; if (k === 'rien' || !aDeja(k)) return; h += b('deja-' + k, l(k === 'op' && dejaOp ? 'Une autre opération' : dejaLib(k)) + texte('dejaQuoi/' + k, x[1], k === 'comm' ? 'Combien, et la dernière quand ?' : 'Où, et en quelle année ?')
    + (a(T.operable, k) ? l(op) + un('opere/' + k, T.opere, 'ch', op) : k === 'op' ? l('Ces 12 derniers mois ?') + un('opRecente', NO, 'g2', 'Ces 12 derniers mois ?') : '')); });
  if (!au && (geneEncore() || opereRecent())) h += b('sportAuj', l('Votre sport en ce moment') + un('sportAuj', T.sportAuj, 'g3', 'Votre sport en ce moment'));
  return h; }
var MSG = '<p class="msg" data-b="msg">Parlez-en à votre médecin avant tout effort intense. Nous en reparlerons au rendez-vous.</p>';
function pSante() { var s = S(), q = function (k, t, x) { return '<div class="sa b" data-b="' + k + '"><p>' + esc(t) + '</p>' + un(k, NO, 'g2', t) + (x || '') + '</div>'; };
  return (mineur() ? '<p class="intro">Remplissez cette partie avec un de vos parents.</p>' : '') + '<p class="intro">' + esc('Un « oui » ne vous empêche pas de venir : il m’aide à vous orienter, vers un soin ou vers votre médecin, avant de charger l’entraînement.') + '</p>'
    + q('coeur1', 'Un membre de votre famille est-il décédé subitement, avant 50 ans, d’une cause cardiaque ou inexpliquée ?', s.coeur1 === 'oui' ? MSG : '')
    + q('coeur2', 'Avez-vous déjà eu, pendant un effort, une douleur dans la poitrine, des palpitations, un malaise ou un essoufflement anormal ?', s.coeur2 === 'oui' ? MSG : '')
    + q('trait', 'Êtes-vous ' + acc('suivi', 'suivie') + ' pour une maladie, ou prenez-vous un traitement ?', s.trait === 'oui' ? '<div class="aj" data-b="trait-quoi">' + texte('traitQuoi', 'Laquelle, ou lequel ?', 'ex. tension, asthme, ou le nom du médicament') + '</div>' : '')
    + (femme() ? '<div class="sa b" data-b="gross"><p>' + esc('Êtes-vous enceinte, ou avez-vous accouché ces 12 derniers mois ?') + '</p>' + un('gross', T.grossesse, 'g3', 'Grossesse') + (s.gross === 'accouche' ? '<div data-b="acc">' + l('Quand ?') + mois('accMois', 'Mois de l’accouchement') + l('La rééducation du périnée') + un('reeduc', T.reeduc, 'g3', 'La rééducation du périnée') + '</div>' : '') + '</div>' : ''); }
function plusCourse() { var c = S().courses; return c.filter(compte).length === 1 && !c.some(function (x) { return x.type === 'trail'; }) ? 'Ajouter une autre distance, pour vos allures' : 'Ajouter une course'; }
function pCourses() { var s = S(), h = b('tps', l('Une course avec un temps, ces 12 derniers mois ?') + un('tps', NO, 'g2', 'Une course avec un temps')); if (s.tps !== 'oui') return h;
  s.courses.forEach(function (x, i) { var p = 'courses/' + i, tr = x.type === 'trail', D = T.distances[x.type] || [], km = kmDe(x);
    if (!ouverte('courses', i)) { h += pliee('courses', i, tr ? x.nom || 'Trail' : km ? (x.dist !== 'x' && mot(D, x.dist)) || String(km).replace('.', ',') + ' km' : 'Course ' + (i + 1), [secT(x.tps) ? dureeDite(secT(x.tps)) : '', x.mois ? moisDit(x.mois) : ''].filter(Boolean).join(', ') || 'à compléter'); return; }
    h += '<div class="k" data-b="co-' + i + '">' + b('co-' + i + '-q', (s.courses.length > 1 ? tete('courses', i, 'Course ' + (i + 1)) : '') + '<div style="margin-top:4px">' + un(p + '/type', T.typeCourse, 'g3', 'Type de course') + '</div>'
      + (x.type ? '<div data-b="cot-' + i + '-' + x.type + '">' + (tr ? l('Course') + texte(p + '/nom', 'Course', 'Laquelle ?', 60) + nombre(p + '/kmx', 'Distance', 'km') + nombre(p + '/dplus', 'Dénivelé positif', 'm')
          : l('Distance') + '<div class="p">' + un(p + '/dist', D, 'ch', 'Distance') + '</div>' + (x.dist === 'x' ? nombre(p + '/kmx', 'Distance', 'km') : ''))
        + l('Temps') + temps(p + '/tps') + l('Quand ?') + mois(p + '/mois', 'Quand ?') + (tr ? l('Abandon ?') + un(p + '/dnf', NO, 'g2', 'Abandon ?') + (x.dnf === 'oui' ? '<div data-b="cause-' + i + '">' + l('À cause de quoi ?') + '<div class="p">' + un(p + '/cause', T.causes, 'ch', 'Cause de l’abandon') + '</div></div>' : '') : '') + '</div>' : '')) + '</div>'; });
  return h + (s.courses.length < 6 ? plusB('courses', plusCourse()) : ''); }
function pFin() { var s = S(), ql = qualites(); if (s.quali.some(function (x) { return !a(ql, x); })) s.quali = s.quali.filter(function (x) { return a(ql, x); });
  return b('quali', l('Ce que vous voulez améliorer', 'deux au plus') + des('quali', ql.map(function (c) { return [c, mot(T.qualites, c)]; }), {max: 2, nom: 'Ce que vous voulez améliorer'}))
    + b('objectif', l('Votre objectif, en une phrase', 'facultatif') + long('objectif', 'Votre objectif'))
    + b('suiviPar', l('Qui vous suit déjà ?', 'sport, blessure ou maladie') + des('suiviPar', T.suivi, {excl: 'personne', nom: 'Qui vous suit déjà ?'}))
    + b('travail', l('Votre travail se fait surtout…', 'plusieurs possibles') + des('travail', T.travail, {excl: 'aucun', nom: 'Votre travail'}))
    + b('autre', l('Autre chose que je devrais savoir ?', 'facultatif') + long('autre', 'Autre chose', 'vacances, déplacements, ce que vous n’aimez pas faire')); }
function pAccord() { var m = mineur(); return (m ? '<p class="intro">À lire avec un de vos parents.</p>' : '')
  + b('accord', '<p style="margin:14px 0 14px">' + (m ? 'Mon parent et moi acceptons que mon kiné garde mes réponses et mes séances pour préparer et suivre mon programme.' : 'J’accepte que mon kiné garde mes réponses et mes séances pour préparer et suivre mon programme.') + '</p>' + un('accord', [['oui', m ? 'Nous acceptons' : 'J’accepte']], 'li', 'Accord')); }
function fautBless() { var s = S(); if (!s.bless) return 'Répondez à la première question.'; if (s.bless === 'oui' && s.blesses.some(function (x) { return x.zone && !x.gene; })) return 'Dites si ça vous gêne encore.';
  if (s.bless === 'oui' && !s.blesses.some(function (x) { return x.zone; })) return 'Touchez où vous avez eu mal.'; if (!s.deja.length) return 'Dernière question : touchez une case, ou « Rien de tout ça ».';
  if (T.operable.some(function (k) { return aDeja(k) && !s.opere[k]; })) return 'Dites si vous avez été ' + acc('opéré', 'opérée') + '.';
  if (aDeja('op') && !s.opRecente && !(T.operable.some(function (k) { return aDeja(k) && s.opere[k] !== 'non'; }) && !s.dejaQuoi.op)) return 'Dites si l’opération date de moins de 12 mois.'; return ''; }
var PARTIES = [
  {k: 'sport', t: 'Votre sport', f: pSport, c: ['sports'], faut: function () { return S().sports.length ? (aucun() || princ() ? '' : 'Touchez votre sport principal.') : 'Touchez au moins un sport, ou « Aucun en ce moment ».'; }},
  {k: 'entr', t: 'Votre entraînement', f: pEntr, si: function () { return !aucun(); }, c: ['heures', 'saison', 'km', 'dplus', 'longue', 'matchs', 'tdj', 'entrEq', 'rando', 'muscu', 'connait', 'evite']},
  {k: 'ech', t: 'Ce que vous préparez', f: pEch, c: ['ech', 'projet', 'repr']}, {k: 'sem', t: 'Votre semaine type, en ce moment', f: pSem, c: ['sem', 'voulu', 'semChange']}, {k: 'lieu', t: 'Où vous entraîner', f: pLieu, c: ['salle', 'mat', 'matAutre']},
  {k: 'bless', t: 'Vos blessures', f: pBless, c: ['bless', 'deja'], faut: fautBless},
  {k: 'sante', t: 'Votre santé', f: pSante, c: ['coeur1'], faut: function () { var s = S(), n = ['coeur1', 'coeur2', 'trait'].concat(femme() ? ['gross'] : []).filter(function (k) { return !s[k]; }).length; return n ? (n > 1 ? 'Il manque ' + n + ' réponses.' : 'Il manque une réponse.') : ''; }},
  {k: 'courses', t: 'Vos courses', f: pCourses, c: ['tps'], si: coureur}, {k: 'fin', t: 'Pour finir', f: pFin, c: ['quali', 'objectif', 'suiviPar', 'travail', 'autre']},
  {k: 'accord', t: 'Votre accord', f: pAccord, c: ['accord'], faut: function () { return S().accord ? '' : mineur() ? 'Touchez « Nous acceptons ».' : 'Touchez « J’accepte ».'; }}];
function parts() { return PARTIES.filter(function (x) { return !x.si || x.si(); }); }
/* la partie ouverte : par son nom ; si une réponse l'a fait disparaître, celle d'avant */
function rang() { var L = parts(), k = Q().k, i, n = 0; for (i = 0; i < L.length; i++) if (L[i].k === k) return i;
  for (i = 0; i < PARTIES.length && PARTIES[i].k !== k; i++) if (L.indexOf(PARTIES[i]) >= 0) n = L.indexOf(PARTIES[i]); return n; }

/* ---------- l'écran ---------- */
function rempli(x) { return x.c.some(function (k) { return plein(S()[k]); }); }
function htmlPartie() { var L = parts(), i = rang(), x = L[i], ed = x.faut || rempli(x); C.V.i = i; C.V.j = 0; Q().k = x.k;
  return '<div class="ath" data-partie="' + x.k + '"><div class="seg" aria-hidden="true">' + L.map(function (_, n) { return '<i' + (n <= i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>'
    + (i === 0 ? '<p class="intro" id="ath-quoi"><b>Avant notre premier rendez-vous</b> · environ 10 min, 10 parties au plus</p>' : '') + '<h1 class="q" tabindex="-1">' + esc(x.t) + '</h1>'
    + (i === 0 ? '<p class="intro">' + esc('Pour préparer votre bilan et votre plan. Une réponse courte suffit ; laissez vide ce que vous ne savez pas. N’écrivez pas votre nom dans vos réponses.') + '</p>' : '')
    + x.f() + (U.manque ? '<p class="manque" role="alert">' + esc(U.manque) + '</p>' : '') + (i === 0 ? '<p class="petit" id="ath-garde">Vos réponses restent sur ce téléphone, même après l’envoi, jusqu’à ce que vous les effaciez.</p>' : '') + '</div>'
    + '<button type="button" class="btn' + (ed ? '' : ' ath-passer') + '" id="ath-suivant" data-ath="suivant">' + (ed ? 'Suivant' : 'Passer cette partie') + '</button>' + (i ? '<button class="btn lien" data-act="ath-retour">Partie précédente</button>' : ''); }
function rdv() { var s = S(), A = [opereRecent() ? 'le compte rendu de votre opération' : '', a(s.suiviPar, 'coach') || a(s.suiviPar, 'appli') ? 'le programme que vous suivez' : ''].filter(Boolean);
  return 'Pour votre rendez-vous : short et chaussures de sport ; ' + (aucun() || RA.test(nom(princ())) ? 'pas de gros effort' : equipe() ? 'ni match ni grosse séance' : coureur() ? 'ni course ni grosse séance' : 'pas de grosse séance') + ' dans les 48 heures avant.' + (A.length ? ' Apportez ' + A.join(' et ') + '.' : ''); }
function htmlFin() { return '<h1>Merci, c’est presque terminé</h1><p id="ath-rdv">' + esc(rdv()) + '</p><button class="btn" data-act="envoi">Envoyer à mon kiné</button><button class="btn lien" data-act="ath-retour">Partie précédente</button>'; }
/* au premier manque des parties obligatoires : son nom, sinon vide ; rien ne part à moitié */
function manque() { var L = parts(); for (var i = 0; i < L.length; i++) { var m = L[i].faut ? L[i].faut() : ''; if (m) { Q().k = L[i].k; U.manque = m; U.jour = ''; return L[i].k; } } return ''; }

/* ---------- ce qui part : en codes, seulement ce qui se voit et ce qui est répondu ---------- */
function net(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (v == null || v === '' || (Array.isArray(v) && (!v.length || v.every(function (z) { return z == null || z === ''; }))) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete o[k]; }); return o; }
function tx(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 120).trim(); }
function parCle(L, f) { var o = {}; L.forEach(function (k) { o[k] = f(k); }); return net(o); }
function rendu() { var s = S(), au = aucun(), L = vrais(), P = princ(), n = nom(P), co = coureur(), tr = trail(), eq = equipe(), ra = rando(), fin = saisonFinie(), r = {sports: au ? [AUCUN] : L}, z;
  if (au) { r.dernier = [tx(s.dernier.sport), num(s.dernier.ans)]; r.marche = s.marche; }
  else { if (L.length > 1) r.princ = P; if (P && !DOUX.test(n)) { z = tx(s.poste[P]); r.poste = z && !T.poste[P] ? '=' + z : z; } if (T.cote[P]) r.cote = s.cote[P];
    if (P && !RA.test(n)) { r.niveau = s.niveau; if (s.niveau === 'national' || s.niveau === 'haut') r.paye = s.paye; } r.ans = parCle(L, function (k) { return num(s.ans[k]); }); r.buts = parCle(L.filter(function (k) { return k !== P; }), function (k) { return (s.buts[k] || []).slice(); });
    r.heures = num(s.heures); if (co) { r.km = num(s.km); if (tr) r.dplus = num(s.dplus); r.longue = [num(s.longue.km), (num(s.longue.h) || 0) * 60 + (num(s.longue.m) || 0) || null]; }
    if (eq && s.saison) { r.saison = s.saison; r.matchs = num(s.matchs); r.tdj = num(s.tdj); if (fin) r.entrEq = num(s.entrEq); } if (ra) r.rando = [num(s.rando.h), num(s.rando.km), num(s.rando.dplus), num(s.rando.sac)];
    if (!a(s.sports, 'muscu')) r.muscu = s.muscu;
    if (muscle()) { r.connait = s.connait; if (s.connait === 'oui') r.charges = parCle(T.charges.map(function (x) { return x[0]; }), function (k) { return [num(s.charges[k + 'kg']), num(s.charges[k + 'r'])]; }); r.evite = s.evite; if (s.evite === 'oui') r.eviteQuoi = tx(s.eviteQuoi); } }
  if (ra) r.projet = [tx(s.projet.nom), tx(s.projet.per), num(s.projet.jours), num(s.projet.dplus), num(s.projet.sac)];
  if (fin) r.repr = s.repr.sans ? net({per: tx(s.repr.per)}) : net({eq: horsSaison() ? s.repr.eq : '', match: s.repr.match});
  if (!RA.test(n)) { r.ech = s.ech; if (s.ech === 'oui') r.echs = s.echs.filter(function (x) { return tx(x.nom); }).map(function (x) { return [tx(x.nom), x.sans === 'oui' ? '' : x.date || '', x.sans === 'oui' ? tx(x.per) : '', x.prio || '']; }); }
  r.sem = parCle(J.map(function (j) { return j[0]; }), function (k) { var d = s.sem[k]; if (!d) return null; var A = actsDe(d); return net({a: A, d: parCle(A, function (x) { return x === 'match' ? null : num((d.d || {})[x]); }), g: parCle(A, function (x) { return x === 'route' || x === 'trail' ? (d.g || {})[x] : ''; }), q: a(A, 'autre') ? tx(d.autre, 40) : '', cr: d.cr, du: d.cr ? num(d.du) : null}); });
  if (s.semChange) { r.semChange = 1; r.semQuoi = tx(s.semQuoi); } r.voulu = s.voulu; r.salle = s.salle; if (s.salle === 'oui') r.sjours = J.map(function (j) { return j[0]; }).filter(function (k) { return a(s.sjours, k); }); r.mat = s.mat.concat(s.matAjout && tx(s.matAutre) ? ['=' + tx(s.matAutre)] : []);
  r.bless = s.bless; if (s.bless === 'oui') r.blesses = s.blesses.filter(function (x) { return x.zone; }).map(function (x) { return net({z: x.zone, f: x.zone === 'cuisse' ? x.face : '', c: a(T.sansCote, x.zone) ? '' : x.cote, q: tx(x.quoi), m: x.mois, a: au ? null : num(x.arret), g: x.gene}); });
  r.deja = s.deja.slice(); r.dejaQuoi = parCle(s.deja.filter(function (k) { return k !== 'rien'; }), function (k) { return tx(s.dejaQuoi[k]); }); r.opere = parCle(T.operable.filter(aDeja), function (k) { return s.opere[k]; }); if (aDeja('op')) r.opRecente = s.opRecente;
  if (!au && (geneEncore() || opereRecent())) r.sportAuj = s.sportAuj; r.coeur1 = s.coeur1; r.coeur2 = s.coeur2; r.trait = s.trait; if (s.trait === 'oui') r.traitQuoi = tx(s.traitQuoi);
  if (femme()) { r.gross = s.gross; if (s.gross === 'accouche') { r.accMois = s.accMois; r.reeduc = s.reeduc; } }
  if (co) { r.tps = s.tps; if (s.tps === 'oui') r.courses = s.courses.map(function (c) { var t = c.type === 'trail'; return net({t: c.type, n: t ? tx(c.nom, 60) : '', km: kmDe(c) || null, dp: t ? num(c.dplus) : null, s: secT(c.tps) || null, m: c.mois, x: t ? c.dnf : '', c: t && c.dnf === 'oui' ? c.cause : ''}); }).filter(function (c) { return c.km || c.s || c.n; }); }
  var ql = qualites(); r.quali = s.quali.filter(function (x) { return a(ql, x); }); r.objectif = tx(s.objectif, 300); r.suiviPar = s.suiviPar.slice(); r.travail = s.travail.slice(); r.autre = tx(s.autre, 300); r.accord = s.accord === 'oui' ? 'oui' : ''; return net(r); }
function duree() { var q = Q(), t = 0; Object.keys(q.T).forEach(function (k) { t += +q.T[k] || 0; }); return Math.round(t / 1000); }

/* ---------- le temps de réponse, par partie ; une pause de plus de trois minutes ne compte pas ---------- */
function top() { var n = Date.now(), d = n - dernier; dernier = n; if (!C || !C.lien() || !C.lien().qa || C.V.ecran !== 'ath' || !(d > 0 && d < 180000)) return; var q = Q(); q.T[q.k] = (+q.T[q.k] || 0) + d; }
document.addEventListener('visibilitychange', function () { if (document.hidden) top(); else dernier = Date.now(); });

/* ---------- les gestes ---------- */
function trouver(sel, f) { var L = C.app.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (f(L[i])) return L[i]; return null; }
function champ(p) { return trouver('input,select,textarea', function (e) { return e.dataset.p === p; }); }
function montre(id) { var e = trouver('[data-b]', function (x) { return x.dataset.b === id; }); if (!e) return; var r = e.getBoundingClientRect(), bas = window.innerHeight - 96; if (r.bottom > bas) window.scrollBy({top: Math.min(r.bottom - bas, r.top - 110), behavior: C.reduit ? 'auto' : 'smooth'}); }
/* un redessin garde le champ, le curseur et la hauteur ; ce qui vient d'arriver descend en fondu */
function rendre(haut) { var x = document.activeElement, fp = x && x.dataset && C.app.contains(x) ? x.dataset.p : '', tag = x && x.tagName, fv = x && x.dataset ? x.dataset.v : null, fd = x && x.dataset ? x.dataset.d : null, fin = null; try { fin = x && x.type === 'text' ? x.selectionStart : null; } catch (e) { fin = null; }
  if (haut) U.vus = {}; C.V.garde = !haut; C.rendre(); if (C.V.ecran !== 'ath') return;
  if (haut) { var h = C.app.querySelector('h1.q'); if (h) h.focus({preventScroll: true}); return; }
  if (fp) { var e = trouver('[data-p]', function (y) { return y.dataset.p === fp && y.tagName === tag && y.dataset.v == fv && y.dataset.d == fd; }); if (e) { e.focus({preventScroll: true}); if (fin != null && e.setSelectionRange) e.setSelectionRange(fin, fin); } } }
function noter() { C.etat().rendu = 0; C.sauver(); }
var VIDE = {echs: function () { return {nom: '', date: '', per: '', sans: '', prio: ''}; }, blesses: function () { return {zone: '', face: '', cote: '', quoi: '', mois: '', arret: '', gene: ''}; },
  courses: function () { var r = a(S().sports, 'route'); return {type: r && !trail() ? 'route' : trail() && !r ? 'trail' : '', nom: '', dist: '', kmx: '', dplus: '', tps: {h: '', m: '', s: ''}, mois: '', dnf: '', cause: ''}; }};
var LISTES = {ech: 'echs', bless: 'blesses', tps: 'courses'}, REPERES = {echs: 'ech-', blesses: 'bl-', courses: 'co-'};
/* les bornes de la commande : un chiffre de trop ne s'écrit pas */
function borne(p) { var m = p.split('/'), k = m[m.length - 1]; if (/^(h|m|s)$/.test(k)) return k === 'h' ? 100 : 99; if (k === 'km' || k === 'kmx') return 400; if (k === 'dplus') return 30000; if (k === 'arret') return 400;
  if (p === 'heures') return 60; if (m[0] === 'ans' || m[0] === 'dernier') return 80; if (p === 'tdj') return 240; if (p === 'matchs' || p === 'entrEq') return 30; return /kg$/.test(k) ? 500 : 99; }
function plat(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function ajouterSport() { var c = document.getElementById('ath-sport'), v = c ? tx(c.value, 40) : ''; if (!v) return; var s = S(), k = '';
  T.sports.forEach(function (x) { if (plat(x[1]) === plat(v)) k = x[0]; }); s.sports.forEach(function (x) { if (x !== AUCUN && plat(nom(x)) === plat(v)) k = x; }); if (!k) k = '=' + v.charAt(0).toUpperCase() + v.slice(1);
  s.sports = s.sports.filter(function (x) { return x !== AUCUN && x !== k; }).concat([k]).slice(0, 8); U.ajout = false; noter(); rendre(); }
function choisir(e) { var p = e.dataset.p, v = e.dataset.v, g = e.closest('[data-des]'); U.manque = '';
  if (g) { var L = (lis(p) || []).slice(), ex = g.dataset.excl, mx = +g.dataset.max; if (a(L, v)) L = L.filter(function (x) { return x !== v; }); else if (ex && v === ex) L = [v]; else { L = L.filter(function (x) { return x !== ex; }); if (mx && L.length >= mx) return; L.push(v); }
    mets(p, L); if (p === 'sports' && !a(L, S().princ)) S().princ = ''; if (p === 'sports' && a(L, AUCUN)) U.ajout = false; }
  else { mets(p, String(lis(p)) === v && p !== 'princ' ? '' : v); var li = LISTES[p]; if (li && v === 'oui' && lis(p) === 'oui' && !S()[li].length) S()[li].push(VIDE[li]()); }
  noter(); rendre(); }
var ACT = {o: choisir, 'sport-ajouter': ajouterSport,
  suivant: function () { var L = parts(), i = rang(), m = L[i].faut ? L[i].faut() : ''; if (m) { U.manque = m; C.sauver(); rendre(); var e = C.app.querySelector('.manque'); if (e) e.scrollIntoView({block: 'center'}); return; }
    U.manque = ''; U.jour = ''; if (i < L.length - 1) Q().k = L[i + 1].k; else { var t = C.etat(); t.fini = true; t.finLe = C.auj(); C.V.ecran = 'fin'; } C.sauver(); rendre(true); },
  pas: function (e) { var p = e.dataset.p, v = Math.max(0, Math.min(80, (num(lis(p)) || 0) + +e.dataset.d)); mets(p, String(v)); noter(); rendre(); },
  'autre-sport': function () { U.ajout = !U.ajout; rendre(); var c = document.getElementById('ath-sport'); if (c) c.focus(); },
  'autre-mat': function () { S().matAjout = S().matAjout ? '' : 'oui'; noter(); rendre(); var c = champ('matAutre'); if (c) c.focus(); },
  'tous-jours': function () { S().sjours = S().sjours.length === 7 ? [] : J.map(function (x) { return x[0]; }); noter(); rendre(); },
  jour: function (e) { U.jour = U.jour === e.dataset.v ? '' : e.dataset.v; rendre(); if (U.jour) montre('j-' + U.jour); },
  comme: function (e) { S().sem[U.jour] = JSON.parse(JSON.stringify(S().sem[e.dataset.v])); noter(); rendre(); },
  ouvrir: function (e) { U.ouv[e.dataset.l] = +e.dataset.i; rendre(); montre(REPERES[e.dataset.l] + e.dataset.i); },
  plus: function (e) { var L = e.dataset.l, l0 = S()[L]; l0.push(VIDE[L]()); U.ouv[L] = l0.length - 1; noter(); rendre(); montre(REPERES[L] + (l0.length - 1)); },
  moins: function (e) { var L = e.dataset.l, l0 = S()[L]; l0.splice(+e.dataset.i, 1); U.ouv[L] = l0.length - 1; noter(); rendre(); },
  'repr-sans': function () { var r = S().repr; r.sans = r.sans ? '' : 'oui'; noter(); rendre(); },
  'sem-change': function () { S().semChange = S().semChange ? '' : 'oui'; noter(); rendre(); var c = champ('semQuoi'); if (c) c.focus(); },
  'sans-date': function (e) { var x = S().echs[+e.dataset.i]; x.sans = x.sans === 'oui' ? '' : 'oui'; noter(); rendre(); }};
function ici() { return C && C.lien() && C.lien().qa && C.etat() && C.V.ecran === 'ath'; }
function monter(ctx) { C = ctx; dernier = Date.now();
  C.app.addEventListener('click', function (ev) { var e = ev.target.closest ? ev.target.closest('[data-ath]') : null; if (!e || e.disabled || !ici() || !ACT[e.dataset.ath]) return; top(); ACT[e.dataset.ath](e); });
  C.app.addEventListener('input', function (ev) { var e = ev.target, p = e.dataset ? e.dataset.p : ''; if (!p || !ici()) return; top(); var v = e.value;
    if (e.dataset.t === 'nombre') { v = v.replace(/[^\d.,]/g, ''); while (num(v) != null && num(v) > borne(p)) v = v.slice(0, -1); if (v !== e.value) e.value = v; }
    mets(p, v); if (e.dataset.t === 'mois' || e.dataset.t === 'date') U.manque = ''; noter(); maj(); });
  C.app.addEventListener('focusout', function (ev) { if (!ici() || !ev.target.dataset || !/tps|kmx/.test(ev.target.dataset.p || '')) return; var x = C.app.querySelector('[data-l=courses].ath-plus'); if (x) x.textContent = plusCourse(); });
  C.app.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.id === 'ath-sport' && ici()) { ev.preventDefault(); ev.stopPropagation(); ajouterSport(); } }); return api; }
/* « Passer cette partie » devient « Suivant » dès la première réponse, et redevient « Passer » si tout est vidé */
function maj() { var bt = document.getElementById('ath-suivant'), x = parts()[rang()]; if (!bt || !x) return; var ed = x.faut || rempli(x); bt.textContent = ed ? 'Suivant' : 'Passer cette partie'; bt.classList.toggle('ath-passer', !ed); }
/* ce qui n'était pas là au rendu d'avant arrive en fondu */
function apres() { if (!ici()) return; var x = parts()[rang()].k, meme = U.k === x, vus = {}; [].forEach.call(C.app.querySelectorAll('[data-b]'), function (e) { var id = e.dataset.b; if (meme && !U.vus[id] && !(e.parentElement.closest('.entre'))) e.classList.add('entre'); vus[id] = 1; }); U.vus = vus; U.k = x; }
var api = {monter: monter, html: htmlPartie, fin: htmlFin, repere: function () { return 'partie ' + (rang() + 1) + ' sur ' + parts().length; }, partie: function () { return parts()[rang()].k; },
  aller: function (k) { U.manque = ''; U.jour = ''; Q().k = k; }, retour: function () { top(); U.manque = ''; U.jour = ''; if (C.V.ecran !== 'fin') { var i = rang(); if (i) Q().k = parts()[i - 1].k; } else { var L = parts(); Q().k = L[L.length - 1].k; } C.V.ecran = 'ath'; C.sauver(); },
  manque: manque, apres: apres, objet: function () { return {v: 2, du: duree(), r: rendu()}; }, commence: function (st) { return !!(st && st.qa && st.qa.S && plein(st.qa.S)); }, parties: function () { return parts().map(function (x) { return x.t; }); }, rdv: rdv};
return api;
})();
