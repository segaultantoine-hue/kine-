/* Lecteur « Mon kiné » : le questionnaire de l'athlète avant le premier rendez-vous (3.5.2-test9, lot 14 ; 3.6.2-test4, lot Q3 : version 3, la semaine au tableau), dix parties au plus, une par écran. Les questions
   suivent les réponses (les sports, la saison, l'âge). Écrit comme la page, sans rien lui demander d'autre que monter({…}) ; aucun appel réseau, aucun nom.
   Les réponses sont gardées et rendues en codes ; les mots viennent des listes ci-dessous, tirées de l'appli. Ses touches portent data-ath. */
var AthQ = (function () {
'use strict';
/* LISTES : fabriquées par outils/telephone_athlete.py depuis l'appli, ne pas modifier à la main */
var T = {"v":3,"sports":[["foot","Football"],["basket","Basket"],["route","Course sur route"],["trail","Trail"],["rando","Randonnée"],["velo","Vélo"],["nat","Natation"],["muscu","Musculation"]],"aucun":["aucun","Aucun en ce moment"],"arretSport":[["blessure","Une blessure"],["sante","La santé"],["travail","Le travail"],["famille","La famille"],["envie","L’envie"]],"poste":{"foot":["Votre poste",[["gar","Gardien"],["dc","Défenseur central"],["lat","Latéral"],["mil","Milieu"],["ail","Ailier"],["att","Avant-centre"]]],"basket":["Votre poste",[["men","Meneur"],["arr","Arrière"],["ail","Ailier"],["af","Ailier fort"],["piv","Pivot"]]],"route":["La distance que vous préparez",[["d10","10 km et moins"],["semi","Semi"],["mar","Marathon"]]],"trail":["La distance que vous préparez",[["d42","Moins de 42 km"],["d80","42 à 80 km"],["d81","Plus de 80 km"]]]},"cote":{"foot":["frappe","Votre pied de frappe"],"basket":["appui","Dernier appui du double pas"]},"gd":[["G","Gauche"],["D","Droit"]],"main":{"titre":"Votre main","pour":"tennis|padel|badminton|squash|hand|volley|golf|escalade|javelot|base-?ball","gd":[["G","Gauche"],["D","Droite"]]},"triathlon":{"pour":"triath","lignes":["nat","velo","route"]},"niveau":[["loisir","Loisir"],["regional","Départemental ou régional"],["national","National"],["haut","Haut niveau"]],"buts":[["compet","Compétition"],["forme","Plaisir, forme"],["autres","Pour mes autres sports"],["prev","Éviter les blessures"]],"saison":[["cours","En cours"],["prep","En préparation"],["entre","Entre deux saisons"]],"muscu":[["jamais","Non"],["moins1","Oui, depuis moins d’un an"],["plus1","Oui, depuis plus d’un an, régulièrement"]],"charges":[["squat","Squat"],["sdt","Soulevé de terre"],["dc","Développé couché"]],"chargesFauteuil":["dc"],"durees":[[30,"30 min"],[45,"45 min"],[60,"1 h"],[90,"1 h 30"],[120,"2 h"],[180,"3 h et plus"]],"dureesCourt":{"180":"3 h +"},"genres":[["facile","Footing"],["fractionne","Fractionné ou côtes"],["longue","Sortie longue"]],"habit":[["moins","Moins que d’habitude"],["pareil","Comme d’habitude"],["plus","Plus que d’habitude"]],"habitMoins":[["blessure","Blessure ou douleur"],["fatigue","Maladie ou fatigue"],["travail","Travail ou études"],["famille","Famille"],["coupure","Coupure voulue"],["envie","Moins envie"],["grossesse","Grossesse"]],"habitPlus":[["seances","Plus de séances"],["longues","Des séances plus longues"],["intensite","Plus d’intensité"],["nouveau","Un nouveau sport ou terrain"]],"lieux":[["salle","En salle"],["maison","À la maison"]],"dureesEng":{"salle":[[30,"30 min"],[45,"45 min"],[60,"1 h"],[90,"1 h 30"],[120,"2 h"]],"maison":[[10,"10 min"],[20,"20 min"],[30,"30 min"],[45,"45 min"],[60,"1 h"]]},"progr":[["jamais","Non"],["encours","Oui, en ce moment"],["fini","Oui, jusqu’au bout"],["arrete","Oui, puis j’ai arrêté"]],"progrStop":[["temps","Le temps"],["ennui","L’ennui"],["douleur","La douleur"],["resultat","Pas de résultat"],["faire","Pas sûr de bien faire","Pas sûre de bien faire"]],"materiel":[["barre","Barre et disques"],["halteres","Haltères ou kettlebells"],["elastiques","Élastiques"],["banc","Banc"],["traction","Barre de traction"],["box","Box ou marche haute"],["batons","Bâtons"],["tapis","Tapis de course"],["velo","Vélo ou home-trainer"],["cotes","Côtes ou escaliers proches"],["piste","Piste d’athlétisme"]],"materielMaison":["barre","halteres","elastiques","banc","traction","box"],"materielDehors":["tapis","velo","cotes","piste"],"zones":[["tete","Tête"],["cou","Cou"],["hautdos","Haut du dos"],["basdos","Bas du dos"],["thorax","Poitrine ou côtes"],["ventre","Ventre"],["epaule","Épaule"],["bras","Bras"],["coude","Coude"],["avbras","Avant-bras"],["poignet","Poignet ou main"],["hanche","Hanche ou aine"],["cuisse","Cuisse"],["genou","Genou"],["jambe","Jambe ou mollet"],["cheville","Cheville"],["pied","Pied"]],"sansCote":["tete","cou","hautdos","basdos","ventre"],"zonesOs":["hanche","cuisse","jambe","cheville","pied"],"face":[["dev","Devant"],["der","Derrière"],["int","Intérieur"]],"coteBlessure":[["G","Gauche"],["D","Droit"],["2","Les deux"]],"quandMal":[["debut","Au début, puis ça passe"],["pendant","De plus en plus pendant l’effort"],["apres","Après, ou le lendemain"],["nuit","Même au repos ou la nuit"]],"essais":[["repos","Du repos"],["kine","De la kiné"],["osteo","De l’ostéo"],["medoc","Des médicaments"],["infiltration","Une infiltration"],["semelles","Des semelles ou une attelle"],["rien","Rien"]],"reflexe":[["continue","Je continue"],["leve","Je lève le pied"],["arrete","J’arrête tout"],["jamais","Ça ne m’arrive pas"]],"deja":[["lig","Un ligament rompu"],["lux","Une épaule ou une rotule déboîtée"],["os","Un os cassé"],["ff","Une fracture de fatigue"],["dech","Une déchirure musculaire"],["ent","Des entorses à répétition"],["comm","Une commotion (choc à la tête, puis vertiges, maux de tête ou trou de mémoire)"],["op","Une opération"],["rien","Rien de tout ça"]],"opere":[["non","Non"],["oui","Oui, il y a plus d’un an"],["recent","Oui, il y a moins d’un an"]],"operable":["lig","lux","os"],"chute":[["non","Non"],["une","Une fois"],["plusieurs","Plusieurs fois"]],"grossesse":[["non","Non"],["enceinte","Enceinte"],["accouche","Accouché"]],"reeduc":[["faite","Faite"],["cours","En cours"],["pas","Pas encore"]],"typeCourse":[["route","Route"],["trail","Trail"],["piste","Piste"]],"distances":{"route":[["5","5 km"],["10","10 km"],["21.1","Semi"],["42.2","Marathon"],["x","Autre"]],"piste":[["3","3 000 m"],["5","5 000 m"],["10","10 000 m"],["x","Autre"]]},"causes":[["blessure","Blessure ou douleur"],["estomac","Estomac, nausées"],["jambes","Jambes"],["barriere","Barrière horaire"],["temps","Chaud ou froid"],["autre","Autre"]],"qualites":[["vite","Courir plus vite"],["tenir","Tenir plus longtemps"],["montees","Les montées"],["descentes","Les descentes"],["jours","Tenir plusieurs jours"],["equilibre","L’équilibre"],["sauter","Sauter plus haut"],["fort","Être plus fort"],["muscle","Prendre du muscle"],["souple","Être plus souple"],["forme","Retrouver la forme"],["mal","Avoir moins mal"],["blesser","Me blesser moins"],["reprendre","Reprendre après un arrêt"]],"qualitesPour":{"rando":["montees","descentes","jours","equilibre","fort","souple","mal","reprendre"],"trail":["vite","tenir","montees","descentes","fort","souple","blesser","reprendre"],"course":["vite","tenir","fort","souple","blesser","reprendre"],"equipe":["vite","sauter","fort","muscle","tenir","souple","blesser","reprendre"],"aucun":["forme","fort","tenir","souple","mal"],"autre":["fort","muscle","tenir","souple","blesser","reprendre"]},"qualitesDes60":["equilibre"],"suivi":[["coach","Mon club ou un coach"],["appli","Une appli"],["cabinet","Un kiné du cabinet"],["kine","Un kiné"],["medecin","Un médecin"],["personne","Personne"]],"suiviLien":["coach","appli","kine","medecin","personne"],"suiviArrivee":{"codes":["coach","appli","cabinet","kine","medecin","personne"],"kine":"Un autre kiné"},"suiviFemme":{"medecin":"Un médecin ou une sage-femme"},"travail":[["assis","Assis"],["debout","Debout, en mouvement"],["efforts","Avec des efforts ou du port de charges"],["route","Sur la route"],["nuit","En horaires décalés ou de nuit"],["aucun","Je ne travaille pas"]],"priorites":[["A","principal"],["B","important"],["C","préparation"]]};
/* FIN DES LISTES */
/* ---------- petits outils ---------- */
var J = [['lundi', 'Lundi', 'L'], ['mardi', 'Mardi', 'M'], ['mercredi', 'Mercredi', 'M'], ['jeudi', 'Jeudi', 'J'], ['vendredi', 'Vendredi', 'V'], ['samedi', 'Samedi', 'S'], ['dimanche', 'Dimanche', 'D']];
var MOISN = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
var EQ = /foot|basket|hand|rugby|hockey|volley|water/i, RA = /rando|trek/i, DOUX = /rando|trek|march|aqua|yoga|pilates|fitness/i, ENDU = /rando|trek|v[ée]lo|cycl|natation|ski|aviron/i, MAIN = new RegExp(T.main.pour, 'i'), TRI = new RegExp(T.triathlon.pour, 'i');
var NO = [['non', 'Non'], ['oui', 'Oui']], AUCUN = T.aucun[0], AVANT = 'avant';
var C = null;   /* ce que la page donne : etat(), lien(), V, app, sauver(), rendre(), auj(), reduit */
var U = {id: ''}, dernier = 0;   /* U : ce qui n'est qu'à l'écran (le jour ouvert, la carte ouverte, « Autre sport… », le message d'oubli) */
function neuf() { return {sports: [], princ: '', poste: {}, niveau: '', paye: '', ans: {}, buts: {}, cote: {}, dernier: {sport: '', ans: ''}, arretQuoi: [], marche: '',
  km: '', dplus: '', longue: {km: '', h: '', m: ''}, saison: '', matchs: '', tdj: '', entrEq: '', muscu: '', connait: '', charges: {}, evite: '', eviteQuoi: '',
  rando: {h: '', km: '', dplus: '', sac: ''}, projet: {nom: '', per: '', jours: '', dplus: '', sac: ''}, repr: {eq: '', match: '', sans: '', per: ''}, ech: '', echs: [], tab: {}, deux: {}, du: {}, semRien: '', semAutre: '', pareil: '', semQuoi: '', habit: '', habitQuoi: [], salle: '', eng: {salle: [], maison: []}, engDu: {}, progr: '', progrQuoi: [], mat: [], matAjout: '', matAutre: '', question: '',
  bless: '', blesses: [], reflexe: '', deja: [], dejaQuoi: {}, opere: {}, opRecente: '', commRecente: '', ains: '', grandi: '', chute: '', coeur1: '', coeur2: '', trait: '', traitQuoi: '', gross: '', accMois: '', reeduc: '', tps: '', courses: [],
  quali: [], objectif: '', suiviPar: [], travail: [], autre: '', accord: ''}; }
/* un questionnaire commencé avec la page d'avant : ses jours et ses durées passent dans le tableau ; il reprend au plus tard à « Votre objectif », qui a changé */
function ancienne(q) { var s = q.S, v = s.sem || {}, L = (s.sports || []).filter(function (x) { return x !== AUCUN; }), P = L.length === 1 ? L[0] : a(L, s.princ) ? s.princ : '', co = L.filter(function (x) { return x === 'route' || x === 'trail'; }), c0 = a(co, P) ? P : co[0]; s.tab = {}; s.du = {};
  J.forEach(function (j) { var d = v[j[0]]; if (!d) return; (Array.isArray(d.a) ? d.a : []).forEach(function (x) { var id = a(co, x) ? c0 === P ? c0 + ':' + ((d.g || {})[x] || 'facile') : c0 : x, n = num((d.d || {})[x]); if (!a(s.tab[id], j[0])) (s.tab[id] = s.tab[id] || []).push(j[0]); if (n > (num(s.du[id]) || 0)) s.du[id] = String(n); if (x === 'autre' && !s.semAutre) s.semAutre = d.autre || ''; }); });
  if (s.semChange) s.pareil = 'non'; ['sem', 'heures', 'semChange', 'voulu', 'sjours', 'sportAuj'].forEach(function (k) { delete s[k]; }); if (q.k !== 'sport' && q.k !== 'entr') q.k = 'ech'; }
/* 3.7-test5, AT-17 : un second questionnaire du même dossier, sur le même téléphone, repart des réponses d'avant ; rien n'est ajouté au lien. Se reposent toujours : la santé, l'accord, la gêne d'aujourd'hui, la question ; une échéance passée s'en va */
function reprise(q) { var p = C.passe ? C.passe() : null, s; if (!p || !p.S || !p.S.tab || !p.S.repr || !p.S.eng) return; try { s = JSON.parse(JSON.stringify(p.S)); } catch (e) { return; } var n = neuf(); Object.keys(n).forEach(function (k) { if (s[k] == null) s[k] = n[k]; });
  ['coeur1', 'coeur2', 'trait', 'gross', 'accMois', 'reeduc', 'ains', 'grandi', 'chute', 'opRecente', 'commRecente', 'alg', 'accord', 'question'].forEach(function (k) { s[k] = ''; }); (s.blesses || []).forEach(function (x) { x.gene = ''; });
  s.echs = (s.echs || []).filter(function (x) { return x && (!x.date || x.date >= C.auj()); }); if (!s.echs.length) s.ech = ''; q.S = s; q.av = p.le; }
/* l'état vit dans ETAT.qa, relu à chaque geste : sauver() peut remplacer ETAT (un autre onglet a écrit) */
function Q() { var e = C.etat(), q = e.qa; if (!q || typeof q !== 'object' || Array.isArray(q)) { q = e.qa = {S: neuf(), T: {}, k: 'sport'}; if (C.lien().e) q.e = C.lien().e; reprise(q); }
  if (!q.S || typeof q.S !== 'object') q.S = {}; if (!q.T || typeof q.T !== 'object') q.T = {}; if (!q.k) q.k = 'sport';
  if (!q.S.tab) ancienne(q); if (!q.S.repr || !q.S.eng) { var n = neuf(); Object.keys(n).forEach(function (k) { if (q.S[k] == null) q.S[k] = n[k]; }); }
  if (U.id !== C.lien().id) { U = {id: C.lien().id, manque: '', ajout: false, ouv: {}, vus: {}, k: ''}; dernier = Date.now(); } return q; }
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
function estTri(c) { return TRI.test(nom(c)); }
function soixante() { return qa().so === 1; }
function trail() { return a(S().sports, 'trail'); }
function coureur() { return trail() || a(S().sports, 'route') || vrais().some(estTri); }
function endurance() { return coureur() || un1(ENDU); }
function charges() { return un1(/fauteuil|handi/i) ? T.charges.filter(function (x) { return a(T.chargesFauteuil, x[0]); }) : T.charges; }
function coteDe(c) { return T.cote[c] ? [T.cote[c][1], T.gd] : MAIN.test(nom(c)) ? [T.main.titre, T.main.gd] : null; }
function equipe() { return un1(EQ); }
function rando() { return un1(RA); }
function horsSaison() { return equipe() && S().saison === 'entre'; }
function saisonFinie() { return equipe() && !!S().saison && S().saison !== 'cours'; }
function princ() { var L = vrais(); return L.length === 1 ? L[0] : a(L, S().princ) ? S().princ : ''; }
function muscle() { return a(S().sports, 'muscu') || !aucun() && (!!S().muscu && S().muscu !== 'jamais'); }
function qualites() { var P = princ(), n = nom(P), L = T.qualitesPour[aucun() ? 'aucun' : RA.test(n) ? 'rando' : P === 'trail' ? 'trail' : P === 'route' ? 'course' : EQ.test(n) ? 'equipe' : 'autre']; return soixante() ? L.concat(T.qualitesDes60.filter(function (k) { return !a(L, k); })) : L; }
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
function l(t, s) { return '<p class="l">' + esc(t).replace(/([A-Za-zÀ-ÿ]+-(?:vous|elles)(?:\u00a0\?)?)/g, '<span class="nw">$1</span>') + (s ? '&ensp;<small>' + esc(s) + '</small>' : '') + '</p>'; }
function b(id, h) { return '<div class="b" data-b="' + att(id) + '">' + h + '</div>'; }
function chiffre(p, n, u, cl, max, ph) { return '<input class="f c ' + (cl || '') + '" type="text" inputmode="' + (/km|charge/.test(p) ? 'decimal' : 'numeric') + '" maxlength="' + (max || 5) + '" autocomplete="off" placeholder="' + (ph || '') + '" data-t="nombre" data-p="' + att(p) + '" value="' + att(lis(p)) + '" aria-label="' + att(n) + '">' + (u == null ? '' : '<em>' + u + '</em>'); }
function pas(p, n) { return '<div class="n"><span class="nl">' + esc(n) + '</span><span class="nd"><button type="button" class="pas" data-ath="pas" data-d="-1" data-p="' + att(p) + '" aria-label="Un an de moins">−</button>' + chiffre(p, n, null, 's', 2) + '<button type="button" class="pas" data-ath="pas" data-d="1" data-p="' + att(p) + '" aria-label="Un an de plus">+</button><em>ans</em></span></div>'; }
function texte(p, n, ph, lg) { return '<input class="f" type="text" maxlength="' + (lg || 120) + '" autocomplete="off" data-t="texte" data-p="' + att(p) + '" value="' + att(lis(p)) + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(n) + '">'; }
function long(p, n, ph) { return '<textarea class="f" rows="2" maxlength="300" autocomplete="off" data-t="texte" data-p="' + att(p) + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(n) + '">' + att(lis(p)) + '</textarea>'; }
function mois(p, n, plus) { var v = lis(p), L = MOIS(); if (v && v !== AVANT && !mot(L, v)) L.push([v, moisDit(v)]);
  return '<select class="f" autocomplete="off" data-t="mois" data-p="' + att(p) + '" aria-label="' + esc(n) + '"><option value="">Choisir le mois</option>' + L.map(function (m) { return '<option value="' + m[0] + '"' + (v === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + (plus ? '<option value="' + AVANT + '"' + (v === AVANT ? ' selected' : '') + '>Il y a plus d’un an</option>' : '') + '</select>'; }
function jourExact(p, n) { return '<input class="f" type="date" autocomplete="off" data-t="date" data-p="' + att(p) + '" value="' + att(lis(p)) + '" min="' + C.auj() + '" aria-label="' + esc(n) + '">'; }
function temps(p) { return carres('un', [carre('Temps', chiffre(p + '/h', 'Heures', 'h', 's', 2, '0') + chiffre(p + '/m', 'Minutes', 'min', 's', 2) + chiffre(p + '/s', 'Secondes', 's', 's', 2, '0'), 'tps')]); }
function lien(act, x, t) { return '<button type="button" class="lien" data-ath="' + act + '"' + x + '>' + t + '</button>'; }

/* 3.6.2-test4, lot Q3 : troisième tour. Un carré blanc = une réponse ; dedans, ses cases grises */
function carre(n, h, cl) { return '<div class="bo ' + (cl || '') + '"><span class="nl">' + esc(n) + '</span><span class="nd">' + h + '</span></div>'; }
function carres(cl, L) { return '<div class="bx ' + cl + '">' + L.filter(Boolean).join('') + '</div>'; }
function carreN(p, n, u, lab) { return carre(lab || n, chiffre(p, n, u || null)); }
var ESP = '<div class="esp"></div>';
/* le petit tableau à cocher : une ligne par activité, une colonne par jour ; puis une durée par ligne cochée */
function tete7() { return '<span></span>' + J.map(function (x) { return '<span aria-hidden="true">' + x[2] + '</span>'; }).join(''); }
/* 3.6.2, lot QC : deux séances le même jour, un second appui sur la case */
function deuxDe(id, k) { return a((S().deux || {})[id], k); }
function poseDeux(id, k, oui) { var s = S(), L; if (!s.deux) s.deux = {}; L = (s.deux[id] || []).filter(function (x) { return x !== k; }); s.deux[id] = oui ? L.concat([k]) : L; }
function ligne7(p, n, c) { var id = /^tab\//.test(p) ? morceaux(p)[1] : ''; return '<span class="nl ' + c + '"><i class="pa" aria-hidden="true"></i>' + esc(n) + '</span>' + J.map(function (j) { return '<div data-des data-max="0" data-excl=""><button type="button" class="o ' + c + '" data-ath="o" data-p="' + att(p) + '" data-v="' + j[0] + '" aria-pressed="' + a(lis(p), j[0]) + '"' + (id && deuxDe(id, j[0]) ? ' data-deux' : '') + ' aria-label="' + esc(n + ', ' + j[0] + (id && deuxDe(id, j[0]) ? ', deux fois' : '')) + '"></button></div>'; }).join(''); }
function durees(L, n) { return '<div class="td" role="group" aria-label="' + esc(n) + '">' + L.map(function (x) { var v = lis(x[0]); return '<span class="nl ' + x[3] + '"><i class="pa" aria-hidden="true"></i>' + esc(x[1]) + '</span><div class="sg ' + x[3] + '" style="--n:' + x[2].length + '">'
  + x[2].map(function (o) { return bouton(x[0], [o[0], T.dureesCourt[o[0]] || o[1]], v != null && v !== '' && String(v) === String(o[0]), ' aria-label="' + esc(x[1] + ' : ' + o[1]) + '"'); }).join('') + '</div>'; }).join('') + '</div>'; }
/* une distance et une durée qui ne vont pas ensemble (moins de 1,5 km/h ou plus de 25) : une ligne, jamais bloquante */
function douteDit(p) { var c = lis(p) || {}, km = p === 'longue' ? num(c.km) : kmDe(c), s = secT(p === 'longue' ? {h: c.h, m: c.m} : c.tps), v = km > 0 && s > 0 ? km / (s / 3600) : 0; return v && (v < 1.5 || v > 25) ? String(Math.round(km * 10) / 10).replace('.', ',') + ' km en ' + dureeDite(s) + ' : vérifiez la durée.' : ''; }
function doute(p) { return '<p class="doute" data-doute="' + p + '" role="status">' + esc(douteDit(p)) + '</p>'; }
function minDit(m) { return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + deuxCh(m % 60) : '') : m + ' min'; }
function lie(t) { return esc(t.replace(/(\d) (h|min|séance|jour)/g, '$1\u00a0$2').replace(/h (\d)/g, 'h\u00a0$1')); }

/* ---------- la semaine : une ligne par activité, le sport principal d'abord, son match dessous ; trois genres pour un coureur ; le triathlon sport par sport ---------- */
function rangs() { var P = princ(), t = T.triathlon.lignes, L = vrais().filter(function (x) { return x === P; }).concat(vrais().filter(function (x) { return x !== P; })), R = [], m = equipe() && !horsSaison(), tri = L.some(estTri), co;
  if (aucun()) return []; if (tri) L = t.concat(L.filter(function (x) { return !estTri(x) && !a(t, x); })); co = L.filter(function (x) { return x === 'route' || x === 'trail'; });
  L.forEach(function (x) { if (a(co, x)) { if (x !== co[0]) return; if (x === P) T.genres.forEach(function (g) { R.push({id: x + ':' + g[0], n: g[1], a: x, g: g[0]}); }); else R.push({id: x, n: 'Course à pied', a: x}); return; }
    R.push({id: x, n: nom(x), a: x}); if (m && EQ.test(nom(x)) && !R.some(function (y) { return y.id === 'match'; })) R.push({id: 'match', n: 'Match', a: 'match'}); });
  if (muscle() && !a(L, 'muscu')) R.push({id: 'muscu', n: 'Musculation', a: 'muscu'}); return R.concat([{id: 'autre', n: 'Autre', a: 'autre'}]); }
function joursDe(x) { var v = S().tab[x.id] || []; return J.map(function (j) { return j[0]; }).filter(function (k) { return a(v, k); }); }
function nbDe(x) { return joursDe(x).reduce(function (n, k) { return n + (deuxDe(x.id, k) ? 2 : 1); }, 0); }
function coches() { return rangs().filter(function (x) { return joursDe(x).length; }); }
/* une activité garde sa couleur partout. Le rouge ne dit que ce qui est dur : le match, le fractionné */
function teinte(x) { if (x.a === 'muscu') return 'c4'; if (x.a === 'autre') return 'c6'; if (x.a === 'match' || x.g === 'fractionne') return 'c2'; if (x.g === 'longue') return 'c3'; if (x.g) return 'c1';
  var R = rangs(), ids = R.filter(function (y) { return !y.g && !a(['muscu', 'autre', 'match'], y.a); }).map(function (y) { return y.id; }), i = ids.indexOf(x.id); return (R.some(function (y) { return y.g; }) ? ['c5', 'c7'] : ['c1', 'c3', 'c5', 'c7'])[i] || 'c6'; }
function duDe(x) { return num(S().du[x.id]) || 0; }
function parJour(k) { return coches().filter(function (x) { return a(joursDe(x), k); }); }
/* une brique, un point par séance */
function briques(k) { return parJour(k).reduce(function (L, x) { return L.concat(deuxDe(x.id, k) ? [x, x] : [x]); }, []); }
function joursSem() { return J.filter(function (j) { return parJour(j[0]).length; }).length; }
function rienSem() { return !!S().semRien && !joursSem(); }
function minSem() { var L = coches(); return L.length && L.every(duDe) ? L.reduce(function (n, x) { return n + nbDe(x) * duDe(x); }, 0) : 0; }
/* le dessin de la semaine : une colonne par jour, une brique par séance, sa hauteur = sa durée */
function dessin() { var D = J.map(function (j) { return briques(j[0]).map(function (x) { return [teinte(x), duDe(x)]; }); }), haut = Math.max.apply(null, [90].concat(D.map(function (L) { return L.reduce(function (n, x) { return n + (x[1] || 30); }, 0); })));
  return '<div class="ds" role="img" aria-label="' + esc('Votre semaine : ' + J.filter(function (_, i) { return D[i].length; }).map(function (j) { return j[0]; }).join(', ')) + '"><span></span>' + D.map(function (L, i) { return '<div><div class="dc">' + L.slice().reverse().map(function (x) { return '<i class="' + x[0] + (x[1] ? '' : ' nd0') + '" style="height:' + Math.max(5, Math.round((x[1] || 30) / haut * 62)) + 'px"></i>'; }).join('') + '</div><small>' + J[i][2] + '</small></div>'; }).join('') + '</div>'; }
function causes() { return T.habitMoins.filter(function (x) { return x[0] !== 'grossesse' || femme(); }); }
function listeHabit() { return rienSem() || (joursSem() && S().habit === 'moins') ? causes() : joursSem() && S().habit === 'plus' ? T.habitPlus : []; }
function pareil() { return b('pareil', l('Vos semaines se ressemblent-elles ?') + un('pareil', NO, 'g2', 'Vos semaines se ressemblent-elles ?') + (S().pareil === 'non' ? '<div class="aj">' + texte('semQuoi', 'Ce qui change', 'Ce qui change, ex. de nuit une semaine sur deux') + '</div>' : '')); }
function pSem() { var s = S(), L = coches(), n = joursSem(), m = minSem(), h, C0 = listeHabit(), T0 = 'Quels jours faites-vous du sport ?', D0 = 'Combien de temps à chaque fois ?';
  h = b('tab', l(T0, 'deux séances le même jour : touchez deux fois') + '<div class="ta" role="group" aria-label="' + esc(T0) + '">' + tete7() + rangs().map(function (x) { return ligne7('tab/' + enc(x.id), x.n, teinte(x)); }).join('') + '</div>'
    + (n ? '' : lien('rien', ' aria-pressed="' + !!s.semRien + '"', s.semRien ? 'Pas de sport en ce moment\u00a0: c’est noté' : 'Pas de sport en ce moment'))
    + (joursDe({id: 'autre'}).length ? '<div class="aj">' + texte('semAutre', 'Autre : quoi ?', 'Autre : quoi ?', 40) + '</div>' : ''));
  if (L.length) h += b('du', l(D0) + durees(L.map(function (x) { return ['du/' + enc(x.id), x.n, T.durees, teinte(x)]; }), D0) + dessin()
    + '<p class="tot">' + lie(n + ' jour' + (n > 1 ? 's' : '') + ' de sport' + (m ? ', ' + (L.some(function (x) { return duDe(x) === 180; }) ? 'au moins ' : '') + minDit(m) + ' par semaine' : '')) + '</p>') + b('habit', l('Et d’habitude ? En ce moment, c’est…') + un('habit', T.habit, 'li', 'Par rapport à d’habitude'));
  if (C0.length) h += b('habitQuoi', l(rienSem() ? 'Ce qui vous a ' + acc('arrêté', 'arrêtée') : s.habit === 'plus' ? 'Ce qui a augmenté' : 'À cause de quoi ?', 'plusieurs possibles') + des('habitQuoi', C0, {nom: 'Ce qui a changé'}));
  return h + pareil(); }

/* ---------- le programme : il propose, l'athlète dit quand il est disponible ---------- */
function lieux() { return T.lieux.filter(function (x) { return x[0] === 'maison' || S().salle === 'oui'; }); }
function engDe(k) { var v = S().eng[k] || []; return J.map(function (j) { return j[0]; }).filter(function (j) { return a(v, j); }); }
function aLaMaison() { return S().salle === 'non' || (!!S().salle && engDe('maison').length > 0); }
/* il s'entraîne déjà seul : pas de question sur un programme passé */
function habitue() { return !aucun() && (a(S().sports, 'muscu') ? num(S().ans.muscu) !== 0 : S().muscu === 'plus1'); }
function pLieu() { var s = S(), sport = J.map(function (j) { return briques(j[0]).filter(function (x) { return x.a !== 'muscu'; }).map(teinte); }), Q0 = 'Quels jours seriez-vous disponible ?', D0 = 'Combien de temps à chaque fois ?', L, n, m;
  var h = (tx(s.objectif) ? '<p class="intro">' + esc('Votre objectif : ' + tx(s.objectif, 300)) + '</p>' : '') + b('salle', l('Avez-vous accès à une salle de musculation ?') + un('salle', NO, 'g2', 'Salle de musculation'));
  if (!habitue()) h += b('progr', l('Avez-vous déjà suivi un programme d’exercices ?') + un('progr', T.progr, 'g2', 'Programme d’exercices')) + (s.progr === 'arrete' ? b('progrQuoi', l('Ce qui vous a fait arrêter', 'plusieurs possibles') + des('progrQuoi', T.progrStop.map(function (x) { return [x[0], acc(x[1], x[2] || x[1])]; }), {nom: 'Ce qui vous a fait arrêter'})) : '');
  if (s.salle) { L = lieux().filter(function (x) { return engDe(x[0]).length; }); n = L.reduce(function (z, x) { return z + engDe(x[0]).length; }, 0); m = L.every(function (x) { return num(s.engDu[x[0]]); }) ? L.reduce(function (z, x) { return z + engDe(x[0]).length * num(s.engDu[x[0]]); }, 0) : 0;
    h += b('eng', '<p class="dit">Je peux vous préparer un programme d’exercices pour vous aider à atteindre votre objectif.</p>' + l(Q0, muscle() && joursDe({id: 'muscu'}).length ? 'vos jours de musculation sont cochés' : '')
      + '<div class="ta" role="group" aria-label="' + esc(Q0) + '">' + tete7() + (sport.some(function (x) { return x.length; }) ? '<span class="nl deja">Votre sport</span>' + sport.map(function (x) { return '<span class="pt" aria-hidden="true">' + x.map(function (c) { return '<i class="' + c + '"></i>'; }).join('') + '</span>'; }).join('') : '')
      + lieux().map(function (x) { return ligne7('eng/' + x[0], x[1], x[0] === 'salle' ? 'c4' : 'c4m'); }).join('') + '</div>')
      + (L.length ? b('engDu', l(D0) + durees(L.map(function (x) { return ['engDu/' + x[0], x[1], T.dureesEng[x[0]], x[0] === 'salle' ? 'c4' : 'c4m']; }), D0) + '<p class="tot">' + lie(n + ' séance' + (n > 1 ? 's' : '') + (m ? ', ' + minDit(m) : '') + ' par semaine') + '</p>') : ''); }
  return h + (aucun() ? pareil() : ''); }

/* ---------- les dix parties ---------- */
var TRI0 = ['=Triathlon', 'Triathlon'];   /* 3.6.2, lot QC : proposé, et rendu comme un sport tapé */
function pSport() { var s = S(), L = vrais(), P = princ(), h = '', libres = L.filter(function (x) { return x.charAt(0) === '='; }).map(function (x) { return [x, nom(x)]; });
  h += b('sports', l('Vos sports', 'et celui que vous préparez') + des('sports', T.sports.slice(0, -1).concat([TRI0], T.sports.slice(-1), libres.filter(function (x) { return x[0] !== TRI0[0]; })), {nom: 'Vos sports', excl: AUCUN, max: 8, fin: (L.length < 8 ? '<button type="button" class="o" data-ath="autre-sport" aria-expanded="' + !!U.ajout + '">Autre sport…</button>' : '') + bouton('sports', T.aucun, aucun())})
    + (U.ajout ? '<div class="aj"><input class="f" id="ath-sport" type="text" maxlength="40" autocomplete="off" placeholder="Lequel ?" aria-label="Autre sport"><button type="button" class="o" data-ath="sport-ajouter">Ajouter</button></div>' : ''));
  if (aucun()) return h + '<div class="k" data-b="carte-aucun">' + b('dernier', l('Le dernier sport que vous avez aimé', 'facultatif') + texte('dernier/sport', 'Le dernier sport que vous avez aimé')) + b('depuis', pas('dernier/ans', acc('Arrêté depuis', 'Arrêtée depuis')))
    + b('arretQuoi', l('Ce qui vous avait fait arrêter', 'plusieurs possibles') + des('arretQuoi', T.arretSport, {nom: 'Ce qui vous avait fait arrêter'}))
    + b('marche', l('Marchez-vous 30 minutes d’affilée, au moins trois fois par semaine ?') + un('marche', NO, 'g2', 'Marche')) + '</div>';
  if (L.length > 1) h += b('princ', l('Votre sport principal') + un('princ', L.map(function (x) { return [x, nom(x)]; }), 'ch', 'Votre sport principal'));
  if (P) { var po = T.poste[P], co = coteDe(P), n = nom(P), simple = RA.test(n);
    h += '<div class="k" data-b="carte-' + att(P) + '"><p class="kt">' + esc(n) + (L.length > 1 ? ' <small>sport principal</small>' : '') + '</p>'
      + (DOUX.test(n) ? '' : b('poste', po ? l(po[0]) + un('poste/' + enc(P), po[1], 'ch', po[0]) : l('Votre poste ou votre spécialité', 'facultatif') + texte('poste/' + enc(P), 'Votre poste ou votre spécialité')))
      + (co ? b('cote', l(co[0]) + un('cote/' + enc(P), co[1], 'g2', co[0])) : '')
      + (simple ? '' : b('niveau', l('Niveau') + un('niveau', T.niveau, 'g2', 'Niveau')) + (s.niveau === 'national' || s.niveau === 'haut' ? b('paye', l('Êtes-vous ' + acc('payé', 'payée') + ' pour votre sport, ou ' + acc('inscrit', 'inscrite') + ' sur une liste de haut niveau ?') + un('paye', NO, 'g2', 'Sportif payé ou de haut niveau')) : ''))
      + b('ans-' + P, pas('ans/' + enc(P), 'Années de pratique')) + '</div>';
    L.filter(function (x) { return x !== P; }).forEach(function (x) { h += '<div class="k" data-b="carte-' + att(x) + '"><p class="kt">' + esc(nom(x)) + '</p>' + b('ans-' + x, pas('ans/' + enc(x), 'Années de pratique'))
      + b('but-' + x, l('Dans quel but ?', 'plusieurs possibles') + des('buts/' + enc(x), T.buts, {nom: 'Dans quel but ? ' + nom(x)})) + '</div>'; }); }
  return h; }
function pEntr() { var s = S(), h = '', f = saisonFinie(), tr = trail();
  if (coureur()) h += b('km', l('Par semaine, en moyenne, ce dernier mois') + carres(tr ? '' : 'un', [carreN('km', 'Course à pied', 'km', tr ? 'Distance' : 'Course à pied'), tr ? carreN('dplus', 'Dénivelé positif', 'm') : '']))
    + b('longue', l('Votre plus longue sortie en courant, ce dernier mois') + carres('dd', [carre('Distance', chiffre('longue/km', 'Distance', 'km')), carre('Durée', chiffre('longue/h', 'Heures', 'h', 's', 2, '0') + chiffre('longue/m', 'Minutes', 'min', 's', 2))]) + doute('longue'));
  if (equipe()) { h += b('saison', l('Votre saison en équipe') + un('saison', T.saison, 'ch', 'Votre saison en équipe'));
    if (s.saison) h += b('matchs', (f ? l('La saison dernière') : ESP) + carres('', [carreN('matchs', 'Matchs par mois'), carreN('tdj', 'Temps de jeu par match', 'min'), f ? carreN('entrEq', 'Entraînements en équipe par semaine', '', 'Entraînements par semaine') : ''])); }
  if (rando()) h += b('rando', l('Votre plus longue randonnée de l’année') + carres('', [carreN('rando/h', 'Durée', 'h'), carreN('rando/km', 'Distance', 'km'), carreN('rando/dplus', 'Dénivelé positif', 'm'), carreN('rando/sac', 'Poids du sac', 'kg')]));
  if (!a(s.sports, 'muscu')) h += b('muscu', l('Faites-vous de la musculation (salle, charges) ?') + un('muscu', T.muscu, 'li', 'Musculation'));
  if (muscle()) { h += b('connait', l('Connaissez-vous vos charges (' + charges().map(function (x) { return x[1].toLowerCase(); }).join(', ') + ') ?') + un('connait', NO, 'g2', 'Vos charges'));
    if (s.connait === 'oui') h += b('charges', l('Votre série la plus lourde, ces derniers temps') + carres('un', charges().map(function (x) { return carre(x[1], chiffre('charges/' + x[0] + 'kg', x[1] + ', charge en kilos', 'kg', 's') + chiffre('charges/' + x[0] + 'r', x[1] + ', répétitions', 'fois', 's', 2)); })));
    h += b('evite', l('Un exercice qui vous fait mal, ou que vous évitez ?') + un('evite', NO, 'g2', 'Exercice évité'));
    if (s.evite === 'oui') h += b('evite-quoi', '<div class="aj">' + texte('eviteQuoi', 'Lequel ?', 'Lequel ?') + '</div>'); }
  return h; }
function pEch() { var s = S(), R = RA.test(nom(princ())), av = R || rando() || saisonFinie(), ql = qualites(), h; if (s.quali.some(function (x) { return !a(ql, x); })) s.quali = s.quali.filter(function (x) { return a(ql, x); });
  h = b('quali', l('Ce que vous voulez améliorer', 'deux au plus') + des('quali', ql.map(function (c) { return [c, mot(T.qualites, c)]; }), {max: 2, nom: 'Ce que vous voulez améliorer'})) + b('objectif', l('Votre objectif, en une phrase', 'facultatif') + long('objectif', 'Votre objectif'));
  if (rando()) h += b('projet', l('Votre projet de randonnée') + texte('projet/nom', 'Itinéraire ou projet', 'Itinéraire ou projet') + ESP + texte('projet/per', 'Date ou période', 'Date ou période') + ESP + carres('', [carreN('projet/jours', 'Nombre de jours', 'jours', 'Durée'), carreN('projet/dplus', 'Dénivelé par jour', 'm'), carreN('projet/sac', 'Poids du sac prévu', 'kg')]));
  if (saisonFinie()) h += b('repr', l(horsSaison() ? 'Votre reprise' : 'Votre premier match') + (s.repr.sans ? texte('repr/per', 'Période', 'ex. équipe mi-août, premier match mi-septembre') : (horsSaison() ? '<p class="sl">Avec l’équipe</p>' + jourExact('repr/eq', 'Reprise avec l’équipe') + '<p class="sl">Premier match</p>' : '') + jourExact('repr/match', 'Premier match'))
    + lien('repr-sans', ' aria-pressed="' + !!s.repr.sans + '"', s.repr.sans ? 'Je connais les dates' : 'Dates pas encore fixées'));
  if (R) return h;
  h += b('ech', l(av ? 'Une autre date à préparer ?' : 'Une date à préparer ?', coureur() ? 'course, voyage' : 'compétition, voyage, concours') + un('ech', NO, 'g2', 'Une date à préparer'));
  if (s.ech !== 'oui') return h; var quoi = coureur() && equipe() ? ['Quoi ?', 'une course : avec sa distance'] : coureur() ? ['Course', trail() ? 'avec sa distance et son dénivelé' : 'avec sa distance'] : ['Ce que vous préparez', ''];
  s.echs.forEach(function (x, i) { var p = 'echs/' + i; if (!ouverte('echs', i)) { h += pliee('echs', i, x.nom || 'Date ' + (i + 1), [x.sans === 'oui' ? x.per : x.date ? dateDite(x.date) : '', x.prio].filter(Boolean).join(' · ') || 'à compléter'); return; }
    h += '<div class="k" data-b="ech-' + i + '">' + b('ech-' + i + '-q', (s.echs.length > 1 ? tete('echs', i, 'Date ' + (i + 1)) : '') + l(quoi[0], quoi[1]) + texte(p + '/nom', quoi[0], coureur() ? '' : 'ex. tournoi, concours')
      + (x.sans === 'oui' ? l('Période') + texte(p + '/per', 'Période', 'ex. mi-mai') : l('Date') + jourExact(p + '/date', 'Date'))
      + lien('sans-date', ' data-i="' + i + '"', x.sans === 'oui' ? 'Je connais la date' : 'Date pas encore fixée')
      + (s.echs.length > 1 || saisonFinie() ? l('Priorité') + un(p + '/prio', T.priorites.map(function (q) { return [q[0], q[0], q[1]]; }), 'g3', 'Priorité') : '')) + '</div>'; });
  return h + (s.echs.length < 5 ? plusB('echs', 'Ajouter une date') : ''); }
function ouverte(L, i) { var n = S()[L].length, o = U.ouv[L]; return (o != null && o < n ? o : n - 1) === i; }
function plusB(L, t) { return '<button type="button" class="ath-plus" data-ath="plus" data-l="' + L + '">' + t + '</button>'; }
function pliee(L, i, g, d) { return '<div class="b" data-b="pli-' + L + '-' + i + '"><button type="button" class="y plus" data-ath="ouvrir" data-l="' + L + '" data-i="' + i + '" aria-expanded="false"><b>' + esc(g) + '</b><span>' + esc(d) + '</span></button></div>'; }
function tete(L, i, t) { return '<div class="kh"><b>' + esc(t) + '</b>' + lien('moins', ' data-l="' + L + '" data-i="' + i + '"', 'Retirer') + '</div>'; }
function dejaLib(k) { var m = mot(T.deja, k).replace(/ \(.*/, '').replace(/^(Une?|Des) /, '').replace('ou une ', 'ou '); return m.charAt(0).toUpperCase() + m.slice(1); }
/* ---------- 3.7, lot CQ : l'endroit se touche sur le corps (x.p : les codes du dessin de l'appli ; x.zone, x.face et x.cote s'en déduisent), ou se prend dans la liste.
   Seulement si l'appli qui a fait le lien le comprend (cq:1) : un lien d'avant garde sa liste et ses treize endroits ---------- */
var NEUVES = ['bras', 'avbras', 'thorax', 'ventre'];
function neuve() { return C.lien().cq === 1; }
function connu() { return neuve() && typeof CorpsQ !== 'undefined'; }
function corps() { return connu() && CorpsQ.pret(); }
function vient() { return connu() && CorpsQ.attend(); }
function zonesL() { return neuve() ? T.zones : T.zones.filter(function (z) { return !a(NEUVES, z[0]); }); }
function auCorps(x) { return corps() && !x.liste && !(x.zone && !plein(x.p)); }
function nomZ(x) { return connu() && plein(x.p) ? CorpsQ.nom(x.p) : mot(T.zones, x.zone); }
/* le titre de la blessure repliée ; de près, sans la ligne « Côté » (le dos, le ventre, la poitrine), le titre dit le côté */
function titreZ(x) { return connu() && plein(x.p) ? CorpsQ.dit(x) : ''; }
function sansG(x) { return a(T.sansCote, x.zone) || (plein(x.p) && auCorps(x) && CorpsQ.tronc(x.zone)); }
function lieu(x, i, p) { if (vient() && !x.liste && (!x.zone || plein(x.p))) return plein(x.p) ? '<div class="cq-t"><b>' + esc(nomZ(x)) + '</b></div><div class="cq-att" style="min-height:234px"></div>' : l('Touchez l’endroit') + '<div class="cq-att" style="min-height:420px"></div>';   /* le dessin arrive : sa place est gardée, aussi quand la page se rouvre */
  if (!auCorps(x)) return l('Où ?') + '<div class="p">' + un(p + '/zone', zonesL(), 'ch', 'Où ?') + '</div>' + (corps() ? '<p class="cq-a">' + lien('corps', ' data-i="' + i + '"', 'Montrer sur le corps') + '</p>' : '')
    + (x.zone === 'cuisse' ? '<div data-b="cui-' + i + '">' + l('Quel côté de la cuisse ?') + '<div class="p">' + un(p + '/face', T.face, 'g3', 'Quel côté de la cuisse ?') + '</div></div>' : '');
  var pr = plein(x.p) && !(U.cq && U.cq.i === i && U.cq.de === 'entier');
  return (pr ? '<div class="cq-t"><b>' + esc(sansG(x) ? titreZ(x) : nomZ(x)) + '</b>' + lien('corps-tout', ' data-i="' + i + '"', 'Changer') + '</div>' : l('Touchez l’endroit'))
    + '<div data-corps="' + i + '" style="min-height:' + (U.cq && U.cq.i === i && U.cq.h || 212) + 'px"></div>'
    + (pr ? '' : '<p class="cq-a">' + lien('liste', ' data-i="' + i + '"', 'Choisir dans une liste') + '</p>'); }
/* le corps reste le même élément d'un redessin à l'autre : il garde son image et son mouvement */
function poseCorps() { var e = C.app.querySelector('[data-corps]'); if (!e || !corps()) { U.cq = null; return; } var i = +e.dataset.corps, x = S().blesses[i], pr = plein(x.p) && !(U.cq && U.cq.i === i && U.cq.de === 'entier');
  var st = {codes: codesP(x), deja: S().blesses.reduce(function (L, y, k) { return k === i ? L : L.concat(codesP(y)); }, []), de: pr ? 'pres' : 'entier'};
  if (U.cq && U.cq.i === i && U.cq.moi) { var bouge = U.cq.vu !== st.de || U.cq.c !== x.cote; e.parentNode.replaceChild(U.cq.moi.boite, e); st.y = U.cq.y; U.cq.moi.maj(st, bouge ? true : null); }
  else { U.cq = {i: i, de: '', y: null}; st.reduit = C.reduit; st.touche = function (k, pres, y) { toucheCorps(i, k, pres, y); }; U.cq.moi = CorpsQ.creer(e, st); }
  U.cq.vu = st.de; U.cq.c = x.cote; U.cq.h = U.cq.moi.haut() + 22; }
function codesP(x) { return plein(x.p) ? CorpsQ.codes(x) : []; }
/* un appui sur le corps : l'endroit, puis ce que la liste aurait donné (la région, le côté, la face de la cuisse) */
function toucheCorps(i, k, pres, y) { top(); var x = S().blesses[i], z0 = x.zone; U.manque = ''; if (!pres) { U.cq.y = y; U.cq.de = 'pres'; }
  U.cq.neuf = CorpsQ.geste(x, k, pres, U.cq.neuf); var z = x.zone = CorpsQ.region(x.p[0]); if (a(T.sansCote, z)) x.cote = '';
  x.face = z !== 'cuisse' ? '' : {'face:cuisse_av': 'dev', 'face:cuisse_int': 'int', 'dos:cuisse': 'der'}[x.p[0].replace(/_(g|d)$/, '')] || ''; suivre(x, z0); noter(); rendre(); }
/* le corps entier se voit d'un coup : la page descend juste ce qu'il faut, ou remonte quand la blessure d'avant s'est repliée */
function voirCorps() { var e = C.app.querySelector('[data-corps],.cq-att'); if (!e) return; var r = e.getBoundingClientRect(), bas = window.innerHeight - 96, f = r.top + (U.cq && U.cq.h || r.height), d = Math.min(Math.max(f - bas, 0), r.top - 110); if (d) window.scrollBy({top: d, behavior: C.reduit ? 'auto' : 'smooth'}); }
/* les cases selon l'endroit (corpsq.js) ; « Autre… » ouvre le champ. Sans liste pour cet endroit, le champ seul, comme avant */
function casesZ(x, k) { return connu() ? CorpsQ[k](x.zone) : []; }
function autreP(i, k, on) { return '<button type="button" class="o" data-ath="autre-bl" data-i="' + i + '" data-k="' + k + '" aria-pressed="' + on + '">Autre…</button>'; }
function quoiP(x, i, p) { var L = casesZ(x, 'quoi'), n = 'Ce qui s’est passé', t = texte(p + '/quoi', n, L.length ? 'Ce qui s’est passé, ou le nom si vous l’avez' : 'ex. entorse, claquage, douleur peu à peu'), au = x.quoiA === 'oui' || (!!x.quoi && !a(L, x.quoi)); if (!L.length) return t;
  return '<div class="p"><div class="ch" role="group" aria-label="' + n + '">' + L.map(function (o) { return bouton(p + '/quoi', [o, o], !au && x.quoi === o); }).join('') + autreP(i, 'quoi', au) + '</div></div>' + (au ? '<div class="aj">' + t + '</div>' : ''); }
function empP(x, i, p) { var L = casesZ(x, 'emp').map(function (o) { return [o, o]; }), n = 'Ce que ça vous empêche de faire', t = texte(p + '/empeche', n, 'ex. descendre un escalier, servir au tennis'), au = x.empA === 'oui' || !!x.empeche; if (!L.length) return t;
  return '<div class="p">' + des(p + '/emp', L, {nom: n, fin: autreP(i, 'emp', au)}) + '</div>' + (au ? '<div class="aj">' + t + '</div>' : ''); }
function empDit(x) { var L = casesZ(x, 'emp').filter(function (o) { return a(x.emp, o); }).map(function (o, k) { return k ? o.charAt(0).toLowerCase() + o.slice(1) : o; }), y = tx(x.empeche); return tx(L.concat(y ? [y] : []).join(' ; '), 240); }
/* un endroit changé : la case de l'ancien s'en va, un mot tapé reste (les cases de « Ce que ça vous empêche de faire » se lisent selon l'endroit : empDit) */
function suivre(x, z0) { if (x.zone !== z0 && x.quoiA !== 'oui' && connu() && a(CorpsQ.quoi(z0), x.quoi) && !a(casesZ(x, 'quoi'), x.quoi)) x.quoi = ''; }
/* les gestes : le côté corrigé retourne le dessin, la liste vide l'endroit touché, une case choisie referme « Autre… » */
function apresChoix(p, v, z0) { var m = p.match(/^blesses\/(\d+)\/(cote|zone|quoi)$/), x = m && S().blesses[+m[1]]; if (!x) return; if (m[2] === 'zone') { x.p = []; suivre(x, z0); } else if (m[2] === 'quoi') x.quoiA = ''; else if (plein(x.p)) CorpsQ.tourner(x, v); }
function vider(i, liste) { var x = S().blesses[i], z0 = x.zone; x.liste = liste; x.p = []; x.zone = x.face = x.cote = ''; suivre(x, z0); U.cq = null; noter(); rendre(); }
function autreBl(e) { var i = e.dataset.i, x = S().blesses[+i], q = e.dataset.k === 'quoi', c = q ? 'quoiA' : 'empA', f = q ? 'quoi' : 'empeche', on = e.getAttribute('aria-pressed') === 'true'; x[c] = on ? '' : 'oui'; if (on || q) x[f] = ''; noter(); rendre(); var ch = champ('blesses/' + i + '/' + f); if (ch) ch.focus(); }
function pBless() { var s = S(), au = aucun(), h = b('bless', l('Une blessure ou une douleur ces 12 derniers mois' + (au ? ' ?' : ', même sans arrêt du sport ?')) + un('bless', NO, 'g2', 'Blessure ou douleur'));
  if (s.bless === 'oui') { s.blesses.forEach(function (x, i) { var p = 'blesses/' + i, z = nomZ(x), sans = sansG(x);
      if (!ouverte('blesses', i)) { h += pliee('blesses', i, titreZ(x) || (z ? z + (x.cote && !sans ? (x.cote === '2' ? ', des deux côtés' : ', ' + mot(T.gd, x.cote).toLowerCase()) : '') : 'Blessure ' + (i + 1)), [x.quoi, x.mois ? moisDit(x.mois) : ''].filter(Boolean).join(', ') || 'à compléter'); return; }
      h += '<div class="k" data-b="bl-' + i + '">' + b('bl-' + i + '-q', (s.blesses.length > 1 ? tete('blesses', i, 'Blessure ' + (i + 1)) : '') + lieu(x, i, p)
        + (x.zone ? '<div data-b="suite-' + i + '">' + (sans ? '' : l('Côté') + '<div class="p">' + un(p + '/cote', T.coteBlessure, 'g3', 'Côté') + '</div>')
          + l('Ce qui s’est passé') + quoiP(x, i, p) + l('Quand ?') + mois(p + '/mois', 'Quand ?', true)
          + (au ? '' : ESP + carres('un', [carreN(p + '/arret', 'Arrêt du sport (0 si aucun)', 'jours')])) + l('Ça vous gêne encore ?') + un(p + '/gene', NO, 'g2', 'Ça vous gêne encore ?') + '</div>' : ''))
        + (x.zone && x.gene === 'oui' ? b('bl-' + i + '-gene', l('Ce que ça vous empêche de faire', casesZ(x, 'emp').length ? 'plusieurs possibles' : 'facultatif') + empP(x, i, p) + l('Ça fait mal…', 'plusieurs possibles') + '<div class="p">' + des(p + '/quand', T.quandMal, {nom: 'Quand ça fait mal'}) + '</div>'
          + l('Vous avez déjà essayé…', 'plusieurs possibles') + '<div class="p">' + des(p + '/essais', T.essais, {excl: 'rien', nom: 'Déjà essayé'}) + '</div>') : '') + '</div>'; });
    if (s.blesses.length < 6) h += plusB('blesses', 'Ajouter une blessure ou une douleur'); }
  h += b('deja', l('Avez-vous déjà eu, même il y a longtemps…', 'plusieurs possibles') + des('deja', T.deja, {excl: 'rien', nom: 'Avez-vous déjà eu'}));
  var op = acc('Opéré ?', 'Opérée ?'), dejaOp = T.operable.some(function (k) { return aDeja(k) && s.opere[k] && s.opere[k] !== 'non'; });
  T.deja.forEach(function (x) { var k = x[0]; if (k === 'rien' || !aDeja(k)) return; h += b('deja-' + k, l(k === 'op' && dejaOp ? 'Une autre opération' : dejaLib(k)) + texte('dejaQuoi/' + k, x[1], k === 'comm' ? 'Combien, et en quelle année ?' : 'Où, et en quelle année ?')
    + (a(T.operable, k) ? l(op) + un('opere/' + k, T.opere, 'ch', op) : k === 'op' ? l('Ces 12 derniers mois ?') + un('opRecente', NO, 'g2', 'Ces 12 derniers mois ?') : k === 'comm' ? l('Ces 3 derniers mois ?') + un('commRecente', NO, 'g2', 'Commotion, ces 3 derniers mois ?') + (s.commRecente === 'oui' ? msg('Ni contact ni risque de chute sans l’accord d’un médecin.') : '') : '')); });
  if (!au) h += b('reflexe', l('Quand une douleur arrive pendant le sport…') + un('reflexe', T.reflexe, 'g2', 'Quand une douleur arrive pendant le sport'));
  return h; }
/* 3.7, lot 8 : l'arrivée par le lien des nouveaux clients : un client, pas un patient, et pas de rendez-vous */
function arr() { return !!(C && C.lien() && C.lien().arr); }
function msg(x) { return '<p class="msg" data-b="msg">' + x + (arr() ? ' Nous en reparlerons.</p>' : ' Nous en reparlerons au rendez-vous.</p>'); }
function MSG() { return msg('Parlez-en à votre médecin avant tout effort intense.'); }
function pSante() { var s = S(), q = function (k, t, x) { return '<div class="sa b" data-b="' + k + '"><p>' + esc(t) + '</p>' + un(k, NO, 'g2', t) + (x || '') + '</div>'; };
  return (mineur() ? '<p class="intro">Remplissez cette partie avec un de vos parents.</p>' : '') + mtCorps() + '<p class="intro" style="margin-top:20px">' + esc('Un « oui » ne vous empêche pas de venir : il m’aide à vous orienter, vers un soin ou vers votre médecin, avant de charger l’entraînement.') + '</p>'
    + q('coeur1', 'Un membre de votre famille est-il décédé subitement, avant 55 ans, d’une cause cardiaque ou inexpliquée ?', s.coeur1 === 'oui' ? MSG() : '')
    + q('coeur2', 'Avez-vous déjà eu, pendant un effort, une douleur dans la poitrine, des palpitations, un malaise ou un essoufflement anormal ?', s.coeur2 === 'oui' ? MSG() : '')
    + q('trait', 'Êtes-vous ' + acc('suivi', 'suivie') + ' pour une maladie, ou prenez-vous un traitement ?', s.trait === 'oui' ? mtTrait('<div class="aj" data-b="trait-quoi">' + texte('traitQuoi', 'Laquelle, ou lequel ?', 'ex. tension, asthme, ou le nom du médicament') + '</div>') : '') + mtAllergies(q)
    + (!aucun() || geneEncore() ? q('ains', 'Prenez-vous des anti-inflammatoires (ibuprofène…) avant ou pendant le sport ?') : '') + (mineur() ? q('grandi', 'Avez-vous beaucoup grandi ces six derniers mois ?') : '')
    + (soixante() ? '<div class="sa b" data-b="chute"><p>' + esc('Êtes-vous ' + acc('tombé', 'tombée') + ' ces 12 derniers mois ?') + '</p>' + un('chute', T.chute, 'g3', 'Chutes') + '</div>' : '')
    + (femme() ? '<div class="sa b" data-b="gross"><p>' + esc('Êtes-vous enceinte, ou avez-vous accouché ces 12 derniers mois ?') + '</p>' + un('gross', T.grossesse, 'g3', 'Grossesse') + (s.gross === 'accouche' ? '<div data-b="acc">' + l('Quand ?') + mois('accMois', 'Mois de l’accouchement') + l('La rééducation du périnée') + un('reeduc', T.reeduc, 'g3', 'La rééducation du périnée') + '</div>' : '') + '</div>' : ''); }
function plusCourse() { var c = S().courses; return c.filter(compte).length === 1 && !c.some(function (x) { return x.type === 'trail'; }) ? 'Ajouter une autre distance, pour vos allures' : 'Ajouter une course'; }
function pCourses() { var s = S(), h = b('tps', l('Avez-vous couru une course chronométrée, ces 12 derniers mois ?') + un('tps', NO, 'g2', 'Une course avec un temps')); if (s.tps !== 'oui') return h;
  s.courses.forEach(function (x, i) { var p = 'courses/' + i, tr = x.type === 'trail', D = T.distances[x.type] || [], km = kmDe(x);
    if (!ouverte('courses', i)) { h += pliee('courses', i, tr ? x.nom || 'Trail' : km ? (x.dist !== 'x' && mot(D, x.dist)) || String(km).replace('.', ',') + ' km' : 'Course ' + (i + 1), [secT(x.tps) ? dureeDite(secT(x.tps)) : '', x.mois ? moisDit(x.mois) : ''].filter(Boolean).join(', ') || 'à compléter'); return; }
    h += '<div class="k" data-b="co-' + i + '">' + b('co-' + i + '-q', (s.courses.length > 1 ? tete('courses', i, 'Course ' + (i + 1)) : '') + '<div style="margin-top:4px">' + un(p + '/type', T.typeCourse, 'g3', 'Type de course') + '</div>'
      + (x.type ? '<div data-b="cot-' + i + '-' + x.type + '">' + (tr ? l('Course') + texte(p + '/nom', 'Course', 'Son nom', 60) + ESP + carres('', [carreN(p + '/kmx', 'Distance', 'km'), carreN(p + '/dplus', 'Dénivelé positif', 'm')])
          : l('Distance') + '<div class="p">' + un(p + '/dist', D, 'ch', 'Distance') + '</div>' + (x.dist === 'x' ? ESP + carres('un', [carreN(p + '/kmx', 'Distance', 'km')]) : ''))
        + ESP + temps(p + '/tps') + doute(p) + l('Quand ?') + mois(p + '/mois', 'Quand ?') + (tr ? l('Abandon ?') + un(p + '/dnf', NO, 'g2', 'Abandon ?') + (x.dnf === 'oui' ? '<div data-b="cause-' + i + '">' + l('À cause de quoi ?') + '<div class="p">' + un(p + '/cause', T.causes, 'ch', 'Cause de l’abandon') + '</div></div>' : '') : '') + '</div>' : '')) + '</div>'; });
  return h + (s.courses.length < 6 ? plusB('courses', plusCourse()) : ''); }
function matos() { var m = aLaMaison(); return !m && !coureur() && !rando() ? [] : (m ? T.materielMaison : []).concat(rando() || trail() ? ['batons'] : [], T.materielDehors); }
function pFin() { var s = S(), M = matos();
  return b('suiviPar', l('Qui vous suit déjà ?', 'sport, blessure ou maladie') + des('suiviPar', (arr() ? T.suiviArrivee.codes : T.suiviLien).map(function (c) { return [c, arr() && c !== 'codes' && T.suiviArrivee[c] || femme() && T.suiviFemme[c] || mot(T.suivi, c)]; }), {excl: 'personne', nom: 'Qui vous suit déjà ?'}))
    + (mineur() ? '' : b('travail', l('Votre travail se fait surtout…', 'plusieurs possibles') + des('travail', T.travail, {excl: 'aucun', nom: 'Votre travail'})))
    + (M.length ? b('mat', l('Chez vous ou tout près, vous avez…', 'plusieurs possibles') + des('mat', M.map(function (c) { return [c, mot(T.materiel, c)]; }), {nom: 'Matériel', fin: '<button type="button" class="o" data-ath="autre-mat" aria-pressed="' + !!s.matAjout + '">Autre…</button>'}) + (s.matAjout ? '<div class="aj">' + texte('matAutre', 'Autre matériel', 'Lequel ?') + '</div>' : '')) : '')
    + b('autre', l('Autre chose que je devrais savoir ?', 'facultatif') + long('autre', 'Autre chose', 'vacances, déplacements, ce que vous n’aimez pas faire'))
    + b('question', l('Une question à me poser ?', 'facultatif') + long('question', 'Votre question', 'j’y réponds à notre rendez-vous')); }   /* 3.7, lot 9 */
function pAccord() { var m = mineur(), q = arr() ? 'que le cabinet garde mon nom, mes réponses' : 'que mon kiné garde mes réponses'; return (m ? '<p class="intro">À lire avec un de vos parents.</p>' : '')
  + b('accord', '<p style="margin:14px 0 14px">' + (m ? 'Mon parent et moi acceptons ' + q + ' et mes séances pour préparer et suivre mon programme.' : 'J’accepte ' + q + ' et mes séances pour préparer et suivre mon programme.') + '</p>' + un('accord', [['oui', m ? 'Nous acceptons' : 'J’accepte']], 'li', 'Accord')); }
function fautBless() { var s = S(); if (!s.bless) return 'Répondez à la première question.'; if (s.bless === 'oui' && s.blesses.some(function (x) { return x.zone && !x.gene; })) return 'Dites si ça vous gêne encore.';
  if (s.bless === 'oui' && !s.blesses.some(function (x) { return x.zone; })) return 'Touchez où vous avez eu mal.'; if (!s.deja.length) return 'Dernière question : touchez une case, ou « Rien de tout ça ».';
  if (T.operable.some(function (k) { return aDeja(k) && !s.opere[k]; })) return 'Dites si vous avez été ' + acc('opéré', 'opérée') + '.';
  if (aDeja('op') && !s.opRecente && !(T.operable.some(function (k) { return aDeja(k) && s.opere[k] !== 'non'; }) && !s.dejaQuoi.op)) return 'Dites si l’opération date de moins de 12 mois.'; if (aDeja('comm') && !s.commRecente) return 'Dites si la commotion date de moins de 3 mois.'; return ''; }
/* ===== 3.7, lot MT (Antoine, 24/12 : « je voudrasi récupéré les info mail et taille poids, regarde ce que le bilan va demandé et qui peut etre demandé dans le pre
   questionnaire ») : la taille et le poids en tête de « Votre santé », facultatifs ; avant 18 ans, la taille seule. Deux interrupteurs, allumés : allergies (une question de
   plus) et maladie (la maladie et le traitement dans deux champs, pour deux cases du bilan) ; à false, la page revient à ce qu'elle était. Ce qui part en plus : taille (cm), poids (kg), alg, algQuoi, mal, trt ;
   traitQuoi garde la maladie et le traitement ensemble, pour un KINÉ d'avant. ===== */
var MT = {allergies: true, maladie: true};
neuf = (function (f) { return function () { var n = f.apply(this, arguments); ['taille', 'poids', 'alg', 'algQuoi', 'mal', 'trt'].forEach(function (k) { n[k] = ''; }); return n; }; })(neuf);
/* « 1,75 » se lit 175 ; hors de 100 à 230 cm, ou de 20 à 250 kg, rien ne part */
function mtCm(v) { var n = num(v); return n == null ? null : Math.round(n >= 1 && n < 2.6 ? n * 100 : n); }
function mtEntre(n, a, b) { return n != null && n >= a && n <= b ? n : null; }
function mtTaille() { return mtEntre(mtCm(S().taille), 100, 230); }
function mtPoids() { var n = num(S().poids); return mineur() || n == null ? null : mtEntre(Math.round(n * 10) / 10, 20, 250); }
function mtCorps() { var m = mineur(); return b('mt', l(m ? 'Votre taille' : 'Votre taille et votre poids', m ? 'facultatif' : 'facultatif, le poids sert à vos tests de force') + carres(m ? 'un' : '', [carreN('taille', 'Taille', 'cm'), m ? '' : carreN('poids', 'Poids', 'kg')]) + doute('taille')); }
chiffre = (function (f) { return function (p) { var h = f.apply(this, arguments); return p === 'poids' ? h.replace('inputmode="numeric"', 'inputmode="decimal"') : h; }; })(chiffre);
borne = (function (f) { return function (p) { return p === 'taille' ? 230 : p === 'poids' ? 250 : f.apply(this, arguments); }; })(borne);
douteDit = (function (f) { return function (p) { if (p !== 'taille') return f.apply(this, arguments); var s = S(); return num(s.taille) != null && mtTaille() == null ? 'Vérifiez la taille, en centimètres.' : !mineur() && num(s.poids) != null && mtPoids() == null ? 'Vérifiez le poids, en kilos.' : ''; }; })(douteDit);
document.addEventListener('focusout', function (ev) { var e = ev.target, n; if (!e || !e.dataset || e.dataset.p !== 'taille' || !ici()) return; n = mtCm(e.value); if (n != null && String(n) !== e.value) { e.value = String(n); mets('taille', e.value); noter(); } });
function mtAllergies(q) { return MT.allergies ? q('alg', 'Avez-vous une allergie (latex, bandes collantes, médicament…) ?', S().alg === 'oui' ? '<div class="aj" data-b="alg-quoi">' + texte('algQuoi', 'À quoi ?', 'À quoi ?') + '</div>' : '') : ''; }
/* une réponse écrite avant dans le champ unique passe dans le premier des deux */
function mtTrait(avant) { if (!MT.maladie) return avant; var s = S(); if (s.traitQuoi && !s.mal && !s.trt) { s.mal = s.traitQuoi; s.traitQuoi = ''; }
  return '<div data-b="trait-quoi">' + l('La maladie') + texte('mal', 'La maladie', 'ex. tension, asthme') + l('Le traitement') + texte('trt', 'Le traitement', 'le nom du médicament suffit') + '</div>'; }
rendu = (function (f) { return function () { var r = f.apply(this, arguments), s = S(), t = mtTaille(), k = mtPoids(), m = tx(s.mal), n = tx(s.trt); if (t != null) r.taille = t; if (k != null) r.poids = k;
  if (MT.allergies) { r.alg = s.alg; if (s.alg === 'oui') r.algQuoi = tx(s.algQuoi); }
  if (MT.maladie && s.trait === 'oui' && (m || n)) { r.mal = m; r.trt = n; r.traitQuoi = [m, n].filter(Boolean).join(' ; '); } return net(r); }; })(rendu);
/* ===== fin du lot MT de la 3.7 ===== */
/* 3.7-test5, copie e : le lien unique est déjà chez des proches, et le KINÉ qui reçoit peut être plus ancien que la page. Bras, avant-bras, poitrine et ventre partent sous la région voisine qu'il connaît, avec
   l'endroit en clair ; la question, l'allergie, la taille et le poids passent aussi dans ses textes. n5 garde les vraies réponses pour un KINÉ à jour. */
var VOISINES = {bras: ['epaule', 'Bras', 'pas l’épaule'], avbras: ['coude', 'Avant-bras', 'pas le coude'], thorax: ['hautdos', 'Poitrine ou côtes', 'pas le dos'], ventre: ['basdos', 'Ventre', 'pas le dos']};
rendu = (function (f) { return function () { var r = f.apply(this, arguments), n = {}, b0 = [], t, u; if (!C.lien().arr) return r;
  if (r.blesses) { r.blesses = r.blesses.map(function (x) { var v = VOISINES[x.z]; b0.push(v ? [x.z, x.q || ''] : null); if (!v) return x; x = Object.assign({}, x); x.z = v[0];
    x.q = tx(v[1] + (x.c && a(T.sansCote, v[0]) ? {G: ', à gauche', D: ', à droite', 2: ', des deux côtés'}[x.c] : '') + ' (' + v[2] + ')' + (x.q ? ' : ' + x.q : '')); return x; }); if (b0.some(Boolean)) n.b = b0; }
  t = [r.alg === 'oui' ? 'Allergie : ' + (r.algQuoi || 'oui') : '', r.taille ? r.taille + ' cm' : '', r.poids ? String(r.poids).replace('.', ',') + ' kg' : ''].filter(Boolean).join(', ');
  if (t) { n.autre = r.autre || ''; r.autre = tx(t + (r.autre ? '. ' + r.autre : ''), 300); }
  if (r.question) { u = 'Sa question : ' + r.question; n.objectif = r.objectif || ''; r.objectif = tx(u + (r.objectif ? ' Son objectif : ' + r.objectif : ''), 300); }
  if (Object.keys(n).length) r.n5 = n; return r; }; })(rendu);
var PARTIES = [
  {k: 'sport', t: 'Votre sport', f: pSport, c: ['sports'], faut: function () { return S().sports.length ? (aucun() || princ() ? '' : 'Touchez votre sport principal.') : 'Touchez au moins un sport, ou « Aucun en ce moment ».'; }},
  {k: 'entr', t: 'Votre entraînement', f: pEntr, si: function () { return !aucun(); }, c: ['saison', 'km', 'dplus', 'longue', 'matchs', 'tdj', 'entrEq', 'rando', 'muscu', 'connait', 'evite']},
  {k: 'ech', t: 'Votre objectif', f: pEch, c: ['quali', 'objectif', 'ech', 'projet', 'repr']}, {k: 'sem', t: 'Votre semaine type, en ce moment', f: pSem, si: function () { return !aucun(); }, c: ['tab', 'semRien', 'habit', 'pareil']}, {k: 'lieu', t: 'Votre programme', f: pLieu, c: ['salle', 'progr', 'pareil']},
  {k: 'bless', t: 'Vos blessures', f: pBless, c: ['bless', 'deja'], faut: fautBless},
  {k: 'sante', t: 'Votre santé', f: pSante, c: ['coeur1'], faut: function () { var s = S(), n = ['coeur1', 'coeur2', 'trait'].concat(femme() ? ['gross'] : []).filter(function (k) { return !s[k]; }).length; return n ? (n > 1 ? 'Il manque ' + n + ' réponses.' : 'Il manque une réponse.') : ''; }},
  {k: 'courses', t: 'Vos courses', f: pCourses, c: ['tps'], si: coureur}, {k: 'fin', t: 'Pour finir', f: pFin, c: ['suiviPar', 'travail', 'mat', 'matAutre', 'autre', 'question']},
  {k: 'accord', t: 'Votre accord', f: pAccord, c: ['accord'], faut: function () { return S().accord ? '' : mineur() ? 'Touchez « Nous acceptons ».' : 'Touchez « J’accepte ».'; }}];
function parts() { return PARTIES.filter(function (x) { return !x.si || x.si(); }); }
/* la partie ouverte : par son nom ; si une réponse l'a fait disparaître, celle d'avant */
function rang() { var L = parts(), k = Q().k, i, n = 0; for (i = 0; i < L.length; i++) if (L[i].k === k) return i;
  for (i = 0; i < PARTIES.length && PARTIES[i].k !== k; i++) if (L.indexOf(PARTIES[i]) >= 0) n = L.indexOf(PARTIES[i]); return n; }

/* ---------- l'écran ---------- */
function rempli(x) { return x.c.some(function (k) { return plein(S()[k]); }); }
function htmlPartie() { var L = parts(), i = rang(), x = L[i], ed = x.faut || rempli(x); C.V.i = i; C.V.j = 0; Q().k = x.k;
  return '<div class="ath" data-partie="' + x.k + '"><div class="seg" aria-hidden="true">' + L.map(function (_, n) { return '<i' + (n <= i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>'
    + (i === 0 && Q().av ? '<p class="intro" id="ath-quoi"><b>Vos réponses du ' + esc(Q().av) + ' sont reprises.</b> Corrigez ce qui a changé. Les questions de santé se posent à nouveau.</p><button type="button" class="btn lien" id="ath-zero" data-ath="zero">Repartir de zéro</button>' : i === 0 && !arr() ? '<p class="intro" id="ath-quoi"><b>Avant notre premier rendez-vous</b> · environ 10 min, 10 parties au plus</p>' : '') + '<h1 class="q" tabindex="-1">' + esc(x.t) + '</h1>'
    + (i === 0 ? '<p class="intro">' + esc(arr() ? 'Pour préparer votre bilan et votre programme. Une réponse courte suffit ; laissez vide ce que vous ne savez pas.' : 'Pour préparer votre bilan et votre plan. Une réponse courte suffit ; laissez vide ce que vous ne savez pas. N’écrivez pas votre nom dans vos réponses.') + '</p>' : '')
    + x.f() + (U.manque ? '<p class="manque" role="alert">' + esc(U.manque) + '</p>' : '') + (i === 0 ? '<p class="petit" id="ath-garde">Vos réponses restent sur ce téléphone, même après l’envoi, jusqu’à ce que vous les effaciez.</p>' : '') + '</div>'
    + '<button type="button" class="btn' + (ed ? '' : ' ath-passer') + '" id="ath-suivant" data-ath="suivant">' + (ed ? 'Suivant' : 'Passer cette partie') + '</button>' + (i || arr() ? '<button class="btn lien" data-act="ath-retour">Partie précédente</button>' : ''); }
function rdv() { var s = S(), A = [opereRecent() ? 'le compte rendu de votre opération' : '', a(s.suiviPar, 'coach') || a(s.suiviPar, 'appli') || (!habitue() && s.progr === 'encours') ? 'le programme que vous suivez' : '', geneEncore() ? 'vos examens (radio, IRM), si vous en avez' : ''].filter(Boolean);
  return 'Pour votre rendez-vous : ' + (un1(/fauteuil|handi/i) ? 'tenue de sport' : 'short et chaussures de sport') + ' ; ' + (aucun() || RA.test(nom(princ())) ? 'pas de gros effort' : equipe() ? 'ni match ni grosse séance' : coureur() ? 'ni course ni grosse séance' : 'pas de grosse séance') + ' dans les 48 heures avant.' + (A.length ? ' Apportez ' + (A.length > 2 ? A.slice(0, -1).join(', ') + ' et ' + A[A.length - 1] : A.join(' et ')) + '.' : ''); }
function htmlFin() { return '<h1>Merci, c’est presque terminé</h1><p id="ath-rdv">' + esc(rdv()) + '</p><button class="btn" data-act="envoi">Envoyer à mon kiné</button><button class="btn lien" data-act="ath-retour">Partie précédente</button>'; }
/* au premier manque des parties obligatoires : son nom, sinon vide ; rien ne part à moitié */
function manque() { var L = parts(); for (var i = 0; i < L.length; i++) { var m = L[i].faut ? L[i].faut() : ''; if (m) { Q().k = L[i].k; U.manque = m; return L[i].k; } } return ''; }

/* ---------- ce qui part : en codes, seulement ce qui se voit et ce qui est répondu ---------- */
function net(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (v == null || v === '' || (Array.isArray(v) && (!v.length || v.every(function (z) { return z == null || z === ''; }))) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete o[k]; }); return o; }
function tx(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 120).trim(); }
function parCle(L, f) { var o = {}; L.forEach(function (k) { o[k] = f(k); }); return net(o); }
function rendu() { var s = S(), au = aucun(), L = vrais(), P = princ(), n = nom(P), co = coureur(), tr = trail(), eq = equipe(), ra = rando(), fin = saisonFinie(), r = {sports: au ? [AUCUN] : L}, z;
  if (au) { r.dernier = [tx(s.dernier.sport), num(s.dernier.ans)]; r.arretQuoi = s.arretQuoi.slice(); r.marche = s.marche; }
  else { if (L.length > 1) r.princ = P; if (P && !DOUX.test(n)) { z = tx(s.poste[P]); r.poste = z && !T.poste[P] ? '=' + z : z; } if (P && coteDe(P)) r.cote = s.cote[P];
    if (P && !RA.test(n)) { r.niveau = s.niveau; if (s.niveau === 'national' || s.niveau === 'haut') r.paye = s.paye; } r.ans = parCle(L, function (k) { return num(s.ans[k]); }); r.buts = parCle(L.filter(function (k) { return k !== P; }), function (k) { return (s.buts[k] || []).slice(); });
    if (co) { r.km = num(s.km); if (tr) r.dplus = num(s.dplus); r.longue = [num(s.longue.km), (num(s.longue.h) || 0) * 60 + (num(s.longue.m) || 0) || null]; }
    if (eq && s.saison) { r.saison = s.saison; r.matchs = num(s.matchs); r.tdj = num(s.tdj); if (fin) r.entrEq = num(s.entrEq); } if (ra) r.rando = [num(s.rando.h), num(s.rando.km), num(s.rando.dplus), num(s.rando.sac)];
    if (!a(s.sports, 'muscu')) r.muscu = s.muscu;
    if (muscle()) { r.connait = s.connait; if (s.connait === 'oui') r.charges = parCle(charges().map(function (x) { return x[0]; }), function (k) { return num(s.charges[k + 'kg']) ? [num(s.charges[k + 'kg']), num(s.charges[k + 'r'])] : null; }); r.evite = s.evite; if (s.evite === 'oui') r.eviteQuoi = tx(s.eviteQuoi); } }
  if (ra) r.projet = [tx(s.projet.nom), tx(s.projet.per), num(s.projet.jours), num(s.projet.dplus), num(s.projet.sac)];
  if (fin) r.repr = s.repr.sans ? net({per: tx(s.repr.per)}) : net({eq: horsSaison() ? s.repr.eq : '', match: s.repr.match});
  if (!RA.test(n)) { r.ech = s.ech; if (s.ech === 'oui') r.echs = s.echs.filter(function (x) { return tx(x.nom); }).map(function (x) { return [tx(x.nom), x.sans === 'oui' ? '' : x.date || '', x.sans === 'oui' ? tx(x.per) : '', s.echs.length > 1 || fin ? x.prio || '' : '']; }); }
  if (!au) { r.sem = parCle(J.map(function (j) { return j[0]; }), function (k) { var o = {a: [], d: {}, g: {}, n: {}, q: ''}; parJour(k).forEach(function (x) { if (!a(o.a, x.a)) o.a.push(x.a); if (x.g) o.g[x.a] = x.g; if (deuxDe(x.id, k)) o.n[x.a] = 2; if (duDe(x)) o.d[x.a] = duDe(x); if (x.a === 'autre') o.q = tx(s.semAutre, 40); }); net(o.d); net(o.g); net(o.n); return o.a.length ? net(o) : null; });
    if (rienSem()) r.rien = 1; else if (joursSem()) r.habit = s.habit; z = listeHabit().map(function (x) { return x[0]; }); r.habitQuoi = s.habitQuoi.filter(function (x) { return a(z, x); }); }
  if (s.pareil === 'non') { r.semChange = 1; r.semQuoi = tx(s.semQuoi); } r.salle = s.salle;
  if (s.salle) { z = lieux().map(function (x) { return x[0]; }); r.eng = parCle(z, engDe); r.engDu = parCle(z, function (k) { return engDe(k).length ? num(s.engDu[k]) : null; }); }
  if (!habitue()) { r.progr = s.progr; if (s.progr === 'arrete') r.progrQuoi = s.progrQuoi.slice(); } z = matos(); if (z.length) r.mat = s.mat.filter(function (x) { return a(z, x); }).concat(s.matAjout && tx(s.matAutre) ? ['=' + tx(s.matAutre)] : []);
  r.bless = s.bless; if (s.bless === 'oui') r.blesses = s.blesses.filter(function (x) { return x.zone; }).map(function (x) { return net({z: x.zone, p: plein(x.p) ? x.p.slice(0, 4) : null, f: x.zone === 'cuisse' ? x.face : '', c: a(T.sansCote, x.zone) ? '' : x.cote, q: tx(x.quoi), m: x.mois, a: au ? null : num(x.arret), g: x.gene, e: x.gene === 'oui' ? empDit(x) : '', w: x.gene === 'oui' ? T.quandMal.map(function (y) { return y[0]; }).filter(function (k) { return a(x.quand, k); }) : null, x: x.gene === 'oui' ? (x.essais || []).slice() : null}); });
  r.deja = s.deja.slice(); r.dejaQuoi = parCle(s.deja.filter(function (k) { return k !== 'rien'; }), function (k) { return tx(s.dejaQuoi[k]); }); r.opere = parCle(T.operable.filter(aDeja), function (k) { return s.opere[k]; }); if (aDeja('op')) r.opRecente = s.opRecente; if (aDeja('comm')) r.commRecente = s.commRecente;
  if (!au) r.reflexe = s.reflexe; if (!au || geneEncore()) r.ains = s.ains; if (mineur()) r.grandi = s.grandi; if (soixante()) r.chute = s.chute; r.coeur1 = s.coeur1; r.coeur2 = s.coeur2; r.trait = s.trait; if (s.trait === 'oui') r.traitQuoi = tx(s.traitQuoi);
  if (femme()) { r.gross = s.gross; if (s.gross === 'accouche') { r.accMois = s.accMois; r.reeduc = s.reeduc; } }
  if (co) { r.tps = s.tps; if (s.tps === 'oui') r.courses = s.courses.map(function (c) { var t = c.type === 'trail'; return net({t: c.type, n: t ? tx(c.nom, 60) : '', km: kmDe(c) || null, dp: t ? num(c.dplus) : null, s: secT(c.tps) || null, m: c.mois, x: t ? c.dnf : '', c: t && c.dnf === 'oui' ? c.cause : ''}); }).filter(function (c) { return c.km || c.s || c.n; }); }
  var ql = qualites(); r.quali = s.quali.filter(function (x) { return a(ql, x); }); r.objectif = tx(s.objectif, 300); r.suiviPar = s.suiviPar.slice(); if (!mineur()) r.travail = s.travail.slice(); r.autre = tx(s.autre, 300); r.question = tx(s.question, 300); r.accord = s.accord === 'oui' ? 'oui' : ''; return net(r); }
function duree() { var q = Q(), t = 0; Object.keys(q.T).forEach(function (k) { t += +q.T[k] || 0; }); return Math.round(t / 1000); }

/* ---------- le temps de réponse, par partie ; une pause de plus de trois minutes ne compte pas ---------- */
function top() { var n = Date.now(), d = n - dernier; dernier = n; if (!C || !C.lien() || !C.lien().qa || C.V.ecran !== 'ath' || !(d > 0 && d < 180000)) return; var q = Q(); q.T[q.k] = (+q.T[q.k] || 0) + d; }
document.addEventListener('visibilitychange', function () { if (document.hidden) top(); else dernier = Date.now(); });

/* ---------- les gestes ---------- */
function trouver(sel, f) { var L = C.app.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (f(L[i])) return L[i]; return null; }
function champ(p) { return trouver('input,select,textarea', function (e) { return e.dataset.p === p; }); }
function montre(id) { var e = trouver('[data-b]', function (x) { return x.dataset.b === id; }); if (!e) return; var r = e.getBoundingClientRect(), bas = window.innerHeight - 96; var d = Math.min(Math.max(r.bottom - bas, 0), r.top - 110); if (d) window.scrollBy({top: d, behavior: C.reduit ? 'auto' : 'smooth'}); }   /* 3.7, lot CQ : la page remonte aussi */
/* un redessin garde le champ, le curseur et la hauteur ; ce qui vient d'arriver descend en fondu */
function rendre(haut) { var x = document.activeElement, fp = x && x.dataset && C.app.contains(x) ? x.dataset.p : '', tag = x && x.tagName, fv = x && x.dataset ? x.dataset.v : null, fd = x && x.dataset ? x.dataset.d : null, fin = null; try { fin = x && x.type === 'text' ? x.selectionStart : null; } catch (e) { fin = null; }
  if (haut) U.vus = {}; C.V.garde = !haut; C.rendre(); if (C.V.ecran !== 'ath') return;
  if (haut) { var h = C.app.querySelector('h1.q'); if (h) h.focus({preventScroll: true}); return; }
  if (fp) { var e = trouver('[data-p]', function (y) { return y.dataset.p === fp && y.tagName === tag && y.dataset.v == fv && y.dataset.d == fd; }); if (e) { e.focus({preventScroll: true}); if (fin != null && e.setSelectionRange) e.setSelectionRange(fin, fin); } } }
function noter() { C.etat().rendu = 0; C.sauver(); }
var VIDE = {echs: function () { return {nom: '', date: '', per: '', sans: '', prio: ''}; }, blesses: function () { return {zone: '', p: [], liste: '', face: '', cote: '', quoi: '', quoiA: '', emp: [], empA: '', mois: '', arret: '', gene: '', empeche: '', quand: [], essais: []}; },
  courses: function () { var r = a(S().sports, 'route'); return {type: r && !trail() ? 'route' : trail() && !r ? 'trail' : '', nom: '', dist: '', kmx: '', dplus: '', tps: {h: '', m: '', s: ''}, mois: '', dnf: '', cause: ''}; }};
var LISTES = {ech: 'echs', bless: 'blesses', tps: 'courses'}, REPERES = {echs: 'ech-', blesses: 'bl-', courses: 'co-'};
/* les bornes de la commande : un chiffre de trop ne s'écrit pas */
function borne(p) { var m = p.split('/'), k = m[m.length - 1]; if (/^(h|m|s)$/.test(k)) return k === 'h' ? 100 : 99; if (k === 'km' || k === 'kmx') return 400; if (k === 'dplus') return 30000; if (k === 'arret') return 400;
  if (m[0] === 'ans' || m[0] === 'dernier') return 80; if (p === 'tdj') return 240; if (p === 'matchs' || p === 'entrEq') return 30; return /kg$/.test(k) ? 500 : 99; }
function plat(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function ajouterSport() { var c = document.getElementById('ath-sport'), v = c ? tx(c.value, 40) : ''; if (!v) return; var s = S(), k = '';
  T.sports.concat([TRI0]).forEach(function (x) { if (plat(x[1]) === plat(v)) k = x[0]; }); s.sports.forEach(function (x) { if (x !== AUCUN && plat(nom(x)) === plat(v)) k = x; }); if (!k) k = '=' + v.charAt(0).toUpperCase() + v.slice(1);
  s.sports = s.sports.filter(function (x) { return x !== AUCUN && x !== k; }).concat([k]).slice(0, 8); U.ajout = false; noter(); rendre(); }
/* ses jours de musculation sont déjà des jours disponibles : proposés une fois, au bon endroit */
function proposer(v) { var s = S(), M = muscle() ? joursDe({id: 'muscu'}) : [], k = v === 'oui' ? 'salle' : 'maison'; if (!M.length || engDe('salle').length || engDe('maison').length) return; s.eng[k] = M; if (mot(T.dureesEng[k], s.du.muscu)) s.engDu[k] = s.du.muscu; }
function choisir(e) { var p = e.dataset.p, v = e.dataset.v, g = e.closest('[data-des]'), z0 = /^blesses\/\d+\/zone$/.test(p) ? lis(p) : ''; U.manque = '';
  if (g) { var L = (lis(p) || []).slice(), ex = g.dataset.excl, mx = +g.dataset.max, t7 = /^tab\//.test(p) ? morceaux(p)[1] : ''; if (t7 && a(L, v) && !deuxDe(t7, v)) poseDeux(t7, v, true); else if (a(L, v)) { L = L.filter(function (x) { return x !== v; }); if (t7) poseDeux(t7, v, false); } else if (ex && v === ex) L = [v]; else { L = L.filter(function (x) { return x !== ex; }); if (mx && L.length >= mx) return; L.push(v); }
    mets(p, L); if (p === 'sports' && !a(L, S().princ)) S().princ = ''; if (p === 'sports' && a(L, AUCUN)) U.ajout = false;
    if (/^tab\//.test(p)) { S().semRien = ''; var id = morceaux(p)[1], ge = id.split(':'); if (ge[1] && a(L, v)) T.genres.forEach(function (x) { var y = ge[0] + ':' + x[0]; if (y !== id && S().tab[y]) { S().tab[y] = S().tab[y].filter(function (k) { return k !== v; }); poseDeux(y, v, false); } }); } }   /* une seule sorte de sortie par jour */
  else { mets(p, String(lis(p)) === v && p !== 'princ' ? '' : v); if (p === 'habit') S().habitQuoi = []; if (p === 'progr') S().progrQuoi = []; if (p === 'salle' && lis(p)) proposer(v); var li = LISTES[p]; if (li && v === 'oui' && lis(p) === 'oui' && !S()[li].length) S()[li].push(VIDE[li]()); }
  apresChoix(p, v, z0); noter(); rendre(); if (p === 'bless' && v === 'oui') voirCorps(); }
var ACT = {o: choisir,
  liste: function (e) { vider(+e.dataset.i, 'oui'); }, corps: function (e) { vider(+e.dataset.i, ''); voirCorps(); }, 'corps-tout': function () { U.cq.de = 'entier'; rendre(); voirCorps(); }, 'autre-bl': autreBl, 'sport-ajouter': ajouterSport,
  suivant: function () { var L = parts(), i = rang(), m = L[i].faut ? L[i].faut() : ''; if (m) { U.manque = m; C.sauver(); rendre(); var e = C.app.querySelector('.manque'); if (e) e.scrollIntoView({block: 'center'}); return; }
    U.manque = ''; if (i < L.length - 1) Q().k = L[i + 1].k; else { var t = C.etat(); t.fini = true; t.finLe = C.auj(); C.V.ecran = 'fin'; } C.sauver(); rendre(true); },
  zero: function () { var q = Q(); q.S = neuf(); q.k = 'sport'; delete q.av; U.ouv = {}; U.cq = null; noter(); rendre(true); },
  pas: function (e) { var p = e.dataset.p, v = Math.max(0, Math.min(80, (num(lis(p)) || 0) + +e.dataset.d)); mets(p, String(v)); noter(); rendre(); },
  'autre-sport': function () { U.ajout = !U.ajout; rendre(); var c = document.getElementById('ath-sport'); if (c) c.focus(); },
  'autre-mat': function () { S().matAjout = S().matAjout ? '' : 'oui'; noter(); rendre(); var c = champ('matAutre'); if (c) c.focus(); },
  rien: function () { S().semRien = S().semRien ? '' : 'oui'; noter(); rendre(); },
  ouvrir: function (e) { U.ouv[e.dataset.l] = +e.dataset.i; rendre(); montre(REPERES[e.dataset.l] + e.dataset.i); },
  plus: function (e) { var L = e.dataset.l, l0 = S()[L]; if (L === 'echs' && l0.length === 1 && !l0[0].prio && !saisonFinie()) l0[0].prio = 'A'; l0.push(VIDE[L]()); U.ouv[L] = l0.length - 1; noter(); rendre(); if (L === 'blesses' && corps()) voirCorps(); else montre(REPERES[L] + (l0.length - 1)); },
  moins: function (e) { var L = e.dataset.l, l0 = S()[L]; l0.splice(+e.dataset.i, 1); U.cq = null; U.ouv[L] = l0.length - 1; noter(); rendre(); },
  'repr-sans': function () { var r = S().repr; r.sans = r.sans ? '' : 'oui'; noter(); rendre(); },
  'sans-date': function (e) { var x = S().echs[+e.dataset.i]; x.sans = x.sans === 'oui' ? '' : 'oui'; noter(); rendre(); }};
function ici() { return C && C.lien() && C.lien().qa && C.etat() && C.V.ecran === 'ath'; }
function monter(ctx) { C = ctx; dernier = Date.now();
  C.app.addEventListener('click', function (ev) { var e = ev.target.closest ? ev.target.closest('[data-ath]') : null; if (!e || e.disabled || !ici() || !ACT[e.dataset.ath]) return; top(); ACT[e.dataset.ath](e); });
  C.app.addEventListener('input', function (ev) { var e = ev.target, p = e.dataset ? e.dataset.p : ''; if (!p || !ici()) return; top(); var v = e.value;
    if (e.dataset.t === 'nombre') { v = v.replace(/[^\d.,]/g, ''); while (num(v) != null && num(v) > borne(p)) v = v.slice(0, -1); if (v !== e.value) e.value = v; }
    mets(p, v); if (e.dataset.t === 'mois' || e.dataset.t === 'date') U.manque = ''; noter(); maj(); });
  C.app.addEventListener('focusout', function () { if (ici()) [].forEach.call(C.app.querySelectorAll('[data-doute]'), function (e) { e.textContent = nb1(douteDit(e.dataset.doute)); }); });
  C.app.addEventListener('focusout', function (ev) { if (!ici() || !ev.target.dataset || !/tps|kmx/.test(ev.target.dataset.p || '')) return; var x = C.app.querySelector('[data-l=courses].ath-plus'); if (x) x.textContent = plusCourse(); });
  C.app.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.id === 'ath-sport' && ici()) { ev.preventDefault(); ev.stopPropagation(); ajouterSport(); } }); return api; }
/* « Passer cette partie » devient « Suivant » dès la première réponse, et redevient « Passer » si tout est vidé */
function maj() { var bt = document.getElementById('ath-suivant'), x = parts()[rang()]; if (!bt || !x) return; var ed = x.faut || rempli(x); bt.textContent = ed ? 'Suivant' : 'Passer cette partie'; bt.classList.toggle('ath-passer', !ed); }
/* ce qui n'était pas là au rendu d'avant arrive en fondu */
function apres() { if (!ici()) return; poseCorps(); var x = parts()[rang()].k, meme = U.k === x, vus = {}; [].forEach.call(C.app.querySelectorAll('[data-b]'), function (e) { var id = e.dataset.b; if (meme && !U.vus[id] && !(e.parentElement.closest('.entre'))) e.classList.add('entre'); vus[id] = 1; }); U.vus = vus; U.k = x; }
var api = {monter: monter, html: htmlPartie, fin: htmlFin, repere: function () { return 'partie ' + (rang() + 1) + ' sur ' + parts().length; }, partie: function () { return parts()[rang()].k; },
  aller: function (k) { U.manque = ''; Q().k = k; }, retour: function () { top(); U.manque = ''; if (C.V.ecran !== 'fin') { var i = rang(); if (i) Q().k = parts()[i - 1].k; } else { var L = parts(); Q().k = L[L.length - 1].k; } C.V.ecran = 'ath'; C.sauver(); },
  manque: manque, premiere: function () { return rang() === 0; }, debut: function () { U.manque = ''; Q().k = parts()[0].k; C.sauver(); }, apres: apres, objet: function () { return {v: 3, du: duree(), r: rendu()}; }, commence: function (st) { return !!(st && st.qa && st.qa.S && plein(st.qa.S)); }, parties: function () { return parts().map(function (x) { return x.t; }); }, rdv: rdv, redessiner: function () { rendre(); }};
return api;
})();
